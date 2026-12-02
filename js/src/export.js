// Pre-renders every vcStory story to static HTML so a built Storybook (e.g. on
// Chromatic) works without a Rails server. For each story it renders the story's
// args, plus each finite control (boolean, select, radio) varied one at a time.
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { canonicalArgs, exampleFromStoryId, renderKey } from "./key.js";
import { DEFAULTS, STATIC_MARKER } from "./index.js";

const STORY_FILE = /\.stories\.(m?js|jsx|ts|tsx)$/;
const FINITE_CONTROLS = new Set(["select", "radio", "inline-radio"]);

export async function exportRenders({
  configDir = ".storybook",
  serverUrl = "http://localhost:3000",
  endpoint = DEFAULTS.endpoint,
  outDir = DEFAULTS.staticPath,
  start,
  log = console.log,
} = {}) {
  const server = start ? await startServer(start, serverUrl, log) : null;
  let vite;

  try {
    const { createServer } = await importFromProject("vite");
    vite = await createServer({
      configFile: false,
      logLevel: "error",
      appType: "custom",
      server: { middlewareMode: true, hmr: false, ws: false },
      optimizeDeps: { noDiscovery: true, include: [] },
    });
    const csf = await loadCsf();
    const renders = await collectRenders(vite, csf, configDir);

    fs.rmSync(outDir, { recursive: true, force: true });
    fs.mkdirSync(outDir, { recursive: true });

    const failures = [];
    for (const { path: previewPath, args, file } of renders.values()) {
      const response = await fetch(`${serverUrl}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/html" },
        body: JSON.stringify({ preview: previewPath, args }),
      });
      const html = await response.text();

      if (!response.ok) {
        failures.push(`${previewPath} ${JSON.stringify(args)} (${path.relative(process.cwd(), file)}): HTTP ${response.status}`);
        continue;
      }
      fs.writeFileSync(path.join(outDir, `${renderKey(previewPath, args)}.html`), STATIC_MARKER + html);
    }

    log(`vc_storybook_server: exported ${renders.size - failures.length} renders to ${outDir}/`);
    if (failures.length) throw new Error(`${failures.length} render(s) failed:\n  ${failures.join("\n  ")}`);
  } finally {
    await vite?.close();
    server?.stop();
  }
}

async function collectRenders(vite, csf, configDir) {
  const main = (await vite.ssrLoadModule(findMainConfig(configDir))).default;
  const renders = new Map();

  for (const file of storyFiles(main.stories, configDir)) {
    const mod = await vite.ssrLoadModule(file);
    const meta = mod.default ?? {};

    for (const exportName of Object.keys(mod)) {
      if (exportName === "default" || exportName === "__namedExportsOrder") continue;
      if (!csf.isExportStory(exportName, meta)) continue;

      const story = mod[exportName] ?? {};
      const vc = findVcStory(story.loaders) ?? findVcStory(meta.loaders);
      if (!vc) continue;

      const storyId = `x--${csf.sanitize(csf.storyNameFromExport(exportName))}`;
      const example = story.parameters?.vc?.example ?? meta.parameters?.vc?.example ?? vc.example ?? exampleFromStoryId(storyId);
      const previewPath = `${vc.preview}/${example}`;
      const args = { ...meta.args, ...story.args };
      const argTypes = { ...meta.argTypes, ...story.argTypes };

      for (const variant of variants(args, argTypes)) {
        const canonical = canonicalArgs(variant);
        renders.set(renderKey(previewPath, canonical), { path: previewPath, args: canonical, file });
      }
    }
  }
  return renders;
}

// The story's args, then each finite control set to each of its other values.
export function variants(args, argTypes) {
  const result = [args];
  const names = new Set([...Object.keys(argTypes), ...Object.keys(args)]);

  for (const name of names) {
    const argType = argTypes[name] ?? {};
    if (argType.control === false) continue;

    const controlType = typeof argType.control === "string" ? argType.control : argType.control?.type;
    let options = null;
    if (controlType === "boolean" || (!controlType && typeof args[name] === "boolean")) options = [true, false];
    else if (Array.isArray(argType.options) && (!controlType || FINITE_CONTROLS.has(controlType))) options = argType.options;

    for (const option of options ?? []) {
      if (option !== args[name]) result.push({ ...args, [name]: option });
    }
  }
  return result;
}

function findVcStory(loaders) {
  return [loaders].flat().find((loader) => loader?.vcStory)?.vcStory;
}

function findMainConfig(configDir) {
  for (const ext of ["js", "mjs", "ts", "mts", "cjs"]) {
    const file = path.resolve(configDir, `main.${ext}`);
    if (fs.existsSync(file)) return file;
  }
  throw new Error(`No main.(js|ts) found in ${configDir}`);
}

function storyFiles(specifiers, configDir) {
  const files = new Set();
  for (const specifier of specifiers ?? []) {
    const pattern =
      typeof specifier === "string"
        ? specifier
        : path.join(specifier.directory, specifier.files ?? "**/*.@(mdx|stories.@(js|jsx|mjs|ts|tsx))");
    // Storybook globs use @(a|b); Node's glob only understands {a,b}.
    const nodePattern = pattern.replace(/@\(([^()]*)\)/g, (_, alts) => `{${alts.replace(/\|/g, ",")}}`);

    for (const file of fs.globSync(nodePattern, { cwd: path.resolve(configDir) })) {
      const absolute = path.resolve(configDir, file);
      if (STORY_FILE.test(absolute)) files.add(absolute);
    }
  }
  return [...files].sort();
}

async function loadCsf() {
  for (const specifier of ["storybook/internal/csf", "@storybook/csf"]) {
    try {
      return await importFromProject(specifier);
    } catch {}
  }
  throw new Error("Couldn't load Storybook's CSF utilities. Is storybook installed?");
}

// Resolve peer dependencies from the project, not from this package, which may be symlinked.
function importFromProject(specifier) {
  const require = createRequire(path.join(process.cwd(), "package.json"));
  return import(pathToFileURL(require.resolve(specifier)).href);
}

async function startServer(command, serverUrl, log) {
  log(`vc_storybook_server: starting "${command}"`);
  const child = spawn(command, { shell: true, stdio: ["ignore", "ignore", "inherit"], detached: true });
  const stop = () => {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {}
  };

  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`"${command}" exited with code ${child.exitCode}`);
    try {
      await fetch(serverUrl);
      return { stop };
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  stop();
  throw new Error(`Server at ${serverUrl} didn't respond within 60s`);
}

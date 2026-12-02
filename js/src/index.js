import { canonicalArgs, exampleFromStoryId, renderKey } from "./key.js";

export { canonicalArgs, renderKey } from "./key.js";

// Override any of these via `parameters.vc` in .storybook/preview.js (or per story).
export const DEFAULTS = {
  // "live": fetch from the Rails server, falling back to exported files if it's down.
  // "static": use exported files, falling back to the server only if serverUrl is set.
  mode: "live",
  serverUrl: "",
  endpoint: "/previewbook/render",
  staticPath: "previewbook-renders",
};

// Marks exported files, so a dev server's HTML fallback page is never mistaken for a render.
export const STATIC_MARKER = "<!-- previewbook-render -->";

/**
 * Spread into a story file's default export (or a single story):
 *
 *   export default { title: "Button", ...vcStory("button_component") };
 *   export const WithIcon = { args: { label: "Save" } }; // -> button_component/with_icon
 *
 * The example method defaults to the story's export name in snake_case. Pass
 * `{ example }` here, or set `parameters.vc.example` on a story, to override it.
 */
export function vcStory(preview, { example } = {}) {
  const loader = async (context) => ({ vc: await loadStory(preview, example, context) });
  // Read by the exporter, which can't run loaders.
  loader.vcStory = { preview, example };

  return { loaders: [loader], render: renderStory };
}

export function renderStory(_args, { loaded }) {
  return loaded.vc;
}

async function loadStory(preview, example, context) {
  const config = { ...DEFAULTS, ...context.parameters?.vc };
  const path = `${preview}/${config.example ?? example ?? exampleFromStoryId(context.id)}`;
  const args = canonicalArgs(context.args ?? {});

  if (config.mode === "static") {
    const html = await fetchStatic(config, path, args);
    if (html !== null) return html;
    if (config.serverUrl) return fetchLive(config, path, args).catch((e) => errorHtml(path, e));

    const base = await fetchStatic(config, path, context.initialArgs ?? {});
    return notice("This combination of args wasn't pre-rendered and no live server is configured.") + (base ?? "");
  }

  try {
    return await fetchLive(config, path, args);
  } catch (error) {
    const html = await fetchStatic(config, path, args);
    return html ?? errorHtml(path, error);
  }
}

async function fetchLive({ serverUrl, endpoint }, path, args) {
  const response = await fetch(`${serverUrl}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/html" },
    body: JSON.stringify({ preview: path, args }),
  });
  // Error responses are readable HTML pages, so show them in the canvas as-is.
  return response.text();
}

async function fetchStatic({ staticPath }, path, args) {
  try {
    const response = await fetch(`${staticPath}/${renderKey(path, args)}.html`);
    if (!response.ok) return null;

    const html = await response.text();
    return html.startsWith(STATIC_MARKER) ? html.slice(STATIC_MARKER.length) : null;
  } catch {
    return null;
  }
}

function notice(message) {
  return `<p style="font:12px sans-serif;padding:4px 8px;margin:0 0 8px;background:#fef3c7;border:1px solid #fcd34d;border-radius:4px">${escapeHtml(message)}</p>`;
}

function errorHtml(path, error) {
  return notice(`Couldn't render '${path}': ${error.message}. Is the Rails storybook server running?`);
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

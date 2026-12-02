#!/usr/bin/env node
import { parseArgs } from "node:util";
import { exportRenders } from "../src/export.js";

const { values } = parseArgs({
  options: {
    "config-dir": { type: "string", default: ".storybook" },
    server: { type: "string", default: "http://localhost:3000" },
    endpoint: { type: "string" },
    out: { type: "string" },
    start: { type: "string" },
    help: { type: "boolean", short: "h" },
  },
});

if (values.help) {
  console.log(`Usage: previewbook-export [options]

Pre-renders every vcStory story to static HTML for static Storybook builds.

  --config-dir <dir>  Storybook config dir (default .storybook)
  --server <url>      Rails storybook server (default http://localhost:3000)
  --endpoint <path>   Render endpoint (default /previewbook/render)
  --out <dir>         Output dir, served at /previewbook-renders (default previewbook-renders)
  --start <command>   Start the server first and stop it afterwards, e.g. "bin/rails s -p 3000"`);
  process.exit(0);
}

try {
  await exportRenders({
    configDir: values["config-dir"],
    serverUrl: values.server,
    endpoint: values.endpoint,
    outDir: values.out,
    start: values.start,
  });
  process.exit(0);
} catch (error) {
  console.error(`previewbook: ${error.message}`);
  process.exit(1);
}

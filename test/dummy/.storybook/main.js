import fs from "node:fs";

const rendersDir = new URL("../previewbook-renders", import.meta.url).pathname;

/** @type { import('@storybook/html-vite').StorybookConfig } */
export default {
  stories: ["../stories/**/*.stories.js"],
  framework: { name: "@storybook/html-vite", options: {} },
  // Pre-rendered HTML from `npm run export-renders`, used by static builds (e.g. Chromatic).
  staticDirs: fs.existsSync(rendersDir) ? [{ from: "../previewbook-renders", to: "/previewbook-renders" }] : [],
  async viteFinal(config) {
    // In dev, forward render requests to the Rails storybook server (no CORS needed).
    config.server = { ...config.server, proxy: { "/previewbook": "http://localhost:3001" } };
    return config;
  },
};

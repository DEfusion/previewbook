import "../app/components/components.css";

/** @type { import('@storybook/html-vite').Preview } */
export default {
  parameters: {
    vc: {
      // Dev: render live from Rails. Built Storybook: use pre-rendered files, and a live
      // server only if one is configured with STORYBOOK_VC_SERVER_URL at build time.
      mode: import.meta.env.DEV ? "live" : "static",
      serverUrl: import.meta.env.STORYBOOK_VC_SERVER_URL ?? "",
    },
  },
};

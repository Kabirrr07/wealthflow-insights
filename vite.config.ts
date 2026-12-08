import { defineConfig } from "@leadconnector/vite-tanstack-config";

export default defineConfig({
  devServerBridge: { errorCollector: false },
  vite: {
    base: "/wealthflow-insights/",
  },
  tanstackStart: {
    server: { entry: "server" },
    prerender: {
      enabled: true,
      crawlLinks: true,
    },
    spa: {
      enabled: true,
    },
  },
  nitro: {
    preset: "github-pages",
  },
});

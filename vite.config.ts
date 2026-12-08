import { defineConfig } from "@leadconnector/vite-tanstack-config";

export default defineConfig({
  devServerBridge: { errorCollector: false },
  tanstackStart: {
    server: { entry: "server" },
    router: {
      basepath: "/wealthflow-insights",
    },
    spa: {
      enabled: true,
    },
  },
  nitro: {
    preset: "github-pages",
  },
});

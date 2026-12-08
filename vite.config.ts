import { defineConfig } from "@leadconnector/vite-tanstack-config";
import fs from "node:fs";
import path from "node:path";

// The nitro (TanStack Start) build emits the client bundle to dist/client/assets
// but does NOT emit a static index.html (SSR generates it at runtime). When the
// app is served as a static site (platform preview, Netlify, GitHub Pages) there
// is no SSR server, so without an index.html the host falls back to the dev
// shell (which references /src/main.tsx -> 404 -> blank page).
//
// This plugin writes a minimal SPA shell (index.html + 404.html + .nojekyll)
// into the client output at the end of the build so static hosting works.
//
// `base` is taken from VITE_BASE so the same codebase builds for a root deploy
// (platform/Netlify, base "/") and a subpath deploy (GitHub Pages,
// base "/wealthflow-insights/"). The bundle bakes the base into its chunk
// loader, so it must match the deploy path.
function staticShellPlugin() {
  const writeShell = (clientDir: string) => {
    const assetsDir = path.join(clientDir, "assets");
    if (!fs.existsSync(assetsDir)) return false;
    // Don't clobber an existing shell (e.g. from a previous build step).
    if (fs.existsSync(path.join(clientDir, "index.html"))) return false;

    const files = fs.readdirSync(assetsDir);
    const jsFile = files.find((f) => /^index-.*\.js$/.test(f));
    const cssFile = files.find((f) => /^styles-.*\.css$/.test(f));
    if (!jsFile) return false;

    const base = process.env["VITE_BASE"] || "/";

    // TanStack Start's client entry uses hydrateRoot(document) and reads
    // window.$_TSR, so provide a no-op contract and a document shell that
    // matches the app's RootShell (no #root div; the app renders into <body>).
    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>WealthFlow Insights</title>
    <base href="${base}" />
    <script>
      (function(){
        window.$_TSR = {
          h: function(){ this.hydrated = true; },
          e: function(){ this.streamEnded = true; },
          c: function(){},
          p: function(fn){ this.initialized ? fn() : this.buffer.push(fn); },
          buffer: [],
          router: { manifest: { routes: {} }, matches: [] }
        };
      })();
    </script>
    <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>💸</text></svg>" />
    ${cssFile ? `<link rel="stylesheet" href="./assets/${cssFile}" />` : ""}
  </head>
  <body>
    <script type="module" src="./assets/${jsFile}"></script>
  </body>
</html>`;

    fs.writeFileSync(path.join(clientDir, "index.html"), html, "utf8");
    fs.writeFileSync(path.join(clientDir, "404.html"), html, "utf8");
    fs.writeFileSync(path.join(clientDir, ".nojekyll"), "", "utf8");
    console.log(`[static-shell] wrote index.html into ${clientDir} (base="${base}", js=${jsFile}, css=${cssFile || "none"})`);
    return true;
  };

  return {
    name: "vibe-static-shell",
    closeBundle() {
      try {
        writeShell(path.resolve("dist/client"));
        writeShell(path.resolve(".output/public"));
      } catch (err) {
        console.error("[static-shell] failed:", err);
      }
    },
  };
}

export default defineConfig({
  vite: {
    base: process.env["VITE_BASE"] || "/",
    plugins: [staticShellPlugin()],
  },
});

import fs from "node:fs";
import path from "node:path";

// Fallback static-shell generator (the vite plugin in vite.config.ts now does
// this during `vite build`; this script remains as a safety net for hosts that
// run it explicitly, e.g. the Netlify build command). It only writes a shell
// when one is missing so it never clobbers the plugin's output.

function prepareDir(dir) {
  if (!fs.existsSync(dir)) {
    return false;
  }

  const indexPath = path.join(dir, "index.html");
  if (fs.existsSync(indexPath)) {
    console.log(`[prepare-static-site] ${indexPath} already exists — skipping`);
    // Still ensure 404.html + .nojekyll exist.
    if (!fs.existsSync(path.join(dir, "404.html")) && fs.existsSync(indexPath)) {
      fs.writeFileSync(path.join(dir, "404.html"), fs.readFileSync(indexPath, "utf8"), "utf8");
    }
    if (!fs.existsSync(path.join(dir, ".nojekyll"))) {
      fs.writeFileSync(path.join(dir, ".nojekyll"), "", "utf8");
    }
    return true;
  }

  const assetsDir = path.join(dir, "assets");
  if (!fs.existsSync(assetsDir)) {
    return false;
  }

  const files = fs.readdirSync(assetsDir);
  const jsFile = files.find((f) => f.startsWith("index-") && f.endsWith(".js"));
  const cssFile = files.find((f) => f.startsWith("styles-") && f.endsWith(".css"));

  if (!jsFile) {
    console.error("Could not find index-*.js in", assetsDir);
    return false;
  }

  const base = process.env.VITE_BASE || "/";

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

  fs.writeFileSync(indexPath, html, "utf8");
  fs.writeFileSync(path.join(dir, "404.html"), html, "utf8");
  fs.writeFileSync(path.join(dir, ".nojekyll"), "", "utf8");
  console.log(`[prepare-static-site] generated shell in ${dir} (base="${base}", js=${jsFile}, css=${cssFile || "none"})`);
  return true;
}

const targetDirs = [
  path.resolve("dist/client"),
  path.resolve("site"),
  path.resolve(".output/public"),
];

for (const d of targetDirs) {
  prepareDir(d);
}

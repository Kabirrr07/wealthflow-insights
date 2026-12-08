import fs from "node:fs";
import path from "node:path";

function prepareDir(dir) {
  if (!fs.existsSync(dir)) {
    return false;
  }

  const assetsDir = path.join(dir, "assets");
  if (!fs.existsSync(assetsDir)) {
    return false;
  }

  const files = fs.readdirSync(assetsDir);
  const jsFile = files.find((f) => f.startsWith("index-") && f.endsWith(".js"));
  const cssFile = files.find((f) => f.startsWith("styles-") && f.endsWith(".css"));

  if (!jsFile || !cssFile) {
    console.error("Could not find index-*.js or styles-*.css in", assetsDir, { jsFile, cssFile });
    return false;
  }

  console.log(`[prepare-static-site] Found in ${dir}: JS=${jsFile}, CSS=${cssFile}`);

  // TanStack Start client bundle uses hydrateRoot(document) and expects window.$_TSR to exist.
  // In pure static hosting environments like GitHub Pages, providing the $_TSR router contract
  // allows TanStack Start's client runtime to mount seamlessly without hydration failure.
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>WealthFlow Insights — IncomeTracker Pro</title>
    <meta name="description" content="Track your personal incomes, freelance gigs, investments, EMIs and debts with powerful interactive analytics and smart filters." />
    <base href="/wealthflow-insights/" />
    <script>
      (function() {
        var path = window.location.pathname;
        if (!path.startsWith("/wealthflow-insights")) {
          var baseEl = document.querySelector("base");
          if (baseEl) baseEl.setAttribute("href", "/");
        }
        window.$_TSR = {
          h: function() { this.hydrated = true; },
          e: function() { this.streamEnded = true; },
          c: function() {},
          p: function(fn) { this.initialized ? fn() : this.buffer.push(fn); },
          buffer: [],
          router: {
            manifest: { routes: {} },
            matches: []
          }
        };
      })();
    </script>
    <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>💸</text></svg>" />
    <link rel="stylesheet" href="./assets/${cssFile}" />
  </head>
  <body>
    <script type="module" src="./assets/${jsFile}"></script>
  </body>
</html>
`;

  const indexPath = path.join(dir, "index.html");
  fs.writeFileSync(indexPath, html, "utf8");
  console.log(`[prepare-static-site] Generated ${indexPath}`);

  const notFoundPath = path.join(dir, "404.html");
  fs.writeFileSync(notFoundPath, html, "utf8");
  console.log(`[prepare-static-site] Generated ${notFoundPath}`);

  const noJekyllPath = path.join(dir, ".nojekyll");
  fs.writeFileSync(noJekyllPath, "", "utf8");
  console.log(`[prepare-static-site] Generated ${noJekyllPath}`);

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

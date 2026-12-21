// Produce a single HTML file that runs directly from the file system, without a server.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const dist = "dist";
let html = readFileSync(join(dist, "index.html"), "utf8");
const asset = (path) => join(dist, path.replace(/^\//, ""));
html = html.replace(
  /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
  (_, path) => {
    const css = readFileSync(asset(path), "utf8").replace(
      /url\((?:["'])?\/images\/food-atlas\.jpg(?:["'])?\)/g,
      "url(data:image/jpeg;base64," +
        readFileSync(join(dist, "images", "food-atlas.jpg")).toString(
          "base64",
        ) +
        ")",
    );
    return "<style>" + css + "</style>";
  },
);
html = html.replace(
  /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,
  (_, path) =>
    '<script type="module">' +
    readFileSync(asset(path), "utf8").replace(/<\/script/gi, "<\\/script") +
    "</script>",
);
writeFileSync(join(dist, "local-preview.html"), html);
console.log("Offline preview: dist/local-preview.html");

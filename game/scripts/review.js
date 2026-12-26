// Package the production bundle for offline review, including the Three.js license.
import { readFileSync, writeFileSync } from "node:fs";

const read = (file) => readFileSync(file, "utf8");
const html = read("dist/index.html")
  .replace(
    /<link rel="icon"[^>]+>/,
    () => `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(read("favicon.svg"))}">`,
  )
  .replace(
    /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,
    (_, path) => "<style>" + read("dist/" + path) + "</style>",
  )
  .replace(
    /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module">' +
      read("dist/" + path).replaceAll("</script", "<\\/script") +
      "</script>",
  );
writeFileSync(
  "dist/in-the-cube.html",
  html + "\n<!--\n" + read("node_modules/three/LICENSE") + "\n-->",
);

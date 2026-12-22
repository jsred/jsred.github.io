import { cp, mkdir, readFile, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const files = ["index.html", "styles.css", "lang.js", "mascot.js", "favicon.svg", "apps", "art", "fonts", "juegos", "CNAME", ".nojekyll"];

const cname = (await readFile(join(root, "CNAME"), "utf8")).trim();
if (cname !== "jsred.dev") {
  console.error("CNAME must contain exactly jsred.dev");
  process.exit(1);
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const file of files) {
  await cp(join(root, file), join(dist, file), { recursive: true });
}

const built = (await readFile(join(dist, "CNAME"), "utf8")).trim();
if (built !== "jsred.dev") {
  console.error("Built CNAME is not jsred.dev");
  process.exit(1);
}

console.log("Built dist/");

import { copyFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const from = resolve(here, "../src/styles/blueprint.css");
const to = resolve(here, "../dist/blueprint.css");

await mkdir(dirname(to), { recursive: true });
await copyFile(from, to);

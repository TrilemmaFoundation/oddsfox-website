// Next appends an include entry for every non-default distDir it builds into, and points next-env.d.ts at it. Undo both so builds leave tracked files unchanged.
import { readFileSync, writeFileSync } from "node:fs";

const file = new URL("../tsconfig.json", import.meta.url);
const config = JSON.parse(readFileSync(file, "utf8"));
config.include = config.include.filter((entry) => !entry.startsWith(".next-"));
writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);

const env = new URL("../next-env.d.ts", import.meta.url);
writeFileSync(env, readFileSync(env, "utf8").replace(/\.\/\.next-[^/]+\//g, "./.next/"));

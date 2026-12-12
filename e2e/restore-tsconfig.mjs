// Next appends an include entry for every non-default distDir it builds into. Drop those so builds leave tsconfig.json unchanged.
import { readFileSync, writeFileSync } from "node:fs";

const file = new URL("../tsconfig.json", import.meta.url);
const config = JSON.parse(readFileSync(file, "utf8"));
config.include = config.include.filter((entry) => !entry.startsWith(".next-"));
writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);

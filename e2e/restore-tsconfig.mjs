// Next appends an include entry for every non-default distDir it builds into, and points next-env.d.ts at that
// distDir's types (or at ./.next/types for a default build). Undo both so builds leave tracked files unchanged:
// the committed next-env.d.ts is the dev-generated form, which is what `next dev` writes, so map every build
// form back to it. Idempotent on the committed form.
import { readFileSync, writeFileSync } from "node:fs";

const file = new URL("../tsconfig.json", import.meta.url);
const config = JSON.parse(readFileSync(file, "utf8"));
config.include = config.include.filter((entry) => !entry.startsWith(".next-"));
writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);

const env = new URL("../next-env.d.ts", import.meta.url);
writeFileSync(env, readFileSync(env, "utf8").replace(/\.\/\.next(?:-[^/]+)?\/types\//g, "./.next/dev/types/"));

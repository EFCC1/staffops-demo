// Runs automatically after `npm run build` (the "postbuild" script).
// The static export saves some prefetch files as  out/report/__next.report/__PAGE__.txt
// but the browser asks for                       out/report/__next.report.__PAGE__.txt
// This copies each file to the name the browser asks for, so there are no 404s in the console.
import { copyFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const OUT = "out";
let copied = 0;

function filesIn(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });
}

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (!statSync(path).isDirectory()) continue;
    if (name.startsWith("__next.")) {
      for (const file of filesIn(path)) {
        const flatName = `${name}.${relative(path, file).split(sep).join(".")}`;
        const target = join(dir, flatName);
        if (!existsSync(target)) {
          copyFileSync(file, target);
          copied++;
        }
      }
    } else {
      walk(path);
    }
  }
}

if (existsSync(OUT)) {
  walk(OUT);
  console.log(`fix-export: added ${copied} prefetch file${copied === 1 ? "" : "s"}`);
}

import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
if (Number(process.versions.node.split(".")[0]) < 24) {
  console.error("Use Node.js 24 or newer.");
  process.exit(1);
}
for (const [dir, entry] of [
  ["backend", "tsx"],
  ["frontend", "vite"],
]) {
  if (!existsSync(dir + "/node_modules/" + entry + "/package.json")) {
    console.log("Installing " + dir + " dependencies from the lockfile…");
    const result = spawnSync(
      process.execPath,
      [process.env.npm_execpath, "ci"],
      { cwd: dir, stdio: "inherit" },
    );
    if (result.status !== 0) process.exit(1);
  }
}
const children = [];
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children)
    if (child.exitCode === null) child.kill("SIGTERM");
}
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => stop(0));
function run(cwd, args) {
  const child = spawn(process.execPath, args, { cwd, stdio: "inherit" });
  children.push(child);
  child.on("error", () => stop(1));
  child.on("exit", (code) => stop(code ?? 1));
}
run("backend", ["--import", "tsx", "src/server.ts"]);
run("frontend", ["node_modules/vite/bin/vite.js"]);

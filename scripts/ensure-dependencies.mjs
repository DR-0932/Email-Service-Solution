import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const { dependencies } = JSON.parse(readFileSync("package.json", "utf8"));
if (Object.keys(dependencies).some(name => !existsSync(`node_modules/${name}/package.json`))) {
  console.log("Installing Relay dependencies from package-lock.json…");
  execFileSync(process.execPath, [process.env.npm_execpath, "ci", "--no-audit", "--no-fund"], { stdio: "inherit" });
}

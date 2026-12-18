import { readFileSync } from "node:fs";
import { processInbox } from "./lib/process";
const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run process -- <input.json>");
  process.exit(1);
}
console.log(
  JSON.stringify(processInbox(JSON.parse(readFileSync(file, "utf8"))), null, 2),
);

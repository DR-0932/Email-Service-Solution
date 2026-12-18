import { readFileSync } from "node:fs";
import { processInbox } from "./lib/process";
const file = process.argv[2] ?? "client-inbox.json";
console.log(
  JSON.stringify(processInbox(JSON.parse(readFileSync(file, "utf8"))), null, 2),
);

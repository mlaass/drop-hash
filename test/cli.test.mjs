// Runs the CLI on the synthetic examples and checks the output files.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = mkdtempSync(join(tmpdir(), "drop-hash-"));
execFileSync(process.execPath, ["bin/drop-match.mjs", "match", "--type", "Email", "--list", "examples/20261201_0000_Email_list.csv",
  "--records", "examples/customers.csv", "--col", "email", "--key-col", "customer_id", "--broker", "0000", "--date", "20261201", "--out", out]);
const matches = readFileSync(join(out, "matches.csv"), "utf8");
let fail = 0;
if (!matches.includes("A7kP2xQ9Lm4R") || !matches.includes("c1")) { console.log("FAIL email match missing"); fail++; }
const unmatched = readFileSync(join(out, "20261201_0000_Email_unmatched.csv"), "utf8");
if (!/x92LmQ8Zp3Rt,5/.test(unmatched)) { console.log("FAIL unmatched status 5 missing"); fail++; }
console.log(fail ? `${fail} CLI checks failed` : "CLI checks passed");
process.exit(fail ? 1 : 0);

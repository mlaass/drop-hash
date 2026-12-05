#!/usr/bin/env node
// drop-match — self-hosted DROP list matching. Your data and API key never leave your machine.
// Not affiliated with CalPrivacy. Not legal advice. MIT licence.
//
//   node bin/drop-match.mjs match --type Email --list 20261201_Email.csv --records customers.csv --col email \
//        --broker 4821 [--date 20261215] [--key-col customer_id] [--out ./out]
//   NDZ:     --type NDZ     --first-col first --last-col last --dob-col dob --zip-col zip
//   NameVIN: --type NameVIN --first-col first --last-col last --vin-col vin
//
// Writes to --out:
//   matches.csv              Id,Hash,<key-col>  -> feed into your deletion / exemption workflow
//   <date>_<broker>_<Type>_unmatched.csv  -> Id,Status with 5 (not found) for every unmatched work item; upload as is
//   <date>_<broker>_<Type>_matched_TEMPLATE.csv -> Id,Status with 3 pre-filled for matches; change to 2/4 where
//                            applicable, rename (drop _TEMPLATE) and upload only AFTER the deletion is done.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { hashSingle, hashNDZ, hashNameVIN, uploadFileName, DATA_TYPES } from "../src/drophash.js";

function parseCSV(text) {
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
    else f += c;
  }
  if (f !== "" || row.length) { row.push(f); rows.push(row); }
  const [hdr, ...body] = rows.filter((r) => r.length > 1 || r[0] !== "");
  return body.map((r) => Object.fromEntries(hdr.map((h, i) => [h.replace(/^﻿/u, "").trim(), r[i] ?? ""])));
}
const esc = (v) => (/[",\n]/u.test(v) ? `"${String(v).replace(/"/gu, '""')}"` : String(v));

const args = Object.fromEntries(process.argv.slice(3).reduce((a, x, i, arr) => (x.startsWith("--") ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const cmd = process.argv[2];
if (cmd !== "match" || !DATA_TYPES.includes(args.type) || !args.list || !args.records || !args.broker) {
  console.error(readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 17).join("\n"));
  process.exit(2);
}
const date = args.date || new Date().toISOString().slice(0, 10).replace(/-/gu, "");
const out = args.out || "./out";
mkdirSync(out, { recursive: true });

const list = parseCSV(readFileSync(args.list, "utf8"));
const records = parseCSV(readFileSync(args.records, "utf8"));
const keyCol = args["key-col"];

const ourHashes = new Map(); // hash -> [keys]
let bad = 0;
for (const [i, r] of records.entries()) {
  try {
    let h;
    if (args.type === "NDZ") h = await hashNDZ(r[args["first-col"]], r[args["last-col"]], r[args["dob-col"]], r[args["zip-col"]]);
    else if (args.type === "NameVIN") h = await hashNameVIN(r[args["first-col"]], r[args["last-col"]], r[args["vin-col"]]);
    else {
      const v = r[args.col];
      if (!v) { bad++; continue; }
      h = await hashSingle(args.type.toLowerCase(), v);
    }
    const k = keyCol ? r[keyCol] : `row${i + 2}`;
    ourHashes.set(h.hash, [...(ourHashes.get(h.hash) || []), k]);
  } catch (e) { bad++; }
}

const matched = [], unmatched = [];
for (const item of list) (ourHashes.has(item.Hash) ? matched : unmatched).push(item);

writeFileSync(join(out, "matches.csv"), ["Id,Hash," + (keyCol || "row"), ...matched.map((m) => [m.Id, m.Hash, ourHashes.get(m.Hash).join(";")].map(esc).join(","))].join("\n") + "\n");
writeFileSync(join(out, uploadFileName(date, args.broker, args.type, "unmatched")), ["Id,Status", ...unmatched.map((m) => `${m.Id},5`)].join("\n") + "\n");
writeFileSync(join(out, uploadFileName(date, args.broker, args.type, "matched").replace(".csv", "_TEMPLATE.csv")), ["Id,Status", ...matched.map((m) => `${m.Id},3`)].join("\n") + "\n");

console.log(JSON.stringify({ type: args.type, list_items: list.length, your_records: records.length, unusable_records: bad, matched: matched.length, unmatched: unmatched.length, out }, null, 1));

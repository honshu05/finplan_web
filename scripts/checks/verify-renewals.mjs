#!/usr/bin/env node
/** Certificates, keys, domains and other things that run out: kit/registers/renewals.json. Fails 14 days before. */
import { finish, readJson } from "./lib.mjs";

const day = 86400000;
const now = Date.now();
const problems = [];
const soon = [];
const list = readJson("kit/registers/renewals.json", { items: [] }).items;
for (const { what, date, how } of list) {
  if (!what || !how || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) { problems.push(`"${what}": needs what, date (YYYY-MM-DD) and how`); continue; }
  const left = Math.floor((Date.parse(date) - now) / day);
  if (left < 14) problems.push(`${what} ${left < 0 ? `ran out on ${date}` : `runs out in ${left} day(s)`}: ${how}`);
  else if (left < 45) soon.push(`${what} in ${left} days`);
}
finish("verify:renewals", problems, `${list.length} date(s) watched${soon.length ? `; coming up: ${soon.join(", ")}` : ""}`);

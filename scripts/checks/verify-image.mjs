#!/usr/bin/env node
/** The production image: fixed base, ordinary user, and no secrets, tests, seeds or operator scripts inside. */
import { config, finish, has, read } from "./lib.mjs";

const c = config.image;
const problems = [];
const lines = (t) => t.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
const ignore = has(".dockerignore") ? lines(read(".dockerignore")).map((l) => l.replace(/^\/|\/(\*\*)?$/g, "")) : [];
if (!ignore.length) problems.push(".dockerignore is missing or empty");
for (const must of c.mustIgnore) if (!ignore.includes(must)) problems.push(`.dockerignore must list ${must}`);
for (const back of ignore.filter((l) => l.startsWith("!"))) problems.push(`.dockerignore brings back ${back.slice(1)}`);
const docker = lines(read(c.dockerfile));
for (const f of docker.filter((l) => /^FROM /i.test(l))) {
  const image = f.split(/\s+/).find((w, i) => i > 0 && !w.startsWith("--"));
  if (image !== "scratch" && (!/[:@]/.test(image) || /:latest$/.test(image)) && !docker.some((l) => new RegExp(`^FROM .* AS ${image}$`, "i").test(l))) problems.push(`base image ${image} has no fixed version`);
}
const user = docker.filter((l) => /^USER /i.test(l)).pop();
if (!user || /^USER (root|0)\b/i.test(user)) problems.push("the image runs as root: add USER");
for (const l of docker.filter((l) => /^(COPY|ADD) /i.test(l))) {
  if (/\.env\b|\.pem\b|key\.json/.test(l)) problems.push(`secret copied into the image: ${l}`);
  if (/^ADD https?:/i.test(l)) problems.push(`downloaded at build without a check: ${l}`);
}
for (const l of docker.filter((l) => /^(ENV|ARG) /i.test(l))) if (/(SECRET|PASSWORD|TOKEN|DATABASE_URL|API_KEY)\s*[= ]\s*\S/i.test(l)) problems.push(`secret in ${l.split(/[= ]/).slice(0, 2).join(" ")}`);
finish("verify:image", problems, "fixed base, ordinary user, nothing private inside");

#!/usr/bin/env node
/** The build file holds every setting (a deploy replaces the whole list), no secret value, and its own account. */
import { config, finish, read } from "./lib.mjs";

const c = config.cloud;
const text = read(c.buildFile).split("\n").filter((l) => !/^\s*#/.test(l)).join("\n");
const problems = [];
const envs = [...text.matchAll(/--(?:set|update)-env-vars[= ]\s*["']?([^\n]*)/g)].map((m) => m[1]).join("|");
const secrets = [...text.matchAll(/--(?:set|update)-secrets[= ]\s*["']?([^\n]*)/g)].map((m) => m[1]).join(",");
for (const name of c.requiredEnv ?? []) if (!new RegExp(`\\b${name}=`).test(envs)) problems.push(`${name} is not set in ${c.buildFile}: the next deploy removes it`);
for (const name of c.requiredSecrets ?? []) if (!new RegExp(`\\b${name}=`).test(secrets)) problems.push(`secret ${name} is not mounted in ${c.buildFile}`);
for (const m of envs.matchAll(/\b(\w*(?:SECRET|PASSWORD|TOKEN|DATABASE_URL|PRIVATE)\w*)=/g)) if (!/^(TENANT_|.*_(MINUTES|REQUIRED|ENABLED|LIMIT))/.test(m[1])) problems.push(`${m[1]} is a plain setting: use the secret manager`);
if (/run\s*\n?[\s\S]*deploy/.test(text) && !/--service-account/.test(text)) problems.push("no --service-account: the service would use the powerful default account");
if (/ORIGINS=[^|\n]*\*/.test(envs)) problems.push("allowed origins contain *");
if (/DEBUG=true/i.test(envs)) problems.push("DEBUG is on");
finish("verify:cloud-config", problems, "settings, secrets and account are in the build file");

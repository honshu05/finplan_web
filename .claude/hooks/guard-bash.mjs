#!/usr/bin/env node
/**
 * Claude Code asks this before each shell command (PreToolUse). Exit 2 stops the command and shows the reason.
 * It is a seat belt against known accidents, not a security wall.
 */
let input = "";
for await (const chunk of process.stdin) input += chunk;
let command = "";
try { command = JSON.parse(input).tool_input?.command ?? ""; } catch { process.exit(0); }

const G = String.raw`^git(?:\s+-C\s+\S+)?\s+`;
const RULES = [
  [/^(?:sudo\s+)?(?:pkill|killall)\b/, "Stops other sessions' programs. Use scripts/kit/proc.sh stop <name>, or kill <saved process number>."],
  [new RegExp(G + String.raw`stash(?!\s+(?:list|show)\b)`), "Hides every session's unsaved work. Commit named files on your own branch instead."],
  [new RegExp(G + String.raw`reset\s.*--(?:hard|merge)\b`), "Throws away unsaved work."],
  [new RegExp(G + String.raw`clean\s+-\w*f`), "Deletes files git does not know, maybe someone else's."],
  [new RegExp(G + String.raw`(?:checkout\s+(?:--\s+)?|restore\s+(?:--worktree\s+)?)\.(?:\s|$)`), "Throws away unsaved work. Name the one file you changed."],
  [new RegExp(G + String.raw`add\s+(?:-A|--all|-u|\.)(?:\s|$)`), "Sweeps up other people's files. Name the files."],
  [new RegExp(G + String.raw`commit\s(?:.*\s)?(?:-a[a-z]*|--all)(?:\s|$)`), "Commits every changed file. Name the files."],
  [new RegExp(G + String.raw`(?:commit|push)\b.*--no-verify`), "Skips the checks."],
  [new RegExp(G + String.raw`push\b.*(?:--force(?!-with-lease)|\s-f\b)`), "Overwrites the shared branch."],
  [/^sed\s+(?:-\w+\s+)*-i/, "Differs between macOS and Linux and can change line endings. Use the editor tool."],
];
// Look at each command in a chain, not at words inside quotes or here-documents.
const plain = command
  .replace(/<<-?\s*(['"]?)(\w+)\1[\s\S]*?\n\s*\2(?=\n|$)/g, " ")
  .replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, (q) => (/\s/.test(q) ? '""' : q.slice(1, -1)));
for (const part of plain.split(/&&|\|\||[;|\n&]|\$\(|\(/)) {
  const cmd = part.trim().replace(/^(?:\w+=\S*\s+)+/, "");
  for (const [re, why] of RULES) if (re.test(cmd)) {
    console.error(`Stopped: ${cmd.slice(0, 80)}\n${why}\nIf the owner really wants it, they run it themselves.`);
    process.exit(2);
  }
}

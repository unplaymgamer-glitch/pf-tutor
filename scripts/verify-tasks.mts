// Runs every auto-graded task with g++: the model answer must pass all its tests and rules, the empty starter must fail.
// Usage: CC111_GXX=... npx tsx scripts/verify-tasks.mts
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { TASKS } from "../lib/grading/tasks";
import { brokenRules, buildSource, outputMatches, type CodeTaskDef } from "../lib/grading/grade";

const answers: Record<string, string> = {};
for (const d of readdirSync("content")) for (const f of readdirSync(join("content", d))) {
  const topic = JSON.parse(readFileSync(join("content", d, f), "utf8"));
  for (const q of [...topic.practice, ...topic.quiz]) if (q.type === "write") answers[`w${topic.week}/${topic.slug}#${q.id}`] = q.answer;
}

/** Returns "" when every test passes, else the first failure. */
function grade(task: CodeTaskDef, code: string): string {
  const dir = mkdtempSync(join(process.env.CC111_TMP ?? (process.platform === "win32" ? "C:\\" : tmpdir()), "cc111-"));
  try {
    const exe = process.platform === "win32" ? "a.exe" : "a.out";
    writeFileSync(join(dir, "main.cpp"), buildSource(task, code).source);
    const c = spawnSync(process.env.CC111_GXX ?? "g++", ["-std=c++17", "-Wall", "main.cpp", "-o", exe], { encoding: "utf8", timeout: 60000, cwd: dir, env: { ...process.env, TMP: dir, TEMP: dir, TMPDIR: dir } });
    if (c.status !== 0) return "compile error:\n" + c.stderr.slice(0, 800);
    for (const test of task.tests) {
      const r = spawnSync(join(dir, exe), [], { input: test.stdin ?? "", encoding: "utf8", timeout: 5000, maxBuffer: 1 << 20, cwd: dir });
      if (r.error || r.status !== 0) return `runtime error on ${JSON.stringify(test.stdin)}`;
      if (!outputMatches(r.stdout, test.out, task.exact)) return `input ${JSON.stringify(test.stdin)}: expected ${JSON.stringify(test.out)}, got ${JSON.stringify(r.stdout)}`;
    }
    return "";
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

let failures = 0, tests = 0;
for (const [key, task] of Object.entries(TASKS)) {
  const solution = task.solution ?? answers[key];
  if (!solution) { console.error(`FAIL ${key}: no such write question`); failures++; continue; }
  tests += task.tests.length;
  const broken = brokenRules(task, solution);
  const result = broken.length ? `rules: ${broken.join(" ")}` : grade(task, solution);
  if (result) { console.error(`FAIL ${key}: ${result}`); failures++; continue; }
  if (!brokenRules(task, task.starter).length && !grade(task, task.starter)) { console.error(`FAIL ${key}: the empty starter passes`); failures++; }
}
console.log(`${Object.keys(TASKS).length} graded tasks (${tests} test cases) checked, ${failures} failure(s).`);
process.exit(failures ? 1 : 0);

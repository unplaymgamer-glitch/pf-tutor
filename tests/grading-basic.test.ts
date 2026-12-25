// @vitest-environment node
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import JSCPP from "JSCPP";
import { describe, expect, it } from "vitest";
import { TASKS } from "@/lib/grading/tasks";
import { buildSource, outputMatches } from "@/lib/grading/grade";
import { unsupportedInBasicMode } from "@/lib/runner/features";

const answers: Record<string, string> = {};
for (const d of readdirSync("content")) for (const f of readdirSync(join("content", d))) {
  const t = JSON.parse(readFileSync(join("content", d, f), "utf8"));
  for (const q of [...t.practice, ...t.quiz]) if (q.type === "write") answers[`w${t.week}/${t.slug}#${q.id}`] = q.answer;
}

// A correct program must not be marked wrong just because the small interpreter was used.
describe("graded tasks in Basic mode", () => {
  it("the model answer passes wherever Basic mode is allowed", () => {
    const failed: string[] = [];
    for (const [key, task] of Object.entries(TASKS)) {
      const { source } = buildSource(task, task.solution ?? answers[key]);
      if (task.full || unsupportedInBasicMode(source).length) continue;
      for (const test of task.tests) {
        let out = "";
        try { JSCPP.run(source, test.stdin ?? "", { maxTimeout: 5000, stdio: { write: (s: string) => { out += s; } } }); }
        catch (e) { failed.push(`${key}: ${String((e as Error).message ?? e).slice(0, 120)}`); break; }
        if (!outputMatches(out, test.out, task.exact)) { failed.push(`${key}: ${JSON.stringify(out)} != ${JSON.stringify(test.out)}`); break; }
      }
    }
    expect(failed).toEqual([]);
  }, 120_000);
});

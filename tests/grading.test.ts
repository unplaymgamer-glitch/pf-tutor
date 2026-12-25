import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TASKS } from "@/lib/grading/tasks";
import { UNGRADED } from "@/lib/grading/ungraded";
import { brokenRules, buildSource, outputMatches } from "@/lib/grading/grade";

const writeKeys = readdirSync("content").flatMap((d) => readdirSync(join("content", d)).flatMap((f) => {
  const t = JSON.parse(readFileSync(join("content", d, f), "utf8"));
  return [...t.practice, ...t.quiz].filter((q) => q.type === "write").map((q) => `w${t.week}/${t.slug}#${q.id}`);
}));

describe("auto-graded code questions", () => {
  it("every write question is either graded or deliberately not", () => {
    expect([...Object.keys(TASKS), ...UNGRADED].sort()).toEqual([...writeKeys].sort());
  });
  it("ignores spacing, prompts and labels but not wrong numbers", () => {
    expect(outputMatches("Enter n: 15  \n", "15")).toBe(true);
    expect(outputMatches("Sum = 15", "15")).toBe(true);
    expect(outputMatches("115", "15")).toBe(false);
    expect(outputMatches("15\nextra", "15")).toBe(false);
    expect(outputMatches("Enter a number: ", "")).toBe(true);
    expect(outputMatches("Positive", "")).toBe(false);
  });
  it("keeps spaces that matter in patterns", () => {
    expect(outputMatches("***\n* *\n***\n", "***\n* *\n***", true)).toBe(true);
    expect(outputMatches("***\n**\n***", "***\n* *\n***", true)).toBe(false);
  });
  it("checks required keywords outside comments and strings", () => {
    const task = TASKS["w3/goto-statement#p6"];
    expect(brokenRules(task, 'cout << "goto"; // goto\n')).toHaveLength(1);
    expect(brokenRules(task, "for(;;){} goto x;")).toHaveLength(1);
  });
  it("reports compiler lines relative to the student's editor", () => {
    const { source, offset } = buildSource(TASKS["w5/series-and-sequences#p6"], "STUDENT");
    expect(source.split("\n").indexOf("STUDENT") + 1 - offset).toBe(1);
  });
});

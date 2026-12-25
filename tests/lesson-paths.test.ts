import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LESSON_PATHS, isLessonLink, isOutOfScope } from "@/lib/lesson-paths";

describe("lesson paths used to validate chat links", () => {
  it("match the lesson files exactly", () => {
    const real = readdirSync("content").flatMap((d) => readdirSync(join("content", d)).filter((f) => f.endsWith(".json")).map((f) => { const t = JSON.parse(readFileSync(join("content", d, f), "utf8")); return `/week-${t.week}/${t.slug}`; }));
    expect([...LESSON_PATHS].sort()).toEqual(real.sort());
  });
  it("accepts real lessons and week hubs, rejects invented names", () => {
    expect(isLessonLink("/week-5/nested-loops")).toBe(true);
    expect(isLessonLink("/week-12")).toBe(true);
    expect(isLessonLink("/week-12/structures-introduction")).toBe(false);
    expect(isLessonLink("/week-17")).toBe(false);
  });
  it("spots out-of-course answers, so no unrelated lesson buttons are shown", () => {
    expect(isOutOfScope("This is beyond CC111. A tree is...")).toBe(true);
    expect(isOutOfScope("**This is beyond CC111.** ...")).toBe(true);
    expect(isOutOfScope("A nested loop is a loop inside a loop.")).toBe(false);
  });
});

// Auto-grading for "Write the code" questions: build the program, compare its output, check any required keyword.
// Pure functions, shared by the browser grader and scripts/verify-tasks.mts.

export type TaskTest = { stdin?: string; out: string };
export type CodeTaskDef = {
  note: string;                 // what exactly to write and print (the checker compares output, so the format matters)
  starter: string;              // what the editor shows first
  template?: string;            // full program around the student's code; "//@@" marks where it goes
  solution?: string;            // only when the lesson's model answer does not fit the template
  exact?: boolean;              // spaces matter (patterns)
  full?: boolean;               // Basic mode (the small interpreter) gets this one wrong, so it needs the real compiler
  need?: { re: RegExp; say: string }[];
  forbid?: { re: RegExp; say: string }[];
  tests: TaskTest[];
};

export const MARK = "//@@";

export function buildSource(task: CodeTaskDef, code: string): { source: string; offset: number } {
  if (!task.template) return { source: code, offset: 0 };
  const [before, after] = task.template.split(MARK);
  return { source: before + code + after, offset: before.split("\n").length - 1 }; // offset: compiler line - offset = editor line
}

const bare = (code: string) => code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, " ").replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])+'/g, '""');

/** Rules the output cannot show (use goto, no loops ...). Returns the messages for the broken ones. */
export function brokenRules(task: CodeTaskDef, code: string): string[] {
  const c = bare(code);
  return [...(task.need ?? []).filter((r) => !r.re.test(c)), ...(task.forbid ?? []).filter((r) => r.re.test(c))].map((r) => r.say);
}

const lines = (s: string, exact: boolean) => {
  const l = s.replace(/\r/g, "").split("\n").map((x) => (exact ? x.replace(/\s+$/, "") : x.trim().replace(/\s+/g, " ")));
  while (l.length && !l[l.length - 1]) l.pop();
  return l;
};
// Text before the answer on the same line is fine when it is clearly a prompt or label ("Enter n: ", "Sum = ").
const PROMPT = /[:?=]\s*$/;

export function outputMatches(actual: string, expected: string, exact = false): boolean {
  const a = lines(actual, exact), e = lines(expected, exact);
  if (!e.length) return !a.length || (a.length === 1 && /[:?]\s*$/.test(a[0]));
  if (a.length !== e.length) return false;
  return e.every((want, i) => a[i] === want || (!exact && a[i].endsWith(want) && PROMPT.test(a[i].slice(0, a[i].length - want.length))));
}

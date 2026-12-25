"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { BasicRunner, fullSupported, isCached, Outcome, sharedFullRunner, totalDownloadMB } from "@/lib/runner/client";
import { explainCompilerOutput } from "@/lib/runner/explain";
import { unsupportedInBasicMode } from "@/lib/runner/features";
import { TASKS } from "@/lib/grading/tasks";
import { brokenRules, buildSource, outputMatches } from "@/lib/grading/grade";
import { useSiteState } from "../SiteState";
import { Txt, useT } from "../I18n";
import type { EditorHandle } from "../playground/CodeEditor";

const CodeEditor = dynamic(() => import("../playground/CodeEditor"), { ssr: false, loading: () => <div className="box" style={{ minHeight: "14rem" }}>…</div> });

type Row = { input: string; expected: string; actual: string; ok: boolean; stopped: boolean };
type Report = { rows: Row[]; rules: string[]; compile: { line?: number; title: string; help: string }[]; mode: "full" | "basic" };

const draftKey = (k: string) => `cc111.code.${k}`;
const readDraft = (k: string) => { try { return localStorage.getItem(draftKey(k)); } catch { return null; } };
const saveDraft = (k: string, v: string) => { try { localStorage.setItem(draftKey(k), v); } catch { /* private mode: nothing to keep */ } };

/** An editor that runs the student's code against the question's tests and shows expected and real output side by side. */
export default function CodeTask({ taskKey, onPass }: { taskKey: string; onPass: () => void }) {
  const task = TASKS[taskKey];
  const { t, lang } = useT();
  const site = useSiteState();
  const [code, setCode] = useState(() => readDraft(taskKey) ?? task?.starter ?? "");
  const editor = useRef<EditorHandle | null>(null);
  const basic = useRef(new BasicRunner());
  const [busy, setBusy] = useState(0); // number of the test being checked, 0 = idle
  const [report, setReport] = useState<Report | null>(null);
  const [full, setFull] = useState<"off" | "loading" | "ready" | "error">("off");
  const [pct, setPct] = useState(0);
  const [mb, setMb] = useState(60);
  const [needFull, setNeedFull] = useState(false);

  async function enableFull() {
    setFull("loading"); setNeedFull(false);
    sharedFullRunner.onProgress = (_, p) => { if (p !== null) setPct(p); };
    try { await sharedFullRunner.enable(); setFull("ready"); }
    catch { setFull("error"); }
  }

  useEffect(() => {
    let off = false;
    void totalDownloadMB().then((n) => !off && setMb(n)).catch(() => {});
    // Already stored on this device: start it without any download.
    void isCached().then((c) => { if (c && !off) void enableFull(); });
    return () => { off = true; };
  }, []);

  if (!task) return null;
  if (site?.features.runner === false) return <p className="box box-warning" role="status">Running code is switched off by your instructor right now.</p>;

  async function check() {
    const { source, offset } = buildSource(task, code);
    const useFull = full === "ready";
    if (!useFull && (task.full || unsupportedInBasicMode(source).length)) { setNeedFull(true); return; }
    setNeedFull(false); setReport(null);
    const rows: Row[] = [];
    const mode = useFull ? "full" : "basic";
    let compile: Report["compile"] = [];
    for (let i = 0; i < task.tests.length; i++) {
      setBusy(i + 1);
      const test = task.tests[i];
      let actual = "";
      const sink = (fd: number, text: string) => { if (fd !== 2 && actual.length < 4000) actual += text; };
      let o: Outcome;
      try { o = useFull ? await sharedFullRunner.run(source, test.stdin ?? "", { onOut: sink }) : await basic.current.run(source, test.stdin ?? "", { onOut: sink }); }
      catch (e) { o = { kind: "basic-error", message: (e as Error).message, ms: 0 }; }
      if (o.kind === "compile-error" || o.kind === "basic-error") {
        const found = o.kind === "compile-error" ? explainCompilerOutput(o.diagnostics, lang).filter((e) => e.severity === "error") : [];
        compile = found.length ? found.slice(0, 3).map((e) => ({ line: e.line ? Math.max(1, e.line - offset) : undefined, title: e.title, help: e.help }))
          : [{ title: t("cg.compile"), help: o.kind === "compile-error" ? o.diagnostics.slice(0, 300) : o.message.slice(0, 300) }];
        break;
      }
      const stopped = o.kind !== "ok";
      rows.push({ input: test.stdin ?? "", expected: test.out, actual, stopped, ok: !stopped && outputMatches(actual, test.out, task.exact) });
      if (o.kind === "timeout") { if (useFull) void enableFull(); break; } // an endless loop would time out on every test
    }
    setBusy(0);
    const rules = brokenRules(task, code);
    setReport({ rows, rules, compile, mode });
    if (!compile.length && !rules.length && rows.length === task.tests.length && rows.every((r) => r.ok)) onPass();
  }

  function reset() { setCode(task.starter); saveDraft(taskKey, task.starter); editor.current?.setValue(task.starter); setReport(null); setNeedFull(false); }

  const passed = report?.rows.filter((r) => r.ok).length ?? 0;
  const allOk = !!report && !report.compile.length && !report.rules.length && passed === task.tests.length;
  const show = (s: string) => <pre tabIndex={0} className="code" dir="ltr">{s === "" ? t("cg.nothing") : s}</pre>;

  return (
    <div className="grid min-w-0 gap-2">
      <p className="box box-definition">{task.note}</p>
      <CodeEditor initial={code} onChange={(v) => { setCode(v); saveDraft(taskKey, v); }} handleRef={editor} label="Your C++ code" />
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn btn-primary" onClick={() => void check()} disabled={busy > 0 || full === "loading"}><Txt>{busy ? t("cg.checking", { a: busy, b: task.tests.length }) : t("cg.check")}</Txt></button>
        <button className="btn" onClick={reset} disabled={busy > 0}><Txt>{t("cg.reset")}</Txt></button>
      </div>
      {full === "loading" && <p role="status" className="text-sm text-muted"><Txt>{t("cg.loading", { pct })}</Txt></p>}
      {full === "error" && <p role="alert" className="text-sm text-error"><Txt>{t("cg.loadFail")}</Txt></p>}
      {needFull && full !== "ready" && full !== "loading" && (
        <div className="box box-mistake grid gap-2" role="alert">
          <p><Txt>{t("cg.needFull")}</Txt></p>
          {fullSupported() && <button className="btn btn-primary w-fit" onClick={() => void enableFull()}><Txt>{t("cg.enable", { mb })}</Txt></button>}
        </div>
      )}
      {report && (
        <div className="grid gap-2" aria-live="polite">
          {report.compile.map((e, i) => (
            <div key={i} className="box box-error" role="alert">
              <strong>✗ {e.title}</strong>
              {e.line && <button className="btn ms-2 !min-h-11" onClick={() => editor.current?.goToLine(e.line!)}><Txt>{t("cg.line", { a: e.line })}</Txt></button>}
              <p>{e.help}</p>
            </div>
          ))}
          {!report.compile.length && <p role="status" className={`font-semibold ${allOk ? "text-success" : "text-error"}`}><Txt>{passed === task.tests.length ? t("cg.passed", { b: task.tests.length }) : t("cg.failed", { a: passed, b: task.tests.length })}</Txt></p>}
          {report.rules.length > 0 && (
            <div className="box box-mistake" role="alert"><p><Txt>{t("cg.rules")}</Txt></p><ul className="list-disc ps-6">{report.rules.map((r) => <li key={r}>{r}</li>)}</ul></div>
          )}
          {report.rows.map((r, i) => (
            <details key={i} className="box" open={!r.ok}>
              <summary className="cursor-pointer"><span className={r.ok ? "text-success" : "text-error"}>{r.ok ? "✓" : "✗"}</span> <Txt>{t("cg.test", { a: i + 1 })}</Txt></summary>
              {r.stopped && <p className="text-error"><Txt>{t("cg.stopped")}</Txt></p>}
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {r.input && <div className="sm:col-span-2"><p className="text-sm text-muted"><Txt>{t("cg.input")}</Txt></p>{show(r.input)}</div>}
                <div className="min-w-0"><p className="text-sm text-muted"><Txt>{t("cg.expected")}</Txt></p>{show(r.expected)}</div>
                <div className="min-w-0"><p className="text-sm text-muted"><Txt>{t("cg.yours")}</Txt></p>{show(r.actual)}</div>
              </div>
            </details>
          ))}
          {report.mode === "basic" && !allOk && (
            <div className="grid gap-2 text-sm text-muted"><p><Txt>{t("cg.basic")}</Txt></p>{fullSupported() && full !== "loading" && <button className="btn w-fit" onClick={() => void enableFull()}><Txt>{t("cg.useFull", { mb })}</Txt></button>}</div>
          )}
        </div>
      )}
    </div>
  );
}

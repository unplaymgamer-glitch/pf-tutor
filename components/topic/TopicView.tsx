"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Topic } from "@/lib/content-schema";
import { CHAPTERS, WEEK_HUES, WEEK_ICONS } from "@/lib/course";
import { lessonMeta, mistakesAtAGlance } from "@/lib/lesson-meta";
import { useProgress } from "../useProgress";
import { useTutor } from "../tutor/TutorProvider";
import { Txt, useT } from "../I18n";
import { CodeBlock } from "./CodeBlock";
import { Flowchart } from "./Flowchart";
import { PredictCard } from "./PredictCard";
import { MiniQuiz, PracticeList } from "./Quiz";
import { ReadingProgress } from "./ReadingProgress";
import { ShowMore } from "./ShowMore";
import { useActiveSection } from "./useActiveSection";
import { VisualRenderer } from "../visuals/VisualRenderer";
import { StepTracer } from "../visuals/StepTracer";
import { SafeBoundary } from "../SafeBoundary";
import { trackView } from "../track";

type View = "visualize" | "code" | "algorithm" | "all";
const VIEWS: { id: View; label: string }[] = [
  { id: "visualize", label: "l.vViz" },
  { id: "code", label: "l.vCode" },
  { id: "algorithm", label: "l.vAlgo" },
  { id: "all", label: "l.vAll" },
];

function Section({ id, title, children, tone, closed }: { id: string; title: string; children: React.ReactNode; tone?: string; closed?: boolean }) {
  return (
    <section id={id} className="scroll-mt-48">
      <details open={!closed} className={`box ${tone ?? ""}`}>
        <summary className="cursor-pointer min-h-11 flex items-center"><h2 className="text-lg font-semibold"><Txt>{title}</Txt></h2></summary>
        <div className="mt-2 grid gap-3">{children}</div>
      </details>
    </section>
  );
}

/** A link to a closed section (contents list, quiz feedback, shared URL) opens it. */
function useOpenLinkedSection() {
  useEffect(() => {
    const open = (hash: string) => { const d = hash.length > 1 ? document.getElementById(hash.slice(1))?.querySelector(":scope > details") : null; if (d) (d as HTMLDetailsElement).open = true; };
    const onClick = (e: MouseEvent) => open((e.target as Element).closest?.('a[href^="#"]')?.getAttribute("href") ?? "");
    const onHash = () => open(location.hash);
    onHash();
    document.addEventListener("click", onClick);
    window.addEventListener("hashchange", onHash);
    return () => { document.removeEventListener("click", onClick); window.removeEventListener("hashchange", onHash); };
  }, []);
}

export type RelatedLesson = { title: string; href: string };

export function TopicView({ topic, weekTopics, nextHref, related = [] }: { topic: Topic; weekTopics?: Record<number, string[]>; nextHref?: string; related?: RelatedLesson[] }) {
  const key = `w${topic.week}/${topic.slug}`;
  const { progress, update, dispatch } = useProgress();
  const tutor = useTutor();
  const { t } = useT();
  // Remembered choice (device only). Server render uses the topic default; the saved choice applies after hydration.
  const view: View = progress.view ?? topic.defaultView;
  useEffect(() => { dispatch({ type: "visit", key, week: topic.week, slug: topic.slug, title: topic.title }); }, [key, topic.week, topic.slug, topic.title, dispatch]);
  useEffect(() => { trackView(topic.week, topic.slug); }, [topic.week, topic.slug]);

  useOpenLinkedSection();
  // One worked example is on screen at a time, so each one appears once on the page.
  const [example, setExample] = useState(0);
  const work = topic.worked[Math.min(example, topic.worked.length - 1)];
  const pick = (v: View) => update((p) => ({ ...p, view: v }));
  const samples = topic.worked.map((w) => w.sample);
  const meta = lessonMeta(topic);
  const chapter = CHAPTERS.find((c) => c.week === topic.week);
  const hue = WEEK_HUES[topic.week - 1], icon = WEEK_ICONS[topic.week - 1];
  // Predict-the-output uses a real, runnable (non-graphics) example, preferring the middle level.
  const predict = [samples[1], samples[0], samples[2]].find((s) => s && !s.graphics && s.expectedOutput.trim() && s.code.split("\n").length <= 28);
  const answered = (qs: Topic["practice"]) => qs.filter((q) => progress.topics[key]?.answered?.[q.id]).length;

  const sections: [string, string][] = [
    ["top", t("l.overview")], ["learn", t("l.seeIt")], ["warmup", t("l.warmup")], ...(predict ? [["predict", t("l.predict")] as [string, string]] : []), ["definition", t("l.definition")], ["syntax", t("l.syntax")],
    ...(topic.variations.length ? [["variations", t("l.table")] as [string, string]] : []), ...(topic.mistakes.length ? [["mistakes", t("l.mistakes")] as [string, string]] : []),
    ...(topic.examTips.length ? [["exam", t("l.examTips")] as [string, string]] : []), ["roman", t("l.roman")], ["practice", t("l.practice")], ["quiz", t("l.quiz")],
  ];
  const active = useActiveSection(sections.map(([id]) => id));

  const levelName = (level: Topic["worked"][number]["level"]) => t(level === "basic" ? "l.basic" : level === "intermediate" ? "l.intermediate" : "l.examStyle");
  const picker = work && (
    <div className="grid gap-2">
      {topic.worked.length > 1 && (
        <div role="group" aria-label={t("l.sExamples")} className="flex flex-wrap gap-2">
          {topic.worked.map((w, i) => <button key={w.sample.id} aria-pressed={w === work} className={`btn ${w === work ? "btn-primary" : ""}`} onClick={() => setExample(i)}><Txt>{levelName(w.level)}</Txt></button>)}
        </div>
      )}
      <p className="font-semibold">{work.problem}</p>
    </div>
  );
  const output = work && <div><div className="text-sm text-muted">Verified output (checked by compiling and running this exact code)</div>
    <pre tabIndex={0} role="group" aria-label={t("l.outputLabel")} className="code" dir="ltr">{work.sample.expectedOutput || " "}</pre></div>;
  const codeBody = work && (
    <div key={work.sample.id} className="grid gap-2">
      <h3 className="font-semibold">{work.sample.title}</h3>
      <CodeBlock code={work.sample.code} label={work.sample.title} tryIt={work.sample.graphics ? undefined : { stdin: work.sample.stdin }} />
      {output}
      {work.sample.stdin && <p className="text-sm text-muted">Program input used: <code dir="ltr">{work.sample.stdin.trim().replace(/\n/g, " ⏎ ")}</code></p>}
      {work.sample.explanation.length > 0 && (
        <details>
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-primary"><Txt>{t("l.lineByLine")}</Txt></summary>
          <ol className="grid gap-1 ps-5">{work.sample.explanation.map((e, k) => <li key={k}><strong>Line {e.line}:</strong> {e.text}</li>)}</ol>
        </details>
      )}
    </div>
  );
  const algoBody = work && (
    <div key={work.sample.id} className="grid gap-2">
      <ol className="list-decimal ps-6">{work.pseudocode.map((s, k) => <li key={k}><code dir="ltr">{s}</code></li>)}</ol>
      {work.flowchartMermaid && <Flowchart chart={work.flowchartMermaid} description={work.pseudocode.join(", then ")} />}
    </div>
  );
  const concepts = topic.visuals.filter((v) => v.kind !== "trace");
  const trace = work?.sample.trace && (
    <div key={work.sample.id}><h3 className="mb-2 font-semibold">Step through: {work.sample.title}</h3><SafeBoundary what="animation"><StepTracer sample={work.sample} /></SafeBoundary></div>
  );
  const vizBody = (
    <>
      {concepts.map((v, i) => <VisualRenderer key={i} visual={v} samples={samples} />)}
    </>
  );
  const glance = mistakesAtAGlance(topic);
  const relatedBox = related.length > 0 && (
    <div className="grid gap-1"><h2 className="text-sm font-semibold text-muted"><Txt>{t("l.related")}</Txt></h2>
      <ul className="grid gap-1">{related.map((r) => <li key={r.href}><Link className="inline-flex min-h-11 items-center text-sm" href={r.href}>{r.title}</Link></li>)}</ul></div>
  );

  return (
    <div className="wk grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]" style={{ ["--wk-h" as string]: hue }}>
      <ReadingProgress />
      <article className="grid min-w-0 gap-5">
        {/* Hero strip */}
        <header id="top" className="card relative grid gap-3 overflow-hidden scroll-mt-48" style={{ borderTop: "3px solid var(--wk)" }}>
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full blur-3xl" style={{ background: "var(--wk-glow)", opacity: 0.35 }} />
          <div className="relative flex flex-wrap items-center gap-2">
            <span aria-hidden className="text-2xl">{icon}</span>
            <span className="pill font-semibold" style={{ color: "var(--wk)" }}>Week {topic.week}{chapter ? ` · ${chapter.title}` : ""}</span>
            <span className="pill text-xs sm:hidden">⏱ {meta.minutes} min · {meta.level}</span>
          </div>
          <h1 className="relative text-2xl font-bold leading-tight sm:text-4xl">{topic.title}</h1>
          <div className="relative grid gap-1">
            <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--wk)" }}><Txt>{t("l.goalHead")}</Txt></h2>
            <p className="text-base sm:text-lg">{topic.goal}</p>
          </div>
          <ul className="relative hidden flex-wrap gap-2 text-sm sm:flex" aria-label={t("l.facts")}>
            <li className="pill"><Txt>{t("l.minutes", { n: meta.minutes })}</Txt></li>
            <li className="pill">🎚 {meta.level}</li>
            <li className="pill"><Txt>{t("l.workedN", { n: topic.worked.length })}</Txt></li>
            <li className="pill"><Txt>{t("l.questionsN", { n: topic.practice.length + topic.quiz.length })}</Txt></li>
          </ul>
          <div className="relative flex flex-wrap gap-2">
            <button className="btn btn-primary !px-3 sm:!px-4" onClick={() => tutor.open({ topic: `${topic.title} (Week ${topic.week})`, topicKey: `w${topic.week}/${topic.slug}` })}><span className="sm:hidden"><Txt>{t("l.studyShort")}</Txt></span><span className="hidden sm:inline"><Txt>{t("l.study")}</Txt></span></button>
            <Link className="btn inline-flex items-center !px-3 no-underline sm:!px-4" href={`/week-${topic.week}/${topic.slug}/workspace`}><span className="sm:hidden"><Txt>{t("l.workspaceShort")}</Txt></span><span className="hidden sm:inline"><Txt>{t("l.workspace")}</Txt></span></Link>
            <a className="btn inline-flex items-center !px-3 no-underline sm:!px-4" href="#learn"><span className="sm:hidden"><Txt>{t("l.animationShort")}</Txt></span><span className="hidden sm:inline"><Txt>{t("l.animation")}</Txt></span></a>
          </div>
        </header>

        {/* 1. The animation comes first: a picture must be on the first screen */}
        <section id="learn" className="scroll-mt-48 grid gap-3">
          <h2 className="text-xl font-semibold max-sm:sr-only"><Txt>{t("l.seeThenRead")}</Txt></h2>
          <div role="tablist" aria-label={t("l.chooseView")} className="flex flex-wrap gap-2">
            {VIEWS.map((v) => (
              <button key={v.id} role="tab" aria-selected={view === v.id} className={`btn ${v.id === "all" ? "hidden lg:inline-flex lg:items-center" : ""} ${view === v.id ? "btn-primary" : ""}`} onClick={() => pick(v.id)}><Txt>{t(v.label)}</Txt></button>
            ))}
          </div>
          {view === "all" ? (
            <div className="grid gap-4">
              {picker}
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="grid content-start gap-4"><h3 className="font-semibold">👁 Visualize</h3>{vizBody}{trace}</div>
                <div className="grid content-start gap-2"><h3 className="font-semibold">💻 Code</h3>{codeBody}</div>
                <div className="grid content-start gap-2"><h3 className="font-semibold">🧠 Algorithm</h3>{algoBody}</div>
              </div>
            </div>
          ) : (
            <div role="tabpanel" className="grid min-w-0 gap-4">
              {view === "visualize" ? <>{vizBody}{picker}{trace || (!concepts.length && codeBody)}</> : <>{picker}{view === "code" ? codeBody : algoBody}</>}
            </div>
          )}
          <div className="mt-1"><h3 className="mb-1 text-sm font-semibold text-muted">How it works</h3><ShowMore text={topic.howItWorks} /></div>
        </section>

        {/* Mobile contents chips (the desktop version lives in the sidebar) */}
        <nav aria-label="On this page" className="scroll-quiet sticky top-[6.6rem] z-30 -mx-4 overflow-x-auto border-b border-border bg-bg/95 px-4 py-1 backdrop-blur lg:hidden">
          <ul className="flex gap-1 whitespace-nowrap">
            {sections.map(([id, label]) => <li key={id} className="shrink-0"><a className="inline-flex min-h-11 items-center rounded px-2 text-sm hover:text-primary" aria-current={active === id ? "location" : undefined} style={active === id ? { color: "var(--primary)", fontWeight: 700 } : undefined} href={`#${id}`}>{label}</a></li>)}
          </ul>
        </nav>

        {/* 2. Everyday warm-up with an illustration */}
        <section id="warmup" className="scroll-mt-48">
          <div className="card flex gap-4">
            <div aria-hidden className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-3xl sm:h-20 sm:w-20 sm:text-4xl" style={{ background: "var(--wk-soft)" }}>{icon}</div>
            <div className="min-w-0"><h2 className="mb-1 text-lg font-semibold">🛺 Everyday-life warm-up</h2><ShowMore text={topic.warmup} /></div>
          </div>
        </section>

        {/* 3. Predict the output */}
        {predict && <Section id="predict" title={t("l.sPredict")} tone="box-try" closed><PredictCard sample={predict} /></Section>}

        {/* 4. Definition in a few short lines, then the syntax card */}
        <Section id="definition" title={t("l.sDefinition")} tone="box-definition"><ShowMore text={topic.definition} /></Section>
        <Section id="syntax" title={t("l.sSyntax")}><CodeBlock code={topic.syntax} label="syntax" /></Section>

        {topic.variations.length > 0 && (
          <Section id="variations" title={t("l.sVariations")} closed>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Table: ways and when to use them">
              <table className="w-full border-collapse text-start">
                <thead><tr><th className="border border-border p-2 text-start">Form</th><th className="border border-border p-2 text-start">When to use</th><th className="border border-border p-2 text-start">Example</th></tr></thead>
                <tbody>{topic.variations.map((v, i) => <tr key={i}><td className="border border-border p-2">{v.way}</td><td className="border border-border p-2">{v.when}</td><td className="border border-border p-2"><code dir="ltr">{v.example}</code></td></tr>)}</tbody>
              </table>
            </div>
          </Section>
        )}

        {topic.mistakes.length > 0 && (
          <Section id="mistakes" title={t("l.sMistakes")} tone="box-mistake" closed>
            {topic.mistakes.map((m, i) => (
              <div key={i} className="grid gap-1">
                <p><strong className="text-error">✗ Wrong:</strong> <code dir="ltr">{m.wrong}</code></p>
                <p><strong className="text-success">✓ Right:</strong> <code dir="ltr">{m.right}</code></p>
                <p className="text-sm text-muted">Compiler says: <code dir="ltr">{m.error}</code></p>
              </div>
            ))}
          </Section>
        )}

        {topic.examTips.length > 0 && (
          <Section id="exam" title={t("l.sExam")} tone="box-exam" closed><ul className="list-disc ps-6">{topic.examTips.map((t, i) => <li key={i}>{t}</li>)}</ul></Section>
        )}

        <Section id="roman" title={t("l.sRoman")} tone="box-roman" closed><ul className="list-disc ps-6">{topic.romanSummary.map((t, i) => <li key={i} lang="ur-Latn">{t}</li>)}</ul></Section>

        {/* Practice is open (it is the point of the lesson); the quiz opens when the student is ready */}
        <Section id="practice" title={t("l.sPractice")}>
          <div className="flex flex-wrap items-center gap-3 text-sm" aria-label="Practice progress">
            <div className="h-2 min-w-32 flex-1 overflow-hidden rounded-full" style={{ background: "var(--surface-2)" }} aria-hidden><div className="h-full rounded-full" style={{ width: `${topic.practice.length ? (answered(topic.practice) / topic.practice.length) * 100 : 0}%`, background: "linear-gradient(90deg, var(--grad-a), var(--grad-b))", transition: "width .3s" }} /></div>
            <span><Txt>{t("l.answered", { a: answered(topic.practice), b: topic.practice.length })}</Txt></span>
          </div>
          <PracticeList questions={topic.practice} k={key} />
        </Section>
        <Section id="quiz" title={t("l.sQuiz")} closed>
          <MiniQuiz questions={topic.quiz} k={key} weekTopics={weekTopics} nextHref={nextHref} />
        </Section>

        <div className="grid gap-3 lg:hidden">{relatedBox && <div className="card">{relatedBox}</div>}</div>
      </article>

      {/* Desktop sidebar: contents, what the lesson covers, mistakes at a glance, related topics */}
      <aside className="hidden lg:block">
        <div className="sticky top-[7.5rem] grid max-h-[calc(100dvh-9rem)] gap-4 overflow-y-auto pe-1">
          <nav aria-label="Lesson contents" className="card grid gap-1 p-3">
            <h2 className="mb-1 text-sm font-semibold text-muted"><Txt>{t("l.onThisPage")}</Txt></h2>
            {sections.map(([id, label]) => (
              <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined} className="inline-flex min-h-9 items-center rounded-md px-2 text-sm no-underline hover:text-primary" style={active === id ? { background: "var(--wk-soft)", color: "var(--wk)", fontWeight: 700 } : undefined}>{label}</a>
            ))}
          </nav>
          {topic.sources.length > 0 && (
            <div className="card grid gap-2 p-3"><h2 className="text-sm font-semibold text-muted"><Txt>{t("l.covers")}</Txt></h2>
              <ul className="flex flex-wrap gap-1.5">{topic.sources.slice(0, 6).map((s) => <li key={s} className="pill text-xs">{s}</li>)}</ul></div>
          )}
          {glance.length > 0 && (
            <div className="card grid gap-2 p-3"><h2 className="text-sm font-semibold text-muted"><Txt>{t("l.glance")}</Txt></h2>
              <ul className="grid gap-2 text-sm">{glance.map((g, i) => <li key={i}><span className="text-error">✗</span> <code dir="ltr">{g.wrong}</code><br /><span className="text-success">✓</span> <code dir="ltr">{g.right}</code></li>)}</ul></div>
          )}
          {relatedBox && <div className="card p-3">{relatedBox}</div>}
        </div>
      </aside>
    </div>
  );
}

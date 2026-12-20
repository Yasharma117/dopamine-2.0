// ds-quality-ignore-file: playground chrome is developer tooling, not product UI.
import { Component as ReactComponent, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { GROUP_ORDER, screens, stories, type StoryEntry } from "./catalog";
import { check } from "./quality";

// Routes (hash, so the build is a static folder):
//   #/story/<storyId>      story + source + quality
//   #/screen/<id>          agent-written screen (playground/src/screens/<id>.tsx) + source + quality
//   #/render/story/<id>    bare render — for ds:measure and screenshots
//   #/render/screens/<id>  bare render inside a 360px frame — for ds:measure
const useRoute = () => {
  const [hash, setHash] = useState(() => location.hash.slice(1) || "/");
  useEffect(() => {
    const on = () => setHash(location.hash.slice(1) || "/");
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return hash.split("/").filter(Boolean);
};

export function App() {
  const route = useRoute();
  if (route[0] === "render") return <Bare kind={route[1]} id={route[2]} />;
  return (
    <div className="pg">
      <Sidebar active={route.slice(0, 2).join("/")} />
      <main className="pg-main">
        {route[0] === "story" ? <StoryView id={route[1]} /> : route[0] === "screen" ? <ScreenView id={route[1]} /> : <Home />}
      </main>
    </div>
  );
}

function Sidebar({ active }: { active: string }) {
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const m = new Map<string, { label: string; href: string; key: string }[]>();
    m.set("Screens", screens.map((s) => ({ label: s.id, href: `#/screen/${s.id}`, key: `screen/${s.id}` })));
    for (const s of stories) {
      const g = m.get(s.group) ?? [];
      g.push({ label: `${s.title.split("/").slice(1).join(" / ")} · ${s.name}`, href: `#/story/${s.id}`, key: `story/${s.id}` });
      m.set(s.group, g);
    }
    return [...m].sort(([a], [b]) => (GROUP_ORDER.indexOf(a) + 99) % 99 - (GROUP_ORDER.indexOf(b) + 99) % 99);
  }, []);
  const match = (l: string) => l.toLowerCase().includes(q.toLowerCase());
  return (
    <nav className="pg-nav" aria-label="Catalogue">
      <a href="#/" className="pg-brand">Dopamine2.0 playground</a>
      <input className="pg-search" placeholder="Filter stories and screens" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter" />
      {groups.map(([g, items]) => {
        const shown = items.filter((i) => match(i.label));
        if (!shown.length) return null;
        return (
          <details key={g} open={g !== "Components" || !!q}>
            <summary>{g} <span className="pg-count">{shown.length}</span></summary>
            {shown.map((i) => (
              <a key={i.key} href={i.href} className={i.key === active ? "pg-link is-active" : "pg-link"}>{i.label}</a>
            ))}
          </details>
        );
      })}
    </nav>
  );
}

function Home() {
  const recipes = stories.filter((s) => s.group === "Recipes" && s.exportName === "Flow");
  return (
    <div className="pg-home">
      <h1>Render the design system as React — from source</h1>
      <p>
        Every Storybook story ({stories.length}) and every screen in <code>playground/src/screens/</code> renders here as live
        React, with its code and the quality checker’s verdict beside it. Edit a file and it hot-reloads.
      </p>
      <h2>Start with a flow</h2>
      <ul>{recipes.map((r) => <li key={r.id}><a href={`#/story/${r.id}`}>{r.title.replace("Recipes/", "")}</a></li>)}</ul>
      <h2>Prototype a screen</h2>
      <ol>
        <li>Create <code>playground/src/screens/&lt;id&gt;.tsx</code> exporting a component (default or named). Import from <code>@dopamine2.0/ui</code>.</li>
        <li>Open <code>#/screen/&lt;id&gt;</code>. The quality panel re-checks on every save.</li>
        <li>Measure it: <code>{'npm run ds:measure -- --url "http://localhost:5173/#/render/screens/<id>"'}</code></li>
        <li>Score it against a design brief: <code>npm run ds:eval -- &lt;id&gt;</code></li>
      </ol>
      {screens.length ? <p>Screens: {screens.map((s) => <a key={s.id} className="pg-chip" href={`#/screen/${s.id}`}>{s.id}</a>)}</p> : null}
    </div>
  );
}

function StoryView({ id }: { id: string }) {
  const story = stories.find((s) => s.id === id);
  const [loaded, setLoaded] = useState<{ id: string; text: string } | null>(null);
  useEffect(() => {
    let live = true;
    story?.source().then((text) => live && setLoaded({ id: story.id, text }));
    return () => void (live = false);
  }, [story]);
  const source = loaded?.id === id ? loaded.text : "";
  if (!story) return <p>No story “{id}”.</p>;
  return (
    <Workbench
      key={story.id}
      title={story.title}
      subtitle={story.name}
      file={story.file}
      source={source}
      Component={story.Component}
      play={story.hasPlay ? story.Component.play : undefined}
      bare={`#/render/story/${story.id}`}
      storybook={`http://localhost:6006/?path=/story/${story.id}`}
      siblings={stories.filter((s) => s.title === story.title)}
    />
  );
}

function ScreenView({ id }: { id: string }) {
  const screen = screens.find((s) => s.id === id);
  if (!screen) return <p>No screen “{id}”. Create <code>playground/src/screens/{id}.tsx</code>.</p>;
  return <Workbench key={screen.id} title="Screen" subtitle={screen.id} file={screen.file} source={screen.source} Component={screen.Component} phone bare={`#/render/screens/${screen.id}`} />;
}

type WorkbenchProps = {
  title: string;
  subtitle: string;
  file: string;
  source: string;
  Component: ComponentType;
  play?: (ctx: { canvasElement: HTMLElement }) => Promise<void>;
  phone?: boolean;
  bare: string;
  storybook?: string;
  siblings?: StoryEntry[];
};

function Workbench({ title, subtitle, file, source, Component, play, phone, bare, storybook, siblings }: WorkbenchProps) {
  const [tab, setTab] = useState<"code" | "quality">("quality");
  const [run, setRun] = useState<{ state: "idle" | "running" | "passed" | "failed"; error?: string }>({ state: "idle" });
  const [mount, setMount] = useState(0);
  const canvas = useRef<HTMLDivElement>(null);
  const report = useMemo(() => (source ? check(source, file) : null), [source, file]);
  // Run state resets when the story changes because the parent keys <Workbench> by story id.

  const runPlay = async () => {
    if (!play || !canvas.current) return;
    setMount((m) => m + 1); // fresh state before the interaction runs
    await new Promise((r) => setTimeout(r, 50));
    setRun({ state: "running" });
    try {
      await play({ canvasElement: canvas.current });
      setRun({ state: "passed" });
    } catch (e) {
      setRun({ state: "failed", error: String((e as Error).message ?? e) });
    }
  };

  return (
    <div className="pg-work">
      <header className="pg-head">
        <div>
          <div className="pg-eyebrow">{title}</div>
          <h1>{subtitle}</h1>
          <code className="pg-file">{file}</code>
        </div>
        <div className="pg-actions">
          {siblings && siblings.length > 1 ? siblings.map((s) => <a key={s.id} className={s.name === subtitle ? "pg-chip is-active" : "pg-chip"} href={`#/story/${s.id}`}>{s.name}</a>) : null}
          {play ? <button type="button" className="pg-btn" onClick={runPlay} disabled={run.state === "running"}>{run.state === "running" ? "Running…" : "Run interactions"}</button> : null}
          <button type="button" className="pg-btn pg-btn--ghost" onClick={() => setMount((m) => m + 1)}>Reset</button>
          <a className="pg-btn pg-btn--ghost" href={bare} target="_blank" rel="noreferrer">Open bare</a>
          {storybook ? <a className="pg-btn pg-btn--ghost" href={storybook} target="_blank" rel="noreferrer">Storybook</a> : null}
        </div>
      </header>
      {run.state === "passed" ? <p className="pg-note is-ok">Interactions passed.</p> : null}
      {run.state === "failed" ? <p className="pg-note is-bad">Interactions failed: {run.error}</p> : null}
      <div className="pg-split">
        <div className="pg-canvas" ref={canvas}>
          <Boundary key={mount}>{phone ? <PhoneFrame label={subtitle}><Component /></PhoneFrame> : <Component />}</Boundary>
        </div>
        <aside className="pg-side">
          <div className="pg-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "quality"} onClick={() => setTab("quality")}>
              Quality {report ? <span className={report.pass ? "pg-pill is-ok" : "pg-pill is-bad"}>{report.skipped ? "skipped" : report.scores.overall}</span> : null}
            </button>
            <button type="button" role="tab" aria-selected={tab === "code"} onClick={() => setTab("code")}>Code</button>
          </div>
          {tab === "code" ? <pre className="pg-code">{source || "Loading…"}</pre> : <QualityReport report={report} />}
        </aside>
      </div>
    </div>
  );
}

function QualityReport({ report }: { report: ReturnType<typeof check> | null }) {
  if (!report) return <p className="pg-muted">Checking…</p>;
  if (report.skipped) return <p className="pg-muted">This file opts out of checks ({report.skipped}) — it is a gallery or tooling.</p>;
  const s = report.scores;
  return (
    <div className="pg-quality">
      <p className={report.pass ? "pg-verdict is-ok" : "pg-verdict is-bad"}>{report.pass ? (report.findings.length ? "Pass with notes" : "Pass") : "Fail"} · {s.overall}/100</p>
      <p className="pg-muted">api {s.api} · tokens {s.tokens} · copy {s.copy} · ux {s.ux} · a11y {s.a11y}{report.suppressed ? ` · ${report.suppressed} suppressed` : ""}</p>
      {report.findings.length === 0 ? <p className="pg-muted">No findings. Static checks only — run the quality gate for layout, UX and copy judgement.</p> : null}
      <ul className="pg-findings">
        {report.findings.map((f, i) => (
          <li key={i} className={`is-${f.severity}`}>
            <div><strong>L{f.line}</strong> <code>{f.rule}</code> <span className="pg-tag">{f.decision}</span></div>
            <div>{f.message}</div>
            {f.fix ? <div className="pg-muted">→ {f.fix}</div> : null}
          </li>
        ))}
      </ul>
      {report.suppressions?.length ? (
        <>
          <h3>Suppressed</h3>
          <ul className="pg-findings">{report.suppressions.map((x, i) => <li key={i}><strong>L{x.line}</strong> <code>{x.rule}</code> — {x.reason || "no reason given"}</li>)}</ul>
        </>
      ) : null}
    </div>
  );
}

function PhoneFrame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="pg-phone">
      {children}
    </div>
  );
}

function Bare({ kind, id }: { kind?: string; id?: string }) {
  if (kind === "story") {
    const s = stories.find((x) => x.id === id);
    return s ? <Boundary><s.Component /></Boundary> : <p>No story “{id}”.</p>;
  }
  const sc = screens.find((x) => x.id === id);
  return sc ? <div style={{ padding: 16 }}><PhoneFrame label={sc.id}><Boundary><sc.Component /></Boundary></PhoneFrame></div> : <p>No screen “{id}”.</p>;
}

class Boundary extends ReactComponent<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    return this.state.error ? <pre className="pg-note is-bad">{String(this.state.error.stack ?? this.state.error)}</pre> : this.props.children;
  }
}

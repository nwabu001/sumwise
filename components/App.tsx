"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Renderer, type ActionEvent } from "@openuidev/react-lang";
import { library } from "@/lib/library";
import { AskContext } from "./context";
import { historyFor, load, profileText, save, uid, type Entry, type Profile } from "@/lib/store";
import { EXAMPLES } from "@/lib/examples";
import { Icon, type IconName } from "./icons";

type View = "ask" | "board" | "profile";

const STARTERS: { icon: IconName; label: string; id: string }[] = [
  { icon: "afford", label: "Can I afford it?", id: "afford-laptop" },
  { icon: "split", label: "Split a bill", id: "split-dinner" },
  { icon: "scale", label: "Compare two loans", id: "loans-car" },
  { icon: "mountain", label: "Get out of debt", id: "debts" },
  { icon: "pie", label: "Where did my money go?", id: "spending" },
  { icon: "transfer", label: "Send money home", id: "transfer" },
  { icon: "grid", label: "Build a budget", id: "budget" },
  { icon: "target", label: "Save for a goal", id: "save-japan" },
];

const CURRENCIES = ["NGN", "USD", "GBP", "EUR", "GHS", "KES", "ZAR", "INR", "CAD", "AUD"];

export default function App() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [profile, setProfile] = useState<Profile>({ currency: "USD" });
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("ask");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [mode, setMode] = useState<{ mode: string; provider: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const entriesRef = useRef<Entry[]>([]);
  entriesRef.current = entries;

  useEffect(() => {
    const d = load();
    setEntries(d.entries);
    setProfile(d.profile);
    setReady(true);
    fetch("/api/config").then((r) => r.json()).then(setMode).catch(() => setMode({ mode: "demo", provider: "demo" }));
  }, []);

  useEffect(() => {
    if (ready) save(entries, profile);
  }, [entries, profile, ready]);

  const busy = entries.some((e) => e.status === "streaming");
  const active = entries.find((e) => e.id === activeId) ?? null;
  const pinned = entries.filter((e) => e.pinned);

  const patch = useCallback((id: string, p: Partial<Entry>) => setEntries((es) => es.map((e) => (e.id === id ? { ...e, ...p } : e))), []);

  const ask = useCallback(
    async (question: string, context?: unknown) => {
      const q = question.trim();
      if (!q || entriesRef.current.some((e) => e.status === "streaming")) return;
      const id = uid();
      const entry: Entry = { id, question: q, response: "", status: "streaming", createdAt: Date.now() };
      setEntries((es) => [entry, ...es]);
      setActiveId(id);
      setView("ask");
      setDraft("");
      window.scrollTo({ top: 0, behavior: "smooth" });
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: q, history: historyFor(entriesRef.current, id), profile: profileText(profile), context }),
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) throw new Error((await res.text()) || `Request failed (${res.status})`);
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let text = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          text += dec.decode(value, { stream: true });
          const errAt = text.indexOf("__SUMWISE_ERROR__");
          if (errAt >= 0) {
            patch(id, { response: text.slice(0, errAt), status: "error", error: text.slice(errAt + 17) });
            return;
          }
          patch(id, { response: text });
        }
        patch(id, { response: text, status: "done" });
      } catch (err) {
        if ((err as Error).name === "AbortError") patch(id, { status: "done" });
        else patch(id, { status: "error", error: (err as Error).message });
      } finally {
        abortRef.current = null;
      }
    },
    [patch, profile],
  );

  const onAction = useCallback(
    (ev: ActionEvent) => {
      const params = (ev.params ?? {}) as Record<string, unknown>;
      if (ev.type === "open_url" && typeof params.url === "string" && /^https:\/\//.test(params.url)) {
        window.open(params.url, "_blank", "noopener,noreferrer");
      } else if (ev.type === "continue_conversation") {
        ask(typeof params.message === "string" ? params.message : ev.humanFriendlyMessage, params.context);
      }
    },
    [ask],
  );

  const askCtx = useMemo(() => ({ ask, busy }), [ask, busy]);
  const submit = () => ask(draft);

  return (
    <AskContext.Provider value={askCtx}>
      <div className="shell">
        <aside className="rail">
          <button className="brand" onClick={() => { setView("ask"); setActiveId(null); }} aria-label="Sumwise home">
            <img src="/logo.svg" alt="" width={34} height={34} />
            <span>Sumwise</span>
          </button>
          <nav className="nav" aria-label="Sections">
            <button className={view === "ask" ? "on" : ""} onClick={() => setView("ask")}>Ask</button>
            <button className={view === "board" ? "on" : ""} onClick={() => setView("board")}>
              Board {pinned.length > 0 && <span className="count">{pinned.length}</span>}
            </button>
            <button className={view === "profile" ? "on" : ""} onClick={() => setView("profile")}>You</button>
          </nav>
          <div className="recent">
            <h4>Recent screens</h4>
            {entries.length === 0 && <p className="muted small">Your answers will collect here.</p>}
            {entries.slice(0, 12).map((e) => (
              <button key={e.id} className={`recent-item ${e.id === activeId && view === "ask" ? "on" : ""}`} onClick={() => { setActiveId(e.id); setView("ask"); }}>
                <span className="recent-title">{titleOf(e)}</span>
                {e.pinned && <span aria-label="pinned">★</span>}
              </button>
            ))}
          </div>
          <footer className="rail-foot">
            <span className={`mode-badge ${mode?.mode === "live" ? "live" : ""}`}>{mode ? (mode.mode === "live" ? `Live · ${mode.provider}` : "Demo mode") : "…"}</span>
            <span className="muted small">Built on OpenUI</span>
          </footer>
        </aside>

        <main className="main">
          <form
            className="askbar"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              placeholder="Ask a money question… e.g. Can I afford a ₦1.2m laptop on ₦450k a month?"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              aria-label="Your money question"
            />
            {busy ? (
              <button type="button" className="send stop" onClick={() => abortRef.current?.abort()} aria-label="Stop">■</button>
            ) : (
              <button type="submit" className="send" disabled={!draft.trim()} aria-label="Ask">↑</button>
            )}
          </form>

          {view === "ask" && !active && (
            <section className="hero">
              <h1>
                Ask about money.
                <br />
                <span>Get a screen, not a paragraph.</span>
              </h1>
              <p className="lede">Every answer is a live tool you can drag, tap and tweak. The maths runs in your browser, so the numbers are always right.</p>
              <div className="starters">
                {STARTERS.map((s) => {
                  const ex = EXAMPLES.find((x) => x.id === s.id)!;
                  return (
                    <button key={s.id} className="starter" onClick={() => ask(ex.prompt)} disabled={busy}>
                      <span className="starter-icon" aria-hidden><Icon name={s.icon} /></span>
                      <strong>{s.label}</strong>
                      <span className="muted small">{ex.prompt}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {view === "ask" && active && (
            <section className="answer" key={active.id}>
              <div className="asked">
                <p>
                  <span className="muted">You asked</span> {active.question}
                </p>
                <div className="asked-actions">
                  {active.status === "done" && (
                    <button className={`pin ${active.pinned ? "on" : ""}`} onClick={() => patch(active.id, { pinned: !active.pinned })}>
                      {active.pinned ? "★ On your board" : "☆ Pin to board"}
                    </button>
                  )}
                </div>
              </div>
              {active.status === "streaming" && <div className="streambar" aria-label="Building your screen" />}
              {active.status === "streaming" && !active.response && <p className="muted building">Building your screen…</p>}
              <ScreenRenderer entry={active} onAction={onAction} onState={(s) => patch(active.id, { state: s })} />
              {active.status === "error" && (
                <div className="verdict tone-bad" role="alert">
                  <span className="verdict-dot" aria-hidden />
                  <div>
                    <strong>Sumwise couldn't finish this screen</strong>
                    <p>{active.error || "Something went wrong."}</p>
                    <button className="ghost-btn" onClick={() => ask(active.question)}>Try again</button>
                  </div>
                </div>
              )}
            </section>
          )}

          {view === "board" && (
            <section className="board">
              <header className="section-head">
                <h1>Your board</h1>
                <p className="muted">Pinned screens keep the numbers you set. Come back and drag them as life changes.</p>
              </header>
              {pinned.length === 0 ? (
                <div className="empty">
                  <p>Nothing pinned yet. Ask a question, then tap “Pin to board” on any screen you want to keep.</p>
                </div>
              ) : (
                <div className="board-grid">
                  {pinned.map((e) => (
                    <div key={e.id} className="board-item">
                      <div className="board-item-head">
                        <span className="muted small">{new Date(e.createdAt).toLocaleDateString()}</span>
                        <button className="link-btn" onClick={() => patch(e.id, { pinned: false })}>Unpin</button>
                      </div>
                      <ScreenRenderer entry={e} onAction={onAction} onState={(s) => patch(e.id, { state: s })} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {view === "profile" && (
            <section className="profile">
              <header className="section-head">
                <h1>About you</h1>
                <p className="muted">Optional. Sumwise uses this as a starting point so you type less. It stays in this browser.</p>
              </header>
              <div className="card">
                <label className="form-row">
                  <span>Your currency</span>
                  <select value={profile.currency} onChange={(e) => setProfile({ ...profile, currency: e.target.value })}>
                    {CURRENCIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="form-row">
                  <span>Monthly take-home pay</span>
                  <input inputMode="decimal" value={profile.income ?? ""} placeholder="e.g. 450000" onChange={(e) => setProfile({ ...profile, income: parseFloat(e.target.value.replace(/[^0-9.]/g, "")) || undefined })} />
                </label>
                <label className="form-row">
                  <span>Anything else to keep in mind</span>
                  <textarea rows={3} value={profile.notes ?? ""} placeholder="e.g. I'm paid on the 25th, I support my parents with ₦80k a month" onChange={(e) => setProfile({ ...profile, notes: e.target.value })} />
                </label>
                <div className="form-actions">
                  <button
                    className="ghost-btn danger"
                    onClick={() => {
                      if (confirm("Clear all screens and your profile from this browser?")) {
                        setEntries([]);
                        setProfile({ currency: profile.currency });
                        setActiveId(null);
                      }
                    }}
                  >
                    Clear my data
                  </button>
                </div>
              </div>
              <p className="muted small disclaimer">Sumwise helps you think through money decisions. It isn't regulated financial advice, and it never sees your bank accounts.</p>
            </section>
          )}
        </main>
      </div>
    </AskContext.Provider>
  );
}

function ScreenRenderer({ entry, onAction, onState }: { entry: Entry; onAction: (e: ActionEvent) => void; onState: (s: Record<string, unknown>) => void }) {
  return (
    <div className="render">
      <Renderer
        response={entry.response || null}
        library={library}
        isStreaming={entry.status === "streaming"}
        onAction={onAction}
        initialState={entry.state}
        onStateUpdate={onState}
      />
    </div>
  );
}

function titleOf(e: Entry): string {
  const m = e.response.match(/root\s*=\s*Screen\(\s*"((?:[^"\\]|\\.)*)"/);
  return m ? m[1] : e.question;
}

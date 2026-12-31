"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ACTIONS_PER_ROUND, MAX_QUESTION, ROUNDS, type RoomView, type ViewEvent } from "@/lib/types";
import { Board, Chat, ClueCard, Panel, Players, type Act } from "./parts";

type Tab = "story" | "do" | "cards" | "table";
type Props = { view: RoomView; act: Act; toast: (m: string) => void };

const STARTERS = ["Where were you tonight?", "What did you see?", "Who do you suspect?"];

function useSession<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(key);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore after mount
      if (raw) setValue(JSON.parse(raw));
      else window.sessionStorage.setItem(key, JSON.stringify(initial));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the initial value is only used once
  }, [key]);
  return [
    value,
    (v: T) => {
      setValue(v);
      try {
        window.sessionStorage.setItem(key, JSON.stringify(v));
      } catch {}
    },
  ];
}

export function Play({ view, act, toast }: Props) {
  const [tab, setTab] = useState<Tab>("story");
  const storyEnd = useRef<HTMLDivElement>(null);
  const firstTab = useRef(true);
  // Changing section starts you at the top of it; the story opens at the latest entry.
  useEffect(() => {
    if (firstTab.current) {
      firstTab.current = false;
      return;
    }
    if (tab === "story") storyEnd.current?.scrollIntoView({ block: "end" });
    else window.scrollTo({ top: 0 });
  }, [tab]);
  // A new round or phase brings new narration and a new card, so bring everyone back to the story.
  const stage = `${view.phase}:${view.round}`;
  const [seenStage, setSeenStage] = useState(stage);
  if (stage !== seenStage) {
    setSeenStage(stage);
    setTab("story");
  }
  const [busy, setBusy] = useState<string | null>(null);
  const host = view.players.find((p) => p.isHost);
  const you = view.you;

  // Cards arrive face down. Remember which ones this player has already turned.
  const [firstIds] = useState(() => view.feed.filter((e) => e.kind === "clue").map((e) => e.id));
  const [turned, setTurned] = useSession<number[]>(`mn:turned:${view.code}`, firstIds);
  const turn = (id: number) => !turned.includes(id) && setTurned([...turned, id]);

  // Unread table talk, for the badge on the Table tab.
  const talk = view.feed.filter((e) => e.kind === "chat" || e.kind === "pin");
  const lastTalk = talk.at(-1)?.id ?? 0;
  const [readTalk, setReadTalk] = useSession<number>(`mn:talk:${view.code}`, lastTalk);
  const unread = talk.filter((e) => e.id > readTalk && e.from !== you.id).length;
  useEffect(() => {
    if (tab === "table" && lastTalk > readTalk) setReadTalk(lastTalk);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the tab or the newest message changes
  }, [tab, lastTalk]);

  const run = async (key: string, body: Record<string, unknown>, then?: () => void) => {
    if (busy) return;
    setBusy(key);
    const err = await act(body);
    setBusy(null);
    if (err) toast(err);
    else then?.();
  };

  const inRound = view.phase === "round";
  const accusing = view.phase === "accuse";
  const briefing = view.phase === "briefing";
  const waitingOn = view.players.filter((p) => !p.spectator && (inRound ? p.actionsLeft > 0 : !p.accused)).length;

  // ---- The one line that always says what to do next ----
  let guide: string;
  let cta: { label: string; onClick: () => void } | null = null;
  const advance = (label: string) => ({ label, onClick: () => run("advance", { type: "advance" }, () => setTab("story")) });

  if (you.spectator) {
    guide = "You are watching this table. Shared evidence and table talk appear here as it happens.";
  } else if (briefing) {
    guide = you.isHost
      ? "Read the briefing aloud if you like. Start round 1 when the table is ready."
      : `Read the briefing. ${host?.name ?? "The host"} starts round 1.`;
    if (you.isHost) cta = advance("Start round 1");
  } else if (inRound) {
    if (you.actionsLeft > 0) {
      guide = `You have ${you.actionsLeft} ${you.actionsLeft === 1 ? "action" : "actions"} left this round. Search a room or question someone.`;
      if (tab !== "do") cta = { label: "Investigate", onClick: () => setTab("do") };
    } else if (you.isHost) {
      guide = view.everyoneDone
        ? "Everyone has used their actions. Move on when the talking is done."
        : `You are out of actions. ${waitingOn} still investigating. You can wait, or move the table on.`;
      cta = advance(view.round < ROUNDS ? `Start round ${view.round + 1}` : "Call for accusations");
    } else {
      guide = `You are out of actions. Compare notes while ${host?.name ?? "the host"} moves the table on.`;
      if (tab !== "table") cta = { label: "Table talk", onClick: () => setTab("table") };
    }
  } else {
    if (!you.accusation) {
      guide = "Name who did it, why, and how. Your answer stays sealed until everyone has chosen.";
      if (tab !== "do") cta = { label: "Make your accusation", onClick: () => setTab("do") };
    } else if (you.isHost && waitingOn > 0) {
      guide = `Your answer is sealed. Waiting for ${waitingOn} more.`;
      cta = advance("Open the envelopes now");
    } else {
      guide = `Your answer is sealed. Waiting for ${waitingOn} more.`;
    }
  }
  if (!you.isHost && !you.spectator && view.hostAway && !briefing)
    cta = { label: "Take over as host", onClick: () => run("host", { type: "host" }) };
  if (!you.isHost && !you.spectator && view.hostAway && briefing)
    cta = { label: "Take over as host", onClick: () => run("host", { type: "host" }) };

  const tabs: { id: Tab; label: string; badge?: number }[] = briefing
    ? []
    : [
        { id: "story", label: "Story" },
        ...(you.spectator ? [] : [{ id: "do" as Tab, label: accusing ? "Accuse" : "Investigate" }]),
        ...(you.spectator ? [] : [{ id: "cards" as Tab, label: "Cards", badge: you.clues.length }]),
        { id: "table", label: "Table", badge: unread || undefined },
      ];

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 content-start gap-6 px-4 pt-4 pb-28 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:pb-10">
      <div className="min-w-0">
        <div className="sticky top-0 z-20 -mx-4 bg-[color-mix(in_srgb,var(--felt)_88%,black)]/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-b-2xl lg:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[0.9375rem] leading-snug font-medium" role="status" data-testid="guide">
              {guide}
            </p>
            {cta && (
              <button className="btn btn-wax shrink-0" onClick={cta.onClick} disabled={busy !== null}>
                {busy === "advance" || busy === "host" ? "One moment…" : cta.label}
              </button>
            )}
          </div>
          {tabs.length > 0 && (
            <div
              role="tablist"
              aria-label="Game sections"
              className="mt-3 hidden gap-1 rounded-full bg-black/25 p-1 lg:inline-flex"
            >
              {tabs
                .filter((t) => t.id !== "table")
                .map((t) => (
                  <TabButton
                    key={t.id}
                    t={t}
                    active={tab === t.id || (tab === "table" && t.id === "story")}
                    onClick={() => setTab(t.id)}
                    wide
                  />
                ))}
            </div>
          )}
        </div>

        <div className="mt-5" role={tabs.length ? "tabpanel" : undefined}>
          <div className={briefing || tab === "story" ? "" : tab === "table" ? "hidden lg:block" : "hidden"}>
            <Story view={view} turned={turned} turn={turn} endRef={storyEnd} />
          </div>
          {briefing && <Suspects view={view} />}
          {!briefing && tab === "do" && inRound && (
            <>
              <Investigate view={view} busy={busy} run={run} done={() => setTab("story")} />
              {you.isHost && you.actionsLeft > 0 && (
                <p className="mt-8 text-sm text-chalk/70">
                  Table finished early?{" "}
                  <button
                    className="cursor-pointer font-medium text-chalk underline underline-offset-4"
                    disabled={busy !== null}
                    onClick={() => run("advance", { type: "advance" })}
                  >
                    {view.round < ROUNDS ? "End this round for everyone" : "End the round and call for accusations"}
                  </button>
                </p>
              )}
            </>
          )}
          {!briefing && tab === "do" && accusing && <Accuse view={view} busy={busy} run={run} />}
          {!briefing && tab === "cards" && <Hand view={view} busy={busy} run={run} />}
          {!briefing && tab === "table" && (
            <div className="space-y-5 lg:hidden">
              <Rail view={view} act={act} toast={toast} />
            </div>
          )}
        </div>
      </div>

      <aside className={`space-y-5 lg:sticky lg:top-4 lg:block lg:self-start ${briefing ? "" : "hidden"}`}>
        <Rail view={view} act={act} toast={toast} />
      </aside>

      {tabs.length > 0 && (
        <nav
          role="tablist"
          aria-label="Game sections"
          className="fixed inset-x-0 bottom-0 z-30 flex border-t border-chalk/15 bg-[color-mix(in_srgb,var(--felt)_80%,black)]/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
        >
          {tabs.map((t) => (
            <TabButton key={t.id} t={t} active={tab === t.id} onClick={() => setTab(t.id)} />
          ))}
        </nav>
      )}
    </div>
  );
}

function TabButton({
  t,
  active,
  onClick,
  wide,
}: {
  t: { id: Tab; label: string; badge?: number };
  active: boolean;
  onClick: () => void;
  wide?: boolean;
}) {
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`relative min-h-12 cursor-pointer rounded-full text-[0.9375rem] font-semibold transition ${
        wide ? "px-5" : "flex-1"
      } ${active ? "bg-paper text-ink" : "text-chalk/75 hover:text-chalk"}`}
    >
      {t.label}
      {t.badge ? (
        <span
          className={`ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold ${
            active ? "bg-ink text-paper" : "bg-brass text-ink"
          }`}
        >
          {t.badge}
        </span>
      ) : null}
    </button>
  );
}

function Rail({ view, act, toast }: Props) {
  return (
    <>
      <Panel title="At the table" id="rail-players">
        <Players view={view} />
      </Panel>
      {view.phase !== "briefing" && (
        <>
          <Panel title="Evidence board" id="rail-board">
            <Board view={view} />
          </Panel>
          <Panel title="Table talk" id="rail-chat">
            <Chat view={view} act={act} toast={toast} />
          </Panel>
        </>
      )}
    </>
  );
}

// ---------- Story ----------

function Story({
  view,
  turned,
  turn,
  endRef: end,
}: {
  view: RoomView;
  turned: number[];
  turn: (id: number) => void;
  endRef: React.RefObject<HTMLDivElement | null>;
}) {
  const items = view.feed.filter((e) => e.kind !== "chat" && e.kind !== "pin");
  const count = items.length;
  const mounted = useRef(false);
  useEffect(() => {
    // Follow new events, but do not yank the page on first load.
    if (mounted.current) end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    mounted.current = true;
  }, [count, end]);

  // Search results turn themselves over; dealt cards wait for a tap.
  useEffect(() => {
    const fresh = items.filter((e) => e.kind === "clue" && e.locationId && !turned.includes(e.id));
    if (!fresh.length) return;
    const t = setTimeout(() => fresh.forEach((e) => turn(e.id)), 550);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the feed length and turned cards
  }, [count, turned.length]);

  const suspect = (id?: string) => view.case.suspects.find((s) => s.id === id);
  return (
    <div className="space-y-5" aria-live="polite">
      {items.map((e, i) => {
        const heading = e.round > 0 && items[i - 1]?.round !== e.round ? e.round : null;
        return (
          <div key={e.id} className="settle space-y-5">
            {heading && (
              <div className="flex items-center gap-4 pt-3">
                <h2 className="font-serif text-2xl font-medium italic text-brass">Round {heading}</h2>
                <div className="rule flex-1" />
              </div>
            )}
            <StoryItem e={e} suspectName={suspect(e.suspectId)?.name} faceUp={turned.includes(e.id)} turn={turn} />
          </div>
        );
      })}
      <div ref={end} className="h-px scroll-mb-32" />
    </div>
  );
}

function StoryItem({
  e,
  suspectName,
  faceUp,
  turn,
}: {
  e: ViewEvent;
  suspectName?: string;
  faceUp: boolean;
  turn: (id: number) => void;
}) {
  if (e.kind === "narration")
    return <p className="max-w-[40rem] font-serif text-[1.25rem] leading-[1.6] text-chalk/95">{e.text}</p>;
  if (e.kind === "system") return <p className="text-sm text-chalk/60">{e.text}</p>;
  if (e.kind === "clue" && e.clue)
    return (
      <div className="max-w-md">
        <p className="mb-2 text-sm text-chalk/70">
          {e.locationId ? e.text : "A card is dealt to you. Only you can see it."}
        </p>
        <ClueCard clue={e.clue} faceUp={faceUp} onTurn={() => turn(e.id)} />
      </div>
    );
  if (e.kind === "answer")
    return (
      <div className="max-w-[40rem]">
        <p className="text-sm text-chalk/70">
          You asked {suspectName}: <span className="italic">&ldquo;{e.question}&rdquo;</span>
        </p>
        <blockquote className="mt-2 border-l-2 border-brass pl-4">
          <p className="font-serif text-[1.1875rem] leading-[1.6]">{e.text}</p>
          <footer className="mt-1 text-sm font-medium text-brass">{suspectName}</footer>
        </blockquote>
        {e.clue && (
          <p className="mt-2 text-sm text-chalk/70">
            Added to your cards: <span className="font-medium text-chalk">{e.clue.title}</span>
          </p>
        )}
      </div>
    );
  return null;
}

function Suspects({ view }: { view: RoomView }) {
  return (
    <section className="mt-10" aria-labelledby="suspects-title">
      <h2 id="suspects-title" className="font-serif text-2xl font-medium">
        The people in question
      </h2>
      <p className="mt-1 text-sm text-chalk/70">The victim: {view.case.victim}.</p>
      <ul className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {view.case.suspects.map((s) => (
          <li key={s.id} className="border-t border-chalk/15 pt-3">
            <p className="font-serif text-xl font-medium">{s.name}</p>
            <p className="text-sm font-medium text-brass">{s.role}</p>
            <p className="mt-1 text-[0.9375rem] leading-relaxed text-chalk/80">{s.bio}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------- Investigate ----------

type Run = (key: string, body: Record<string, unknown>, then?: () => void) => void;

function Investigate({ view, busy, run, done }: { view: RoomView; busy: string | null; run: Run; done: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [text, setText] = useState("");
  const none = view.you.actionsLeft < 1;
  const found = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of view.feed) if (e.kind === "clue" && e.locationId) m[e.locationId] = (m[e.locationId] ?? 0) + 1;
    return m;
  }, [view.feed]);
  const asked = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of view.feed) if (e.kind === "answer" && e.suspectId) m[e.suspectId] = (m[e.suspectId] ?? 0) + 1;
    return m;
  }, [view.feed]);

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3" aria-hidden>
        {Array.from({ length: ACTIONS_PER_ROUND }, (_, i) => (
          <span
            key={i}
            className={`size-4 rounded-full border ${
              i < view.you.actionsLeft ? "border-brass bg-brass" : "border-chalk/30"
            }`}
          />
        ))}
        <span className="text-sm text-chalk/70">
          {none ? "No actions left this round" : "Each search or question costs one action"}
        </span>
      </div>

      <section aria-labelledby="rooms-title">
        <h2 id="rooms-title" className="font-serif text-2xl font-medium">
          Search a room
        </h2>
        <ul className="mt-3 divide-y divide-chalk/12 border-y border-chalk/12">
          {view.case.locations.map((l) => (
            <li key={l.id} className="flex items-center gap-4 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="font-serif text-lg font-medium">{l.name}</p>
                <p className="text-sm leading-snug text-chalk/70">{l.blurb}</p>
                {found[l.id] ? (
                  <p className="mt-1 text-xs text-brass">
                    {found[l.id]} {found[l.id] === 1 ? "card" : "cards"} found here
                  </p>
                ) : null}
              </div>
              <button
                className="btn btn-line shrink-0"
                disabled={none || busy !== null}
                onClick={() => run(`search:${l.id}`, { type: "search", id: l.id }, done)}
                aria-label={`Search the ${l.name}`}
              >
                {busy === `search:${l.id}` ? "Searching…" : "Search"}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="people-title">
        <h2 id="people-title" className="font-serif text-2xl font-medium">
          Question someone
        </h2>
        <p className="mt-1 text-sm text-chalk/70">
          Ask anything in your own words. Some people only open up once you hold the right card.
        </p>
        <ul className="mt-3 divide-y divide-chalk/12 border-y border-chalk/12">
          {view.case.suspects.map((s) => {
            const isOpen = open === s.id;
            const waiting = busy === `ask:${s.id}`;
            return (
              <li key={s.id} className="py-3.5">
                <div className="flex items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-lg font-medium">{s.name}</p>
                    <p className="text-sm text-chalk/70">
                      {s.role}
                      {asked[s.id] ? `, questioned ${asked[s.id] === 1 ? "once" : `${asked[s.id]} times`}` : ""}
                    </p>
                  </div>
                  <button
                    className="btn btn-line shrink-0"
                    disabled={none || busy !== null}
                    aria-expanded={isOpen}
                    onClick={() => {
                      setOpen(isOpen ? null : s.id);
                      setText("");
                    }}
                  >
                    {isOpen ? "Close" : "Question"}
                  </button>
                </div>
                {isOpen && (
                  <form
                    className="settle mt-3 space-y-3"
                    onSubmit={(ev) => {
                      ev.preventDefault();
                      const q = text.trim();
                      if (!q) return;
                      run(`ask:${s.id}`, { type: "question", id: s.id, text: q }, () => {
                        setOpen(null);
                        setText("");
                        done();
                      });
                    }}
                  >
                    <p className="text-sm leading-relaxed text-chalk/80">{s.bio}</p>
                    <div className="flex flex-wrap gap-2">
                      {STARTERS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          className="cursor-pointer rounded-full border border-chalk/25 px-3 py-1.5 text-sm text-chalk/85 hover:bg-chalk/10"
                          onClick={() => setText(q)}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <label htmlFor={`q-${s.id}`} className="sr-only">
                        Your question for {s.name}
                      </label>
                      <input
                        id={`q-${s.id}`}
                        className="field field-dark"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        maxLength={MAX_QUESTION}
                        placeholder={`Ask ${s.name.split(" ").slice(-1)[0]} something`}
                        autoComplete="off"
                        autoFocus
                        enterKeyHint="send"
                      />
                      <button className="btn btn-wax shrink-0" disabled={busy !== null || !text.trim()}>
                        {waiting ? "Asking…" : "Ask"}
                      </button>
                    </div>
                    {waiting && (
                      <p className="font-serif text-base italic text-chalk/70" role="status">
                        {s.name} is choosing their words…
                      </p>
                    )}
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

// ---------- Cards ----------

function Hand({ view, busy, run }: { view: RoomView; busy: string | null; run: Run }) {
  const onBoard = new Set(view.board.map((b) => b.clue.id));
  if (view.you.clues.length === 0)
    return <p className="text-chalk/70">You hold no cards yet. Search a room or question someone to find some.</p>;
  return (
    <div>
      <p className="mb-4 text-sm text-chalk/70">
        Only you can see these. Put a card on the board to show it to the whole table.
      </p>
      <ul className="grid gap-4 sm:grid-cols-2">
        {[...view.you.clues].reverse().map((c) => (
          <li key={c.id}>
            <ClueCard
              clue={c}
              footer={
                onBoard.has(c.id) ? (
                  <p className="text-sm font-medium text-ink-soft">On the evidence board</p>
                ) : (
                  <button
                    className="btn btn-ink min-h-10 px-4 text-sm"
                    disabled={busy !== null}
                    onClick={() => run(`pin:${c.id}`, { type: "pin", id: c.id })}
                  >
                    {busy === `pin:${c.id}` ? "Sharing…" : "Put on the board"}
                  </button>
                )
              }
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Accuse ----------

function Accuse({ view, busy, run }: { view: RoomView; busy: string | null; run: Run }) {
  const prior = view.you.accusation;
  const [suspect, setSuspect] = useState(prior?.suspect ?? "");
  const [motive, setMotive] = useState(prior?.motive ?? "");
  const [method, setMethod] = useState(prior?.method ?? "");
  const ready = suspect && motive && method;
  const same = prior && prior.suspect === suspect && prior.motive === motive && prior.method === method;

  const group = (
    legend: string,
    name: string,
    value: string,
    set: (v: string) => void,
    options: { id: string; label: string; sub?: string }[],
  ) => (
    <fieldset>
      <legend className="font-serif text-2xl font-medium">{legend}</legend>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <label
            key={o.id}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition ${
              value === o.id ? "border-paper bg-paper text-ink" : "border-chalk/20 hover:bg-chalk/5"
            }`}
          >
            <input
              type="radio"
              name={name}
              className="mt-1 size-4 accent-[var(--wax)]"
              checked={value === o.id}
              onChange={() => set(o.id)}
            />
            <span>
              <span className="block leading-snug font-medium">{o.label}</span>
              {o.sub && <span className={`text-sm ${value === o.id ? "text-ink-soft" : "text-chalk/65"}`}>{o.sub}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <form
      className="space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) run("accuse", { type: "accuse", suspect, motive, method });
      }}
    >
      {group("Who did it?", "who", suspect, setSuspect, view.case.suspects.map((s) => ({ id: s.id, label: s.name, sub: s.role })))}
      {group("Why?", "why", motive, setMotive, view.case.motives)}
      {group("How?", "how", method, setMethod, view.case.methods)}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button className="btn btn-wax" disabled={!ready || busy !== null || Boolean(same)}>
          {busy === "accuse" ? "Sealing…" : prior ? (same ? "Answer sealed" : "Change my answer") : "Seal my answer"}
        </button>
        <p className="text-sm text-chalk/70" role="status">
          {prior
            ? "Sealed. You can change it until the last answer is in."
            : "Nobody sees your answer until the envelopes are opened."}
        </p>
      </div>
    </form>
  );
}

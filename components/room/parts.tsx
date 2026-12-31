"use client";
import { useEffect, useRef, useState } from "react";
import { Seal } from "@/components/Seal";
import { MAX_CHAT, type Clue, type RoomView, type ViewEvent } from "@/lib/types";

export type Act = (body: Record<string, unknown>) => Promise<string | null>;

const KIND: Record<Clue["kind"], string> = {
  object: "Found",
  document: "Paper",
  testimony: "Said",
};

/** One piece of evidence. Face down until turned; turning it is the player's own move. */
export function ClueCard({
  clue,
  faceUp = true,
  onTurn,
  footer,
  compact = false,
}: {
  clue: Clue;
  faceUp?: boolean;
  onTurn?: () => void;
  footer?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <div className="flip" data-up={faceUp}>
      <div className="flip-inner">
        <article className={`paper flip-face ${compact ? "p-4" : "p-5"}`} aria-hidden={!faceUp}>
          <p className="text-xs font-semibold text-wax-deep">{KIND[clue.kind]}</p>
          <h4 className={`mt-1 font-serif leading-tight font-medium ${compact ? "text-lg" : "text-xl"}`}>
            {clue.title}
          </h4>
          <p className={`mt-2 font-serif leading-relaxed text-ink/85 ${compact ? "text-base" : "text-[1.0625rem]"}`}>
            {clue.text}
          </p>
          {footer && faceUp && <div className="mt-4">{footer}</div>}
        </article>
        {!faceUp && (
          <button
            type="button"
            onClick={onTurn}
            className="flip-face flip-back flex cursor-pointer items-center justify-center"
            aria-label="Turn over your new card"
          >
            <span className="rounded-full bg-paper px-4 py-2 text-sm font-semibold text-ink shadow">
              Tap to turn over
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

export function Players({ view }: { view: RoomView }) {
  const playing = view.players.filter((p) => !p.spectator);
  const watching = view.players.filter((p) => p.spectator);
  return (
    <div>
      <ul className="space-y-2.5">
        {playing.map((p) => (
          <li key={p.id} className="flex items-center gap-3">
            <Seal seal={p.seal} name={p.name} size={36} dim={!p.online} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                {p.name}
                {p.id === view.you.id && <span className="font-normal text-chalk/60"> (you)</span>}
              </p>
              <p className="text-xs text-chalk/60">
                {[p.isHost ? "Host" : null, p.online ? null : "Away"].filter(Boolean).join(", ") || "\u00a0"}
              </p>
            </div>
            {view.phase === "round" && (
              <span
                className="flex gap-1"
                role="img"
                aria-label={`${p.actionsLeft} ${p.actionsLeft === 1 ? "action" : "actions"} left`}
              >
                {[0, 1].map((i) => (
                  <span
                    key={i}
                    className={`size-2.5 rounded-full ${i < p.actionsLeft ? "bg-brass" : "bg-chalk/20"}`}
                  />
                ))}
              </span>
            )}
            {view.phase === "accuse" && (
              <span className={`text-xs font-medium ${p.accused ? "text-brass" : "text-chalk/50"}`}>
                {p.accused ? "Sealed" : "Deciding"}
              </span>
            )}
          </li>
        ))}
      </ul>
      {watching.length > 0 && (
        <p className="mt-3 text-xs text-chalk/60">Watching: {watching.map((p) => p.name).join(", ")}</p>
      )}
    </div>
  );
}

export function Board({ view }: { view: RoomView }) {
  if (view.board.length === 0)
    return (
      <p className="text-sm leading-relaxed text-chalk/60">
        Nothing here yet. Open your cards and put one on the board to show the whole table.
      </p>
    );
  return (
    <ul className="space-y-3">
      {view.board.map((b) => (
        <li key={b.clue.id}>
          <ClueCard
            clue={b.clue}
            compact
            footer={<p className="text-xs text-ink-soft">Shared by {b.by}</p>}
          />
        </li>
      ))}
    </ul>
  );
}

export function Chat({ view, act, toast }: { view: RoomView; act: Act; toast: (m: string) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const lines = view.feed.filter((e) => e.kind === "chat" || e.kind === "pin");
  const count = lines.length;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [count]);
  const who = (e: ViewEvent) => view.players.find((p) => p.id === e.from);

  return (
    <div className="flex min-h-0 flex-col">
      <div className="max-h-72 min-h-24 space-y-2.5 overflow-y-auto pr-1" role="log" aria-label="Table talk">
        {count === 0 && (
          <p className="text-sm leading-relaxed text-chalk/60">
            Nobody has spoken yet. Say what you found, or what you want the others to think you found.
          </p>
        )}
        {lines.map((e) => {
          const p = who(e);
          return e.kind === "pin" ? (
            <p key={e.id} className="text-sm text-brass">
              {e.text}
            </p>
          ) : (
            <p key={e.id} className="text-[0.9375rem] leading-snug break-words">
              <span className="font-semibold">{p?.name ?? "Someone"}:</span>{" "}
              <span className="text-chalk/90">{e.text}</span>
            </p>
          );
        })}
        <div ref={end} />
      </div>
      {!view.you.spectator && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={async (ev) => {
            ev.preventDefault();
            const msg = text.trim();
            if (!msg || busy) return;
            setBusy(true);
            const err = await act({ type: "chat", text: msg });
            setBusy(false);
            if (err) toast(err);
            else setText("");
          }}
        >
          <label htmlFor="chat-input" className="sr-only">
            Say something to the table
          </label>
          <input
            id="chat-input"
            className="field field-dark"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX_CHAT}
            placeholder="Say something to the table"
            autoComplete="off"
            enterKeyHint="send"
          />
          <button className="btn btn-line shrink-0" disabled={busy || !text.trim()}>
            Send
          </button>
        </form>
      )}
    </div>
  );
}

export function Panel({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <section className="well p-4 sm:p-5" aria-labelledby={id}>
      <h3 id={id} className="mb-3 font-serif text-xl font-medium">
        {title}
      </h3>
      {children}
    </section>
  );
}

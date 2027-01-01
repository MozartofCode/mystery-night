"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Seal } from "@/components/Seal";
import { SeatForm } from "@/components/SeatForm";
import { ROUNDS, type RoomView } from "@/lib/types";
import { Lobby } from "./Lobby";
import { Play } from "./Play";
import { RevealScreen } from "./Reveal";
import type { Act } from "./parts";
import { useRoom, type LobbyInfo, type Notice } from "./useRoom";

export function Room() {
  const params = useParams<{ code: string }>();
  const code = String(params.code ?? "").toUpperCase();
  const { state, offline, notice, dismissNotice, act, join } = useRoom(code);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMsg(null), 4500);
  }, []);

  // The felt takes the colour of the case on the table.
  const felt = state.status === "ready" ? state.view.case.felt : state.status === "join" ? state.lobby.felt : null;
  useEffect(() => {
    if (!felt) return;
    document.documentElement.style.setProperty("--felt", felt);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", felt);
    return () => {
      document.documentElement.style.removeProperty("--felt");
    };
  }, [felt]);

  return (
    <>
      {state.status === "loading" && (
        <Centered>
          <p className="font-serif text-xl italic text-chalk/80" role="status">
            Finding your table…
          </p>
        </Centered>
      )}

      {state.status === "gone" && (
        <Centered>
          <div className="paper invitation max-w-md px-8 py-12 text-center">
            <h1 className="font-serif text-3xl font-medium italic">This table has closed</h1>
            <p className="mt-3 text-ink-soft">
              Tables are cleared 24 hours after they open, or the code may be mistyped. Check it with your host, or
              open a new table.
            </p>
            <Link href="/" className="btn btn-wax mt-6">
              Open a new table
            </Link>
          </div>
        </Centered>
      )}

      {state.status === "join" && <JoinScreen lobby={state.lobby} join={join} />}

      {state.status === "ready" && <Table view={state.view} act={act} toast={toast} />}

      <VoiceNotice notice={notice} onClose={dismissNotice} />

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 lg:bottom-8">
        {(toastMsg || offline) && (
          <p className="settle pointer-events-auto max-w-md rounded-xl bg-ink px-4 py-3 text-center text-sm font-medium text-paper shadow-xl">
            {toastMsg ?? "Connection lost. Trying to get back to the table…"}
          </p>
        )}
      </div>
    </>
  );
}

const NOTICES: Record<Notice, { title: string; body: string }> = {
  soon: {
    title: "The suspects need a breather",
    body: "A lot of tables are asking questions at once. For the next few minutes, suspects will answer from their written statements instead of improvising. Try again in a few minutes for livelier answers.",
  },
  tomorrow: {
    title: "The suspects are done improvising for today",
    body: "So many cases were played today that the free AI allowance has run out. For the rest of the day, suspects will answer from their written statements. Try again tomorrow for livelier answers.",
  },
};

// Shown once when the AI allowance runs out. The game carries on with written lines.
function VoiceNotice({ notice, onClose }: { notice: Notice | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (notice && !d.open) d.showModal();
    if (!notice && d.open) d.close();
  }, [notice]);
  const copy = NOTICES[notice ?? "tomorrow"];
  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
      aria-labelledby="voice-notice-title"
      className="paper m-auto w-[min(92vw,26rem)] p-0 backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <h2 id="voice-notice-title" className="font-serif text-2xl leading-tight font-medium">
          {copy.title}
        </h2>
        <p className="mt-3 leading-relaxed text-ink-soft">{copy.body}</p>
        <p className="mt-3 leading-relaxed text-ink-soft">
          Every clue is still in play, so you can finish your case.
        </p>
        <button className="btn btn-wax mt-6 w-full" onClick={onClose} autoFocus>
          Carry on with the case
        </button>
      </div>
    </dialog>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <main className="flex flex-1 items-center justify-center px-5 py-16">{children}</main>;
}

function JoinScreen({
  lobby,
  join,
}: {
  lobby: LobbyInfo;
  join: (seat: { name: string; seal: number; watch?: boolean }) => Promise<string | null>;
}) {
  const late = lobby.phase !== "lobby" && lobby.phase !== "briefing";
  const [watch, setWatch] = useState(false);
  return (
    <Centered>
      <div className="paper invitation settle w-full max-w-md px-7 py-10 sm:px-10">
        <p className="text-center font-serif text-lg italic text-ink-soft">You are invited to</p>
        <h1 className="mt-2 text-center font-serif text-[2rem] leading-[1.05] font-medium italic">{lobby.title}</h1>
        {lobby.players.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
            {lobby.players.map((p) => (
              <span key={p.name} className="flex items-center gap-1.5 text-sm text-ink-soft">
                <Seal seal={p.seal} name={p.name} size={26} />
                {p.name}
              </span>
            ))}
          </div>
        )}
        {late && (
          <p className="mt-5 rounded-lg bg-ink/5 px-4 py-3 text-sm leading-relaxed text-ink-soft">
            This case is already under way, so you will join as a spectator. You can play the next one.
          </p>
        )}
        <div className="mt-7">
          <SeatForm
            cta={late || watch ? "Watch this table" : "Take a seat"}
            busyLabel="Joining…"
            onSubmit={(seat) => join({ ...seat, watch })}
          >
            {!late && (
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-snug text-ink-soft">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[var(--wax)]"
                  checked={watch}
                  onChange={(e) => setWatch(e.target.checked)}
                />
                Just watch. Good for a TV or laptop the whole table can see.
              </label>
            )}
          </SeatForm>
        </div>
      </div>
    </Centered>
  );
}

function Table({ view, act, toast }: { view: RoomView; act: Act; toast: (m: string) => void }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 pt-4 sm:px-6">
        <div className="min-w-0">
          <p className="truncate font-serif text-lg leading-tight italic sm:text-xl">{view.case.title}</p>
          <p className="text-xs text-chalk/60">Table {view.code}</p>
        </div>
        {(view.phase === "round" || view.phase === "accuse") && (
          <div
            className="flex shrink-0 items-center gap-2"
            role="img"
            aria-label={view.phase === "accuse" ? "Accusation" : `Round ${view.round} of ${ROUNDS}`}
          >
            <span className="text-xs text-chalk/70" aria-hidden>
              {view.phase === "accuse" ? "Accusation" : `Round ${view.round} of ${ROUNDS}`}
            </span>
            <span className="flex gap-1.5" aria-hidden>
              {Array.from({ length: ROUNDS }, (_, i) => (
                <span
                  key={i}
                  className={`h-1.5 w-6 rounded-full ${
                    i < view.round ? "bg-brass" : "bg-chalk/20"
                  }`}
                />
              ))}
            </span>
          </div>
        )}
      </header>

      {view.phase === "lobby" && <Lobby view={view} act={act} toast={toast} />}
      {(view.phase === "briefing" || view.phase === "round" || view.phase === "accuse") && (
        <Play view={view} act={act} toast={toast} />
      )}
      {view.phase === "reveal" && view.reveal && <RevealScreen view={view} reveal={view.reveal} act={act} toast={toast} />}
    </div>
  );
}

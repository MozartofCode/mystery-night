"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Seal } from "@/components/Seal";
import { rank, recordResult, share, type Profile } from "@/lib/client";
import type { Reveal, RoomView } from "@/lib/types";
import { ClueCard, type Act } from "./parts";

const CASE_ORDER = ["halloran", "dead-air", "extra-time"];
const CASE_TITLES: Record<string, string> = {
  halloran: "The Last Toast at Halloran House",
  "dead-air": "Dead Air",
  "extra-time": "Extra Time",
};

export function RevealScreen({
  view,
  reveal,
  act,
  toast,
}: {
  view: RoomView;
  reveal: Reveal;
  act: Act;
  toast: (m: string) => void;
}) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);
  const c = view.case;
  const culprit = c.suspects.find((s) => s.id === reveal.culprit)!;
  const motive = c.motives.find((m) => m.id === reveal.motive)!;
  const method = c.methods.find((m) => m.id === reveal.method)!;
  const mine = reveal.scores.find((s) => s.playerId === view.you.id);
  const right = reveal.scores.filter((s) => s.culprit).length;
  const host = view.players.find((p) => p.isHost);
  const next = CASE_ORDER.filter((id) => id !== c.id).sort(
    (a, b) => Number(view.played.includes(a)) - Number(view.played.includes(b)),
  );

  // The reveal always opens at the name, wherever the player had scrolled to.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- save this device's record once the case is over
    if (mine) setProfile(recordResult(c.id, mine.points));
  }, [c.id, mine]);

  const verdict = !mine
    ? "The case is closed."
    : mine.points === 100
      ? "You named the killer, the reason and the means."
      : mine.culprit
        ? "You named the killer."
        : "The killer got past you this time.";

  const tell = async () => {
    const total = reveal.scores.length;
    const text =
      total === 1
        ? `I ${mine?.culprit ? "caught the killer" : "was fooled"} in "${c.title}" on Mystery Night. Can you do better?`
        : `${right} of ${total} detectives caught the killer in "${c.title}" on Mystery Night. Bring your own table:`;
    const r = await share({ title: "Mystery Night", text, url: window.location.origin });
    if (r === "copied") toast("Copied. Paste it wherever your friends are.");
    if (r === "failed") toast("Could not share from this browser.");
  };

  const deal = async (id: string) => {
    setBusy(true);
    const err = await act({ type: "rematch", id });
    setBusy(false);
    if (err) toast(err);
  };

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <section className="paper invitation px-6 py-10 text-center sm:px-12 sm:py-14" aria-labelledby="reveal-title">
        <p className="font-serif text-lg italic text-ink-soft">The envelopes are opened. It was</p>
        <h1
          id="reveal-title"
          className="stamp mt-3 inline-block font-serif text-[clamp(2.2rem,8vw,3.6rem)] leading-none font-semibold text-wax-deep"
          data-testid="culprit"
        >
          {culprit.name}
        </h1>
        <p className="mt-6 font-serif text-xl leading-snug">
          {motive.label}.
          <br />
          {method.label}.
        </p>
        <p className="mx-auto mt-6 max-w-sm rounded-full bg-ink/5 px-4 py-2.5 text-[0.9375rem] font-medium" role="status">
          {verdict}
        </p>
      </section>

      <section className="mt-12" aria-labelledby="truth-title">
        <h2 id="truth-title" className="font-serif text-3xl font-medium">
          What really happened
        </h2>
        <div className="mt-4 space-y-4">
          {reveal.story.map((p, i) => (
            <p key={i} className="font-serif text-[1.1875rem] leading-[1.65] text-chalk/95">
              {p}
            </p>
          ))}
        </div>
      </section>

      <section className="mt-12" aria-labelledby="proof-title">
        <h2 id="proof-title" className="font-serif text-3xl font-medium">
          The cards that proved it
        </h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {reveal.keyClues.map((k) => (
            <li key={k.id}>
              <ClueCard clue={k} compact />
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="scores-title">
        <h2 id="scores-title" className="font-serif text-3xl font-medium">
          The detectives
        </h2>
        <ul className="mt-4 divide-y divide-chalk/12 border-y border-chalk/12">
          {reveal.scores.map((s) => {
            const p = view.players.find((x) => x.id === s.playerId);
            const named = c.suspects.find((x) => x.id === s.accusation?.suspect)?.name;
            return (
              <li key={s.playerId} className="flex items-center gap-4 py-3.5">
                <Seal seal={p?.seal ?? 0} name={p?.name} size={42} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {p?.name}
                    {s.playerId === view.you.id && <span className="font-normal text-chalk/60"> (you)</span>}
                  </p>
                  <p className="text-sm text-chalk/70">{named ? `Accused ${named}` : "Gave no answer"}</p>
                </div>
                <div className="flex gap-1.5 text-xs font-semibold" aria-label={`${s.points} points`}>
                  {(
                    [
                      ["Who", s.culprit],
                      ["Why", s.motive],
                      ["How", s.method],
                    ] as const
                  ).map(([label, good]) => (
                    <span
                      key={label}
                      className={`rounded-full px-2.5 py-1 ${good ? "bg-brass text-ink" : "bg-chalk/10 text-chalk/45 line-through"}`}
                    >
                      {label}
                    </span>
                  ))}
                </div>
                <p className="w-10 text-right font-serif text-2xl tabular-nums">{s.points}</p>
              </li>
            );
          })}
        </ul>
        {profile && mine && (
          <p className="mt-4 text-sm text-chalk/70">
            Your rank on this device: <span className="font-semibold text-chalk">{rank(profile)}</span>.
          </p>
        )}
      </section>

      <section className="well mt-12 p-6 sm:p-8" aria-labelledby="feather-title">
        <h2 id="feather-title" className="font-serif text-2xl font-medium">
          One loose end
        </h2>
        <p className="mt-3 font-serif text-[1.1875rem] leading-relaxed italic text-chalk/90">{reveal.feather}</p>
        {profile && (
          <p className="mt-3 text-sm text-chalk/70">
            The Magpie file: {profile.feathers.length} of {CASE_ORDER.length} feathers found.
          </p>
        )}
      </section>

      <section className="mt-12" aria-labelledby="next-title">
        <h2 id="next-title" className="font-serif text-3xl font-medium">
          Keep the table together
        </h2>
        {view.you.isHost ? (
          <>
            <p className="mt-2 text-chalk/75">Deal another case to the same table. Everyone stays seated.</p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {next.map((id) => (
                <li key={id}>
                  <button className="btn btn-wax h-auto w-full flex-col gap-1 rounded-2xl py-4" disabled={busy} onClick={() => deal(id)}>
                    <span className="font-serif text-xl font-medium">{CASE_TITLES[id]}</span>
                    <span className="text-sm font-normal opacity-85">
                      {view.played.includes(id) ? "Played at this table" : "Deal this case"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-2 text-chalk/75" role="status">
            {host?.name ?? "The host"} can deal the next case. Stay here and you will be dealt in.
          </p>
        )}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button className="btn btn-line" onClick={tell}>
            Tell your friends how it went
          </button>
          <Link href="/" className="btn btn-line">
            Leave the table
          </Link>
        </div>
      </section>
    </main>
  );
}

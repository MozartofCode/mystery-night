"use client";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Seal } from "@/components/Seal";
import { share } from "@/lib/client";
import { MAX_PLAYERS, type RoomView } from "@/lib/types";
import type { Act } from "./parts";

export function Lobby({ view, act, toast }: { view: RoomView; act: Act; toast: (m: string) => void }) {
  const [qr, setQr] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const playing = view.players.filter((p) => !p.spectator);
  const host = view.players.find((p) => p.isHost);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const link = `${window.location.origin}/play/${view.code}`;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the page address is only known in the browser
    setUrl(link);
    QRCode.toString(link, { type: "svg", margin: 0, color: { dark: "#1d1a16", light: "#0000" } })
      .then(setQr)
      .catch(() => setQr(""));
  }, [view.code]);

  const invite = async () => {
    const r = await share({
      title: "Mystery Night",
      text: `You are invited to a murder: ${view.case.title}. Join my table:`,
      url,
    });
    if (r === "copied") toast("Invite link copied. Paste it to your friends.");
    if (r === "failed") toast(`Could not share. Tell your friends the code: ${view.code}`);
  };

  const start = async () => {
    setBusy(true);
    const err = await act({ type: "start" });
    setBusy(false);
    if (err) toast(err);
  };

  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 content-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_22rem] lg:py-10">
      <section className="paper invitation settle px-6 py-9 text-center sm:px-10" aria-labelledby="lobby-title">
        <p className="font-serif text-lg italic text-ink-soft">Tonight&rsquo;s case</p>
        <h1 id="lobby-title" className="mt-1 font-serif text-[clamp(1.9rem,6vw,2.6rem)] leading-[1.05] font-medium italic">
          {view.case.title}
        </h1>
        <p className="mx-auto mt-3 max-w-md font-serif text-lg leading-snug text-ink-soft">{view.case.tagline}</p>

        <div className="mx-auto mt-8 flex max-w-sm items-center justify-center gap-6">
          {qr && (
            <div
              className="size-28 shrink-0"
              role="img"
              aria-label="QR code that opens this table"
              dangerouslySetInnerHTML={{ __html: qr }}
            />
          )}
          <div className="text-left">
            <p className="text-sm text-ink-soft">Table code</p>
            <p className="font-serif text-4xl font-semibold tracking-[0.18em]" data-testid="room-code">
              {view.code}
            </p>
            <p className="mt-1 text-sm text-ink-soft">Scan, or share the link.</p>
          </div>
        </div>

        <div className="mx-auto mt-8 flex max-w-xs flex-col gap-3">
          <button className="btn btn-ink" onClick={invite}>
            Invite friends
          </button>
          {view.you.isHost ? (
            <button className="btn btn-wax" onClick={start} disabled={busy}>
              {busy ? "Starting…" : playing.length === 1 ? "Start the case alone" : "Start the case"}
            </button>
          ) : (
            <p className="rounded-full bg-ink/5 px-4 py-3 text-sm text-ink-soft" role="status">
              {view.you.spectator ? "You are watching. " : "You are seated. "}
              {host ? `${host.name} starts the case.` : "Waiting for a host."}
            </p>
          )}
        </div>
      </section>

      <aside className="space-y-6">
        <section className="well p-5" aria-labelledby="seats-title">
          <h2 id="seats-title" className="font-serif text-xl font-medium">
            At the table ({playing.length} of {MAX_PLAYERS})
          </h2>
          <ul className="mt-4 space-y-3">
            {playing.map((p) => (
              <li key={p.id} className="settle flex items-center gap-3">
                <Seal seal={p.seal} name={p.name} size={40} dim={!p.online} />
                <span className="font-medium">
                  {p.name}
                  {p.id === view.you.id && <span className="font-normal text-chalk/60"> (you)</span>}
                </span>
                {p.isHost && <span className="ml-auto text-xs text-brass">Host</span>}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-relaxed text-chalk/60">
            {playing.length === 1
              ? "You can play alone, or wait for friends to join with the link."
              : "Start whenever everyone is seated. Latecomers can still watch."}
          </p>
        </section>

        <section className="well p-5" aria-labelledby="who-title">
          <h2 id="who-title" className="font-serif text-xl font-medium">
            How it works
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-chalk/75">
            <li>Three rounds. Two actions each round.</li>
            <li>What you find is private until you share it.</li>
            <li>At the end, everyone names who, why and how.</li>
          </ul>
        </section>
      </aside>
    </main>
  );
}

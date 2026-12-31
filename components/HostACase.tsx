"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, setToken } from "@/lib/client";
import type { PublicCase } from "@/lib/types";
import { SeatForm } from "./SeatForm";

// The case shelf on the landing page. Picking a case opens a small sheet for name and seal.
export function HostACase({ cases }: { cases: PublicCase[] }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState<PublicCase | null>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (picked && !d.open) d.showModal();
    if (!picked && d.open) d.close();
  }, [picked]);

  return (
    <>
      <ul className="grid gap-6 md:grid-cols-3">
        {cases.map((c, i) => (
          <li key={c.id} className="flex">
            <article
              className="paper flex w-full flex-col p-6"
              style={{ transform: `rotate(${[-0.8, 0.5, -0.4][i % 3]}deg)` }}
            >
              <div className="flex items-center gap-2 text-sm font-medium text-ink-soft">
                <span className="inline-block size-3 rounded-full" style={{ background: c.felt }} aria-hidden />
                {c.genre}
              </div>
              <h3 className="mt-3 font-serif text-[1.7rem] leading-[1.1] font-medium">{c.title}</h3>
              <p className="mt-3 font-serif text-lg leading-snug italic text-ink-soft">{c.tagline}</p>
              <p className="mt-4 text-sm text-ink-soft">
                {c.setting}. About {c.minutes} minutes, for 1 to 8 players.
              </p>
              <div className="mt-auto pt-6">
                <button className="btn btn-wax w-full" onClick={() => setPicked(c)}>
                  Host this case
                </button>
              </div>
            </article>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        onClose={() => setPicked(null)}
        onClick={(e) => e.target === dialog.current && setPicked(null)}
        aria-labelledby="host-title"
        className="paper m-auto w-[min(92vw,26rem)] p-0 backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        {picked && (
          <div className="p-6">
            <p className="text-sm font-medium text-ink-soft">You are hosting</p>
            <h2 id="host-title" className="mt-1 font-serif text-2xl leading-tight font-medium">
              {picked.title}
            </h2>
            <div className="mt-5">
              <SeatForm
                cta="Open the table"
                busyLabel="Opening the table…"
                onSubmit={async ({ name, seal }) => {
                  const res = await api<{ code: string; token: string }>("/api/rooms", {
                    body: { caseId: picked.id, name, seal },
                  });
                  if (!res.ok) return res.error;
                  setToken(res.data.code, res.data.token);
                  // Close the sheet before leaving. Next keeps this page alive in the background
                  // for back navigation, and an open modal there would block the next page.
                  dialog.current?.close();
                  router.push(`/play/${res.data.code}`);
                  return null;
                }}
              >
                <button type="button" className="btn btn-ink w-full" onClick={() => setPicked(null)}>
                  Cancel
                </button>
              </SeatForm>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

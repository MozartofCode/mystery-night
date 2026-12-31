"use client";
import { useEffect, useState } from "react";
import { getProfile, rank, type Profile } from "@/lib/client";
import type { PublicCase } from "@/lib/types";

// This device's record. Lives in local storage only; shown once there is something to show.
export function Record({ cases }: { cases: PublicCase[] }) {
  const [p, setP] = useState<Profile | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- local storage is only readable after mount
  useEffect(() => setP(getProfile()), []);
  if (!p || Object.keys(p.solved).length === 0) return null;
  const all = cases.every((c) => p.feathers.includes(c.id));
  return (
    <section aria-labelledby="record-title" className="mx-auto mt-20 w-full max-w-3xl px-5">
      <div className="well p-6 sm:p-8">
        <h2 id="record-title" className="font-serif text-2xl font-medium">
          Your record: {rank(p)}
        </h2>
        <ul className="mt-4 divide-y divide-chalk/10">
          {cases.map((c) => (
            <li key={c.id} className="flex items-baseline justify-between gap-4 py-2.5">
              <span className="font-serif text-lg">{c.title}</span>
              <span className="text-sm text-chalk/70 tabular-nums">
                {c.id in p.solved ? `${p.solved[c.id]} of 100` : "Not played"}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-5 font-serif text-lg leading-relaxed italic text-chalk/85">
          {all
            ? "Three feathers, three deaths, and each feather was left before the crime. You have not caught the Magpie. You have only proved there is one. The next invitation will be addressed to you by name."
            : `The Magpie file: ${p.feathers.length} of ${cases.length} feathers found. Play every case to open it.`}
        </p>
      </div>
    </section>
  );
}

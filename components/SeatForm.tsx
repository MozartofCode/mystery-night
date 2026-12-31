"use client";
import { useEffect, useState } from "react";
import { getProfile, saveProfile } from "@/lib/client";
import { MAX_NAME } from "@/lib/types";
import { SealPicker } from "./SealPicker";

// Name and seal: the only two things anyone is ever asked for.
export function SeatForm({
  cta,
  busyLabel,
  onSubmit,
  children,
}: {
  cta: string;
  busyLabel: string;
  onSubmit: (seat: { name: string; seal: number }) => Promise<string | null>;
  children?: React.ReactNode;
}) {
  const [name, setName] = useState("");
  const [seal, setSeal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const p = getProfile();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring this device's saved name after mount
    setName(p.name);
    setSeal(p.name ? p.seal : Math.floor(Math.random() * 8));
  }, []);

  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const clean = name.trim();
        if (!clean) return setError("Type a name to join.");
        setBusy(true);
        setError(null);
        saveProfile({ name: clean, seal });
        const err = await onSubmit({ name: clean, seal });
        if (err) {
          setError(err);
          setBusy(false);
        }
      }}
    >
      <div>
        <label htmlFor="seat-name" className="text-sm font-medium text-ink-soft">
          Your name at the table
        </label>
        <input
          id="seat-name"
          className="field mt-2"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={MAX_NAME}
          autoComplete="nickname"
          autoCapitalize="words"
          enterKeyHint="go"
          placeholder="Detective…"
          aria-describedby={error ? "seat-error" : undefined}
          aria-invalid={Boolean(error)}
        />
      </div>
      <SealPicker value={seal} onChange={setSeal} name={name} />
      {error && (
        <p id="seat-error" role="alert" className="text-sm font-medium text-wax-deep">
          {error}
        </p>
      )}
      <button className="btn btn-wax w-full" disabled={busy}>
        {busy ? busyLabel : cta}
      </button>
      {children}
    </form>
  );
}

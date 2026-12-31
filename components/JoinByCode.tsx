"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function JoinByCode() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const clean = code.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5);
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (clean.length === 5) router.push(`/play/${clean}`);
      }}
    >
      <label htmlFor="join-code" className="sr-only">
        Table code
      </label>
      <input
        id="join-code"
        className="field text-center font-semibold tracking-[0.3em] uppercase placeholder:tracking-normal placeholder:font-normal placeholder:normal-case"
        value={clean}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Table code"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        inputMode="text"
        enterKeyHint="go"
      />
      <button className="btn btn-ink shrink-0" disabled={clean.length !== 5}>
        Join
      </button>
    </form>
  );
}

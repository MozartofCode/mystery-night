"use client";
import { Seal, SEALS } from "./Seal";

export function SealPicker({
  value,
  onChange,
  name,
}: {
  value: number;
  onChange: (n: number) => void;
  name: string;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink-soft">Your seal</legend>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup">
        {SEALS.map((s, i) => (
          <label
            key={s.name}
            className={`cursor-pointer rounded-full p-1 transition ${
              value === i ? "bg-ink/10 ring-2 ring-ink" : "hover:bg-ink/5"
            }`}
          >
            <input
              type="radio"
              name="seal"
              className="sr-only"
              checked={value === i}
              onChange={() => onChange(i)}
              aria-label={s.name}
            />
            <Seal seal={i} name={name || "?"} size={40} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

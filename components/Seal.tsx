// A wax seal with the player's initial pressed into it. Every player at the table is one.

export const SEALS = [
  { name: "Oxblood", fill: "#a4262c", deep: "#6f161b" },
  { name: "Navy", fill: "#2f4a8a", deep: "#1b2c57" },
  { name: "Mustard", fill: "#c8922a", deep: "#8a6114" },
  { name: "Plum", fill: "#7a3b78", deep: "#4c224b" },
  { name: "Teal", fill: "#1f8a86", deep: "#125957" },
  { name: "Rose", fill: "#c8607a", deep: "#8c3a50" },
  { name: "Slate", fill: "#5d6672", deep: "#383f48" },
  { name: "Copper", fill: "#b8623a", deep: "#7c3d20" },
];

// Twelve soft lobes around the rim, like wax that spread under the stamp.
const RIM = Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * Math.PI * 2;
  const r = i % 2 ? 46 : 49.5;
  return `${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`;
});
const PATH =
  `M${RIM[0]} ` +
  RIM.map((_, i) => {
    const next = RIM[(i + 1) % RIM.length];
    const a = ((i + 0.5) / 24) * Math.PI * 2;
    const r = 50.5;
    return `Q${50 + Math.cos(a) * r},${50 + Math.sin(a) * r} ${next}`;
  }).join(" ") +
  "Z";

export function Seal({
  seal,
  name,
  size = 44,
  dim = false,
  title,
}: {
  seal: number;
  name?: string;
  size?: number;
  dim?: boolean;
  title?: string;
}) {
  const s = SEALS[Math.abs(seal) % SEALS.length];
  const letter = (name ?? "").trim().charAt(0).toUpperCase();
  const id = `seal-${seal % SEALS.length}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={{ opacity: dim ? 0.45 : 1, flex: "none", filter: "drop-shadow(0 2px 2px rgb(0 0 0 / .45))" }}
    >
      <defs>
        <radialGradient id={id} cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor={s.fill} stopOpacity="1" />
          <stop offset="0.55" stopColor={s.fill} />
          <stop offset="1" stopColor={s.deep} />
        </radialGradient>
      </defs>
      <path d={PATH} fill={`url(#${id})`} />
      <circle cx="50" cy="50" r="33" fill="none" stroke={s.deep} strokeWidth="2.5" opacity="0.7" />
      <circle cx="50" cy="50" r="33" fill="none" stroke="#fff" strokeWidth="1" opacity="0.18" transform="translate(-1 -1)" />
      {letter && (
        <text
          x="50"
          y="52"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="var(--font-serif)"
          fontSize="42"
          fontWeight="600"
          fill={s.deep}
          stroke="#fff"
          strokeOpacity="0.16"
          strokeWidth="0.8"
        >
          {letter}
        </text>
      )}
    </svg>
  );
}

// Cuts the recorded game into the promo: promo/mystery-night-16x9.mp4 and promo/mystery-night-9x16.mp4.
// Needs promo/raw from record.mjs, ffmpeg on the PATH, and the app running (for its fonts).
//   node promo/build.mjs [app-url] [address-to-show-on-the-end-card] [intro-16x9.mp4] [intro-9x16.mp4]
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3100";
const address = process.argv[3] ?? "";
const intros = { wide: process.argv[4], tall: process.argv[5] };
const raw = "promo/raw";
const tmp = "promo/raw/build";
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
const m = JSON.parse(readFileSync(`${raw}/marks.json`, "utf8"));

const scenes = [
  { from: m.host, to: m.join, speed: 1.2, text: ["One person opens a table."] },
  { from: m.join, to: m.briefing, speed: 1.2, text: ["Friends join from a link.", "No app. No account."] },
  { from: m.deal, to: m.search, speed: 1.2, text: ["Everyone is dealt clues", "nobody else can see."] },
  { from: m.search, to: m.question, speed: 1.2, text: ["Search the house."] },
  { from: m.question, to: m.share, speed: 1.3, text: ["Question the suspects", "in your own words."] },
  { from: m.share, to: m.shareEnd, speed: 1.7, text: ["Share what you found.", "Or keep it to yourself."] },
  { from: m.accuse, to: m.reveal, speed: 1.4, text: ["Name who, why and how."] },
  { from: m.reveal, to: m.end, speed: 1.2, text: ["Then the truth comes out."] },
];

const formats = {
  wide: { w: 1920, h: 1080, ph: 860, pw: 398, y: 190, xs: [293, 761, 1229], who: ["ada", "ben", "cy"], cap: 190, size: 58, card: 104 },
  tall: { w: 1080, h: 1920, ph: 1558, pw: 720, y: 310, xs: [180], who: ["ada"], cap: 310, size: 64, card: 112 },
};

// Still images (backgrounds, captions, title cards) are drawn by the browser so they use the app's own fonts.
const browser = await chromium.launch();
async function still(file, f, html) {
  const page = await browser.newPage({ viewport: { width: f.w, height: f.h } });
  await page.goto(base);
  await page.evaluate(
    ({ html, f }) => {
      document.body.innerHTML = html;
      document.body.style.cssText = `margin:0;width:${f.w}px;height:${f.h}px;overflow:hidden;position:relative;color:#f3ecdc;background:radial-gradient(circle at 50% 25%,#1f4d3f 0%,#14382d 55%,#0c241d 100%)`;
    },
    { html, f },
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file });
  await page.close();
}
const serif = "font-family:var(--font-newsreader),Georgia,serif;font-style:italic;font-weight:500";
const stage = (f, lines) =>
  `<div style="position:absolute;left:0;top:0;width:100%;height:${f.cap}px;display:flex;flex-direction:column;align-items:center;justify-content:center;${serif};font-size:${f.size}px;line-height:1.15">${lines.map((l) => `<div>${l}</div>`).join("")}</div>` +
  f.xs.map((x) => `<div style="position:absolute;left:${x - 12}px;top:${f.y - 12}px;width:${f.pw + 24}px;height:${f.ph + 24}px;border-radius:38px;background:#08130f;box-shadow:0 30px 60px rgba(0,0,0,.45),0 0 0 2px rgba(201,165,90,.35)"></div>`).join("");
const card = (f, big, small) =>
  `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 8%">
     <div style="${serif};font-size:${f.card}px;line-height:1.05">${big}</div>
     <div style="font-family:var(--font-schibsted),sans-serif;font-size:${Math.round(f.card * 0.36)}px;margin-top:${Math.round(f.card * 0.5)}px;opacity:.85">${small}</div>
   </div>`;

const ff = (args) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });
const enc = ["-r", "30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-an"];
const fade = (d) => `fade=t=in:st=0:d=0.25,fade=t=out:st=${(d - 0.25).toFixed(2)}:d=0.25`;

for (const [name, f] of Object.entries(formats)) {
  const parts = [];
  const cardClip = async (id, big, small, secs) => {
    await still(`${tmp}/${name}-${id}.png`, f, card(f, big, small));
    ff(["-loop", "1", "-t", String(secs), "-i", `${tmp}/${name}-${id}.png`, "-vf", fade(secs), ...enc, `${tmp}/${name}-${id}.mp4`]);
    parts.push(`${name}-${id}.mp4`);
  };

  if (intros[name] && existsSync(intros[name])) {
    ff(["-i", intros[name], "-vf", `scale=${f.w}:${f.h}:force_original_aspect_ratio=increase,crop=${f.w}:${f.h},setsar=1`, ...enc, `${tmp}/${name}-intro.mp4`]);
    parts.push(`${name}-intro.mp4`);
  }
  await cardClip("title", name === "tall" ? "You are invited<br>to a murder." : "You are invited to a murder.", "Mystery Night. A murder mystery for your table.", 2.6);

  for (const [i, s] of scenes.entries()) {
    const png = `${tmp}/${name}-s${i}.png`;
    await still(png, f, stage(f, s.text));
    const d = (s.to - s.from) / s.speed;
    const inputs = ["-loop", "1", "-t", d.toFixed(2), "-i", png];
    for (const who of f.who) inputs.push("-ss", s.from.toFixed(2), "-t", (s.to - s.from).toFixed(2), "-i", `${raw}/${who}.webm`);
    let graph = "";
    let last = "0:v";
    f.who.forEach((_, k) => {
      graph += `[${k + 1}:v]setpts=PTS/${s.speed},crop=iw/2:ih/2:0:0,scale=${f.pw}:${f.ph}:flags=lanczos[p${k}];[${last}][p${k}]overlay=${f.xs[k]}:${f.y}:shortest=0[o${k}];`;
      last = `o${k}`;
    });
    graph += `[${last}]${fade(d)}[out]`;
    ff([...inputs, "-filter_complex", graph, "-map", "[out]", "-t", d.toFixed(2), ...enc, `${tmp}/${name}-s${i}.mp4`]);
    parts.push(`${name}-s${i}.mp4`);
  }

  await cardClip("end", "Who did it?", `Free. In your browser. One to eight players.${address ? `<br><span style="color:#c9a55a">${address}</span>` : ""}`, 3.2);

  writeFileSync(`${tmp}/${name}.txt`, parts.map((p) => `file '${p}'`).join("\n"));
  const out = `promo/mystery-night-${name === "wide" ? "16x9" : "9x16"}.mp4`;
  ff(["-f", "concat", "-safe", "0", "-i", `${tmp}/${name}.txt`, "-c", "copy", "-movflags", "+faststart", out]);
  console.log(out);
}
await browser.close();

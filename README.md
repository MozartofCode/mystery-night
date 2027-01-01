# Mystery Night

A free murder mystery game for one to eight players. One person picks a case and shares a link; everyone joins from their own phone with just a name. Players search rooms, question suspects in their own words, decide what to share with the table, then seal an accusation: who, why and how. A case takes about 25 minutes.

No accounts, no email, no payments, no ads. Tables are deleted after 24 hours.

## What is in the box

- Three original cases: **The Last Toast at Halloran House** (classic mystery), **Dead Air** (horror), **Extra Time** (sport). A thread runs through all three for people who play the set.
- Private clues. What you find is yours until you put it on the shared evidence board.
- Suspects you can question in free text. An AI voices them; the facts come from a written case file.
- Solo play, late joiners as spectators, host takeover if the host drops, and "next case, same table".
- A detective record kept on the player's own device.
- How to play, privacy and terms pages.

## Run it locally

Requires Node 22 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no environment variables set, tables are held in memory and suspects answer with their written lines, so the whole game works offline. Open the same table in a second browser window (or a private window) to play as a second person.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit tests: rules, case files, privacy of clues, spending guards |
| `npm run test:e2e` | Browser tests: a full three-player game at desktop and phone sizes. They expect written suspect lines (`MN_SCRIPTED=1`) and cannot open tables on the live site, where the bot check stops them. To play a whole game on the live site, open a table by hand and run `node tests/live.mjs` (see the top of that file). Uses the dev server on port 3000 if one is running, otherwise starts one. First run: `npx playwright install chromium` |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types and run TypeScript |

### Environment variables

Copy `.env.example` to `.env.local`. All are optional locally.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Public address, used for share links and the share image |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional. If set, shown on the privacy and terms pages |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `MN_SERVER_SECRET` | Set all three to store tables in Supabase instead of memory |
| `GROQ_API_KEY` | Turns AI voices on using Groq (free tier). Used first when set |
| `MN_GROQ_MODEL` | Groq model id (default `openai/gpt-oss-120b`) |
| `AI_GATEWAY_API_KEY`, `MN_USE_GATEWAY` | Alternative: Vercel AI Gateway. Set the key locally, or `MN_USE_GATEWAY=1` on Vercel (needs billing set up on the Vercel account) |
| `MN_MODEL` | Gateway model id |
| `MN_SCRIPTED` | `1` turns AI voices off everywhere (kill switch) |
| `MN_AI_DAILY_LIMIT` | AI answers allowed per day before suspects fall back to written lines (default 1500) |
| `MN_ROOMS_PER_VISITOR`, `MN_ROOMS_PER_DAY` | Daily caps on tables opened (defaults 20 and 3000) |

## Deploy

The app is a standard Next.js project and deploys to Vercel as is.

1. **Database.** In a Supabase project, run `db/migrations/001_init.sql`. It creates a private `mn` schema, four functions, and a cleanup job that runs every 30 minutes.
2. **Server secret.** Generate a long random string. Store its SHA-256 hash in the database, and the string itself in Vercel:

   ```sql
   insert into mn.config (id, secret_hash)
   values (1, encode(sha256(convert_to('YOUR-SECRET', 'utf8')), 'hex'));
   ```

3. **Vercel.** Create a project from this folder and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `MN_SERVER_SECRET` and `NEXT_PUBLIC_SITE_URL`. Add `GROQ_API_KEY` for AI voices. Turn on Web Analytics. BotID needs no key on Vercel.
4. **Check.** Open a table on the live site, join from a second browser, play to the reveal.

A single server instance can run without Supabase, but on Vercel the database is required: requests land on different instances, and memory is not shared between them.

## Add a case

A case is one TypeScript file in `cases/`. Copy an existing one, then:

1. Write the solution first: culprit, motive, method, the story of what happened, and the three cards that prove it.
2. Write five suspects. Each gets a voice, what they know, what they hide, and testimony cards (some gated behind a card the player must already hold).
3. Write five locations and their clues, with the round each opens in.
4. Write the dealt cards for each round.
5. Register it in `cases/index.ts` and add it to the `CASES` list in `tests/engine.test.ts`.

`npm test` then checks the file for you: every clue can be reached, the culprit's own notes contain no confession, and one player can gather the proof within a single game.

## Promo material

The two videos in `promo/` are cut from a real recorded game: `node promo/record.mjs` records it and `node promo/build.mjs <app-url> <address>` cuts it (both need `ffmpeg`). `node promo/shots.mjs promo/shots` plays a solo game on a phone-sized screen against the running dev server and saves a screenshot of every stage.

## Project layout

```
app/          pages and API routes
cases/        the three case files (server only)
components/   interface: landing, lobby, play, reveal
game/         rules engine and the per-player view builder (pure functions)
narrator/     suspect voices: AI through the gateway, with written fallback
lib/          storage, shared types, server and browser helpers
db/           SQL migration
tests/        unit tests and browser tests
docs/         DESIGN.md (how and why it is built), LAUNCH.md (getting players)
```

## Notes

- The privacy and terms pages are sensible templates, not legal advice. Have them reviewed if the game grows.
- Suspect answers are AI-generated and can be wrong. Cards are always from the case file. The how-to-play page tells players this.

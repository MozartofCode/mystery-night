# Mystery Night

A free murder mystery game for one to eight players, played in the browser.

**Play it: https://mystery-night-kappa.vercel.app**

One person picks a case and shares a link. Everyone joins from their own phone with just a name. Players search rooms, question suspects in their own words, decide what to share with the table, then seal an accusation: who, why and how. A case takes about 25 minutes.

No accounts, no email, no payments, no ads. Tables are deleted after 24 hours.

![A 45-second tour of a three-player game](docs/images/clip.gif)

Full-quality video: [landscape](promo/mystery-night-16x9.mp4), [vertical](promo/mystery-night-9x16.mp4).

| Join a table | Question a suspect | Share evidence | Accuse |
|---|---|---|---|
| <img src="docs/images/lobby.jpg" width="200" alt="The lobby on a phone, with a table code and the players seated"> | <img src="docs/images/question.jpg" width="200" alt="A suspect answering a typed question, and the card it earned"> | <img src="docs/images/table.jpg" width="200" alt="The shared evidence board and table talk"> | <img src="docs/images/accuse.jpg" width="200" alt="Choosing who did it, why and how"> |

![The home page](docs/images/home.jpg)
![The three cases](docs/images/cases.jpg)
![The reveal, with each detective's score](docs/images/reveal.jpg)

## What is in it

- **Three original cases:** The Last Toast at Halloran House (classic mystery), Dead Air (horror) and Extra Time (sport). A thread runs through all three.
- **Private clues.** What you find is yours until you put it on the shared evidence board.
- **Suspects you question in free text.** An AI voices them; every clue comes word for word from a written case file, so the AI cannot invent or lose evidence.
- **Three rounds, two actions each,** then sealed accusations and a scored reveal.
- **Solo play,** late joiners as spectators, host takeover if the host drops, and "next case, same table".
- **A detective record** kept on the player's own device.

## How it is built

- **Next.js** (App Router, TypeScript, Tailwind) on Vercel.
- **Supabase Postgres** holds each table as one document. The public key can do nothing by itself: all access goes through four functions that require a server secret.
- **Supabase Realtime** sends a content-free "something changed" ping; each browser then fetches its own view.
- **One function, `buildView`, shapes what a browser receives,** which is how other players' cards and the solution stay private.
- **Groq** (free tier) voices the suspects, with written lines as the fallback whenever the AI is off, over its limit or failing.

The reasoning behind each choice, and the security review, are in [docs/DESIGN.md](docs/DESIGN.md). Ideas for finding players are in [docs/LAUNCH.md](docs/LAUNCH.md).

## Run it locally

Requires Node 22 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no environment variables set, tables are held in memory and suspects answer with their written lines, so the whole game works offline. Open the same table in a private window to play as a second person.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm test` | Unit tests: rules, case files, privacy of clues, spending guards |
| `npm run test:e2e` | Browser tests: a full three-player game at desktop and phone sizes, against a local server with written suspect lines (`MN_SCRIPTED=1`). First run: `npx playwright install chromium` |
| `npm run lint`, `npm run typecheck` | ESLint and TypeScript |

To play a whole game on the live site, open a table by hand and run `node tests/live.mjs` (instructions at the top of that file). The live bot check stops automated browsers from opening tables themselves.

## Environment variables

Copy `.env.example` to `.env.local`. All are optional locally.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Public address, used for share links and the share image |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Contact address shown on the privacy and terms pages |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `MN_SERVER_SECRET` | Set all three to store tables in Supabase instead of memory |
| `GROQ_API_KEY`, `MN_GROQ_MODEL` | Turns AI voices on through Groq (default model `openai/gpt-oss-120b`) |
| `AI_GATEWAY_API_KEY`, `MN_USE_GATEWAY`, `MN_MODEL` | Alternative to Groq: Vercel AI Gateway. Set the key locally, or `MN_USE_GATEWAY=1` on Vercel |
| `MN_SCRIPTED` | `1` turns AI voices off everywhere |
| `MN_AI_DAILY_LIMIT`, `MN_AI_PER_VISITOR` | AI answers a day for the whole site and for one visitor (defaults 1500 and 300) |
| `MN_ROOMS_PER_VISITOR`, `MN_ROOMS_PER_DAY` | Tables opened a day (defaults 20 and 3000) |
| `MN_LOOKUPS_PER_VISITOR` | Table lookups and joins a day for someone with no seat (default 5000) |

## Deploy

1. **Database.** In a Supabase project, run `db/migrations/001_init.sql`. It creates a private `mn` schema, four functions and a cleanup job.
2. **Server secret.** Generate a long random string. Store its SHA-256 hash in the database, and the string itself in Vercel:

   ```sql
   insert into mn.config (id, secret_hash)
   values (true, encode(sha256(convert_to('YOUR-SECRET', 'utf8')), 'hex'));
   ```

3. **Vercel.** Create a project from this repository and set the three Supabase variables, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL` and `GROQ_API_KEY`. Turn on Web Analytics. BotID needs no key.
4. **Check.** Open a table on the live site, join from a second browser and play to the reveal.

On Vercel the database is required: requests land on different instances, and memory is not shared between them.

## Add a case

A case is one TypeScript file in `cases/`. Copy an existing one, then:

1. Write the solution first: culprit, motive, method, the story, and the three cards that prove it.
2. Write five suspects, each with a voice, what they know, what they hide, and testimony cards.
3. Write five locations and their clues, with the round each opens in.
4. Write the dealt cards for each round.
5. Register it in `cases/index.ts` and add it to the `CASES` list in `tests/engine.test.ts`.

`npm test` then checks that every clue can be reached, the culprit's notes contain no confession, and one player can gather the proof within a single game.

## Project layout

```
app/          pages and API routes
cases/        the three case files (server only)
components/   interface: landing, lobby, play, reveal
game/         rules engine and the per-player view builder
narrator/     suspect voices, with written fallback
lib/          storage, shared types, server and browser helpers
db/           SQL migration
tests/        unit tests, browser tests, live full-game check
promo/        promo videos and the scripts that record and cut them
docs/         DESIGN.md, LAUNCH.md, images
```

## Notes

- The privacy and terms pages are sensible templates, not legal advice.
- Suspect answers are AI-generated and can be wrong. Cards always come from the case file, and the how-to-play page tells players so.
- The promo videos are cut from a real recorded game: `node promo/record.mjs <app-url>` records it and `node promo/build.mjs <app-url> <address>` cuts it. Both need `ffmpeg`.

## License

[MIT](LICENSE). The code, the three cases and the promo material are free to use, change and share, as long as the copyright notice stays with them.

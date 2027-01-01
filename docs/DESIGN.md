# Design notes

How Mystery Night is built, and why. Written for whoever maintains it next.

## What the product is for

Most AI story apps are one person typing to one character with no rules and no ending. Mystery Night goes the other way on each point, and each choice shaped the build:

| Choice | Why | What it meant for the build |
|---|---|---|
| A table of people, not one person | Game night is a habit people already have, and every game needs invitations, so the game spreads itself | Rooms, share links, QR codes, per-player private state |
| Real rules and a real ending | A game you can win or lose is worth replaying and worth arguing about | A rules engine separate from the AI; written solutions; scoring |
| Stories that continue | A reason to come back with the same people | Three cases with a shared thread; "next case, same table"; a record on the device |
| Mystery, horror and sport | Genres with ready-made fans that chat-style apps serve poorly | Case files are data, so a new genre is a new file, not new code |
| Free, no sign-up | The player who is invited must be playing within seconds | No accounts anywhere; identity is a seat token; strict cost limits |

## The shape of the system

```
Browser  ──►  Next.js route handlers  ──►  Store (memory or Supabase)
   ▲                 │   │
   │                 │   └──►  AI model (suspect voices only)
   └── "changed" ping (Supabase Realtime), then refetch own view
```

- **One room is one JSON document** with a version number. The rules engine (`game/engine.ts`) is a set of pure functions that take the document and change it.
- **Every write is compare-and-swap.** A handler reads the room, applies a rule, and writes back only if the version is unchanged, retrying a few times if not. Two players acting at once cannot overwrite each other, and there are no locks to leak.
- **Two stores behind one interface** (`lib/store.ts`): memory for local work and tests, Supabase for production. Nothing else in the code knows which one is in use.

Why a document and not tables for players, events and votes: a room is small, short-lived and always read whole. One row means one read per request, one atomic write, trivial cleanup, and rules that can be tested without a database.

## The case file is the truth; the AI is a voice

Each case is hand-written data: the solution, the suspects, the locations, every clue. The rules engine decides what a player finds and when.

The AI does one job: when a player questions a suspect, it phrases the answer in that suspect's voice. It is given that one suspect's notes. When the player has earned a piece of testimony, the model writes only a one-line reaction and the game appends the testimony word for word from the case file, so a weak or distracted model can never drop a clue. It is never given the solution, so it has nothing to leak, and it cannot hand out evidence, because evidence is a card and cards come from the engine.

Consequences:

- **A wrong AI answer cannot break a case.** Players are told: when a suspect and a card disagree, trust the card.
- **The game runs without the AI.** Every suspect has written lines. If the model is off, slow, over budget or failing, the written line is used and the player still gets their card (`narrator/voice.ts`). Tests and promo recordings use this mode, so they are identical every run.
- **Cases are checkable.** Tests walk each case file to prove every clue is reachable and a solo player can collect the proof in one game.

## Keeping clues private

A hidden-information game is only as good as its secrets, so the browser is treated as hostile.

- The solution exists only in server-only case files. It is never written to the database and never sent to a browser until the reveal.
- `buildView` (`game/view.ts`) is the single function that shapes data for a browser. It takes the room and one player's id and returns shared events plus only that player's private ones. Tests assert that one player's view never contains another's cards or any part of the solution.
- A player is a random token made on joining, kept in the browser and stored only as a hash. No names, emails or passwords.
- Realtime messages carry a version number and nothing else. A client that hears "changed" asks the server for its own view. Polling runs as well, so the game still works if realtime is blocked.

### Database access without a privileged key

The usual pattern is a service-role key on the server. This design does not need one:

- Tables live in a schema the public API does not expose, with row-level security on and no policies. The public key can read and write nothing directly.
- All access goes through four database functions. Each demands a server secret and compares its hash with the one stored in the database.
- The secret lives only in the server's environment. A leaked public key is harmless, and a leaked database dump does not reveal the secret.

## Keeping "free" affordable

The only real cost is AI calls, and the only way to cause many is to open many tables or ask many questions.

- Rules cap questions: two actions per player per round, three rounds.
- Questions and chat have length limits; answers have a token limit and a timeout.
- Per-visitor and global daily caps on new tables. The visitor key is a daily salted hash of the network address; the address is never stored.
- A global daily cap on AI answers. Past it, suspects use their written lines until the next day.
- `MN_SCRIPTED=1` turns AI off at once without a deploy of new code.
- A bot check on opening a table.

## Data and retention

- Stored: the room document (names, seals, cards found, questions, chat, accusations) and daily counters. Deleted by a scheduled database job 24 hours after the table opened.
- On the device: last name and seal, seat tokens, and the player's record.
- Analytics: page views only, without cookies.

## Interface decisions

- **Look:** a card table seen from above. Felt background (a different colour per case), paper cards, wax-seal buttons. A serif for the story, a plain sans for controls.
- **One line always says what to do next**, with at most one main button beside it.
- **Phone first.** Four tabs at the bottom on phones (story, investigate, cards, table); on wide screens the board and table talk sit beside the story.
- **Joining is a name and a tap.** Seals are picked for you and can be changed.
- **Motion with a purpose:** a dealt card turns over when tapped; the reveal is staged. Reduced-motion settings are respected.
- A new round brings every player back to the story so nobody misses the narration or their new card.

## Changes from the first plan

- **Table talk is always open during rounds** rather than being a separate phase between them. A separate phase would add a button press for the host and stop people talking while they investigate, which is when they most want to.
- **The host can end a round early**, so a table is never stuck waiting for someone who has stepped away.

## Left out on purpose

- Accounts, friends lists, payments. Each would slow down the first game.
- Voice and video. Tables are in a room or already on a call.
- AI-written cases. Hand-written cases can be proven solvable; generated ones cannot yet.
- Moderation tooling beyond limits and short retention. Tables are invite-only and vanish in a day; revisit if public tables are ever added.

## Known limits

- If the host and every other player leave mid-case, the table is simply abandoned and expires.
- Seat tokens live in one browser. Clearing site data or switching device means rejoining as a new player (or spectator, mid-case).
- The detective record can be edited by anyone who opens their browser tools. It is a keepsake, not a leaderboard.

## A note on Supabase's security advisor

The advisor flags the four `mn_*` functions as "security definer functions callable without signing in". That is the design, not an oversight: they are the only door into the private schema, and each one refuses to run without the server secret. The "row-level security on, no policies" notices on the `mn` tables are also intended; no policy means no direct access for anyone.

The database can be shared with other projects. Everything Mystery Night owns is the `mn` schema, the four `public.mn_*` functions and one scheduled job called `mn-cleanup`.

## Which AI model

Suspect voices use a Groq key when `GROQ_API_KEY` is set (the live site does, on Groq's free tier), and can use Vercel AI Gateway instead. Free tiers have tight rate limits; when one is hit the call fails and the suspect uses the written line, so players see a plainer answer rather than an error. If the game outgrows the free tier, move to a paid tier or the gateway by changing environment variables only.

When the provider refuses a call for being over its limit, or our own daily cap is reached, the player who asked sees a one-time notice ("try again in a few minutes" or "try again tomorrow") and the game carries on with written lines. The server also stops calling the provider for up to 15 minutes after a refusal.

## Security review (31 December 2026)

What was checked: every route handler, the database functions, what `buildView` sends to a browser, the dependency audit, git history for secrets, and the live site's responses to a stranger.

What was tightened:
- **Guessable table codes.** Codes are five letters so they can be read aloud, which leaves about three million combinations. Anyone without a seat now gets a daily allowance of lookups and joins (`MN_LOOKUPS_PER_VISITOR`), counted whether or not the table exists, so codes cannot be swept to find strangers' tables.
- **One visitor draining the AI allowance.** A per-visitor daily cap (`MN_AI_PER_VISITOR`) sits in front of the site-wide one.
- **Table talk without end.** A table holds at most 500 chat lines.
- **Look-alike names.** Invisible and direction-flipping characters are stripped from names and text.
- **Browser headers.** Pages cannot be framed by other sites, and content sniffing, plugins, foreign form targets and `<base>` tricks are off.

Known and accepted:
- The bot check on opening a table lets the request through if the check itself fails, so an outage there never closes the game; the per-visitor and daily caps still apply.
- Anyone who knows a table's code can subscribe to its "something changed" ping. The ping has no content.
- A player can try to talk a suspect into revealing what that suspect is hiding. That spoils their own game and nothing else: the model is never given the solution.
- There is no strict script policy (CSP `script-src`), because the framework's inline scripts would need per-request nonces. No page renders user text as HTML.

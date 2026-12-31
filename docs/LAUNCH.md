# Getting the first players

A plan for the first four weeks. The copy below is ready to paste; adjust the voice to yours. Replace `LINK` with the live address.

## The one thing to remember

Every game needs a host, and every host brings two to seven people. So the whole job is finding hosts: the person in a friend group who organises game night. Everything below is aimed at them.

## Before posting anything

- [ ] Play all three cases with real people at least once. Note where they got confused.
- [ ] Check the live site on an iPhone, an Android phone and a laptop.
- [ ] Put the promo video and three screenshots (invitation, a dealt card, the reveal) in one folder.
- [ ] Decide on a contact address and set `NEXT_PUBLIC_CONTACT_EMAIL`.

## Where hosts are

| Place | Who is there | What to post |
|---|---|---|
| Tabletop and board game communities (Reddit, Discord, BoardGameGeek) | People who already host | "I made a free one" post with the video. Read each community's self-promotion rules first |
| Murder mystery party groups (Facebook groups, Reddit) | People who buy boxed kits | The no-prep angle: nothing to print, nobody sits out as host |
| Discord servers with game nights | Remote friend groups | A table link dropped at game-night time |
| Short video (TikTok, Reels, Shorts) | Everyone else | The vertical promo; then a "we played it" reaction clip |
| Product Hunt, Hacker News (Show HN), indie maker communities | Early adopters, press | Launch-day post with the build story |
| Your own friends and family chats | Your first ten tables | A direct invitation to play tonight |

## Ready-to-paste copy

**One line**

> Mystery Night: a free murder mystery you play with friends from your phones. Share a link, question the suspects, name the killer. LINK

**Community post**

> I built a free murder mystery game for game nights and would love your honest feedback.
>
> One person opens a table and shares a link. Everyone joins from their phone with just a name: no app, no account. Each player gets private clues, can question suspects in their own words, and chooses what to tell the table. After three rounds everyone secretly names who did it, why and how.
>
> A case takes about 25 minutes and works for 1 to 8 players. There are three cases: a country house mystery, a horror story at a radio station, and one set at a football club.
>
> It is completely free and I am not collecting emails. LINK
>
> What I would most like to know: was anything confusing in the first two minutes?

**Short video caption**

> We accused the wrong person. Free murder mystery for your next game night, link in bio.

**Message to a friend**

> I made a murder mystery game. Takes 25 minutes, we each play on our phones. Free tonight? LINK

**Launch-day post (maker communities)**

> Mystery Night is a free multiplayer murder mystery that runs in the browser. I wanted a party game where an AI plays the suspects but cannot ruin the plot, so the cases are hand-written and the AI only voices the characters. No sign-up, tables self-delete after 24 hours. Built with Next.js and Supabase. Design notes are in the repo. LINK

## Four-week rhythm

- **Week 1: ten tables you can watch.** Friends, family, colleagues. Sit in. Fix what confuses people.
- **Week 2: communities.** One honest post per community, spaced out. Reply to every comment.
- **Week 3: video.** Post the promo, then real reaction clips. Ask players for permission before posting them.
- **Week 4: a new case.** Announce it everywhere you posted before. A new case is the best reason for a host to bring the group back.

After that, a steady rhythm of one new case every two to four weeks gives you something to announce each time.

## What to measure

Vercel Web Analytics shows page views without tracking people. The numbers worth watching:

| Question | Where to look |
|---|---|
| Are people arriving? | Views of `/` |
| Are they opening tables? | Views of `/play/...` compared with `/` |
| Are tables shared? | Visitors arriving directly on `/play/...` |
| Which posts worked? | Referrers |

For anything deeper (how many tables finish, average table size), add a small counter to the database later rather than a tracking script.

## When it grows

- Watch the AI provider's usage page and the daily limit; raise `MN_AI_DAILY_LIMIT` on purpose, not by accident.
- Have the privacy and terms pages reviewed.
- If you ever charge, charge the host for extra cases, never the guests. Guests playing free is what makes each game an advertisement.

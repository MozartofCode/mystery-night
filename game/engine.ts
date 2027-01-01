// The rules. Pure functions over a RoomDoc: no I/O, no clock except the `now` passed in.
// Every function mutates the doc it is given; callers pass a fresh copy (see lib/store.ts).

import {
  ACTIONS_PER_ROUND,
  MAX_CHAT,
  MAX_CHATS_PER_TABLE,
  MAX_NAME,
  MAX_PLAYERS,
  MAX_QUESTION,
  MAX_SPECTATORS,
  ROUNDS,
  SEAL_COUNT,
  type Accusation,
  type CaseFile,
  type GameEvent,
  type Player,
  type RoomDoc,
  type Score,
  type Testimony,
} from "@/lib/types";

export class GameError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export const HOST_AWAY_MS = 75_000;
export const ONLINE_MS = 45_000;

export function cleanName(raw: unknown): string {
  const name = String(raw ?? "")
    // Also drop invisible characters, so nobody can copy another player's name with a hidden one.
    .replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_NAME);
  if (!name) throw new GameError("Type a name to join.");
  return name;
}

export function cleanText(raw: unknown, max: number): string {
  const text = String(raw ?? "")
    // Control characters, and the ones that flip text direction.
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
  if (!text) throw new GameError("Type something first.");
  return text;
}

function push(doc: RoomDoc, now: number, e: Omit<GameEvent, "id" | "t" | "round">) {
  doc.seq += 1;
  doc.events.push({ id: doc.seq, t: now, round: doc.round, ...e });
}

export function newRoom(code: string, caseId: string, now: number): RoomDoc {
  return {
    code,
    caseId,
    phase: "lobby",
    round: 0,
    createdAt: now,
    seq: 0,
    played: [],
    players: [],
    events: [],
    accusations: {},
  };
}

export function addPlayer(
  doc: RoomDoc,
  p: { id: string; name: unknown; seal: unknown; tokenHash: string; watch?: boolean },
  now: number,
): Player {
  const name = cleanName(p.name);
  const active = doc.players.filter((x) => !x.spectator);
  const watchers = doc.players.filter((x) => x.spectator);
  // After the briefing, new arrivals watch rather than play: they missed dealt cards.
  const late = doc.phase !== "lobby" && doc.phase !== "briefing";
  const spectator = Boolean(p.watch) || late || active.length >= MAX_PLAYERS;
  if (spectator && watchers.length >= MAX_SPECTATORS) throw new GameError("This table is full.");
  if (doc.players.some((x) => x.name.toLowerCase() === name.toLowerCase()))
    throw new GameError("Someone at this table already has that name.");
  const seal = Number.isInteger(p.seal) ? Math.abs(Number(p.seal)) % SEAL_COUNT : 0;
  const player: Player = {
    id: p.id,
    name,
    seal,
    tokenHash: p.tokenHash,
    isHost: !doc.players.some((x) => x.isHost) && !spectator,
    spectator,
    joinedAt: now,
    lastSeen: now,
    actionsLeft: 0,
    clues: [],
  };
  doc.players.push(player);
  if (doc.phase !== "lobby")
    push(doc, now, { kind: "system", text: `${name} ${spectator ? "is watching" : "joined the table"}.` });
  return player;
}

export function getPlayer(doc: RoomDoc, playerId: string): Player {
  const p = doc.players.find((x) => x.id === playerId);
  if (!p) throw new GameError("You are not at this table.", 403);
  return p;
}

function needPlaying(doc: RoomDoc, playerId: string): Player {
  const p = getPlayer(doc, playerId);
  if (p.spectator) throw new GameError("You are watching this game.");
  return p;
}

export function activePlayers(doc: RoomDoc): Player[] {
  return doc.players.filter((p) => !p.spectator).sort((a, b) => a.joinedAt - b.joinedAt);
}

export function hostAway(doc: RoomDoc, now: number): boolean {
  const host = doc.players.find((p) => p.isHost);
  return !host || now - host.lastSeen > HOST_AWAY_MS;
}

/** Hosts run the table. If the host has gone quiet, whoever acts next takes over. */
function needHost(doc: RoomDoc, playerId: string, now: number): Player {
  const p = needPlaying(doc, playerId);
  if (p.isHost) return p;
  if (!hostAway(doc, now)) throw new GameError("Only the host can do that.");
  for (const x of doc.players) x.isHost = false;
  p.isHost = true;
  push(doc, now, { kind: "system", text: `${p.name} is now the host.` });
  return p;
}

export function claimHost(doc: RoomDoc, playerId: string, now: number) {
  needHost(doc, playerId, now);
}

export function heartbeat(doc: RoomDoc, playerId: string, now: number) {
  getPlayer(doc, playerId).lastSeen = now;
}

export function setCase(doc: RoomDoc, playerId: string, caseId: string, now: number) {
  needHost(doc, playerId, now);
  if (doc.phase !== "lobby") throw new GameError("The case is already under way.");
  doc.caseId = caseId;
}

export function start(doc: RoomDoc, playerId: string, c: CaseFile, now: number) {
  needHost(doc, playerId, now);
  if (doc.phase !== "lobby") throw new GameError("The case has already started.");
  doc.phase = "briefing";
  for (const text of c.briefing) push(doc, now, { kind: "narration", text });
}

function deal(doc: RoomDoc, c: CaseFile, now: number) {
  const pool = c.dealt[doc.round - 1] ?? [];
  if (!pool.length) return;
  activePlayers(doc).forEach((p, i) => {
    const clueId = pool[i % pool.length];
    if (p.clues.includes(clueId)) return;
    p.clues.push(clueId);
    push(doc, now, { kind: "clue", to: p.id, clueId, text: "A card is dealt to you, face down." });
  });
}

function beginRound(doc: RoomDoc, c: CaseFile, now: number) {
  doc.phase = "round";
  doc.round += 1;
  for (const p of activePlayers(doc)) p.actionsLeft = ACTIONS_PER_ROUND;
  push(doc, now, { kind: "narration", text: c.roundIntros[doc.round - 1] });
  deal(doc, c, now);
}

export function advance(doc: RoomDoc, playerId: string, c: CaseFile, now: number) {
  needHost(doc, playerId, now);
  if (doc.phase === "briefing") return beginRound(doc, c, now);
  if (doc.phase === "round") {
    if (doc.round < ROUNDS) return beginRound(doc, c, now);
    doc.phase = "accuse";
    push(doc, now, {
      kind: "narration",
      text: "The night is nearly over. Each of you must now name the guilty party, the reason, and the means. Choose alone. Your answer stays sealed until everyone has chosen.",
    });
    return;
  }
  if (doc.phase === "accuse") return reveal(doc, c, now);
  throw new GameError("There is nothing to move on to.");
}

export function search(doc: RoomDoc, playerId: string, locationId: string, c: CaseFile, now: number) {
  const p = needPlaying(doc, playerId);
  if (doc.phase !== "round") throw new GameError("You can only search during a round.");
  const loc = c.locations.find((l) => l.id === locationId);
  if (!loc) throw new GameError("There is no such room.");
  const next = loc.clues.find((x) => !p.clues.includes(x.clueId));
  if (!next) throw new GameError(`You have been over the ${loc.name.toLowerCase()} thoroughly. There is nothing more here.`);
  if (next.round > doc.round)
    throw new GameError(
      loc.clues.some((x) => p.clues.includes(x.clueId))
        ? `Nothing new in the ${loc.name.toLowerCase()} yet. Try again next round.`
        : `The ${loc.name.toLowerCase()} is not open to you yet. Try again next round.`,
    );
  if (p.actionsLeft < 1) throw new GameError("You have used both actions this round.");
  p.actionsLeft -= 1;
  p.clues.push(next.clueId);
  push(doc, now, {
    kind: "clue",
    to: p.id,
    clueId: next.clueId,
    locationId,
    text: `You search the ${loc.name.toLowerCase()}.`,
  });
}

/** What a suspect will give this player next, if anything. Deterministic. */
export function nextTestimony(doc: RoomDoc, playerId: string, suspectId: string, c: CaseFile): Testimony | null {
  const p = getPlayer(doc, playerId);
  const s = c.suspects.find((x) => x.id === suspectId);
  if (!s) throw new GameError("There is no such person.");
  return (
    s.testimony.find(
      (t) =>
        !p.clues.includes(t.clueId) &&
        t.round <= doc.round &&
        (t.requires ?? []).every((r) => p.clues.includes(r)),
    ) ?? null
  );
}

export function checkCanQuestion(doc: RoomDoc, playerId: string, suspectId: string, c: CaseFile) {
  const p = needPlaying(doc, playerId);
  if (doc.phase !== "round") throw new GameError("You can only question people during a round.");
  if (!c.suspects.some((x) => x.id === suspectId)) throw new GameError("There is no such person.");
  if (p.actionsLeft < 1) throw new GameError("You have used both actions this round.");
}

export function question(
  doc: RoomDoc,
  playerId: string,
  suspectId: string,
  asked: string,
  answer: string,
  testimonyClueId: string | null,
  c: CaseFile,
  now: number,
) {
  checkCanQuestion(doc, playerId, suspectId, c);
  const p = getPlayer(doc, playerId);
  // Re-check against the current doc: another request may have landed in between.
  const t = nextTestimony(doc, playerId, suspectId, c);
  const clueId = t && t.clueId === testimonyClueId ? t.clueId : undefined;
  p.actionsLeft -= 1;
  if (clueId) p.clues.push(clueId);
  push(doc, now, {
    kind: "answer",
    to: p.id,
    suspectId,
    question: cleanText(asked, MAX_QUESTION),
    text: answer,
    clueId,
  });
}

export function pin(doc: RoomDoc, playerId: string, clueId: string, now: number) {
  const p = needPlaying(doc, playerId);
  if (doc.phase !== "round" && doc.phase !== "accuse") throw new GameError("You cannot share evidence right now.");
  if (!p.clues.includes(clueId)) throw new GameError("You do not hold that card.");
  if (doc.events.some((e) => e.kind === "pin" && e.clueId === clueId))
    throw new GameError("That is already on the evidence board.");
  push(doc, now, { kind: "pin", from: p.id, clueId, text: `${p.name} put a card on the evidence board.` });
}

export function chat(doc: RoomDoc, playerId: string, text: unknown, now: number) {
  const p = needPlaying(doc, playerId);
  if (doc.phase === "lobby") throw new GameError("Table talk opens when the case starts.");
  const recent = doc.events.filter((e) => e.kind === "chat" && e.from === p.id && now - e.t < 10_000);
  if (recent.length >= 5) throw new GameError("Slow down a little.");
  // A ceiling per table, so table talk cannot be used to grow a table without end.
  if (doc.events.filter((e) => e.kind === "chat").length >= MAX_CHATS_PER_TABLE)
    throw new GameError("This table has used up its table talk. Open a new table to keep chatting.");
  push(doc, now, { kind: "chat", from: p.id, text: cleanText(text, MAX_CHAT) });
}

export function accuse(doc: RoomDoc, playerId: string, a: Accusation, c: CaseFile, now: number) {
  const p = needPlaying(doc, playerId);
  if (doc.phase !== "accuse") throw new GameError("It is not time to accuse yet.");
  if (
    !c.suspects.some((s) => s.id === a.suspect) ||
    !c.motives.some((m) => m.id === a.motive) ||
    !c.methods.some((m) => m.id === a.method)
  )
    throw new GameError("Choose a person, a reason and a means.");
  doc.accusations[p.id] = { suspect: a.suspect, motive: a.motive, method: a.method };
  if (activePlayers(doc).every((x) => doc.accusations[x.id])) reveal(doc, c, now);
}

function reveal(doc: RoomDoc, c: CaseFile, now: number) {
  doc.phase = "reveal";
  if (!doc.played.includes(c.id)) doc.played.push(c.id);
  push(doc, now, { kind: "system", text: "The envelopes are opened." });
}

export function scores(doc: RoomDoc, c: CaseFile): Score[] {
  return activePlayers(doc)
    .map((p) => {
      const a = doc.accusations[p.id] ?? null;
      const culprit = a?.suspect === c.solution.culprit;
      const motive = a?.motive === c.solution.motive;
      const method = a?.method === c.solution.method;
      return {
        playerId: p.id,
        culprit,
        motive,
        method,
        points: (culprit ? 50 : 0) + (motive ? 25 : 0) + (method ? 25 : 0),
        accusation: a,
      };
    })
    .sort((a, b) => b.points - a.points);
}

/** Same table, next case. Keeps the players, clears everything else. */
export function rematch(doc: RoomDoc, playerId: string, caseId: string, now: number) {
  needHost(doc, playerId, now);
  if (doc.phase !== "reveal") throw new GameError("Finish this case first.");
  doc.caseId = caseId;
  doc.phase = "lobby";
  doc.round = 0;
  doc.events = [];
  doc.accusations = {};
  for (const p of doc.players) {
    p.clues = [];
    p.actionsLeft = 0;
  }
}

export function everyoneDone(doc: RoomDoc): boolean {
  const active = activePlayers(doc);
  if (doc.phase === "round") return active.every((p) => p.actionsLeft === 0);
  if (doc.phase === "accuse") return active.every((p) => doc.accusations[p.id]);
  return true;
}

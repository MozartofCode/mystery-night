// Builds what ONE player may see. This is the only place room data is shaped for the browser,
// so it is the place that keeps other players' cards and the solution private.

import type { CaseFile, PublicCase, RoomDoc, RoomView, ViewEvent } from "@/lib/types";
import { ONLINE_MS, everyoneDone, getPlayer, hostAway, scores } from "./engine";

export function publicCase(c: CaseFile): PublicCase {
  return {
    id: c.id,
    title: c.title,
    genre: c.genre,
    tagline: c.tagline,
    setting: c.setting,
    minutes: c.minutes,
    felt: c.felt,
    victim: c.victim,
    suspects: c.suspects.map(({ id, name, role, bio }) => ({ id, name, role, bio })),
    locations: c.locations.map(({ id, name, blurb }) => ({ id, name, blurb })),
    motives: c.motives,
    methods: c.methods,
  };
}

export function buildView(
  doc: RoomDoc,
  version: number,
  playerId: string,
  c: CaseFile,
  now: number,
  aiVoices: boolean,
): RoomView {
  const me = getPlayer(doc, playerId);
  const revealed = doc.phase === "reveal";

  const feed: ViewEvent[] = doc.events
    .filter((e) => !e.to || e.to === me.id)
    .map(({ to, ...e }) => ({
      ...e,
      private: Boolean(to),
      clue: e.clueId ? c.clues[e.clueId] : undefined,
    }));

  const board = doc.events
    .filter((e) => e.kind === "pin" && e.clueId)
    .map((e) => ({
      clue: c.clues[e.clueId!],
      by: doc.players.find((p) => p.id === e.from)?.name ?? "Someone",
    }));

  return {
    code: doc.code,
    version,
    phase: doc.phase,
    round: doc.round,
    case: publicCase(c),
    you: {
      id: me.id,
      name: me.name,
      seal: me.seal,
      isHost: me.isHost,
      spectator: me.spectator,
      actionsLeft: me.actionsLeft,
      clues: me.clues.map((id) => c.clues[id]).filter(Boolean),
      accusation: doc.accusations[me.id] ?? null,
    },
    players: doc.players.map((p) => ({
      id: p.id,
      name: p.name,
      seal: p.seal,
      isHost: p.isHost,
      spectator: p.spectator,
      online: now - p.lastSeen < ONLINE_MS,
      actionsLeft: p.actionsLeft,
      accused: Boolean(doc.accusations[p.id]),
    })),
    feed,
    board,
    hostAway: hostAway(doc, now),
    everyoneDone: everyoneDone(doc),
    played: doc.played,
    aiVoices,
    reveal: revealed
      ? {
          culprit: c.solution.culprit,
          motive: c.solution.motive,
          method: c.solution.method,
          story: c.solution.story,
          keyClues: c.solution.keyClues.map((id) => c.clues[id]),
          scores: scores(doc, c),
          feather: c.feather,
        }
      : null,
  };
}

import { describe, expect, it } from "vitest";
import { deadAir } from "@/cases/dead-air";
import { extraTime } from "@/cases/extra-time";
import { halloran } from "@/cases/halloran";
import * as E from "@/game/engine";
import { buildView } from "@/game/view";
import { ACTIONS_PER_ROUND, MAX_CHATS_PER_TABLE, ROUNDS, type CaseFile, type RoomDoc } from "@/lib/types";

const CASES = [halloran, deadAir, extraTime];
const T = 1_000_000;

function table(c: CaseFile, names: string[]): RoomDoc {
  const doc = E.newRoom("TEST", c.id, T);
  names.forEach((name, i) => E.addPlayer(doc, { id: `p${i}`, name, seal: i, tokenHash: "h" }, T + i));
  return doc;
}

function toRound(doc: RoomDoc, c: CaseFile, round: number) {
  if (doc.phase === "lobby") E.start(doc, "p0", c, T);
  while (doc.round < round) E.advance(doc, "p0", c, T);
}

describe("case files", () => {
  for (const c of CASES) {
    describe(c.title, () => {
      it("references only clues, people and choices that exist", () => {
        const ids = new Set(Object.keys(c.clues));
        for (const [k, v] of Object.entries(c.clues)) expect(v.id).toBe(k);
        for (const l of c.locations) for (const x of l.clues) expect(ids.has(x.clueId)).toBe(true);
        for (const s of c.suspects)
          for (const t of s.testimony) {
            expect(ids.has(t.clueId)).toBe(true);
            for (const r of t.requires ?? []) expect(ids.has(r)).toBe(true);
          }
        for (const pool of c.dealt) for (const id of pool) expect(ids.has(id)).toBe(true);
        for (const id of c.solution.keyClues) expect(ids.has(id)).toBe(true);
        expect(c.suspects.some((s) => s.id === c.solution.culprit)).toBe(true);
        expect(c.motives.some((m) => m.id === c.solution.motive)).toBe(true);
        expect(c.methods.some((m) => m.id === c.solution.method)).toBe(true);
        expect(c.roundIntros).toHaveLength(ROUNDS);
        expect(c.dealt).toHaveLength(ROUNDS);
      });

      it("every clue can be found somewhere", () => {
        const reachable = new Set<string>([
          ...c.locations.flatMap((l) => l.clues.map((x) => x.clueId)),
          ...c.suspects.flatMap((s) => s.testimony.map((t) => t.clueId)),
          ...c.dealt.flat(),
        ]);
        for (const id of Object.keys(c.clues)) expect(reachable.has(id), id).toBe(true);
      });

      it("the culprit's notes never contain a confession", () => {
        const culprit = c.suspects.find((s) => s.id === c.solution.culprit)!;
        const text = [...culprit.knows, ...culprit.hides, ...culprit.testimony.map((t) => t.say)].join(" ");
        expect(text).not.toMatch(/\b(I killed|I did it|I poisoned|I murdered)\b/i);
      });

      it("can be solved by one player alone inside the action limit", () => {
        // Depth-first search over every sequence of actions a solo player could take.
        const targets = [
          ...c.locations.map((l) => ({ type: "search" as const, id: l.id })),
          ...c.suspects.map((s) => ({ type: "ask" as const, id: s.id })),
        ];
        const solved = (d: RoomDoc) => c.solution.keyClues.every((k) => d.players[0].clues.includes(k));
        const seen = new Set<string>();
        function walk(d: RoomDoc): boolean {
          if (solved(d)) return true;
          const key = `${d.round}|${d.players[0].actionsLeft}|${[...d.players[0].clues].sort().join(",")}`;
          if (seen.has(key)) return false;
          seen.add(key);
          if (d.players[0].actionsLeft === 0) {
            if (d.round >= ROUNDS) return false;
            const n = structuredClone(d);
            E.advance(n, "p0", c, T);
            return walk(n);
          }
          for (const t of targets) {
            const n = structuredClone(d);
            try {
              if (t.type === "search") E.search(n, "p0", t.id, c, T);
              else {
                const tm = E.nextTestimony(n, "p0", t.id, c);
                if (!tm) continue;
                E.question(n, "p0", t.id, "q", tm.say, tm.clueId, c, T);
              }
            } catch {
              continue;
            }
            if (walk(n)) return true;
          }
          return false;
        }
        const doc = table(c, ["Solo"]);
        toRound(doc, c, 1);
        expect(walk(doc)).toBe(true);
      });
    });
  }
});

describe("rules", () => {
  const c = halloran;

  it("refuses a name that only differs by invisible characters", () => {
    const doc = table(c, ["Ada"]);
    expect(() => E.addPlayer(doc, { id: "x", name: "A\u200bda\u202e", seal: 0, tokenHash: "h" }, T)).toThrow(
      "already has that name",
    );
  });

  it("caps table talk per table", () => {
    const doc = table(c, ["Ada"]);
    toRound(doc, c, 1);
    for (let i = 0; i < MAX_CHATS_PER_TABLE; i++) E.chat(doc, "p0", `line ${i}`, T + i * 60_000);
    expect(() => E.chat(doc, "p0", "one more", T + 10 ** 9)).toThrow("used up its table talk");
  });

  it("runs a whole case from lobby to reveal", () => {
    const doc = table(c, ["Ada", "Ben", "Cy"]);
    expect(doc.players[0].isHost).toBe(true);
    expect(doc.players[1].isHost).toBe(false);
    E.start(doc, "p0", c, T);
    expect(doc.phase).toBe("briefing");
    E.advance(doc, "p0", c, T);
    expect(doc.phase).toBe("round");
    expect(doc.round).toBe(1);
    for (const p of doc.players) {
      expect(p.actionsLeft).toBe(ACTIONS_PER_ROUND);
      expect(p.clues).toHaveLength(1); // one dealt card each
    }
    expect(new Set(doc.players.map((p) => p.clues[0])).size).toBe(3); // spread across the table
    E.advance(doc, "p0", c, T);
    E.advance(doc, "p0", c, T);
    expect(doc.round).toBe(3);
    E.advance(doc, "p0", c, T);
    expect(doc.phase).toBe("accuse");
    const right = { suspect: "marcus", motive: "audit", method: "cup" };
    E.accuse(doc, "p0", right, c, T);
    E.accuse(doc, "p1", { suspect: "marcus", motive: "will", method: "port" }, c, T);
    expect(doc.phase).toBe("accuse");
    E.accuse(doc, "p2", { suspect: "agnes", motive: "grudge", method: "food" }, c, T);
    expect(doc.phase).toBe("reveal");
    const s = E.scores(doc, c);
    expect(s.map((x) => x.points)).toEqual([100, 50, 0]);
    expect(doc.played).toEqual(["halloran"]);
  });

  it("limits each player to two actions a round", () => {
    const doc = table(c, ["Ada"]);
    toRound(doc, c, 1);
    E.search(doc, "p0", "dining", c, T);
    E.search(doc, "p0", "cloakroom", c, T);
    expect(() => E.search(doc, "p0", "drawing", c, T)).toThrow(/both actions/);
    expect(() => E.checkCanQuestion(doc, "p0", "agnes", c)).toThrow(/both actions/);
  });

  it("does not charge an action when a room has nothing to give", () => {
    const doc = table(c, ["Ada"]);
    toRound(doc, c, 1);
    expect(() => E.search(doc, "p0", "study", c, T)).toThrow(/not open/);
    expect(doc.players[0].actionsLeft).toBe(2);
  });

  it("gives up gated testimony only to a player holding the right card", () => {
    const doc = table(c, ["Ada", "Ben"]);
    toRound(doc, c, 2);
    E.search(doc, "p0", "cloakroom", c, T); // Ada finds the bag
    const first = E.nextTestimony(doc, "p0", "agnes", c)!;
    E.question(doc, "p0", "agnes", "q", first.say, first.clueId, c, T);
    expect(E.nextTestimony(doc, "p0", "agnes", c)?.clueId).toBe("t_agnes_cloak");
    const benFirst = E.nextTestimony(doc, "p1", "agnes", c)!;
    E.question(doc, "p1", "agnes", "q", benFirst.say, benFirst.clueId, c, T);
    expect(E.nextTestimony(doc, "p1", "agnes", c)).toBeNull(); // Ben has no bag
  });

  it("only lets the host move the table on, unless the host has gone", () => {
    const doc = table(c, ["Ada", "Ben"]);
    expect(() => E.start(doc, "p1", c, T)).toThrow(/host/);
    E.start(doc, "p0", c, T);
    E.advance(doc, "p1", c, T + E.HOST_AWAY_MS + 1);
    expect(doc.players[1].isHost).toBe(true);
    expect(doc.players[0].isHost).toBe(false);
  });

  it("seats late arrivals as spectators who cannot act", () => {
    const doc = table(c, ["Ada"]);
    toRound(doc, c, 1);
    const late = E.addPlayer(doc, { id: "late", name: "Zed", seal: 1, tokenHash: "h" }, T);
    expect(late.spectator).toBe(true);
    expect(() => E.search(doc, "late", "dining", c, T)).toThrow(/watching/);
  });

  it("rejects duplicate names and empty names", () => {
    const doc = table(c, ["Ada"]);
    expect(() => E.addPlayer(doc, { id: "x", name: " ada ", seal: 0, tokenHash: "h" }, T)).toThrow(/already/);
    expect(() => E.addPlayer(doc, { id: "y", name: "   ", seal: 0, tokenHash: "h" }, T)).toThrow(/name/);
  });

  it("keeps the same table for the next case", () => {
    const doc = table(c, ["Ada", "Ben"]);
    toRound(doc, c, 3);
    E.advance(doc, "p0", c, T);
    E.advance(doc, "p0", c, T); // host forces the reveal
    expect(doc.phase).toBe("reveal");
    E.rematch(doc, "p0", "dead-air", T);
    expect(doc.phase).toBe("lobby");
    expect(doc.caseId).toBe("dead-air");
    expect(doc.players).toHaveLength(2);
    expect(doc.players.every((p) => p.clues.length === 0)).toBe(true);
    expect(doc.played).toEqual(["halloran"]);
  });
});

describe("what each player can see", () => {
  const c = halloran;

  it("never sends one player another player's private cards or answers", () => {
    const doc = table(c, ["Ada", "Ben"]);
    toRound(doc, c, 1);
    E.search(doc, "p0", "dining", c, T);
    const t = E.nextTestimony(doc, "p0", "agnes", c)!;
    E.question(doc, "p0", "agnes", "Where was the cup?", t.say, t.clueId, c, T);
    const ben = JSON.stringify(buildView(doc, 1, "p1", c, T, false));
    expect(ben).not.toContain(c.clues.c_cup.text);
    expect(ben).not.toContain(t.say);
    expect(ben).not.toContain("Where was the cup?");
    const ada = buildView(doc, 1, "p0", c, T, false);
    expect(ada.you.clues.map((x) => x.id)).toContain("c_cup");
  });

  it("shows a card to everyone once it is pinned to the board", () => {
    const doc = table(c, ["Ada", "Ben"]);
    toRound(doc, c, 1);
    E.search(doc, "p0", "dining", c, T);
    E.pin(doc, "p0", "c_cup", T);
    expect(buildView(doc, 1, "p1", c, T, false).board[0].clue.id).toBe("c_cup");
    expect(() => E.pin(doc, "p1", "c_bag", T)).toThrow(/do not hold/);
  });

  it("keeps the solution and other accusations sealed until the reveal", () => {
    const doc = table(c, ["Ada", "Ben"]);
    toRound(doc, c, 3);
    E.advance(doc, "p0", c, T);
    E.accuse(doc, "p0", { suspect: "marcus", motive: "audit", method: "cup" }, c, T);
    const before = buildView(doc, 1, "p1", c, T, false);
    expect(before.reveal).toBeNull();
    const raw = JSON.stringify(before);
    expect(raw).not.toContain(c.solution.story[0]);
    expect(raw).not.toContain('"suspect":"marcus"');
    for (const s of c.suspects) for (const h of [...s.hides, s.voice]) expect(raw).not.toContain(h);
    E.accuse(doc, "p1", { suspect: "agnes", motive: "grudge", method: "food" }, c, T);
    expect(buildView(doc, 2, "p1", c, T, false).reveal?.culprit).toBe("marcus");
  });

  it("refuses a view to someone who is not at the table", () => {
    const doc = table(c, ["Ada"]);
    expect(() => buildView(doc, 1, "stranger", c, T, false)).toThrow(/not at this table/);
  });
});

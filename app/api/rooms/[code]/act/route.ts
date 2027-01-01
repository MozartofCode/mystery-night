import { getCase } from "@/cases";
import * as E from "@/game/engine";
import { buildView } from "@/game/view";
import {
  TOO_MANY_LOOKUPS,
  fail,
  handle,
  normaliseCode,
  ok,
  playerIdFromToken,
  readJson,
  strangerAllowed,
  visitorKey,
} from "@/lib/server";
import { mutate, store } from "@/lib/store";
import { MAX_QUESTION, type Accusation, type CaseFile, type RoomDoc } from "@/lib/types";
import { aiVoicesOn, voiceSuspect, type VoiceLimit } from "@/narrator/voice";

// Everything a seated player can do goes through here, one action per request.
export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/act">) {
  try {
    const code = normaliseCode((await ctx.params).code);
    const body = await readJson(req);
    const cur = await store().get(code);
    const playerId = cur ? playerIdFromToken(cur.doc, req) : null;
    if (!playerId && !(await strangerAllowed(req))) return fail(TOO_MANY_LOOKUPS, 429);
    if (!cur) return fail("That table has closed. Tables last 24 hours.", 404);
    if (!playerId) return fail("You are not at this table.", 403);

    const type = String(body.type ?? "");
    const id = String(body.id ?? "");
    const caseOf = (d: RoomDoc): CaseFile => {
      const c = getCase(d.caseId);
      if (!c) throw new E.GameError("That case is no longer available.", 404);
      return c;
    };
    let apply: (d: RoomDoc) => void;
    // Set when the AI allowance ran out and the suspect answered from the script instead.
    let limited: VoiceLimit | undefined;

    switch (type) {
      case "case":
      case "rematch": {
        if (!getCase(id)) return fail("Pick a case.");
        apply = (d) => (type === "case" ? E.setCase(d, playerId, id, Date.now()) : E.rematch(d, playerId, id, Date.now()));
        break;
      }
      case "host":
        apply = (d) => E.claimHost(d, playerId, Date.now());
        break;
      case "start":
        apply = (d) => E.start(d, playerId, caseOf(d), Date.now());
        break;
      case "advance":
        apply = (d) => E.advance(d, playerId, caseOf(d), Date.now());
        break;
      case "search":
        apply = (d) => E.search(d, playerId, id, caseOf(d), Date.now());
        break;
      case "pin":
        apply = (d) => E.pin(d, playerId, id, Date.now());
        break;
      case "chat":
        apply = (d) => E.chat(d, playerId, body.text, Date.now());
        break;
      case "accuse": {
        const a: Accusation = {
          suspect: String(body.suspect ?? ""),
          motive: String(body.motive ?? ""),
          method: String(body.method ?? ""),
        };
        apply = (d) => E.accuse(d, playerId, a, caseOf(d), Date.now());
        break;
      }
      case "question": {
        // Check the rules first, so a player with no actions left never costs a model call.
        const c = caseOf(cur.doc);
        E.checkCanQuestion(cur.doc, playerId, id, c);
        const asked = E.cleanText(body.text, MAX_QUESTION);
        const suspect = c.suspects.find((s) => s.id === id)!;
        const testimony = E.nextTestimony(cur.doc, playerId, id, c);
        const history = cur.doc.events
          .filter((e) => e.kind === "answer" && e.to === playerId && e.suspectId === id)
          .map((e) => ({ q: e.question ?? "", a: e.text }));
        const voiced = await voiceSuspect({
          c,
          suspect,
          question: asked,
          testimony,
          history,
          seed: history.length,
          visitor: visitorKey(req),
        });
        const { text } = voiced;
        limited = voiced.limited;
        apply = (d) => E.question(d, playerId, id, asked, text, testimony?.clueId ?? null, caseOf(d), Date.now());
        break;
      }
      default:
        return fail("Unknown action.");
    }

    const res = await mutate(code, apply);
    if (!res) return fail("That table has closed. Tables last 24 hours.", 404);
    return ok({
      view: buildView(res.doc, res.version, playerId, caseOf(res.doc), Date.now(), aiVoicesOn()),
      ...(limited ? { notice: limited } : {}),
    });
  } catch (e) {
    return handle(e);
  }
}

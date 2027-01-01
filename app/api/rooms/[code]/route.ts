import { getCase } from "@/cases";
import { activePlayers, heartbeat } from "@/game/engine";
import { buildView } from "@/game/view";
import { TOO_MANY_LOOKUPS, fail, handle, normaliseCode, ok, playerIdFromToken, strangerAllowed } from "@/lib/server";
import { mutate, store } from "@/lib/store";
import { aiVoicesOn } from "@/narrator/voice";

const BEAT_MS = 20_000;

// One player's view of the table. Without a valid token you only learn enough to join.
export async function GET(req: Request, ctx: RouteContext<"/api/rooms/[code]">) {
  try {
    const code = normaliseCode((await ctx.params).code);
    let cur = await store().get(code);
    const playerId = cur ? playerIdFromToken(cur.doc, req) : null;
    if (!playerId && !(await strangerAllowed(req))) return fail(TOO_MANY_LOOKUPS, 429);
    if (!cur) return fail("That table has closed. Tables last 24 hours.", 404);
    const c = getCase(cur.doc.caseId);
    if (!c) return fail("That case is no longer available.", 404);

    if (!playerId) {
      return ok({
        joined: false,
        lobby: {
          code,
          title: c.title,
          genre: c.genre,
          felt: c.felt,
          phase: cur.doc.phase,
          players: activePlayers(cur.doc).map((p) => ({ name: p.name, seal: p.seal })),
        },
      });
    }

    // Presence: note that this player is still here, at most once every 20 seconds.
    const now = Date.now();
    const me = cur.doc.players.find((p) => p.id === playerId)!;
    if (now - me.lastSeen > BEAT_MS) {
      const res = await mutate(code, (d) => heartbeat(d, playerId, now), { ping: false }).catch(() => null);
      if (res) cur = { doc: res.doc, version: res.version };
    }

    const known = Number(new URL(req.url).searchParams.get("v"));
    if (known === cur.version) return ok({ joined: true, unchanged: true });
    return ok({ joined: true, view: buildView(cur.doc, cur.version, playerId, c, now, aiVoicesOn()) });
  } catch (e) {
    return handle(e);
  }
}

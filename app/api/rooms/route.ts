import { checkBotId } from "botid/server";
import { getCase } from "@/cases";
import { addPlayer, GameError, newRoom } from "@/game/engine";
import { fail, handle, intEnv, newCode, newId, newToken, ok, readJson, sha256, today, visitorKey } from "@/lib/server";
import { store } from "@/lib/store";

// Host a table: creates the room and seats the host.
export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    const c = getCase(String(body.caseId ?? ""));
    if (!c) return fail("Pick a case to host.");

    if (process.env.VERCEL) {
      const bot = await checkBotId().catch(() => null);
      if (bot?.isBot) return fail("That did not look like a person. Reload and try again.", 403);
    }

    const s = store();
    if (!(await s.hit(`rooms:${visitorKey(req)}`, intEnv("MN_ROOMS_PER_VISITOR", 20))))
      return fail("You have opened a lot of tables today. Try again tomorrow.", 429);
    if (!(await s.hit(`rooms:${today()}`, intEnv("MN_ROOMS_PER_DAY", 3000))))
      return fail("Every table is taken tonight. Try again tomorrow.", 429);

    const token = newToken();
    const now = Date.now();
    for (let attempt = 0; attempt < 5; attempt++) {
      const doc = newRoom(newCode(), c.id, now);
      addPlayer(doc, { id: newId(), name: body.name, seal: body.seal, tokenHash: sha256(token) }, now);
      if (await s.create(doc)) return ok({ code: doc.code, token });
    }
    throw new GameError("Could not find a free table. Try again.", 503);
  } catch (e) {
    return handle(e);
  }
}

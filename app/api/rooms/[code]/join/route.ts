import { addPlayer } from "@/game/engine";
import {
  TOO_MANY_LOOKUPS,
  fail,
  handle,
  newId,
  newToken,
  normaliseCode,
  ok,
  readJson,
  sha256,
  strangerAllowed,
} from "@/lib/server";
import { mutate } from "@/lib/store";

// Take a seat at an existing table.
export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/join">) {
  try {
    const code = normaliseCode((await ctx.params).code);
    const body = await readJson(req);
    if (!(await strangerAllowed(req))) return fail(TOO_MANY_LOOKUPS, 429);
    const token = newToken();
    const id = newId();
    const res = await mutate(code, (doc) =>
      addPlayer(
        doc,
        { id, name: body.name, seal: body.seal, tokenHash: sha256(token), watch: body.watch === true },
        Date.now(),
      ),
    );
    if (!res) return fail("That table has closed. Tables last 24 hours.", 404);
    return ok({ token, spectator: res.result.spectator });
  } catch (e) {
    return handle(e);
  }
}

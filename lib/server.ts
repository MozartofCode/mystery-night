// Small helpers shared by the route handlers.
import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { GameError } from "@/game/engine";
import { Conflict, store } from "@/lib/store";
import type { RoomDoc } from "@/lib/types";

// No vowels and no look-alikes, so codes are easy to read out loud and never spell a word.
const ALPHABET = "BCDFGHJKLMNPQRSTVWXZ";
export const CODE_LENGTH = 5;

export function newCode(): string {
  let s = "";
  for (let i = 0; i < CODE_LENGTH; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

export function normaliseCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z]/g, "").slice(0, CODE_LENGTH);
}

export const newToken = () => randomBytes(24).toString("base64url");
export const newId = () => randomBytes(9).toString("base64url");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** Who is asking? Players prove who they are with the token they were given on joining. */
export function playerIdFromToken(doc: RoomDoc, req: Request): string | null {
  const token = req.headers.get("x-mn-token");
  if (!token || token.length > 80) return null;
  const hash = Buffer.from(sha256(token));
  for (const p of doc.players) {
    const mine = Buffer.from(p.tokenHash);
    if (mine.length === hash.length && timingSafeEqual(mine, hash)) return p.id;
  }
  return null;
}

export const today = () => new Date().toISOString().slice(0, 10);

/** A one-day fingerprint of the caller's network address. The address itself is never stored. */
export function visitorKey(req: Request): string {
  // Vercel sets both headers itself, so a caller cannot fake them there.
  const ip =
    req.headers.get("x-real-ip")?.trim() || (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  const salt = process.env.MN_SERVER_SECRET ?? "dev-salt";
  return sha256(`${salt}|${today()}|${ip}`).slice(0, 24);
}

/**
 * Table codes are short so they can be read out loud, which also makes them guessable.
 * So anyone without a seat gets a daily allowance of lookups, counted whether or not the
 * table exists: nobody can sweep through codes to find strangers' tables.
 */
export async function strangerAllowed(req: Request): Promise<boolean> {
  return store().hit(`look:${visitorKey(req)}`, intEnv("MN_LOOKUPS_PER_VISITOR", 5000));
}
export const TOO_MANY_LOOKUPS = "Too many tries from this network today. Try again tomorrow.";

export function intEnv(name: string, fallback: number): number {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function fail(message: string, status = 400) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export function ok(body: unknown) {
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const text = await req.text();
    if (text.length > 4000) throw new GameError("That is too long.", 413);
    const body = JSON.parse(text || "{}");
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body as Record<string, unknown>;
  } catch (e) {
    if (e instanceof GameError) throw e;
    throw new GameError("That request could not be read.");
  }
}

/** Turn any thrown error into a plain message the player can act on. */
export function handle(e: unknown) {
  if (e instanceof GameError) return fail(e.message, e.status);
  if (e instanceof Conflict) return fail(e.message, 409);
  console.error(e);
  return fail("Something went wrong on our side. Try again in a moment.", 500);
}

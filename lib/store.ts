// Where rooms live. One room is one JSON document with a version number; every change is a
// compare-and-swap on that version, so two players acting at once can never lose a write.
//
// Two backends with the same interface:
//   - memory: zero setup, used for local dev, tests and the promo recording
//   - supabase: Postgres functions guarded by a server-only secret (see db/migrations)
import "server-only";
import type { RoomDoc } from "@/lib/types";

export type Stored = { doc: RoomDoc; version: number };

export interface Store {
  kind: "memory" | "supabase";
  create(doc: RoomDoc): Promise<boolean>;
  get(code: string): Promise<Stored | null>;
  cas(code: string, expected: number, doc: RoomDoc, ping: boolean): Promise<boolean>;
  /** Count one use of `key`; false once it has gone over `limit`. */
  hit(key: string, limit: number): Promise<boolean>;
}

const TTL_MS = 24 * 60 * 60 * 1000;

function memoryStore(): Store {
  const rooms = new Map<string, Stored>();
  const counters = new Map<string, number>();
  const sweep = () => {
    const cutoff = Date.now() - TTL_MS;
    for (const [code, r] of rooms) if (r.doc.createdAt < cutoff) rooms.delete(code);
  };
  return {
    kind: "memory",
    async create(doc) {
      sweep();
      if (rooms.has(doc.code)) return false;
      rooms.set(doc.code, { doc: structuredClone(doc), version: 1 });
      return true;
    },
    async get(code) {
      const r = rooms.get(code);
      return r ? { doc: structuredClone(r.doc), version: r.version } : null;
    },
    async cas(code, expected, doc) {
      const r = rooms.get(code);
      if (!r || r.version !== expected) return false;
      rooms.set(code, { doc: structuredClone(doc), version: expected + 1 });
      return true;
    },
    async hit(key, limit) {
      const n = (counters.get(key) ?? 0) + 1;
      counters.set(key, n);
      return n <= limit;
    },
  };
}

function supabaseStore(url: string, key: string, secret: string): Store {
  async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_secret: secret, ...args }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Database call ${fn} failed (${res.status})`);
    return (await res.json()) as T;
  }
  return {
    kind: "supabase",
    create: (doc) => rpc<boolean>("mn_room_create", { p_code: doc.code, p_doc: doc }),
    get: (code) => rpc<Stored | null>("mn_room_get", { p_code: code }),
    cas: (code, expected, doc, ping) =>
      rpc<boolean>("mn_room_cas", { p_code: code, p_expected: expected, p_doc: doc, p_ping: ping }),
    hit: (k, limit) => rpc<boolean>("mn_hit", { p_key: k, p_limit: limit }),
  };
}

const g = globalThis as unknown as { __mnStore?: Store };

export function store(): Store {
  if (g.__mnStore) return g.__mnStore;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.MN_SERVER_SECRET;
  g.__mnStore = url && key && secret ? supabaseStore(url.replace(/\/$/, ""), key, secret) : memoryStore();
  return g.__mnStore;
}

export class Conflict extends Error {}

/** Read, change, write; retry if someone else wrote first. `fn` must be free of side effects. */
export async function mutate<T>(
  code: string,
  fn: (doc: RoomDoc) => T,
  opts: { ping?: boolean } = {},
): Promise<{ doc: RoomDoc; version: number; result: T } | null> {
  const s = store();
  for (let attempt = 0; attempt < 6; attempt++) {
    const cur = await s.get(code);
    if (!cur) return null;
    const result = fn(cur.doc);
    if (await s.cas(code, cur.version, cur.doc, opts.ping ?? true))
      return { doc: cur.doc, version: cur.version + 1, result };
    await new Promise((r) => setTimeout(r, 15 + Math.random() * 40 * (attempt + 1)));
  }
  throw new Conflict("The table is busy. Try that again.");
}

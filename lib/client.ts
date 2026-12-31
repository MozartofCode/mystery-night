// Browser-side helpers: talking to the API and remembering this device's seat and record.
// Everything personal stays in this browser's local storage. Nothing here is an account.

export type Profile = {
  name: string;
  seal: number;
  /** Best score per case. */
  solved: Record<string, number>;
  feathers: string[];
};

const PROFILE_KEY = "mn:profile";
const EMPTY: Profile = { name: "", seal: 0, solved: {}, feathers: [] };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing can refuse storage. The game still works for this session.
  }
}

export const getProfile = (): Profile => read(PROFILE_KEY, EMPTY);

export function saveProfile(patch: Partial<Profile>): Profile {
  const next = { ...getProfile(), ...patch };
  write(PROFILE_KEY, next);
  return next;
}

export function recordResult(caseId: string, points: number): Profile {
  const p = getProfile();
  const solved = { ...p.solved, [caseId]: Math.max(points, p.solved[caseId] ?? 0) };
  const feathers = p.feathers.includes(caseId) ? p.feathers : [...p.feathers, caseId];
  return saveProfile({ solved, feathers });
}

export function rank(p: Profile): string {
  const total = Object.values(p.solved).reduce((a, b) => a + b, 0);
  if (total >= 275) return "Chief Inspector";
  if (total >= 175) return "Inspector";
  if (total >= 75) return "Detective";
  if (total > 0) return "Constable";
  return "New to the force";
}

const tokenKey = (code: string) => `mn:seat:${code}`;

export function getToken(code: string): string | null {
  try {
    return window.localStorage.getItem(tokenKey(code));
  } catch {
    return null;
  }
}

export function setToken(code: string, token: string) {
  try {
    window.localStorage.setItem(tokenKey(code), token);
  } catch {}
}

export async function api<T>(
  path: string,
  opts: { method?: "GET" | "POST"; body?: unknown; token?: string | null } = {},
): Promise<{ ok: true; data: T } | { ok: false; error: string; status: number }> {
  try {
    const res = await fetch(path, {
      method: opts.method ?? (opts.body ? "POST" : "GET"),
      headers: {
        ...(opts.body ? { "Content-Type": "application/json" } : {}),
        ...(opts.token ? { "x-mn-token": opts.token } : {}),
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error ?? "Something went wrong. Try again.", status: res.status };
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: "You seem to be offline. Check your connection and try again.", status: 0 };
  }
}

export async function share(data: { title: string; text: string; url: string }): Promise<"shared" | "copied" | "failed"> {
  try {
    if (navigator.share) {
      await navigator.share(data);
      return "shared";
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return "failed";
  }
  try {
    await navigator.clipboard.writeText(`${data.text} ${data.url}`.trim());
    return "copied";
  } catch {
    return "failed";
  }
}

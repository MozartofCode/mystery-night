"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, getToken, setToken } from "@/lib/client";
import type { Phase, RoomView } from "@/lib/types";

export type LobbyInfo = {
  code: string;
  title: string;
  genre: string;
  felt: string;
  phase: Phase;
  players: { name: string; seal: number }[];
};

export type RoomState =
  | { status: "loading" }
  | { status: "join"; lobby: LobbyInfo }
  | { status: "ready"; view: RoomView }
  | { status: "gone"; error: string };

type ViewReply = { joined: boolean; unchanged?: boolean; view?: RoomView; lobby?: LobbyInfo };

/** The free AI allowance is used up: for a few minutes, or for the rest of the day. */
export type Notice = "soon" | "tomorrow";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Keeps one player's view of the table fresh.
// The server pings "something changed" over Supabase Realtime and we refetch; a slow poll
// covers missed pings, and a fast poll covers setups with no Realtime at all (local dev).
export function useRoom(code: string) {
  const [state, setState] = useState<RoomState>({ status: "loading" });
  const [offline, setOffline] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const told = useRef(new Set<Notice>());
  const version = useRef(0);
  const inFlight = useRef(false);
  const again = useRef(false);
  const gone = useRef(false);

  const accept = useCallback((view: RoomView) => {
    // Never go backwards: a slow poll can land after a newer action response.
    if (view.version < version.current) return;
    version.current = view.version;
    setState({ status: "ready", view });
  }, []);

  // One request at a time. A refresh asked for while another is running is not dropped:
  // it runs straight after, so news that arrived mid-request (a join, a ping) is never missed.
  const refresh = useCallback(async () => {
    // A closed table stays closed: stop asking.
    if (gone.current) return;
    if (inFlight.current) {
      again.current = true;
      return;
    }
    inFlight.current = true;
    try {
      do {
        again.current = false;
        const res = await api<ViewReply>(`/api/rooms/${code}?v=${version.current}`, { token: getToken(code) });
        if (!res.ok) {
          if (res.status === 404) {
            gone.current = true;
            setState({ status: "gone", error: res.error });
          }
          else setOffline(true);
          continue;
        }
        setOffline(false);
        if (!res.data.joined && res.data.lobby) setState({ status: "join", lobby: res.data.lobby });
        else if (res.data.view) accept(res.data.view);
      } while (again.current);
    } finally {
      inFlight.current = false;
    }
  }, [code, accept]);

  useEffect(() => {
    let stop = false;
    let cleanupRealtime = () => {};
    refresh();

    const live = Boolean(SUPABASE_URL && SUPABASE_KEY);
    if (live) {
      import("@supabase/supabase-js").then(({ createClient }) => {
        if (stop) return;
        const client = createClient(SUPABASE_URL!, SUPABASE_KEY!, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const channel = client
          .channel(`room:${code}`)
          .on("broadcast", { event: "v" }, () => refresh())
          .subscribe();
        cleanupRealtime = () => {
          client.removeChannel(channel);
        };
      });
    }

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, live ? 6000 : 2000);
    const wake = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => {
      stop = true;
      clearInterval(timer);
      cleanupRealtime();
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    };
  }, [code, refresh]);

  /** Do something at the table. Resolves to an error message, or null when it worked. */
  const act = useCallback(
    async (body: Record<string, unknown>): Promise<string | null> => {
      const res = await api<{ view: RoomView; notice?: Notice }>(`/api/rooms/${code}/act`, {
        body,
        token: getToken(code),
      });
      if (!res.ok) return res.error;
      accept(res.data.view);
      // Say it once per kind, not after every question.
      const n = res.data.notice;
      if (n && !told.current.has(n)) {
        told.current.add(n);
        setNotice(n);
      }
      return null;
    },
    [code, accept],
  );

  const join = useCallback(
    async (seat: { name: string; seal: number; watch?: boolean }): Promise<string | null> => {
      const res = await api<{ token: string }>(`/api/rooms/${code}/join`, { body: seat });
      if (!res.ok) return res.error;
      setToken(code, res.data.token);
      await refresh();
      return null;
    },
    [code, refresh],
  );

  const dismissNotice = useCallback(() => setNotice(null), []);

  return { state, offline, notice, dismissNotice, act, join };
}

// Shared types. Nothing in this file is secret; case solutions live in /cases (server only).

export type Phase = "lobby" | "briefing" | "round" | "accuse" | "reveal";

export const ROUNDS = 3;
export const ACTIONS_PER_ROUND = 2;
export const MAX_PLAYERS = 8;
export const MAX_SPECTATORS = 4;
export const MAX_CHAT = 280;
export const MAX_CHATS_PER_TABLE = 500;
export const MAX_QUESTION = 200;
export const MAX_NAME = 16;
export const SEAL_COUNT = 8;

// ---------- Case files (server only) ----------

export type Clue = {
  id: string;
  title: string;
  text: string;
  kind: "object" | "document" | "testimony";
};

export type Testimony = {
  clueId: string;
  /** Earliest round this suspect will give it up. */
  round: 1 | 2 | 3;
  /** Clues the asking player must already hold. */
  requires?: string[];
  /** Scripted line, used when the AI voice is off. */
  say: string;
};

export type Suspect = {
  id: string;
  name: string;
  role: string;
  /** Shown to everyone. */
  bio: string;
  /** Voice notes for the AI. Never shown to players. */
  voice: string;
  /** What this person truthfully knows and will talk about. */
  knows: string[];
  /** What they dodge. The culprit's entry is a cover story, never a confession. */
  hides: string[];
  testimony: Testimony[];
  /** Scripted lines for when they have nothing new to give. */
  deflect: string[];
};

export type Location = {
  id: string;
  name: string;
  blurb: string;
  /** Found in this order, one per search. */
  clues: { clueId: string; round: 1 | 2 | 3 }[];
};

export type Choice = { id: string; label: string };

export type CaseFile = {
  id: string;
  title: string;
  genre: string;
  tagline: string;
  setting: string;
  minutes: number;
  /** Table felt colour for this case. */
  felt: string;
  victim: string;
  briefing: string[];
  roundIntros: [string, string, string];
  suspects: Suspect[];
  locations: Location[];
  clues: Record<string, Clue>;
  /** Cards dealt privately at the start of each round, spread across the table. */
  dealt: [string[], string[], string[]];
  motives: Choice[];
  methods: Choice[];
  solution: {
    culprit: string;
    motive: string;
    method: string;
    story: string[];
    keyClues: string[];
  };
  /** The Magpie's note, shown after the reveal. */
  feather: string;
};

export type PublicCase = {
  id: string;
  title: string;
  genre: string;
  tagline: string;
  setting: string;
  minutes: number;
  felt: string;
  victim: string;
  suspects: { id: string; name: string; role: string; bio: string }[];
  locations: { id: string; name: string; blurb: string }[];
  motives: Choice[];
  methods: Choice[];
};

// ---------- Room document (stored as one JSON row) ----------

export type Player = {
  id: string;
  name: string;
  seal: number;
  tokenHash: string;
  isHost: boolean;
  spectator: boolean;
  joinedAt: number;
  lastSeen: number;
  actionsLeft: number;
  clues: string[];
};

export type GameEvent = {
  id: number;
  t: number;
  round: number;
  kind: "narration" | "system" | "chat" | "pin" | "clue" | "answer";
  /** Private to this player when set. */
  to?: string;
  from?: string;
  text: string;
  clueId?: string;
  suspectId?: string;
  locationId?: string;
  question?: string;
};

export type Accusation = { suspect: string; motive: string; method: string };

export type RoomDoc = {
  code: string;
  caseId: string;
  phase: Phase;
  round: number;
  createdAt: number;
  seq: number;
  played: string[];
  players: Player[];
  events: GameEvent[];
  accusations: Record<string, Accusation>;
};

// ---------- What one player is allowed to see ----------

export type ViewPlayer = {
  id: string;
  name: string;
  seal: number;
  isHost: boolean;
  spectator: boolean;
  online: boolean;
  actionsLeft: number;
  accused: boolean;
};

export type ViewEvent = Omit<GameEvent, "to"> & { private: boolean; clue?: Clue };

export type Score = {
  playerId: string;
  culprit: boolean;
  motive: boolean;
  method: boolean;
  points: number;
  accusation: Accusation | null;
};

export type Reveal = {
  culprit: string;
  motive: string;
  method: string;
  story: string[];
  keyClues: Clue[];
  scores: Score[];
  feather: string;
};

export type RoomView = {
  code: string;
  version: number;
  phase: Phase;
  round: number;
  case: PublicCase;
  you: {
    id: string;
    name: string;
    seal: number;
    isHost: boolean;
    spectator: boolean;
    actionsLeft: number;
    clues: Clue[];
    accusation: Accusation | null;
  };
  players: ViewPlayer[];
  feed: ViewEvent[];
  board: { clue: Clue; by: string }[];
  hostAway: boolean;
  everyoneDone: boolean;
  played: string[];
  aiVoices: boolean;
  reveal: Reveal | null;
};

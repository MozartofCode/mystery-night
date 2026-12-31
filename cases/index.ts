// Case files hold the solutions, so this module must never reach the browser bundle.
import "server-only";
import type { CaseFile, PublicCase } from "@/lib/types";
import { publicCase } from "@/game/view";
import { deadAir } from "./dead-air";
import { extraTime } from "./extra-time";
import { halloran } from "./halloran";

export const CASES: CaseFile[] = [halloran, deadAir, extraTime];

export function getCase(id: string): CaseFile | undefined {
  return CASES.find((c) => c.id === id);
}

export function publicCases(): PublicCase[] {
  return CASES.map(publicCase);
}

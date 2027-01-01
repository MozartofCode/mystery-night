import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The spending guards: the model is only ever called when it is switched on and under budget,
// and any failure falls back to the written line.

const generateText = vi.fn();
vi.mock("ai", () => ({ generateText: (...a: unknown[]) => generateText(...a) }));
vi.mock("server-only", () => ({}));
vi.mock("@ai-sdk/groq", () => ({ createGroq: () => (id: string) => `groq:${id}` }));

import { halloran } from "@/cases/halloran";
import { voiceSuspect } from "@/narrator/voice";

const suspect = halloran.suspects[0];
const ask = () =>
  voiceSuspect({ c: halloran, suspect, question: "Where were you?", testimony: null, history: [], seed: 0 });
const scripted = suspect.deflect[0];

describe("suspect voices", () => {
  beforeEach(() => {
    generateText.mockReset();
    generateText.mockResolvedValue({ text: "I was in the drawing room all evening, detective." });
    (globalThis as { __mnStore?: unknown }).__mnStore = undefined;
    (globalThis as { __mnVoicePause?: unknown }).__mnVoicePause = undefined;
    vi.stubEnv("AI_GATEWAY_API_KEY", "test");
    vi.stubEnv("GROQ_API_KEY", "");
    vi.stubEnv("MN_USE_GATEWAY", "");
    vi.stubEnv("MN_SCRIPTED", "");
    vi.stubEnv("MN_AI_DAILY_LIMIT", "2");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("uses the model when it is on and under budget", async () => {
    expect(await ask()).toEqual({ text: "I was in the drawing room all evening, detective.", ai: true });
  });

  it("prefers a Groq key when one is set, and stays silent with no provider", async () => {
    vi.stubEnv("GROQ_API_KEY", "test");
    expect((await ask()).ai).toBe(true);
    expect(generateText.mock.calls[0][0].model).toBe("groq:openai/gpt-oss-120b");
    vi.stubEnv("GROQ_API_KEY", "");
    vi.stubEnv("AI_GATEWAY_API_KEY", "");
    expect(await ask()).toEqual({ text: scripted, ai: false });
    expect(generateText).toHaveBeenCalledTimes(1);
  });

  it("always delivers the clue word for word, whatever the model says", async () => {
    const withClue = halloran.suspects.find((x) => x.testimony.length > 0)!;
    const testimony = withClue.testimony[0];
    const args = { c: halloran, suspect: withClue, question: "Well?", testimony, history: [], seed: 0 };
    generateText.mockResolvedValueOnce({ text: "If you must ask." });
    expect((await voiceSuspect(args)).text).toBe(`If you must ask. ${testimony.say}`);
    for (const bad of ["", "I smile, raise my glass, and say, \u201cAh, a fine question."]) {
      generateText.mockResolvedValueOnce({ text: bad });
      expect((await voiceSuspect(args)).text).toBe(testimony.say);
    }
  });

  it("reports the provider's limit, and stops calling it for a while", async () => {
    generateText.mockRejectedValueOnce({ statusCode: 429, responseHeaders: { "retry-after": "20" } });
    expect(await ask()).toEqual({ text: scripted, ai: false, limited: "soon" });
    expect(await ask()).toEqual({ text: scripted, ai: false, limited: "soon" });
    expect(generateText).toHaveBeenCalledTimes(1);
  });

  it("says tomorrow when the wait is long or our own daily cap is reached", async () => {
    generateText.mockRejectedValueOnce({ lastError: { statusCode: 429, responseHeaders: { "retry-after": "40000" } } });
    expect((await ask()).limited).toBe("tomorrow");
    (globalThis as { __mnVoicePause?: unknown }).__mnVoicePause = undefined;
    await ask();
    expect((await ask()).limited).toBe("tomorrow");
  });

  it("shows no limit notice for other failures", async () => {
    generateText.mockRejectedValueOnce(new Error("boom"));
    expect(await ask()).toEqual({ text: scripted, ai: false });
  });

  it("stops one visitor using up everyone's allowance", async () => {
    vi.stubEnv("MN_AI_DAILY_LIMIT", "100");
    vi.stubEnv("MN_AI_PER_VISITOR", "1");
    const as = (visitor: string) =>
      voiceSuspect({ c: halloran, suspect, question: "Where were you?", testimony: null, history: [], seed: 0, visitor });
    expect((await as("a")).ai).toBe(true);
    expect(await as("a")).toEqual({ text: scripted, ai: false, limited: "tomorrow" });
    expect((await as("b")).ai).toBe(true);
  });

  it("never hands the model the solution", async () => {
    await ask();
    const sent = JSON.stringify(generateText.mock.calls[0][0]);
    expect(sent).not.toContain(halloran.solution.story[0]);
    for (const other of halloran.suspects.slice(1)) for (const h of other.hides) expect(sent).not.toContain(h);
  });

  it("falls back to the written line once the daily budget is spent", async () => {
    await ask();
    await ask();
    expect(await ask()).toEqual({ text: scripted, ai: false, limited: "tomorrow" });
    expect(generateText).toHaveBeenCalledTimes(2);
  });

  it("falls back when the kill switch is set", async () => {
    vi.stubEnv("MN_SCRIPTED", "1");
    expect(await ask()).toEqual({ text: scripted, ai: false });
    expect(generateText).not.toHaveBeenCalled();
  });

  it("falls back when the model fails or says nothing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    generateText.mockRejectedValueOnce(new Error("gateway down"));
    expect(await ask()).toEqual({ text: scripted, ai: false });
    generateText.mockResolvedValueOnce({ text: "" });
    expect(await ask()).toEqual({ text: scripted, ai: false });
  });
});

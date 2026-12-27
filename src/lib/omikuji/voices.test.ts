import { describe, expect, it } from "vitest";
import { JELLYFISHES } from "@/lib/db/seed/jellyfishes";
import { VOICES, voiceOf } from "./voices";

describe("voiceOf", () => {
  it("掲載している全種に、ひとつずつ違うひとことがある", () => {
    const lines = JELLYFISHES.map(({ slug }) => VOICES[slug]);
    expect(lines).not.toContain(undefined);
    expect(new Set(lines).size).toBe(JELLYFISHES.length);
    expect(Object.keys(VOICES)).toHaveLength(JELLYFISHES.length);
  });

  it("後から足した種にも、ひとことが出る", () => {
    expect(voiceOf("not-in-seed")).toBeTypeOf("string");
    expect(voiceOf("constructor")).toBeTypeOf("string");
  });
});

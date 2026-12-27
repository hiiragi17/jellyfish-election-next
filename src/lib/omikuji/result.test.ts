import { describe, expect, it } from "vitest";
import { encodeResult, parseResult } from "./result";

describe("おみくじの結果の URL", () => {
  it("結果を URL の形にして、元に戻せる", () => {
    const draw = { year: "2027", fortune: 0, slug: "mizukurage" };
    expect(encodeResult(draw)).toBe("2027-0-mizukurage");
    expect(parseResult("2027-0-mizukurage")).toEqual(draw);
  });

  it("形や運勢の番号がおかしいものは読まない", () => {
    for (const code of ["", "mizukurage", "27-0-mizukurage", "2027-5-mizukurage", "2027-0-", "2027-0-ミズ", "2027-0-a/b"]) {
      expect(parseResult(code)).toBeNull();
    }
  });
});

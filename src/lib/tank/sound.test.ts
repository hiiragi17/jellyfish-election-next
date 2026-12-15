import { describe, expect, it } from "vitest";
import { bubbleRate, masterLevel, nextBubbleDelay } from "./sound";

describe("泡の音の回数", () => {
  it("泡の量: なし 0 / すこし 0.7 / たくさん 3 回/秒", () => {
    expect(bubbleRate("none", false)).toBe(0);
    expect(bubbleRate("some", false)).toBe(0.7);
    expect(bubbleRate("many", false)).toBe(3);
  });

  it("エアストーンがあれば 2.5 回/秒が足される(泡なしでも鳴る)", () => {
    expect(bubbleRate("none", true)).toBe(2.5);
    expect(bubbleRate("many", true)).toBe(5.5);
  });

  it("次の泡までの間隔は、回数が多いほど短く、60ms 未満にはならない。0 回のときは 500ms", () => {
    expect(nextBubbleDelay(0, 0.5)).toBe(500);
    expect(nextBubbleDelay(1, 0.5)).toBeCloseTo(693, 0);
    expect(nextBubbleDelay(5.5, 0.5)).toBeLessThan(nextBubbleDelay(0.7, 0.5));
    expect(nextBubbleDelay(100, 0)).toBe(60);
  });

  it("音量は 0〜100 を 0〜0.7 にし、範囲の外は丸める", () => {
    expect(masterLevel(0)).toBe(0);
    expect(masterLevel(100)).toBeCloseTo(0.7);
    expect(masterLevel(60)).toBeCloseTo(0.42);
    expect(masterLevel(300)).toBeCloseTo(0.7);
    expect(masterLevel(-5)).toBe(0);
  });
});

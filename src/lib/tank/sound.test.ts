import { describe, expect, it, vi } from "vitest";
import { bubbleRate, masterLevel, nextBubbleDelay, startTankSound } from "./sound";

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

  it("音量は 0〜100 を 0〜1 にし、範囲の外は丸める", () => {
    expect(masterLevel(0)).toBe(0);
    expect(masterLevel(100)).toBeCloseTo(1);
    expect(masterLevel(60)).toBeCloseTo(0.6);
    expect(masterLevel(300)).toBeCloseTo(1);
    expect(masterLevel(-5)).toBe(0);
  });
});

describe("startTankSound の失敗(#100)", () => {
  it("AudioContext を作れなかったら、audioSession を元に戻して、そのまま失敗を返す", () => {
    const session = { type: "auto" };
    Object.defineProperty(navigator, "audioSession", { configurable: true, value: session });
    class Broken {
      constructor() {
        throw new Error("too many contexts");
      }
    }
    vi.stubGlobal("AudioContext", Broken);
    try {
      expect(() => startTankSound(() => ({ bubbles: "some", airStone: false }), 60)).toThrow("too many contexts");
      expect(session.type).toBe("auto");
    } finally {
      vi.unstubAllGlobals();
      delete (navigator as unknown as { audioSession?: unknown }).audioSession;
    }
  });

  it("始める途中で失敗したら、作りかけの context を閉じて、audioSession を元に戻す", () => {
    const session = { type: "auto" };
    Object.defineProperty(navigator, "audioSession", { configurable: true, value: session });
    const close = vi.fn(() => Promise.resolve());
    class HalfBuilt {
      close = close;
      resume = () => Promise.resolve();
      createGain() {
        throw new Error("no memory");
      }
    }
    vi.stubGlobal("AudioContext", HalfBuilt);
    try {
      expect(() => startTankSound(() => ({ bubbles: "some", airStone: false }), 60)).toThrow("no memory");
      expect(session.type).toBe("auto");
      expect(close).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
      delete (navigator as unknown as { audioSession?: unknown }).audioSession;
    }
  });
});

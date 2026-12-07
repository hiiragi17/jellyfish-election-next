import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnimatedNumber } from "./AnimatedNumber";

const motion = { matches: false };
let now = 0;
let callbacks: Array<(t: number) => void> = [];
const frame = (advanceMs: number) => {
  now += advanceMs;
  const run = callbacks;
  callbacks = [];
  act(() => run.forEach((cb) => cb(now)));
};
const shown = () => Number(screen.getAllByText(/^\d+$/)[0].textContent);

beforeEach(() => {
  now = 0;
  callbacks = [];
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => callbacks.push(cb));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  // ブラウザでは、設定が変わると同じ MediaQueryList の matches が書き換わる
  vi.stubGlobal("matchMedia", () => motion);
  motion.matches = false;
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("AnimatedNumber", () => {
  it("増えた分をカウントアップして、最後は新しい数字になる", () => {
    const { rerender } = render(<AnimatedNumber value={10} />);
    rerender(<AnimatedNumber value={20} />);
    frame(250);
    expect(shown()).toBeGreaterThan(10);
    expect(shown()).toBeLessThan(20);
    frame(300);
    expect(shown()).toBe(20);
  });

  it("途中で次の変化が来ても、画面に出ている数字から数え直す(一度戻らない)", () => {
    const { rerender } = render(<AnimatedNumber value={10} />);
    rerender(<AnimatedNumber value={20} />);
    frame(250);
    const mid = shown();
    rerender(<AnimatedNumber value={30} />);
    frame(10);
    expect(shown()).toBeGreaterThanOrEqual(mid);
  });

  it("途中で「動きを減らす」設定になったら、その場で最後の数字にする", () => {
    const { rerender } = render(<AnimatedNumber value={10} />);
    rerender(<AnimatedNumber value={20} />);
    frame(100);
    motion.matches = true;
    frame(10);
    expect(shown()).toBe(20);
  });
});

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TankJellyfish } from "@/lib/tank/page-data";
import { DEFAULT_TANK_CONFIG } from "@/lib/tank/config";
import { TankMaker } from "./TankMaker";
import { WatchStep } from "./WatchStep";

const LIST: TankJellyfish[] = [{ id: 1, slug: "mizukurage", name: "ミズクラゲ", summary: "身近", taxClass: "鉢虫綱", scientificName: null }];

const created: FakeContext[] = [];
function node(): Record<string, unknown> {
  const n: Record<string, unknown> = {
    frequency: { value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    gain: { value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn() },
    pan: { value: 0 },
    Q: { value: 0 },
    start: vi.fn(),
    stop: vi.fn(),
  };
  n.connect = (to: unknown) => to ?? n;
  return n;
}
class FakeContext {
  sampleRate = 100;
  currentTime = 0;
  state = "running";
  destination = {};
  master: Record<string, unknown> | null = null;
  close = vi.fn(() => Promise.resolve());
  suspend = vi.fn(() => Promise.resolve());
  resume = vi.fn(() => Promise.resolve());
  constructor() {
    created.push(this);
  }
  createGain() {
    const g = node();
    this.master ??= g;
    return g;
  }
  createBuffer() {
    return { getChannelData: () => new Float32Array(400) };
  }
  createBufferSource = node;
  filters: { frequency: { value: number } }[] = [];
  createBiquadFilter = () => {
    const f = node();
    this.filters.push(f as { frequency: { value: number } });
    return f;
  };
  createOscillator = node;
  createStereoPanner = node;
  createDelay = () => ({ ...node(), delayTime: { value: 0 } });
}

beforeEach(() => {
  localStorage.clear();
  created.length = 0;
  vi.stubGlobal("AudioContext", FakeContext);
  window.AudioContext = FakeContext as unknown as typeof AudioContext;
});
afterEach(() => vi.unstubAllGlobals());

function openWatch() {
  const view = render(<TankMaker jellyfishes={LIST} />);
  fireEvent.click(within(screen.getByRole("region", { name: "クラゲの一覧" })).getByRole("button", { name: /ミズクラゲ/ }));
  fireEvent.click(within(screen.getByRole("navigation", { name: "水槽づくりの手順" })).getByRole("button", { name: /ながめる/ }));
  return view;
}

describe("「ながめる」の音(#100)", () => {
  it("最初は鳴らない。「音を出す」を押すと始まり、押すと止まる", () => {
    openWatch();
    expect(created).toHaveLength(0);
    const btn = screen.getByRole("button", { name: "音を出す" });
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("slider", { name: "音量" })).toBeNull();

    fireEvent.click(btn);
    expect(created).toHaveLength(1);
    expect(screen.getByRole("button", { name: "音を止める" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "音を止める" }));
    expect(created[0].close).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "音を出す" })).toBeInTheDocument();
  });

  it("音量スライダーは音を出しているときだけ。既定 60 で、変えると出力に反映される", () => {
    openWatch();
    fireEvent.click(screen.getByRole("button", { name: "音を出す" }));
    const slider = screen.getByRole("slider", { name: "音量" });
    expect(slider).toHaveValue("60");
    fireEvent.change(slider, { target: { value: "20" } });
    const gain = (created[0].master as { gain: { setTargetAtTime: ReturnType<typeof vi.fn> } }).gain;
    expect(gain.setTargetAtTime).toHaveBeenCalledWith(expect.closeTo(0.2, 5), 0, 0.05);
  });

  it("手順を離れると、音が止まる", () => {
    openWatch();
    fireEvent.click(screen.getByRole("button", { name: "音を出す" }));
    fireEvent.click(within(screen.getByRole("navigation", { name: "水槽づくりの手順" })).getByRole("button", { name: /水槽をととのえる/ }));
    expect(created[0].close).toHaveBeenCalled();
    // 戻ると、また音なしから
    fireEvent.click(within(screen.getByRole("navigation", { name: "水槽づくりの手順" })).getByRole("button", { name: /ながめる/ }));
    expect(screen.getByRole("button", { name: "音を出す" })).toBeInTheDocument();
  });

  it("雪がオンのときは、水の音の代わりに冬の音(氷の下の海と雪風)を鳴らす", () => {
    const cutoffs = () => created.at(-1)!.filters.map((f) => f.frequency.value);
    openWatch();
    fireEvent.click(screen.getByRole("button", { name: "音を出す" }));
    expect(cutoffs()).toContain(800);
    expect(cutoffs()).not.toContain(230);

    const steps = within(screen.getByRole("navigation", { name: "水槽づくりの手順" }));
    fireEvent.click(steps.getByRole("button", { name: /ととのえる/ }));
    fireEvent.click(screen.getByRole("button", { name: "冬のおすすめ" }));
    fireEvent.click(steps.getByRole("button", { name: /ながめる/ }));
    fireEvent.click(screen.getByRole("button", { name: "音を出す" }));
    expect(cutoffs()).toContain(230);
    expect(cutoffs()).not.toContain(800);
  });

  it("鳴らしている間に雪の設定が変わったら(別のタブからの反映)、止める", () => {
    const view = (snowfall: boolean) => <WatchStep jellyfishes={LIST} picks={{ mizukurage: 1 }} config={{ ...DEFAULT_TANK_CONFIG, snowfall }} onChange={() => undefined} />;
    const { rerender } = render(view(false));
    fireEvent.click(screen.getByRole("button", { name: "音を出す" }));
    rerender(view(true));
    expect(created[0].close).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "音を出す" })).toBeInTheDocument();
  });

  it("ページを閉じる(アンマウント)でも止まる", () => {
    const { unmount } = openWatch();
    fireEvent.click(screen.getByRole("button", { name: "音を出す" }));
    unmount();
    expect(created[0].close).toHaveBeenCalled();
  });

  it("タブが裏になると止め、戻ると再開する", () => {
    openWatch();
    fireEvent.click(screen.getByRole("button", { name: "音を出す" }));
    const set = (v: DocumentVisibilityState) => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => v });
      act(() => void document.dispatchEvent(new Event("visibilitychange")));
    };
    set("hidden");
    expect(created[0].suspend).toHaveBeenCalled();
    set("visible");
    expect(created[0].resume).toHaveBeenCalled();
  });

  it("ページを離れる(pagehide)と止まり、戻っても操作なしでは鳴らない(BFCache)", () => {
    openWatch();
    fireEvent.click(screen.getByRole("button", { name: "音を出す" }));
    // 始めるときの resume(明示)は数えない
    const resumedAtStart = created[0].resume.mock.calls.length;
    act(() => void window.dispatchEvent(new Event("pagehide")));
    expect(created[0].close).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "音を出す" })).toBeInTheDocument();
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(created[0].resume).toHaveBeenCalledTimes(resumedAtStart);
    expect(created).toHaveLength(1);
  });

  it("音を始めるとき、ボタンの操作の中で resume を呼ぶ(iPhone で作った直後に止まったままになるのを防ぐ)", () => {
    openWatch();
    fireEvent.click(screen.getByRole("button", { name: "音を出す" }));
    expect(created[0].resume).toHaveBeenCalledTimes(1);
  });

  it("audioSession があれば、音を出すあいだは playback(消音スイッチでも鳴る)にし、止めたら元に戻す", () => {
    const session = { type: "auto" };
    Object.defineProperty(navigator, "audioSession", { configurable: true, value: session });
    try {
      openWatch();
      fireEvent.click(screen.getByRole("button", { name: "音を出す" }));
      expect(session.type).toBe("playback");
      fireEvent.click(screen.getByRole("button", { name: "音を止める" }));
      expect(session.type).toBe("auto");
    } finally {
      delete (navigator as unknown as { audioSession?: unknown }).audioSession;
    }
  });

  it("Web Audio がない環境では、ボタンを出さない", () => {
    vi.unstubAllGlobals();
    // @ts-expect-error テスト用に消す
    delete window.AudioContext;
    openWatch();
    expect(screen.queryByRole("button", { name: "音を出す" })).toBeNull();
  });
});

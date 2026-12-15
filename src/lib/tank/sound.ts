import type { BubbleLevel } from "./config";

/**
 * 「ながめる」の水と泡の音(#100)。音声ファイルは使わず、Web Audio でその場で作る。
 * 元は `design/mock/Tank.dc.html` の startSound / popBubble。
 */
export const DEFAULT_VOLUME = 60;

/** 泡の音を鳴らす回数(回/秒)。泡の量と、エアストーンの 2.5 回/秒を足す。 */
export function bubbleRate(bubbles: BubbleLevel, airStone: boolean): number {
  const base = bubbles === "many" ? 3 : bubbles === "some" ? 0.7 : 0;
  return base + (airStone ? 2.5 : 0);
}

/** 次の泡までの待ち時間(ms)。回数から、ばらつきのある間隔(指数分布)にする。0 のときは 500ms ごとに様子を見る。 */
export function nextBubbleDelay(rate: number, random: number): number {
  if (rate <= 0) return 500;
  return Math.max(60, (-Math.log(1 - random) / rate) * 1000);
}

/** 音量 0〜100 を、出力のゲインにする。 */
export function masterLevel(volume: number): number {
  return (Math.min(100, Math.max(0, volume)) / 100) * 0.7;
}

export type BubbleSettings = { bubbles: BubbleLevel; airStone: boolean };

export type TankSound = {
  setVolume: (volume: number) => void;
  suspend: () => void;
  resume: () => void;
  stop: () => void;
};

type AudioContextCtor = typeof AudioContext;
const contextCtor = (): AudioContextCtor | undefined =>
  typeof window === "undefined" ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext);

export const soundSupported = (): boolean => contextCtor() !== undefined;

/**
 * 音を始める(ボタンを押したときに呼ぶ。自動再生の制限に合わせるため)。
 * `getBubbles` は泡の鳴らし方を決めるたびに呼ぶので、水槽の設定を変えるとすぐ音にも反映される。
 */
export function startTankSound(getBubbles: () => BubbleSettings, volume: number): TankSound | null {
  const AC = contextCtor();
  if (!AC) return null;
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = masterLevel(volume);
  master.connect(ctx.destination);

  // 水の音: ブラウンノイズを低い音だけにして、ゆっくり大きく小さくする
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = last * 3.2;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  noise.loop = true;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 420;
  const water = ctx.createGain();
  water.gain.value = 0.32;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoAmt = ctx.createGain();
  lfoAmt.gain.value = 0.12;
  lfo.connect(lfoAmt).connect(water.gain);
  noise.connect(lp).connect(water).connect(master);
  noise.start();
  lfo.start();

  const pop = (small: boolean) => {
    const t = ctx.currentTime + 0.01;
    const f0 = small ? 600 + Math.random() * 500 : 220 + Math.random() * 380;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f0 * (small ? 2 : 2.6), t + 0.07);
    const g = ctx.createGain();
    const peak = (small ? 0.05 : 0.12) * (0.6 + Math.random() * 0.4);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (small ? 0.06 : 0.11));
    let out: AudioNode = g;
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.random() * 1.2 - 0.6;
      g.connect(pan);
      out = pan;
    }
    osc.connect(g);
    out.connect(master);
    osc.start(t);
    osc.stop(t + 0.15);
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const schedule = () => {
    if (stopped) return;
    const { bubbles, airStone } = getBubbles();
    const rate = bubbleRate(bubbles, airStone);
    // エアストーンがあるときは、鳴らす泡のうち、エアストーン分(2.5/rate)を小さく高い音にする
    if (rate > 0 && ctx.state === "running") pop(airStone && Math.random() < 2.5 / rate);
    timer = setTimeout(schedule, nextBubbleDelay(rate, Math.random()));
  };
  schedule();

  return {
    setVolume: (v) => master.gain.setTargetAtTime(masterLevel(v), ctx.currentTime, 0.05),
    suspend: () => void ctx.suspend?.().catch(() => undefined),
    resume: () => void ctx.resume?.().catch(() => undefined),
    stop: () => {
      stopped = true;
      clearTimeout(timer);
      void ctx.close().catch(() => undefined);
    },
  };
}

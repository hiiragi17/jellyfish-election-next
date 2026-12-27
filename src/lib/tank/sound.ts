import type { BubbleLevel } from "./config";

/**
 * 「ながめる」の水と泡の音(#100)と、雪がオンのときの冬の音。音声ファイルは使わず、Web Audio でその場で作る。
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
  return Math.min(100, Math.max(0, volume)) / 100;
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

// iOS の Safari・Chrome は、Web Audio を消音スイッチ(マナーモード)で消す。"playback" にすると、消音でも鳴る(iOS 17 以降。ない環境では何もしない)
type AudioSessionLike = { type: string };
const audioSession = (): AudioSessionLike | undefined =>
  typeof navigator === "undefined" ? undefined : (navigator as unknown as { audioSession?: AudioSessionLike }).audioSession;

/**
 * 音を始める(ボタンを押したときに呼ぶ。自動再生の制限に合わせるため)。
 * `getBubbles` は泡の鳴らし方を決めるたびに呼ぶので、水槽の設定を変えるとすぐ音にも反映される。
 * `winter` のときは、水と泡の音の代わりに冬の音を鳴らす。
 */
export function startTankSound(getBubbles: () => BubbleSettings, volume: number, winter = false): TankSound | null {
  const AC = contextCtor();
  if (!AC) return null;
  const session = audioSession();
  const sessionBefore = session?.type;
  const restoreSession = () => {
    try {
      if (session && sessionBefore !== undefined) session.type = sessionBefore;
    } catch {
      // 戻せないときは、そのまま
    }
  };
  try {
    if (session) session.type = "playback";
  } catch {
    // 対応していない値のときは、そのまま続ける
  }
  let ctx: AudioContext | undefined;
  try {
    ctx = new AC();
    return buildSound(ctx, getBubbles, volume, winter, restoreSession);
  } catch (e) {
    // 始められなかったときは、呼び出し側に止める手段が渡らない。ここで、音の設定と作りかけの context を元に戻す
    restoreSession();
    void ctx?.close().catch(() => undefined);
    throw e;
  }
}

function buildSound(ctx: AudioContext, getBubbles: () => BubbleSettings, volume: number, winter: boolean, restoreSession: () => void): TankSound {
  // 作った直後に suspended や interrupted のままだと無音になる。ボタンを押した操作の中で、明示して動かす
  void ctx.resume?.().catch(() => undefined);
  const master = ctx.createGain();
  master.gain.value = masterLevel(volume);
  master.connect(ctx.destination);
  const stopSources = winter ? winterSound(ctx, master) : waterSound(ctx, master, getBubbles);

  return {
    setVolume: (v) => master.gain.setTargetAtTime(masterLevel(v), ctx.currentTime, 0.05),
    suspend: () => void ctx.suspend?.().catch(() => undefined),
    resume: () => void ctx.resume?.().catch(() => undefined),
    stop: () => {
      stopSources();
      void ctx.close().catch(() => undefined);
      restoreSession();
    },
  };
}

/** ノイズを 4 秒分作って、繰り返し鳴らす。brown は低い音が中心の、こもったノイズ。 */
function noiseLoop(ctx: AudioContext, brown: boolean): AudioBufferSourceNode {
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    d[i] = brown ? last * 3.2 : white * 0.5;
  }
  const source = ctx.createBufferSource();
  source.buffer = buf;
  source.loop = true;
  source.start();
  return source;
}

/** `param` を、ゆっくり `amount` の幅で上げ下げする。 */
function sway(ctx: AudioContext, frequency: number, amount: number, param: AudioParam) {
  const lfo = ctx.createOscillator();
  lfo.frequency.value = frequency;
  const depth = ctx.createGain();
  depth.gain.value = amount;
  lfo.connect(depth).connect(param);
  lfo.start();
}

function filter(ctx: AudioContext, type: BiquadFilterType, frequency: number, q?: number): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  if (q !== undefined) node.Q.value = q;
  return node;
}

function level(ctx: AudioContext, value: number): GainNode {
  const node = ctx.createGain();
  node.gain.value = value;
  return node;
}

/** 水の音と泡の音。戻り値は、予約した音を止める関数(鳴っているノードは context を閉じると止まる)。 */
function waterSound(ctx: AudioContext, master: GainNode, getBubbles: () => BubbleSettings): () => void {
  // 水の音: ブラウンノイズを低い音だけにして、ゆっくり大きく小さくする
  const water = level(ctx, 0.5);
  sway(ctx, 0.11, 0.12, water.gain);
  noiseLoop(ctx, true).connect(filter(ctx, "lowpass", 420)).connect(water).connect(master);

  // 水のざわめき: 低い音だけだと、スマホの小さなスピーカーでは聞こえない。中くらいの音(800Hz あたり)のノイズを、ごく小さく重ねる
  const hiss = level(ctx, 0.18);
  sway(ctx, 0.07, 0.05, hiss.gain);
  noiseLoop(ctx, false).connect(filter(ctx, "bandpass", 800, 0.5)).connect(hiss).connect(master);

  const pop = (small: boolean) => {
    const t = ctx.currentTime + 0.01;
    const f0 = small ? 700 + Math.random() * 500 : 320 + Math.random() * 400;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f0 * (small ? 2 : 2.6), t + 0.07);
    const g = ctx.createGain();
    const peak = (small ? 0.1 : 0.25) * (0.6 + Math.random() * 0.4);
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
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

/** 冬の音: 氷の下の海(こもった低い水と、響く氷のきしみ)に、静かな雪風を重ねる。戻り値は waterSound と同じ。 */
function winterSound(ctx: AudioContext, master: GainNode): () => void {
  const deep = level(ctx, 0.55);
  sway(ctx, 0.08, 0.3, deep.gain);
  noiseLoop(ctx, true).connect(filter(ctx, "lowpass", 230)).connect(deep).connect(master);
  const air = level(ctx, 0.05);
  sway(ctx, 0.05, 0.03, air.gain);
  noiseLoop(ctx, false).connect(filter(ctx, "bandpass", 2400, 6)).connect(air).connect(master);

  const low1 = filter(ctx, "lowpass", 420);
  const low2 = filter(ctx, "lowpass", 420);
  sway(ctx, 0.09, 260, low1.frequency);
  sway(ctx, 0.09, 260, low2.frequency);
  const wind = level(ctx, 0.5);
  sway(ctx, 0.13, 0.28, wind.gain);
  noiseLoop(ctx, false).connect(low1).connect(low2).connect(wind).connect(master);

  // 氷のきしみは、やまびこ(くり返すたびに小さく、こもる)を通して、氷の下に響かせる
  const echo = level(ctx, 1);
  const delay = ctx.createDelay(1);
  delay.delayTime.value = 0.31;
  const damp = filter(ctx, "lowpass", 2500);
  echo.connect(master);
  echo.connect(delay).connect(damp).connect(level(ctx, 0.45)).connect(delay);
  damp.connect(master);

  const creak = (frequency: number, peak: number, length: number) => {
    const t = ctx.currentTime + 0.02;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(frequency, t);
    osc.frequency.exponentialRampToValueAtTime(frequency * 0.55, t + 0.06);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(g).connect(echo);
    osc.start(t);
    osc.stop(t + length + 0.05);
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  let second: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    if (ctx.state === "running") {
      const frequency = 1400 + Math.random() * 1400;
      creak(frequency, 0.07, 0.35);
      // 待つ間にタブが裏になったら鳴らさない(戻ったときに、まとめて鳴らないように)
      if (Math.random() < 0.4) second = setTimeout(() => ctx.state === "running" && creak(frequency * 1.3, 0.04, 0.25), 90);
    }
    timer = setTimeout(schedule, 1800 + Math.random() * 2700);
  };
  schedule();
  return () => {
    clearTimeout(timer);
    clearTimeout(second);
  };
}

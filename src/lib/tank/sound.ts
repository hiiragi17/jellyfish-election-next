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
 */
export function startTankSound(getBubbles: () => BubbleSettings, volume: number): TankSound | null {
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
    return buildSound(ctx, getBubbles, volume, restoreSession);
  } catch (e) {
    // 始められなかったときは、呼び出し側に止める手段が渡らない。ここで、音の設定と作りかけの context を元に戻す
    restoreSession();
    void ctx?.close().catch(() => undefined);
    throw e;
  }
}

function buildSound(ctx: AudioContext, getBubbles: () => BubbleSettings, volume: number, restoreSession: () => void): TankSound {
  // 作った直後に suspended や interrupted のままだと無音になる。ボタンを押した操作の中で、明示して動かす
  void ctx.resume?.().catch(() => undefined);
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
  water.gain.value = 0.5;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoAmt = ctx.createGain();
  lfoAmt.gain.value = 0.12;
  lfo.connect(lfoAmt).connect(water.gain);
  noise.connect(lp).connect(water).connect(master);
  noise.start();
  lfo.start();

  // 水のざわめき: 低い音だけだと、スマホの小さなスピーカーでは聞こえない。中くらいの音(800Hz あたり)のノイズを、ごく小さく重ねる
  const hissBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const hd = hissBuf.getChannelData(0);
  for (let i = 0; i < len; i++) hd[i] = (Math.random() * 2 - 1) * 0.5;
  const hiss = ctx.createBufferSource();
  hiss.buffer = hissBuf;
  hiss.loop = true;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 800;
  bp.Q.value = 0.5;
  const hissGain = ctx.createGain();
  hissGain.gain.value = 0.18;
  const hissLfo = ctx.createOscillator();
  hissLfo.frequency.value = 0.07;
  const hissLfoAmt = ctx.createGain();
  hissLfoAmt.gain.value = 0.05;
  hissLfo.connect(hissLfoAmt).connect(hissGain.gain);
  hiss.connect(bp).connect(hissGain).connect(master);
  hiss.start();
  hissLfo.start();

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

  return {
    setVolume: (v) => master.gain.setTargetAtTime(masterLevel(v), ctx.currentTime, 0.05),
    suspend: () => void ctx.suspend?.().catch(() => undefined),
    resume: () => void ctx.resume?.().catch(() => undefined),
    stop: () => {
      stopped = true;
      clearTimeout(timer);
      void ctx.close().catch(() => undefined);
      restoreSession();
    },
  };
}

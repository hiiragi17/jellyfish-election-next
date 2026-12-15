import { type TankConfig, SHAPE_INFO, WATER_INFO } from "./config";
import { SIZE_SCALE, lookOf, type KurageLook } from "./species";
import type { Picks } from "./selection";

/**
 * 水槽の中の配置の計算(#91)。乱数は使わず、同じ入力なら必ず同じ並びになる。
 * 単位はすべて水槽の幅に対する % (`design/mock/Tank.dc.html` の renderVals / decorations と同じ式)。
 */
export type FishPlacement = {
  slug: string;
  /** 全体の何匹目か(0 から)。 */
  index: number;
  look: KurageLook;
  /** 位置と幅(%)。float・disc は top、stalked・upside は bottom、ほかは top で置く。 */
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  /** swim: 水槽の中を泳ぐ / stay: 水面や底で少しだけゆれる。 */
  motion: "swim" | "stay";
  /** 泳ぎの振れ幅(自分の大きさに対する %、符号つき)と、1周の秒数・遅れ(秒、負の値)。 */
  sx: number;
  sy: number;
  duration: number;
  delay: number;
  /** 水の色ごとの光り方(px)。 */
  glow: number;
};

const ANCHORED = ["float", "disc", "stalked", "upside"];
const isAnchored = (look: KurageLook) => ANCHORED.includes(look.shape);

/**
 * @param order 表示する順(図鑑の並び)。`picks` にいない slug は飛ばす。
 */
export function placeFish(
  picks: Picks,
  order: readonly string[],
  config: Pick<TankConfig, "shape" | "water" | "sand" | "slow">,
): FishPlacement[] {
  const round = config.shape === "round";
  const baseWidth = SHAPE_INFO[config.shape].baseWidth;
  const glow = WATER_INFO[config.water].glow;
  const slugs = order.filter((s) => (picks[s] ?? 0) > 0);

  const nSwim = slugs.reduce((n, s) => (isAnchored(lookOf(s)) ? n : n + picks[s]), 0);
  let swimIdx = 0;
  let topIdx = 0;
  let botIdx = 0;
  let i = 0;
  const out: FishPlacement[] = [];

  for (const slug of slugs) {
    const look = lookOf(slug);
    for (let j = 0; j < picks[slug]; j++, i++) {
      let w = baseWidth * SIZE_SCALE[look.size];
      if (look.shape === "belt") w *= round ? 1.15 : 1.6;
      if (round) w = Math.min(w, 15);

      const ry = ((i * 53 + 29) % 100) / 100;
      const left = 6 + (((i * 37 + 11) % 100) / 100) * (88 - w);
      let sx = 40 + ((i * 17) % 60);
      let sy = 10 + ((i * 7) % 18);
      const p: Pick<FishPlacement, "left" | "top" | "bottom" | "motion"> & { width: number } = {
        left,
        width: w,
        top: undefined,
        bottom: undefined,
        motion: "swim",
      };

      if (round && !isAnchored(look)) {
        // まるい水槽は、中心からひまわりの種のように散らして、円の内側に収める
        const k = swimIdx++;
        const ang = k * 2.39996;
        const rad = Math.sqrt((k + 0.5) / Math.max(nSwim, 1)) * 26;
        p.left = 50 + rad * Math.cos(ang) - w / 2;
        p.top = 46 + rad * Math.sin(ang) * 0.85 - (w * 1.4) / 2;
        sx = 18 + ((i * 17) % 30);
        sy = 6 + ((i * 7) % 10);
      } else if (look.shape === "float" || look.shape === "disc") {
        p.left = round ? 30 + (topIdx++ % 3) * 14 : left;
        p.top = round ? 11 : 2;
        p.motion = "stay";
      } else if (look.shape === "stalked" || look.shape === "upside") {
        const bottom = config.sand ? 6 : 3;
        p.left = round ? 26 + (botIdx++ % 4) * 12 : left;
        p.bottom = round ? bottom + 7 : bottom;
        p.motion = "stay";
      } else {
        p.top = 10 + ry * (56 - 10);
      }

      out.push({
        slug,
        index: i,
        look,
        ...p,
        sx: i % 2 ? -sx : sx,
        sy,
        duration: Math.round((34 + ((i * 13) % 20)) * (config.slow ? 1.6 : 1)),
        delay: -((i * 7) % 30),
        glow,
      });
    }
  }
  return out;
}

export type Bubble = { left: number; size: number; duration: number; delay: number };
export type Weed = { left: number; width: number; color1: string; color2: string; delay: number };
export type Coral = { left: number; width: number; color: string };
export type Rock = { left: number; bottom: number; width: number; aspect: number };

export type Decorations = {
  bubbles: Bubble[];
  snow: Bubble[];
  weeds: Weed[];
  corals: Coral[];
  rocks: Rock[];
  stoneLeft: number;
};

/** 泡・エアストーンの泡・マリンスノー・水草・サンゴ・岩の位置。まるい水槽は底が狭いので中央寄せ。 */
export function decorate(
  c: Pick<TankConfig, "shape" | "bubbles" | "airStone" | "snow" | "weed" | "coral" | "sand">,
): Decorations {
  const round = c.shape === "round";
  const x = (t: number) => (round ? 26 + t * 48 : 3 + t * (92 - 3));
  const out: Decorations = { bubbles: [], snow: [], weeds: [], corals: [], rocks: [], stoneLeft: round ? 46 : 60 };

  const nb = c.bubbles === "many" ? 22 : c.bubbles === "some" ? 9 : 0;
  for (let i = 0; i < nb; i++) {
    out.bubbles.push({
      left: Math.round(round ? 18 + ((i * 41 + 7) % 64) : 4 + ((i * 41 + 7) % 92)),
      size: 6 + ((i * 5) % 11),
      duration: 8 + ((i * 3) % 7),
      delay: round1(i * 1.7),
    });
  }
  if (c.airStone) {
    for (let i = 0; i < 12; i++) {
      out.bubbles.push({
        left: round1(out.stoneLeft + 1.5 + ((i * 7) % 3) * 0.6),
        size: 5 + ((i * 3) % 6),
        duration: 5 + (i % 3),
        delay: Math.round(i * 0.45 * 100) / 100,
      });
    }
  }
  if (c.snow) {
    for (let i = 0; i < 18; i++) {
      out.snow.push({
        left: Math.round(round ? 14 + ((i * 29 + 5) % 72) : 2 + ((i * 29 + 5) % 96)),
        size: 2 + (i % 3),
        duration: 14 + ((i * 5) % 12),
        delay: round1(i * 1.3),
      });
    }
  }

  const k = round ? 1.1 : c.shape === "tall" ? 1.6 : 1;
  if (c.weed) {
    const weeds: [number, number, string, string][] = [
      [0.02, 6, "#3f9c6b", "#2c7a55"],
      [0.3, 4.5, "#57b27a", "#3a8c5f"],
      [0.86, 7, "#3f9c6b", "#2c7a55"],
      [0.97, 5, "#6cc08a", "#3f9c6b"],
    ];
    const roundT = [0.05, 0.5, 0.9];
    weeds.slice(0, round ? 3 : 4).forEach(([t, w, color1, color2], i) =>
      out.weeds.push({ left: round1(x(round ? roundT[i] : t)), width: round1(w * k), color1, color2, delay: round1(i * 1.4) }),
    );
  }
  if (c.coral) {
    const corals: [number, number, string][] = [
      [0.18, 8, "#ff7f8f"],
      [0.66, 6.5, "#ffa36c"],
    ];
    for (const [t, w, color] of corals) {
      out.corals.push({ left: round1(x(round ? (t < 0.5 ? 0.2 : 0.68) : t)), width: round1(w * k), color });
    }
  }
  if (c.sand) {
    const rocks: [number, number, number, number][] = [
      [0.12, 4, 11, 1.6],
      [0.2, 3, 6, 1.3],
      [0.78, 4, 9, 1.5],
    ];
    for (const [t, b, w, aspect] of rocks) {
      out.rocks.push({
        left: round1(x(round ? t * 0.9 + 0.05 : t)),
        bottom: round ? b + 7 : b,
        width: round1(w * (round ? 0.8 : k)),
        aspect,
      });
    }
  }
  return out;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

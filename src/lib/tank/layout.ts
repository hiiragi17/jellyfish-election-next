import { SIZE_K, SHAPES, WATER_GLOW, type TankConfig } from "./config";
import type { Picks } from "./picks";
import { TANK_SPECIES } from "./species";

/** 水槽の中の 1 匹。位置・大きさは水槽に対する % 。同じ入力なら必ず同じ並びになる。 */
export type PlacedFish = {
  slug: string;
  /** 同じ種の何匹目か(0 から)。React の key 用 */
  nth: number;
  left: number;
  /** top か bottom のどちらか一方だけ入る */
  top?: number;
  bottom?: number;
  /** 幅(%)。高さは縦横比 200:280 で、幅の 1.4 倍 */
  width: number;
  /** 底や水面にとどまる(少しだけゆれる)か、泳ぎまわるか */
  stay: boolean;
  /** 泳ぎのふれ幅(自分の幅に対する %)。左右は符号で振り分ける */
  swimX: number;
  swimY: number;
  /** 1周の秒数 */
  duration: number;
  /** アニメーションの開始位置をずらす秒数(負の値) */
  delay: number;
  /** クラゲのまわりの光(px) */
  glow: number;
};

const ANCHORED = ["float", "disc", "stalked", "upside"];

/** 水面や底にとどまる形か */
export function isAnchored(shape: string): boolean {
  return ANCHORED.includes(shape);
}

/** 選んだクラゲを、1匹ずつ水槽の中に置く。order は表示する順(クラゲ一覧と同じ並び)。 */
export function layoutFish(
  order: string[],
  picks: Picks,
  config: TankConfig,
): PlacedFish[] {
  const shapeInfo = SHAPES.find((s) => s.key === config.shape) ?? SHAPES[0];
  const round = config.shape === "round";
  const glow = WATER_GLOW[config.water];
  const slugs = order.filter((s) => picks[s] && TANK_SPECIES[s]);
  const nSwim = slugs.reduce(
    (n, s) => (isAnchored(TANK_SPECIES[s].shape) ? n : n + picks[s]),
    0,
  );

  const out: PlacedFish[] = [];
  let i = 0;
  let swimIdx = 0;
  let topIdx = 0;
  let botIdx = 0;
  for (const slug of slugs) {
    const sp = TANK_SPECIES[slug];
    for (let nth = 0; nth < picks[slug]; nth++, i++) {
      const t = sp.shape;
      let w = shapeInfo.baseWidth * SIZE_K[sp.size];
      if (t === "belt") w *= round ? 1.15 : 1.6;
      if (round) w = Math.min(w, 15);
      const rx = ((i * 37 + 11) % 100) / 100;
      const ry = ((i * 53 + 29) % 100) / 100;
      const left = 6 + rx * (88 - w);
      const base = 34 + ((i * 13) % 20);
      const fish: PlacedFish = {
        slug,
        nth,
        left,
        width: w,
        stay: false,
        swimX: 40 + ((i * 17) % 60),
        swimY: 10 + ((i * 7) % 18),
        duration: Math.round(base * (config.slow ? 1.6 : 1)),
        delay: -((i * 7) % 30),
        glow,
      };
      if (round && !isAnchored(t)) {
        // まるい水槽は、中心からひまわりの種のように散らして円の内側に収める
        const k = swimIdx++;
        const ang = k * 2.39996;
        const rad = Math.sqrt((k + 0.5) / Math.max(nSwim, 1)) * 26;
        fish.left = 50 + rad * Math.cos(ang) - w / 2;
        fish.top = 46 + rad * Math.sin(ang) * 0.85 - (w * 1.4) / 2;
        fish.swimX = 18 + ((i * 17) % 30);
        fish.swimY = 6 + ((i * 7) % 10);
      } else if (t === "float" || t === "disc") {
        fish.left = round ? 30 + (topIdx++ % 3) * 14 : left;
        fish.top = round ? 11 : 2;
        fish.stay = true;
      } else if (t === "stalked" || t === "upside") {
        const bottom = config.sand ? 6 : 3;
        fish.left = round ? 26 + (botIdx++ % 4) * 12 : left;
        fish.bottom = round ? bottom + 7 : bottom;
        fish.stay = true;
      } else {
        fish.top = 10 + ry * (56 - 10);
      }
      if (i % 2) fish.swimX = -fish.swimX;
      out.push(fish);
    }
  }
  return out;
}

export type Decorations = {
  bubbles: { left: number; size: number; duration: number; delay: number }[];
  snow: { left: number; size: number; duration: number; delay: number }[];
  weeds: {
    left: number;
    width: number;
    c1: string;
    c2: string;
    delay: number;
  }[];
  corals: { left: number; width: number; color: string }[];
  rocks: { left: number; bottom: number; width: number; aspect: number }[];
  /** エアストーンの左位置(%) */
  stoneLeft: number;
};

/** 泡・水草・サンゴ・岩・マリンスノーの位置。まるい水槽は底が狭いので、まん中寄りに置く。 */
export function layoutDecorations(config: TankConfig): Decorations {
  const round = config.shape === "round";
  const span = (a: number, b: number) => (t: number) =>
    round ? 26 + t * 48 : a + t * (b - a);
  const x = span(3, 92);
  const stoneLeft = round ? 46 : 60;
  const out: Decorations = {
    bubbles: [],
    snow: [],
    weeds: [],
    corals: [],
    rocks: [],
    stoneLeft,
  };

  const nb = config.bubbles === "many" ? 22 : config.bubbles === "some" ? 9 : 0;
  for (let i = 0; i < nb; i++) {
    out.bubbles.push({
      left: round ? 18 + ((i * 41 + 7) % 64) : 4 + ((i * 41 + 7) % 92),
      size: 6 + ((i * 5) % 11),
      duration: 8 + ((i * 3) % 7),
      delay: i * 1.7,
    });
  }
  if (config.airStone) {
    for (let i = 0; i < 12; i++) {
      out.bubbles.push({
        left: stoneLeft + 1.5 + ((i * 7) % 3) * 0.6,
        size: 5 + ((i * 3) % 6),
        duration: 5 + (i % 3),
        delay: i * 0.45,
      });
    }
  }
  if (config.snow) {
    for (let i = 0; i < 18; i++) {
      out.snow.push({
        left: round ? 14 + ((i * 29 + 5) % 72) : 2 + ((i * 29 + 5) % 96),
        size: 2 + (i % 3),
        duration: 14 + ((i * 5) % 12),
        delay: i * 1.3,
      });
    }
  }

  const k = round ? 1.1 : config.shape === "tall" ? 1.6 : 1;
  if (config.weed) {
    const weeds: [number, number, string, string][] = [
      [0.02, 6, "#3f9c6b", "#2c7a55"],
      [0.3, 4.5, "#57b27a", "#3a8c5f"],
      [0.86, 7, "#3f9c6b", "#2c7a55"],
      [0.97, 5, "#6cc08a", "#3f9c6b"],
    ];
    weeds.slice(0, round ? 3 : 4).forEach(([t, w, c1, c2], i) =>
      out.weeds.push({
        left: x(round ? [0.05, 0.5, 0.9][i] : t),
        width: w * k,
        c1,
        c2,
        delay: i * 1.4,
      }),
    );
  }
  if (config.coral) {
    const corals: [number, number, string][] = [
      [0.18, 8, "#ff7f8f"],
      [0.66, 6.5, "#ffa36c"],
    ];
    for (const [t, w, color] of corals) {
      out.corals.push({
        left: x(round ? (t < 0.5 ? 0.2 : 0.68) : t),
        width: w * k,
        color,
      });
    }
  }
  if (config.sand) {
    const rocks: [number, number, number, number][] = [
      [0.12, 4, 11, 1.6],
      [0.2, 3, 6, 1.3],
      [0.78, 4, 9, 1.5],
    ];
    for (const [t, b, w, aspect] of rocks) {
      out.rocks.push({
        left: x(round ? t * 0.9 + 0.05 : t),
        bottom: round ? b + 7 : b,
        width: w * (round ? 0.8 : k),
        aspect,
      });
    }
  }
  return out;
}

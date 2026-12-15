/** 水槽づくりの決めごと(元: design/mock/Tank.dc.html)。 */

/** 水槽に入れられる合計数 */
export const MAX_TOTAL = 12;
/** 同じ種を入れられる数 */
export const MAX_EACH = 5;
/** 水槽の名前の最大文字数 */
export const TANK_NAME_MAX = 20;
export const DEFAULT_TANK_NAME = "わたしのクラゲ水槽";

export type TankShape = "wide" | "round" | "tall";
export type TankWater = "deep" | "night" | "sunset" | "black" | "day";
export type BubbleLevel = "none" | "some" | "many";

export type TankConfig = {
  shape: TankShape;
  water: TankWater;
  bubbles: BubbleLevel;
  airStone: boolean;
  weed: boolean;
  coral: boolean;
  snow: boolean;
  rays: boolean;
  sand: boolean;
  name: string;
  /** true ならゆっくり泳ぐ */
  slow: boolean;
  showNames: boolean;
};

export const DEFAULT_CONFIG: TankConfig = {
  shape: "wide",
  water: "deep",
  bubbles: "some",
  airStone: false,
  weed: true,
  coral: false,
  snow: false,
  rays: true,
  sand: true,
  name: DEFAULT_TANK_NAME,
  slow: false,
  showNames: false,
};

export const SHAPES: { key: TankShape; label: string; baseWidth: number }[] = [
  { key: "wide", label: "横長の大水槽", baseWidth: 7 },
  { key: "round", label: "まるい水槽", baseWidth: 11 },
  { key: "tall", label: "たて長の水槽", baseWidth: 14 },
];

export const WATERS: { key: TankWater; label: string; background: string }[] = [
  {
    key: "deep",
    label: "深い青",
    background: "linear-gradient(180deg,#1d6fa8 0%,#0b3a6e 55%,#06213f 100%)",
  },
  {
    key: "night",
    label: "夜の海",
    background: "linear-gradient(180deg,#14275a 0%,#08112e 60%,#03071a 100%)",
  },
  {
    key: "sunset",
    label: "夕やけ",
    background: "linear-gradient(180deg,#f59a7a 0%,#a8547e 45%,#2b2459 100%)",
  },
  {
    key: "black",
    label: "ブラックライト",
    background:
      "radial-gradient(ellipse at 50% 30%,#3b1e80 0%,#170a3d 60%,#07031a 100%)",
  },
  {
    key: "day",
    label: "昼の海",
    background: "linear-gradient(180deg,#86d9f0 0%,#3aa5d4 50%,#17608f 100%)",
  },
];

/** 水の色ごとの、クラゲのまわりの光(px)。暗い水ほど強く光らせる */
export const WATER_GLOW: Record<TankWater, number> = {
  deep: 3,
  night: 7,
  sunset: 3,
  black: 12,
  day: 2,
};

/** 大きさ(0〜3)ごとの倍率 */
export const SIZE_K = [0.55, 0.75, 1, 1.35] as const;

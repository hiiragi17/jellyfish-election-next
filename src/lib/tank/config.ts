/** 水槽の設定(#91)。見た目の値は `design/mock/Tank.dc.html` の SHAPES / WATERS と同じ。 */
export const TANK_SHAPES = ["wide", "round", "tall"] as const;
export type TankShape = (typeof TANK_SHAPES)[number];

export const WATER_KEYS = ["deep", "night", "sunset", "black", "day", "aurora"] as const;
export type WaterKey = (typeof WATER_KEYS)[number];

export const BUBBLE_LEVELS = ["none", "some", "many"] as const;
export type BubbleLevel = (typeof BUBBLE_LEVELS)[number];

export type TankConfig = {
  shape: TankShape;
  water: WaterKey;
  bubbles: BubbleLevel;
  airStone: boolean;
  weed: boolean;
  coral: boolean;
  snow: boolean;
  /** 水に降る雪と、底の積雪(`snow` はマリンスノー)。 */
  snowfall: boolean;
  snowman: boolean;
  rays: boolean;
  sand: boolean;
  /** 空なら表示のときに既定の名前になる(`tankTitle`)。 */
  name: string;
  /** true で泳ぎをゆっくりにする。 */
  slow: boolean;
  showNames: boolean;
};

export const DEFAULT_TANK_CONFIG: TankConfig = {
  shape: "wide",
  water: "deep",
  bubbles: "some",
  airStone: false,
  weed: true,
  coral: false,
  snow: false,
  snowfall: false,
  snowman: false,
  rays: true,
  sand: true,
  name: "",
  slow: false,
  showNames: false,
};

/** 名前も設定も、初期のままか。 */
export function isDefaultConfig(c: TankConfig): boolean {
  return (Object.keys(DEFAULT_TANK_CONFIG) as (keyof TankConfig)[]).every((k) => c[k] === DEFAULT_TANK_CONFIG[k]);
}

export const DEFAULT_TANK_NAME = "わたしのクラゲ水槽";
export const MAX_TANK_NAME_LENGTH = 20;

/** 20(UTF-16 の単位)で切る。サロゲートペア(絵文字など)の途中で切れたときは、半端な前半を落とす。 */
export function truncateName(name: string): string {
  const cut = name.slice(0, MAX_TANK_NAME_LENGTH);
  const last = cut.charCodeAt(cut.length - 1);
  const splitsPair = cut.length < name.length && last >= 0xd800 && last <= 0xdbff;
  return splitsPair ? cut.slice(0, -1) : cut;
}

export function tankTitle(name: string): string {
  return name.trim() || DEFAULT_TANK_NAME;
}

export const SHAPE_INFO: Readonly<Record<TankShape, { label: string; baseWidth: number }>> = {
  wide: { label: "横長の大水槽", baseWidth: 7 },
  round: { label: "まるい水槽", baseWidth: 11 },
  tall: { label: "たて長の水槽", baseWidth: 14 },
};

export const WATER_INFO: Readonly<Record<WaterKey, { label: string; background: string; glow: number }>> = {
  deep: { label: "深い青", background: "linear-gradient(180deg,#1d6fa8 0%,#0b3a6e 55%,#06213f 100%)", glow: 3 },
  night: { label: "夜の海", background: "linear-gradient(180deg,#14275a 0%,#08112e 60%,#03071a 100%)", glow: 7 },
  sunset: { label: "夕やけ", background: "linear-gradient(180deg,#f59a7a 0%,#a8547e 45%,#2b2459 100%)", glow: 3 },
  black: { label: "ブラックライト", background: "radial-gradient(ellipse at 50% 30%,#3b1e80 0%,#170a3d 60%,#07031a 100%)", glow: 12 },
  day: { label: "昼の海", background: "linear-gradient(180deg,#86d9f0 0%,#3aa5d4 50%,#17608f 100%)", glow: 2 },
  // 上の緑と紫は、水面の向こうのオーロラ(揺れる光は CSS の .tk-aurora)。見本の丸にも同じ色が出る
  aurora: { label: "オーロラ", background: "radial-gradient(ellipse at 22% 0%,rgba(77,255,184,.45),transparent 55%),radial-gradient(ellipse at 78% 4%,rgba(138,107,255,.45),transparent 52%),linear-gradient(180deg,#0a1c45 0%,#0b2c55 55%,#040b20 100%)", glow: 8 },
};

/** 冬のおすすめ。緑の水草は雪に合わないので外す。 */
export const WINTER_PRESET = { water: "aurora", snowfall: true, snowman: true, weed: false } as const satisfies Partial<TankConfig>;

/** 保存値や入力値を、正しい設定に直す(壊れた値は既定に戻す)。 */
export function normalizeConfig(input: unknown): TankConfig {
  const d = DEFAULT_TANK_CONFIG;
  if (typeof input !== "object" || input === null) return { ...d };
  const o = input as Record<string, unknown>;
  const pick = <T extends string>(v: unknown, all: readonly T[], fallback: T): T =>
    typeof v === "string" && (all as readonly string[]).includes(v) ? (v as T) : fallback;
  const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
  return {
    shape: pick(o.shape, TANK_SHAPES, d.shape),
    water: pick(o.water, WATER_KEYS, d.water),
    bubbles: pick(o.bubbles, BUBBLE_LEVELS, d.bubbles),
    airStone: bool(o.airStone, d.airStone),
    weed: bool(o.weed, d.weed),
    coral: bool(o.coral, d.coral),
    snow: bool(o.snow, d.snow),
    snowfall: bool(o.snowfall, d.snowfall),
    snowman: bool(o.snowman, d.snowman),
    rays: bool(o.rays, d.rays),
    sand: bool(o.sand, d.sand),
    name: typeof o.name === "string" ? truncateName(o.name) : d.name,
    slow: bool(o.slow, d.slow),
    showNames: bool(o.showNames, d.showNames),
  };
}

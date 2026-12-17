import { BUBBLE_LEVELS, DEFAULT_TANK_CONFIG, TANK_SHAPES, WATER_KEYS, normalizeConfig, truncateName, type TankConfig } from "./config";
import { parseTank, type TankState } from "./storage";

/**
 * 水槽を共有リンクにする(#101)。サーバーには何も保存せず、水槽の中身を URL の `t` に入れる。
 * 形: `1.<設定>.<クラゲ>.<名前>`
 * - 設定: 形・水の色・泡の量を 1 桁ずつ(並びの番号)+ 切り替えの設定をビットに詰めた数(10進)
 * - クラゲ: `slug~匹数` を `_` でつなぐ
 * - 名前: 最後に置く(`.` を含んでもよい)。URL にするとき自動でエスケープされる
 * `gen`(世代)は端末ごとの値なので入れない。読むときは保存と同じ `parseTank` で検証する(壊れた値・知らない slug・上限超過は捨てる)。
 */
const VERSION = "1";
const FLAGS = ["airStone", "weed", "coral", "snow", "rays", "sand", "slow", "showNames"] as const satisfies readonly (keyof TankConfig)[];
/** `.` `~` `_` で区切るので、slug はこの文字だけ。ほかの slug は、共有リンクに入れない */
const SLUG = /^[a-z0-9-]+$/;

/** 共有リンクの `t` の値。共有できる中身(クラゲ 1 匹以上)がないときは null */
export function encodeShare({ picks, config }: TankState): string | null {
  const items = Object.entries(picks)
    .filter(([slug, n]) => SLUG.test(slug) && Number.isInteger(n) && n >= 1)
    .map(([slug, n]) => `${slug}~${n}`);
  if (items.length === 0) return null;
  const mask = FLAGS.reduce((m, key, i) => (config[key] ? m | (1 << i) : m), 0);
  const look = `${TANK_SHAPES.indexOf(config.shape)}${WATER_KEYS.indexOf(config.water)}${BUBBLE_LEVELS.indexOf(config.bubbles)}${mask}`;
  return [VERSION, look, items.join("_"), truncateName(config.name)].join(".");
}

/**
 * 共有リンクの `t` を、水槽に直す。読めないとき(壊れた値・古い形・クラゲが1匹もない)は null。
 * 水槽の名前は 20 文字までに切る。
 */
export function decodeShare(raw: string | null | undefined, knownSlugs: readonly string[]): TankState | null {
  if (typeof raw !== "string" || raw.length > 2000) return null;
  const parts = raw.split(".");
  if (parts.length < 4 || parts[0] !== VERSION) return null;
  const [, look, items] = parts;
  const name = parts.slice(3).join(".");

  const m = /^(\d)(\d)(\d)(\d{1,3})$/.exec(look);
  if (!m) return null;
  const mask = Number(m[4]);
  const config: Record<string, unknown> = { ...DEFAULT_TANK_CONFIG, name };
  config.shape = TANK_SHAPES[Number(m[1])];
  config.water = WATER_KEYS[Number(m[2])];
  config.bubbles = BUBBLE_LEVELS[Number(m[3])];
  FLAGS.forEach((key, i) => (config[key] = (mask & (1 << i)) !== 0));

  const picks: Record<string, unknown> = {};
  for (const item of items.split("_")) {
    const [slug, n, ...rest] = item.split("~");
    if (rest.length > 0 || !SLUG.test(slug ?? "") || !/^\d+$/.test(n ?? "")) return null;
    if (Object.hasOwn(picks, slug)) return null; // 同じ種が2回出るリンクは作らない
    picks[slug] = Number(n);
  }

  // 検証は、保存の読み込みと同じ(知らない slug を捨てる・匹数と合計の上限・設定の補正)
  const loaded = parseTank(JSON.stringify({ v: 1, picks, config }), knownSlugs);
  if (Object.keys(loaded.picks).length === 0) return null;
  return { picks: loaded.picks, config: normalizeConfig(loaded.config) };
}

/** 共有リンクの絶対 URL。`base` は `siteUrl()` の値(末尾の / なし)。共有できないときは null */
export function tankShareUrl(base: string, state: TankState): string | null {
  const t = encodeShare(state);
  return t === null ? null : `${base}/tank?${new URLSearchParams({ t }).toString()}`;
}

export function tankShareText(name: string): string {
  const title = name.trim();
  return title ? `わたしのクラゲ水槽「${title}」をつくりました! #クラゲ総選挙` : "わたしのクラゲ水槽をつくりました! #クラゲ総選挙";
}


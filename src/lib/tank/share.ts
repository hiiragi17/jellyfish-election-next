import { BUBBLE_LEVELS, DEFAULT_TANK_CONFIG, TANK_SHAPES, WATER_KEYS, normalizeConfig, truncateName, type TankConfig } from "./config";
import { parseTank, type TankState } from "./storage";

/**
 * 水槽を共有リンクにする(#101)。サーバーには何も保存せず、水槽の中身を URL の `t` に入れる。短くするため、文字を詰める。
 * 形: `2.<設定>.<クラゲ>.<名前>`(名前が空のときは `2.<設定>.<クラゲ>`。末尾を「.」にしない)
 * - 設定: 形・水の色・泡の量を 1 桁ずつ(並びの番号)+ 切り替えの設定をビットに詰めた数(10進)
 * - クラゲ: `(DB の id × 16 + 匹数)` を 36 進にして `-` でつなぐ。id は付け直されない番号なので、slug を変えても、使い回されても、別の種にならない
 * - 名前: UTF-8 を base64url に(日本語を `%E3…` にするより短い。空なら省く)
 * リンクの末尾の「.」は、X などがリンクの外の句読点とみなして切ることがあるので、作るときは付けない。読むときは、あっても1つまで許す。
 * `gen`(世代)は端末ごとの値なので入れない。読むときは保存と同じ `parseTank` で検証する(壊れた値・知らない id・上限超過は捨てる)。
 */
const VERSION = "2";
const FLAGS = ["airStone", "weed", "coral", "snow", "rays", "sand", "slow", "showNames", "snowfall", "snowman"] as const satisfies readonly (keyof TankConfig)[];
/** 匹数を入れる幅。`id × COUNT_BASE + 匹数`。匹数は 5 匹まで(MAX_EACH)なので、これで足りる */
const COUNT_BASE = 16;

/** 共有に使うクラゲの対応表。`id` は DB の主キー(付け直されない) */
export type ShareCatalog = readonly { id: number; slug: string }[];

function encodeName(name: string): string {
  const bytes = new TextEncoder().encode(name);
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join("");
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** 壊れていたら null(空の名前は ""). 長さは呼び出し側で切る */
function decodeName(raw: string): string | null {
  if (!/^[A-Za-z0-9_-]*$/.test(raw) || raw.length % 4 === 1) return null;
  try {
    const binary = atob(raw.replaceAll("-", "+").replaceAll("_", "/"));
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

/** 共有リンクの `t` の値。共有できる中身(クラゲ 1 匹以上)がないときは null */
export function encodeShare({ picks, config }: TankState, catalog: ShareCatalog): string | null {
  const items: string[] = [];
  for (const { id, slug } of catalog) {
    const n = picks[slug];
    if (Number.isInteger(n) && n >= 1 && n < COUNT_BASE && Number.isInteger(id) && id >= 0) items.push((id * COUNT_BASE + n).toString(36));
  }
  if (items.length === 0) return null;
  const mask = FLAGS.reduce((m, key, i) => (config[key] ? m | (1 << i) : m), 0);
  const look = `${TANK_SHAPES.indexOf(config.shape)}${WATER_KEYS.indexOf(config.water)}${BUBBLE_LEVELS.indexOf(config.bubbles)}${mask}`;
  const name = encodeName(truncateName(config.name));
  return [VERSION, look, items.join("-"), ...(name === "" ? [] : [name])].join(".");
}

/**
 * 共有リンクの `t` を、水槽に直す。読めないとき(壊れた値・古い形・クラゲが1匹もない)は null。
 * 水槽の名前は 20 文字までに切る。
 */
export function decodeShare(raw: string | null | undefined, catalog: ShareCatalog): TankState | null {
  if (typeof raw !== "string" || raw.length > 2000) return null;
  // 末尾の「.」は1つまで許す(切られた・足された・古い形の「名前が空」のリンクを読めるように)
  const parts = (raw.endsWith(".") ? raw.slice(0, -1) : raw).split(".");
  if ((parts.length !== 3 && parts.length !== 4) || parts[0] !== VERSION) return null;
  const [, look, items, encodedName = ""] = parts;
  if (parts.length === 4 && encodedName === "") return null; // 名前が空なら3つ組。「..」のような余分な「.」は壊れたリンク
  const name = decodeName(encodedName);
  if (name === null) return null;

  const m = /^(\d)(\d)(\d)(\d{1,4})$/.exec(look); // 切り替えが10個で、番号は最大 1023
  if (!m) return null;
  const mask = Number(m[4]);
  const config: Record<string, unknown> = { ...DEFAULT_TANK_CONFIG, name };
  config.shape = TANK_SHAPES[Number(m[1])];
  config.water = WATER_KEYS[Number(m[2])];
  config.bubbles = BUBBLE_LEVELS[Number(m[3])];
  FLAGS.forEach((key, i) => (config[key] = (mask & (1 << i)) !== 0));

  const slugById = new Map(catalog.map((j) => [j.id, j.slug]));
  const picks: Record<string, unknown> = {};
  for (const item of items.split("-")) {
    if (!/^[0-9a-z]{1,8}$/.test(item)) return null;
    const v = parseInt(item, 36);
    const slug = slugById.get(Math.floor(v / COUNT_BASE));
    if (slug === undefined) continue; // いまのクラゲにない id は捨てる
    if (Object.hasOwn(picks, slug)) return null; // 同じ種が2回出るリンクは作らない
    picks[slug] = v % COUNT_BASE;
  }

  // 検証は、保存の読み込みと同じ(匹数と合計の上限・設定の補正)
  const loaded = parseTank(JSON.stringify({ v: 1, picks, config }), catalog.map((j) => j.slug));
  if (Object.keys(loaded.picks).length === 0) return null;
  return { picks: loaded.picks, config: normalizeConfig(loaded.config) };
}

/** 共有リンクの絶対 URL。`base` は `siteUrl()` の値(末尾の / なし)。共有できないときは null */
export function tankShareUrl(base: string, state: TankState, catalog: ShareCatalog): string | null {
  const t = encodeShare(state, catalog);
  return t === null ? null : `${base}/tank?${new URLSearchParams({ t }).toString()}`;
}

export function tankShareText(name: string): string {
  const title = name.trim();
  return title ? `わたしのクラゲ水槽「${title}」をつくりました! #クラゲ総選挙` : "わたしのクラゲ水槽をつくりました! #クラゲ総選挙";
}


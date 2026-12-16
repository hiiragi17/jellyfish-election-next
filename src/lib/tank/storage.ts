import { DEFAULT_TANK_CONFIG, normalizeConfig, type TankConfig } from "./config";
import { MAX_EACH, MAX_TOTAL, totalOf, type Picks } from "./selection";

/**
 * 水槽の中身を、端末の localStorage に保存する(#96)。サーバーへは送らない。
 * 保存するのは、選んだクラゲ(slug と匹数)と水槽の設定(自由入力は水槽の名前だけ)。
 */
export const TANK_STORAGE_KEY = "jellyfish-election:tank";
/**
 * 保存の「世代」(#112)。保存するたびに 1 増える数だけを入れる別のキー。
 * 水槽の保存が消えたとき(「ぜんぶ外す」)にも残るので、消えたあとに届いた古い保存も見分けられる。
 * 世代のない古い保存は、世代 0 として読める。
 */
export const TANK_GENERATION_KEY = "jellyfish-election:tank:gen";
const VERSION = 1;

export type TankState = { picks: Picks; config: TankConfig };
/**
 * 読み込んだ状態。hidden は、いまの図鑑に出ていない種(図鑑データが古い・管理画面で非表示など)の匹数。
 * 画面には出さないが、保存し直すときに残す(見えない種を、設定を変えただけで消さないため)。
 */
export type LoadedTank = TankState & { hidden: Picks };

export const EMPTY_TANK_STATE: TankState = { picks: {}, config: DEFAULT_TANK_CONFIG };

const EMPTY_LOADED: LoadedTank = { ...EMPTY_TANK_STATE, hidden: {} };

export function serializeTank(state: TankState): string {
  return JSON.stringify({ v: VERSION, picks: state.picks, config: state.config });
}

/**
 * 保存された文字列を、使える形に直す。壊れた値・古い版は既定に戻す(例外は出さない)。
 * - DB にいない slug は捨てる(クラゲが管理画面で消されたとき)
 * - 匹数が整数でない・同じ種 5 匹・合計 12 匹の上限を超えるときは、選んだクラゲを空に戻す
 */
export function parseTank(raw: string | null, knownSlugs: readonly string[]): LoadedTank {
  if (raw === null) return EMPTY_LOADED;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY_LOADED;
  }
  if (typeof data !== "object" || data === null || (data as { v?: unknown }).v !== VERSION) return EMPTY_LOADED;
  const { picks: rawPicks, config } = data as { picks?: unknown; config?: unknown };

  const picks: Record<string, number> = {};
  const hidden: Record<string, number> = {};
  let valid = typeof rawPicks === "object" && rawPicks !== null && !Array.isArray(rawPicks);
  if (valid) {
    for (const [slug, n] of Object.entries(rawPicks as Record<string, unknown>)) {
      if (!knownSlugs.includes(slug)) {
        if (typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= MAX_EACH) hidden[slug] = n;
        continue;
      }
      if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > MAX_EACH) {
        valid = false;
        break;
      }
      picks[slug] = n;
    }
  }
  if (!valid || totalOf(picks) > MAX_TOTAL) return { picks: {}, config: normalizeConfig(config), hidden: {} };
  return { picks, config: normalizeConfig(config), hidden };
}

/** localStorage が使えない環境(プライベートモード等)では、何もしない。 */
export function loadTank(knownSlugs: readonly string[]): LoadedTank {
  try {
    return parseTank(window.localStorage.getItem(TANK_STORAGE_KEY), knownSlugs);
  } catch {
    return EMPTY_LOADED;
  }
}

/** いま保存されている世代。無い・壊れているときは 0。 */
export function readGeneration(): number {
  try {
    const n = Number(window.localStorage.getItem(TANK_GENERATION_KEY));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

/** 保存されている水槽の文字列(まだ読み込んでいない生の値)。使えないときは null。 */
export function readRaw(): string | null {
  try {
    return window.localStorage.getItem(TANK_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * いまの保存を、世代と一緒に読む。世代を先に読む: あいだに別のタブが保存しても、手元の世代は水槽より古いまま残り、
 * 次の保存で衝突として気づける(逆の順だと、古い水槽に新しい世代が付き、別タブの保存を上書きしてしまう)。
 */
export function readSnapshot(knownSlugs: readonly string[]): { tank: LoadedTank; gen: number; raw: string | null } {
  const gen = readGeneration();
  const raw = readRaw();
  return { tank: parseTank(raw, knownSlugs), gen, raw };
}

/**
 * saved: 保存した(gen は保存後の世代、raw は実際に書いた水槽の文字列。消したときは null。保存後に読み直すと、その間に別タブが書いた値を取り違える)。
 * conflict: 読んでから別のタブが先に保存していたので、何も書かなかった。
 * unavailable: 容量いっぱい・保存禁止などで、保存できなかった(途中まで書けたものは、元に戻す)。
 */
export type SaveResult = { ok: true; gen: number; raw: string | null } | { ok: false; reason: "conflict" | "unavailable" };

/**
 * 保存する。baseGen は、このタブが最後に読んだか書いた世代。
 * 保存されている世代がそれより新しければ、別のタブが先に保存している。古い状態で上書きしないよう、何も書かずに conflict を返す。
 * baseGen を省くと、いまの世代と比べる(= 衝突させない)。
 *
 * 選んだクラゲが 0 匹のときは、保存を消す(「ぜんぶ外す」でクリア)。
 * hidden(図鑑に出ていない種)は、合計が上限に収まるときだけ、一緒に残す。
 * 収まらないまま残すと、次に開いたとき全部が無効になって空に戻るため。
 */
export function saveTank(state: TankState, hidden: Picks = {}, baseGen?: number): SaveResult {
  const current = readGeneration();
  if (baseGen !== undefined && current > baseGen) return { ok: false, reason: "conflict" };
  const before = readRaw();
  // 水槽を書き換えたあとだけ、失敗したときに元へ戻す(書いていないのに戻すと、別タブの保存を古い値で上書きしてしまう)
  let wrote = false;
  try {
    const gen = current + 1;
    let raw: string | null = null;
    if (totalOf(state.picks) === 0) {
      window.localStorage.removeItem(TANK_STORAGE_KEY);
      wrote = true;
    } else {
      const keep = totalOf(state.picks) + totalOf(hidden) <= MAX_TOTAL;
      const picks = keep ? { ...hidden, ...state.picks } : state.picks;
      raw = serializeTank({ ...state, picks });
      window.localStorage.setItem(TANK_STORAGE_KEY, raw);
      wrote = true;
    }
    window.localStorage.setItem(TANK_GENERATION_KEY, String(gen));
    return { ok: true, gen, raw };
  } catch {
    // 水槽だけ書けて世代が書けなかった、という中途半端な状態を残さない(他のタブから、世代のない保存に見えてしまう)
    try {
      if (wrote) {
        if (before === null) window.localStorage.removeItem(TANK_STORAGE_KEY);
        else window.localStorage.setItem(TANK_STORAGE_KEY, before);
      }
    } catch {
      // 元に戻せないときは、どうしようもない
    }
    return { ok: false, reason: "unavailable" };
  }
}

import { DEFAULT_TANK_CONFIG, normalizeConfig, type TankConfig } from "./config";
import { MAX_EACH, MAX_TOTAL, totalOf, type Picks } from "./selection";

/**
 * 水槽の中身を、端末の localStorage に保存する(#96)。サーバーへは送らない。
 * 保存するのは、選んだクラゲ(slug と匹数)と水槽の設定(自由入力は水槽の名前だけ)。
 */
export const TANK_STORAGE_KEY = "jellyfish-election:tank";
/**
 * 昔(#112)の「世代」を入れていた別のキー。世代の正は、水槽と同じ記録の中の `gen` にある。
 * 記録に `gen` がない保存(昔の形式、旧版のタブが書いた保存)を読むときの世代として、このキーの値を使う(移行)。
 * 旧版のタブが開いたままでも、新しい保存に気づいて衝突にできるよう、保存のたびに同じ世代をここにも書く(書けなくてもよい)。
 */
export const TANK_GENERATION_KEY = "jellyfish-election:tank:gen";
/**
 * 保存の形式。`{ v: 1, gen, picks, config }` の1つの記録で、水槽と「世代」(#112)を、1回の書き込みで公開する。
 * 版は 1 のまま、`gen` を足しただけにする。デプロイ前から開いたままの旧版のタブも、この記録を(`gen` を無視して)読めるので、空の水槽として読んで上書きすることがない。
 * 世代は、保存するたびに 1 増える。0 匹のとき(「ぜんぶ外す」)も、空の記録を書いて世代を残す。消えたあとに届いた古い保存も、世代で見分けられる。
 */
const VERSION = 1;

export type TankState = { picks: Picks; config: TankConfig };
/**
 * 読み込んだ状態。hidden は、いまの図鑑に出ていない種(図鑑データが古い・管理画面で非表示など)の匹数。
 * 画面には出さないが、保存し直すときに残す(見えない種を、設定を変えただけで消さないため)。
 */
export type LoadedTank = TankState & { hidden: Picks };

export const EMPTY_TANK_STATE: TankState = { picks: {}, config: DEFAULT_TANK_CONFIG };

const EMPTY_LOADED: LoadedTank = { ...EMPTY_TANK_STATE, hidden: {} };

/** 保存する文字列。gen は、この保存の世代(保存するたびに 1 増える) */
export function serializeTank(state: TankState, gen: number): string {
  return JSON.stringify({ v: VERSION, gen, picks: state.picks, config: state.config });
}

const isGen = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= 1;

/** 保存の文字列を JSON として読む。壊れた値・形式が違う値は null */
function parseRecord(raw: string | null): { v: number; gen: number | null; picks: unknown; config: unknown } | null {
  if (raw === null) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null) return null;
  const { v, gen, picks, config } = data as { v?: unknown; gen?: unknown; picks?: unknown; config?: unknown };
  if (v !== VERSION) return null;
  // gen がない・壊れているときは、世代なし(昔の形式や、旧版のタブが書いた保存)として扱い、別キーの世代を使う
  return { v, gen: isGen(gen) ? gen : null, picks, config };
}

/**
 * 保存された文字列を、使える形に直す。壊れた値・古い版は既定に戻す(例外は出さない)。
 * - DB にいない slug は捨てる(クラゲが管理画面で消されたとき)
 * - 匹数が整数でない・同じ種 5 匹・合計 12 匹の上限を超えるときは、選んだクラゲを空に戻す
 */
export function parseTank(raw: string | null, knownSlugs: readonly string[]): LoadedTank {
  const record = parseRecord(raw);
  if (record === null) return EMPTY_LOADED;
  const { picks: rawPicks, config } = record;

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

/** 別キーの世代(記録に世代がないときだけ使う)。無い・壊れているときは 0 */
function readLegacyGeneration(): number {
  try {
    const n = Number(window.localStorage.getItem(TANK_GENERATION_KEY));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

/**
 * 保存の文字列に対応する世代。記録の世代と、昔のキーの世代の大きいほう(どちらも無ければ 0)。
 * 旧版のタブが保存すると、記録には世代が入らず、昔のキーだけが進む。大きいほうを採れば、その保存も新しい世代として扱える
 */
function generationOf(raw: string | null, legacy: number): number {
  const record = parseRecord(raw);
  return Math.max(record?.gen ?? 0, legacy);
}

/** いま保存されている世代。無い・壊れているときは 0。 */
export function readGeneration(): number {
  // 昔のキーの世代を先に読む。旧版のタブが間に保存しても、古い世代が残り、次の保存で衝突に気づける
  const legacy = readLegacyGeneration();
  return generationOf(readRaw(), legacy);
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
 * いまの保存を、世代と一緒に読む。世代は水槽と同じ文字列に入っているので、1回の読み取りで、そろった組が得られる。
 */
export function readSnapshot(knownSlugs: readonly string[]): { tank: LoadedTank; gen: number; raw: string | null } {
  const legacy = readLegacyGeneration(); // 世代を先に読む(readGeneration と同じ理由)
  const raw = readRaw();
  return { tank: parseTank(raw, knownSlugs), gen: generationOf(raw, legacy), raw };
}

/**
 * saved: 保存した(gen は保存後の世代、raw は実際に書いた水槽の文字列。消したときは null。保存後に読み直すと、その間に別タブが書いた値を取り違える)。
 * conflict: 読んでから別のタブが先に保存していたので、何も書かなかった。
* unavailable: 容量いっぱい・保存禁止などで、保存できなかった(水槽と世代は1回で書くので、中途半端には残らない)。
 */
export type SaveResult = { ok: true; gen: number; raw: string } | { ok: false; reason: "conflict" | "unavailable" };

/**
 * 保存する。baseGen は、このタブが最後に読んだか書いた世代。
 * 保存されている世代がそれより新しければ、別のタブが先に保存している。古い状態で上書きしないよう、何も書かずに conflict を返す。
 * baseGen を省くと、いまの世代と比べる(= 衝突させない)。
 *
 * 選んだクラゲが 0 匹のとき(「ぜんぶ外す」)は、空の記録を書く。消さずに残すので、世代が残り、
 * 遅れて届いた古い「ぜんぶ外す」が、新しい保存を消すこともない。
 * hidden(図鑑に出ていない種)は、合計が上限に収まるときだけ、一緒に残す。
 * 収まらないまま残すと、次に開いたとき全部が無効になって空に戻るため。
 */
export function saveTank(state: TankState, hidden: Picks = {}, baseGen?: number): SaveResult {
  const current = readGeneration();
  if (baseGen !== undefined && current > baseGen) return { ok: false, reason: "conflict" };
  try {
    const gen = current + 1;
    const total = totalOf(state.picks);
    const keep = total > 0 && total + totalOf(hidden) <= MAX_TOTAL;
    const picks = keep ? { ...hidden, ...state.picks } : state.picks;
    // 0 匹のときは、設定も既定に戻す(最後の1匹を個別に外したときも、名前などを残さない)
    const config = total > 0 ? state.config : DEFAULT_TANK_CONFIG;
    const raw = serializeTank({ picks, config }, gen);
    window.localStorage.setItem(TANK_STORAGE_KEY, raw);
    try {
      // 昔の世代のキーにも、同じ世代を書く(旧版のタブが開いたままでも、世代の衝突に気づけるように)。
      // 世代の正は、記録の中の gen。ここが書けなくても、保存は成功とする
      window.localStorage.setItem(TANK_GENERATION_KEY, String(gen));
    } catch {
      // 旧版のタブとの互換のためだけなので、書けなくても困らない
    }
    return { ok: true, gen, raw };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

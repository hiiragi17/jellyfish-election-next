import { getActiveElection, getResultsElection, getUpcomingElection, type Db } from "@/lib/db/queries";

const DAY = 24 * 60 * 60 * 1000;
const JST = 9 * 60 * 60 * 1000;

/** JST の今日の日付(YYYY-MM-DD)。 */
export function jstToday(nowMs: number): string {
  return new Date(nowMs + JST).toISOString().slice(0, 10);
}

/** 日付(YYYY-MM-DD)どうしの日数の差(to - from)。 */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
}

/**
 * トップに出す回の状態。
 * - open: 開催中。`daysToResult` は開票(終了日の翌日)までの日数(最終日なら 1)
 * - upcoming: 次の回がまだ始まっていない。`daysToStart` は開始日までの日数
 * - ended: 直近の回が終わり、次の回はまだない
 * - none: 回がない / unavailable: DB に繋がらない
 */
export type ElectionStatus =
  | { kind: "open"; title: string; daysToResult: number }
  | { kind: "upcoming"; title: string; daysToStart: number }
  | { kind: "ended"; title: string }
  | { kind: "none" }
  | { kind: "unavailable" };

export async function loadElectionStatus(getDatabase: () => Db, nowMs: number = Date.now()): Promise<ElectionStatus> {
  try {
    const db = getDatabase();
    const today = jstToday(nowMs);
    // 開催中かどうかは、投票の受付(getActiveElection)と同じ条件で決める。
    // どの照会も同じ today で判定する(途中で JST 0:00 をまたいでも、判定と日数がずれない)
    const active = await getActiveElection(db, today);
    if (active) return { kind: "open", title: active.title, daysToResult: daysBetween(today, active.endsOn) + 1 };
    const upcoming = await getUpcomingElection(db, today);
    if (upcoming) return { kind: "upcoming", title: upcoming.title, daysToStart: daysBetween(today, upcoming.startsOn) };
    const last = await getResultsElection(db, today);
    if (last) return { kind: "ended", title: last.title };
    return { kind: "none" };
  } catch (error) {
    console.error("回の状態を読めませんでした", error);
    return { kind: "unavailable" };
  }
}

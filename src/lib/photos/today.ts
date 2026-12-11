import { asc, isNotNull } from "drizzle-orm";
import type { Db } from "@/lib/db/queries";
import { jellyfishes } from "@/lib/db/schema";
import { daysBetween, jstToday } from "@/lib/election/period";

export type TodayPhoto = { slug: string; name: string; imageFile: string; imageAlt: string };

/**
 * 今日のクラゲ。写真のあるクラゲを並び順に並べ、日付(JST)ごとに `count` 種ずつ順番に出す。
 * 同じ日なら、だれが開いても同じクラゲになる。
 */
export function pickToday<T>(items: readonly T[], today: string, count = 3): T[] {
  if (items.length <= count) return [...items];
  const day = daysBetween("2026-01-01", today);
  const start = (((day * count) % items.length) + items.length) % items.length;
  return Array.from({ length: count }, (_, i) => items[(start + i) % items.length]);
}

/** 今日のクラゲのデータ。DB に繋がらなければ空(トップの他の部分は出す)。 */
export async function loadTodayPhotos(getDatabase: () => Db, nowMs: number = Date.now()): Promise<TodayPhoto[]> {
  try {
    const rows = await getDatabase()
      .select({
        slug: jellyfishes.slug,
        name: jellyfishes.name,
        imageFile: jellyfishes.imageFile,
        imageAlt: jellyfishes.imageAlt,
      })
      .from(jellyfishes)
      .where(isNotNull(jellyfishes.imageFile))
      .orderBy(asc(jellyfishes.sortOrder), asc(jellyfishes.id));
    const photos = rows.map((r) => ({ ...r, imageFile: r.imageFile ?? "", imageAlt: r.imageAlt ?? r.name }));
    return pickToday(photos, jstToday(nowMs));
  } catch (error) {
    console.error("今日のクラゲのデータを読めませんでした", error);
    return [];
  }
}

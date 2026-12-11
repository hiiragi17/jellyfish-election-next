// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { jellyfishes } from "@/lib/db/schema";
import type { Db } from "@/lib/db/queries";
import { loadTodayPhotos, pickToday } from "./today";

const ITEMS = ["a", "b", "c", "d", "e", "f", "g"];

describe("pickToday", () => {
  it("同じ日なら同じ3つ、翌日は続きの3つ(最後まで行ったら先頭に戻る)", () => {
    const d1 = pickToday(ITEMS, "2026-01-01");
    expect(d1).toEqual(["a", "b", "c"]);
    expect(pickToday(ITEMS, "2026-01-01")).toEqual(d1);
    expect(pickToday(ITEMS, "2026-01-02")).toEqual(["d", "e", "f"]);
    expect(pickToday(ITEMS, "2026-01-03")).toEqual(["g", "a", "b"]);
  });

  it("基準日より前の日付でも、範囲内から選ぶ", () => {
    expect(pickToday(ITEMS, "2025-12-31")).toEqual(["e", "f", "g"]);
  });

  it("3つ以下なら全部", () => {
    expect(pickToday(["a", "b"], "2026-05-05")).toEqual(["a", "b"]);
    expect(pickToday([], "2026-05-05")).toEqual([]);
  });
});

describe("loadTodayPhotos", () => {
  const base = { summary: "s", phylum: "p", taxClass: "c", taxOrder: "o", family: "f", genus: "g", color: "#ffffff" };

  it("写真のあるクラゲだけを、並び順で日替わりに選ぶ(JST の日付で切り替わる)", async () => {
    const db = await createTestDb();
    await db.insert(jellyfishes).values([
      { ...base, slug: "a", name: "A", sortOrder: 1, imageFile: "a.webp", imageAlt: "Aの写真" },
      { ...base, slug: "b", name: "B", sortOrder: 2 },
      { ...base, slug: "c", name: "C", sortOrder: 3, imageFile: "c.webp", imageAlt: "Cの写真" },
      { ...base, slug: "d", name: "D", sortOrder: 4, imageFile: "d.webp", imageAlt: "Dの写真" },
      { ...base, slug: "e", name: "E", sortOrder: 5, imageFile: "e.webp", imageAlt: "Eの写真" },
    ]);
    // 2026-01-01 15:00 UTC = 2026-01-02 0:00 JST → 基準日の翌日なので、写真のある4種(a, c, d, e)の4番目から
    const picked = await loadTodayPhotos(() => db, Date.parse("2026-01-01T15:00:00Z"));
    expect(picked.map((p) => p.slug)).toEqual(["e", "a", "c"]);
    expect(picked[1]).toEqual({ slug: "a", name: "A", imageFile: "a.webp", imageAlt: "Aの写真" });
    const before = await loadTodayPhotos(() => db, Date.parse("2026-01-01T14:59:00Z"));
    expect(before.map((p) => p.slug)).toEqual(["a", "c", "d"]);
  });

  it("DB に繋がらなければ空", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = (() => {
      throw new Error("down");
    }) as unknown as () => Db;
    expect(await loadTodayPhotos(broken)).toEqual([]);
    spy.mockRestore();
  });
});

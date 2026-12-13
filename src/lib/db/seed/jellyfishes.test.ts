// @vitest-environment node
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { elections, jellyfishes, votes } from "../schema";
import { createTestDb } from "../testing";
import { JELLYFISHES, toRow } from "./jellyfishes";
import { upsertJellyfishes } from "./upsert";

const ja = new Intl.Collator("ja");

describe("クラゲの本データ", () => {
  it("48種そろっている", () => {
    expect(JELLYFISHES).toHaveLength(48);
  });

  it("slug と名前が重ならず、slug は URL に使える形", () => {
    const slugs = JELLYFISHES.map((j) => j.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(JELLYFISHES.map((j) => j.name)).size).toBe(JELLYFISHES.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("五十音順に並び、sortOrder は 1 からの連番", () => {
    const names = JELLYFISHES.map((j) => j.name);
    expect([...names].sort(ja.compare)).toEqual(names);
    expect(JELLYFISHES.map((j) => j.sortOrder)).toEqual(names.map((_, i) => i + 1));
  });

  it("カードの文言は60字以内、説明文と出典がある", () => {
    for (const j of JELLYFISHES) {
      expect([...j.summary].length, j.name).toBeLessThanOrEqual(60);
      expect([...(j.description ?? "")].length, j.name).toBeGreaterThanOrEqual(80);
      expect(j.sources.length, j.name).toBeGreaterThan(0);
      for (const url of j.sources) expect(url, j.name).toMatch(/^https:\/\//);
    }
  });

  it("学名・分類がそろい、色は #rrggbb", () => {
    for (const j of JELLYFISHES) {
      expect(j.scientificName, j.name).toMatch(/^[A-Z][a-z]+ [a-z.]+$/);
      expect(j.phylum, j.name).toMatch(/門$/);
      expect(j.taxClass, j.name).toMatch(/綱$/);
      expect(j.taxOrder, j.name).toMatch(/目$/);
      expect(j.family, j.name).toMatch(/科$/);
      expect(j.genus, j.name).toMatch(/属$/);
      expect(j.color, j.name).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("DB に入れる値には出典(sources)を含めない", () => {
    expect(toRow(JELLYFISHES[0])).not.toHaveProperty("sources");
  });
});

describe("upsertJellyfishes", () => {
  it("全種を入れ、もう一度流すと説明文を上書きし、票は残す", async () => {
    const db = await createTestDb();
    const first = await upsertJellyfishes(db);
    expect(first).toHaveLength(JELLYFISHES.length);

    const [mizu] = await db.select().from(jellyfishes).where(eq(jellyfishes.slug, "mizukurage"));
    const [election] = await db
      .insert(elections)
      .values({ slug: "e1", title: "第1回", startsOn: "2026-01-01", endsOn: "2026-12-31" })
      .returning();
    await db
      .insert(votes)
      .values({ electionId: election.id, jellyfishId: mizu.id, voterHash: "v", ipHash: "i", voterSlot: 1, ipSlot: 1 });

    const changed = JELLYFISHES.map((j) => (j.slug === "mizukurage" ? { ...j, summary: "書き直した文言" } : j));
    await upsertJellyfishes(db, changed);

    const rows = await db.select().from(jellyfishes);
    expect(rows).toHaveLength(JELLYFISHES.length);
    const [after] = await db.select().from(jellyfishes).where(eq(jellyfishes.slug, "mizukurage"));
    expect(after.id).toBe(mizu.id);
    expect(after.summary).toBe("書き直した文言");
    expect(await db.select().from(votes)).toHaveLength(1);
  });

  it("写真は、まだ写真のないクラゲにだけ入れ、管理画面で入れた写真は上書きしない", async () => {
    const db = await createTestDb();
    const credit = { author: "A", license: "CC0", licenseUrl: null, sourceUrl: "https://commons.wikimedia.org/wiki/File:x.jpg" };
    const photos = [
      { slug: "mizukurage", file: "mizukurage.webp", alt: "ミズクラゲの写真", credit },
      { slug: "akakurage", file: "akakurage.webp", alt: "アカクラゲの写真", credit },
    ];
    await upsertJellyfishes(db, JELLYFISHES, []);
    await db
      .update(jellyfishes)
      .set({ imageFile: "admin.webp", imageAlt: "管理画面で入れた写真" })
      .where(eq(jellyfishes.slug, "akakurage"));

    await upsertJellyfishes(db, JELLYFISHES, photos);
    const bySlug = async (slug: string) => (await db.select().from(jellyfishes).where(eq(jellyfishes.slug, slug)))[0];
    expect(await bySlug("mizukurage")).toMatchObject({ imageFile: "mizukurage.webp", imageAlt: "ミズクラゲの写真" });
    expect(await bySlug("akakurage")).toMatchObject({ imageFile: "admin.webp", imageAlt: "管理画面で入れた写真" });
    expect(await bySlug("andonkurage")).toMatchObject({ imageFile: null, imageAlt: null });
  });
});

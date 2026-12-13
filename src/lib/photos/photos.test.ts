// @vitest-environment node
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { JELLYFISHES } from "@/lib/db/seed/jellyfishes";
import { IMAGE_FILE_RE } from "@/lib/admin/forms";
import { PHOTOS, creditFor } from "./photos";

const slugs = new Set(JELLYFISHES.map((j) => j.slug));

describe("クラゲの写真", () => {
  it("どの写真も、あるクラゲのもので、1種1枚・ファイル名が重ならない", () => {
    for (const p of PHOTOS) expect(slugs.has(p.slug), p.slug).toBe(true);
    expect(new Set(PHOTOS.map((p) => p.slug)).size).toBe(PHOTOS.length);
    expect(new Set(PHOTOS.map((p) => p.file)).size).toBe(PHOTOS.length);
  });

  it("ファイルは public/jellyfish/ にある WebP で、管理画面と同じ形のファイル名", () => {
    for (const p of PHOTOS) {
      expect(p.file, p.slug).toBe(`${p.slug}.webp`);
      expect(p.file, p.slug).toMatch(IMAGE_FILE_RE);
      const file = path.join(process.cwd(), "public", "jellyfish", p.file);
      expect(existsSync(file), file).toBe(true);
      // 重くしすぎない(縮小して置く)
      expect(statSync(file).size, file).toBeLessThan(400 * 1024);
    }
  });

  it("代替テキストは 200 字以内で、クラゲの名前を含む", () => {
    for (const p of PHOTOS) {
      const name = JELLYFISHES.find((j) => j.slug === p.slug)!.name;
      expect(p.alt, p.slug).toContain(name);
      expect([...p.alt].length, p.slug).toBeLessThanOrEqual(200);
    }
  });

  it("クレジットは、再配布できるライセンスで、出典は Commons のファイルページ", () => {
    for (const { slug, credit } of PHOTOS) {
      expect(credit.author.trim(), slug).not.toBe("");
      expect(credit.license, slug).toMatch(/^(CC0|Public domain|CC BY(-SA)? \d\.\d)/);
      expect(credit.license, slug).not.toMatch(/NC|ND/);
      expect(credit.sourceUrl, slug).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      if (/^CC BY/.test(credit.license)) expect(credit.licenseUrl, slug).toMatch(/^https:\/\/creativecommons\.org\//);
    }
  });

  it("creditFor はファイル名からクレジットを返し、知らないファイルや空なら null", () => {
    for (const p of PHOTOS) expect(creditFor(p.file)).toBe(p.credit);
    expect(creditFor("unknown.webp")).toBeNull();
    expect(creditFor(null)).toBeNull();
    expect(creditFor("")).toBeNull();
  });
});

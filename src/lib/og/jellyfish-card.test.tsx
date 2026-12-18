// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/testing";
import { jellyfishes } from "@/lib/db/schema";
import { getJellyfishBySlug } from "@/lib/db/queries";
import * as ogImage from "@/app/vote/[slug]/opengraph-image";
import * as twitterImage from "@/app/vote/[slug]/twitter-image";
import { JellyfishCard, nameSize, OG_ALT, OG_CONTENT_TYPE, OG_SIZE, renderJellyfishCard } from "./jellyfish-card";

let db: Awaited<ReturnType<typeof createTestDb>>;
beforeEach(async () => {
  db = await createTestDb();
  await db.insert(jellyfishes).values({ slug: "mizu", name: "ミズクラゲ", summary: "身近なクラゲ", color: "#b9a4ff", sortOrder: 1 });
});

describe("クラゲの OGP 画像", () => {
  it("フォントが取れたら、名前・ひとこと・サイト名を描く。色はクラゲの色", () => {
    const html = renderToStaticMarkup(<JellyfishCard slug="mizukurage" name="ミズクラゲ" summary="身近なクラゲ" color="#b9a4ff" withText />);
    expect(html).toContain("ミズクラゲ");
    expect(html).toContain("身近なクラゲ");
    expect(html).toContain("クラゲ総選挙");
    expect(html).toContain("#b9a4ff");
  });

  it("種ごとの絵(水槽づくりと同じ形)を、色を直接書いた静止の絵として描く。クラゲを読めないときは汎用のクラゲ", () => {
    const species = renderToStaticMarkup(<JellyfishCard slug="akakurage" name="アカクラゲ" summary="s" color="#b9a4ff" withText />);
    expect(species).toContain('d="M30 112 C30 52 66 20 100 20'); // nettle(アカクラゲ)の傘
    expect(species).not.toContain("var(--c)");
    expect(species).not.toContain("class=");
    const generic = renderToStaticMarkup(<JellyfishCard slug={null} name={null} summary={null} color="#ff9ecb" withText />);
    expect(generic).toContain('d="M28 120 C28 56 66 20 100 20'); // 汎用クラゲの傘
  });

  it("名前は長いほど小さくして1行(約 600px)に収める。短い名前は大きすぎない", () => {
    expect(nameSize("ミズクラゲ")).toBe(92);
    expect(nameSize("カラージェリーフィッシュ")).toBe(50);
    expect(nameSize("カラージェリーフィッシュ") * 12).toBeLessThanOrEqual(600);
  });

  it("管理画面で登録できる長さ(40文字)まで、2行以内に収まり、小さくなりすぎない", () => {
    for (let len = 1; len <= 40; len++) {
      const size = nameSize("ア".repeat(len));
      // 折り返しは文字単位なので、1行に入る文字数 × 2行 で全部入るかを見る
      const perLine = Math.floor(600 / size);
      expect(perLine * 2, `${len}文字`).toBeGreaterThanOrEqual(len);
      expect(size, `${len}文字`).toBeGreaterThanOrEqual(30);
    }
    expect(nameSize("ア".repeat(29))).toBe(40);
    expect(nameSize("ア".repeat(40))).toBe(30);
  });

  it("フォントが取れなければ、文字を描かない(日本語が豆腐になるため)", () => {
    const html = renderToStaticMarkup(<JellyfishCard slug="mizukurage" name="ミズクラゲ" summary="身近なクラゲ" color="#b9a4ff" withText={false} />);
    expect(html).not.toContain("ミズクラゲ");
    expect(html).toContain("<svg");
  });

  it("画像のフォントは、名前・ひとことを含む文字だけ頼む。PNG を返す", async () => {
    const loadFont = vi.fn().mockResolvedValue(null);
    const res = await renderJellyfishCard((slug) => getJellyfishBySlug(db, slug), "mizu", loadFont);
    expect(loadFont.mock.calls[0][0]).toContain("ミズクラゲ");
    expect(loadFont.mock.calls[0][0]).toContain("身近なクラゲ");
    expect(res.headers.get("content-type")).toBe("image/png");
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([...bytes.slice(1, 4)].map((b) => String.fromCharCode(b)).join("")).toBe("PNG");
  });

  it("見つからない slug・DB に繋がらないときも、サイト共通の中身で画像を返す", async () => {
    const loadFont = vi.fn().mockResolvedValue(null);
    expect((await renderJellyfishCard((slug) => getJellyfishBySlug(db, slug), "nai", loadFont)).status).toBe(200);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = async () => {
      throw new Error("no db");
    };
    expect((await renderJellyfishCard(broken, "mizu", loadFont)).status).toBe(200);
    expect(loadFont.mock.calls[1][0]).toContain("クラゲ総選挙");
  });

  it("opengraph-image・twitter-image の設定は、共通の値と同じ", () => {
    for (const mod of [ogImage, twitterImage]) {
      expect(mod.alt).toBe(OG_ALT);
      expect(mod.size).toEqual(OG_SIZE);
      expect(mod.contentType).toBe(OG_CONTENT_TYPE);
    }
  });
});

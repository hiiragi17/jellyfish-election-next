import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { getJellyfishSlugs, getStartedElections, type Db } from "@/lib/db/queries";
import { siteUrl } from "@/lib/site";

// クラゲや回が増えたら載せたいので、ビルド時に作り置きしない
export const dynamic = "force-dynamic";

/** サイトマップの中身。DB に繋がらなければ、固定のページだけ返す。 */
export async function buildSitemap(getDatabase: () => Db, base = siteUrl()): Promise<MetadataRoute.Sitemap> {
  const fixed: MetadataRoute.Sitemap = ["/", "/vote", "/ranking", "/jellyfish", "/tank", "/omikuji", "/references", "/credits", "/terms", "/privacy"].map((path) => ({ url: `${base}${path === "/" ? "" : path}` }));
  try {
    const db = getDatabase();
    const [slugs, rounds] = await Promise.all([getJellyfishSlugs(db), getStartedElections(db)]);
    return [
      ...fixed,
      ...slugs.map((slug) => ({ url: `${base}/vote/${slug}` })),
      // いちばん新しい回は /ranking と同じなので、それより前の回だけ
      ...rounds.slice(1).map((r) => ({ url: `${base}/ranking/${r.slug}` })),
    ];
  } catch (error) {
    console.error("サイトマップ用のデータを読めませんでした", error);
    return fixed;
  }
}

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemap(getDb);
}

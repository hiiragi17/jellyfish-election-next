import { sql } from "drizzle-orm";
import type { Db } from "../queries";
import { jellyfishes } from "../schema";
import { PHOTOS } from "@/lib/photos/photos";
import { JELLYFISHES, toRow } from "./jellyfishes";

/**
 * クラゲの本データを入れる。slug で突き合わせて上書きするので、何度実行してもよい。
 * 行(id)は作り直さないので、入っている票はそのまま残る。
 * 写真(imageFile / imageAlt)は、まだ写真のないクラゲにだけ `photos` から入れる(管理画面で入れた写真は上書きしない)。
 */
export async function upsertJellyfishes(db: Db, list = JELLYFISHES, photos = PHOTOS) {
  const photoBySlug = new Map(photos.map((p) => [p.slug, p]));
  return db
    .insert(jellyfishes)
    .values(
      list.map((j) => {
        const photo = photoBySlug.get(j.slug);
        return { ...toRow(j), imageFile: photo?.file ?? null, imageAlt: photo?.alt ?? null };
      }),
    )
    .onConflictDoUpdate({
      target: jellyfishes.slug,
      set: {
        name: sql`excluded.name`,
        summary: sql`excluded.summary`,
        description: sql`excluded.description`,
        scientificName: sql`excluded.scientific_name`,
        phylum: sql`excluded.phylum`,
        taxClass: sql`excluded.tax_class`,
        taxOrder: sql`excluded.tax_order`,
        family: sql`excluded.family`,
        genus: sql`excluded.genus`,
        habitat: sql`excluded.habitat`,
        color: sql`excluded.color`,
        sortOrder: sql`excluded.sort_order`,
        // 写真は、ファイルと説明をいっしょに入れる(片方だけ差し替えない)
        imageFile: sql`coalesce(${jellyfishes.imageFile}, excluded.image_file)`,
        imageAlt: sql`case when ${jellyfishes.imageFile} is null then excluded.image_alt else ${jellyfishes.imageAlt} end`,
      },
    })
    .returning({ slug: jellyfishes.slug });
}

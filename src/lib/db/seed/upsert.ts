import { sql } from "drizzle-orm";
import type { Db } from "../queries";
import { jellyfishes } from "../schema";
import { JELLYFISHES, toRow } from "./jellyfishes";

/**
 * クラゲの本データを入れる。slug で突き合わせて上書きするので、何度実行してもよい。
 * 行(id)は作り直さないので、入っている票はそのまま残る。写真(imageFile / imageAlt)は #12 で入れるので触らない。
 */
export async function upsertJellyfishes(db: Db, list = JELLYFISHES) {
  return db
    .insert(jellyfishes)
    .values(list.map(toRow))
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
      },
    })
    .returning({ slug: jellyfishes.slug });
}

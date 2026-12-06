import { sql } from "drizzle-orm";
import {
  bigserial,
  date,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * クラゲ。カードには短い `summary`、詳細ページには長い `description` と分類を使う。
 * 画像は `public/jellyfish/` に置き、ここにはファイル名と alt だけを持つ。
 */
export const jellyfishes = pgTable("jellyfishes", {
  id: serial("id").primaryKey(),
  /** URL に使う識別子(例: mizukurage)。詳細ページ `/vote/<slug>` 用 */
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  /** カード用の短い文言(60字くらい) */
  summary: text("summary").notNull(),
  /** 詳細ページ用の長い説明 */
  description: text("description").notNull().default(""),
  scientificName: text("scientific_name"),
  /** 分類(門・綱・目・科・属) */
  phylum: text("phylum"),
  taxClass: text("tax_class"),
  taxOrder: text("tax_order"),
  family: text("family"),
  genus: text("genus"),
  habitat: text("habitat"),
  /** `public/jellyfish/` 内のファイル名。写真がなければ null */
  imageFile: text("image_file"),
  imageAlt: text("image_alt"),
  /** イラストのクラゲの色(#rrggbb) */
  color: text("color").notNull().default("#ff9ecb"),
  /** 一覧の並び順と、同票のときの順位決め(小さいほど先) */
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * 投票 1 票 = 1 行。
 * `voterHash` は Cookie と IP から作ったハッシュ(IP は生で保存しない。作り方は #10)。
 * `votedOn` は JST の日付で、1日3票の判定に使う。
 */
export const votes = pgTable(
  "votes",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    jellyfishId: integer("jellyfish_id")
      .notNull()
      .references(() => jellyfishes.id, { onDelete: "cascade" }),
    voterHash: text("voter_hash").notNull(),
    votedOn: date("voted_on", { mode: "string" })
      .notNull()
      .default(sql`(now() AT TIME ZONE 'Asia/Tokyo')::date`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // 票数の集計(クラゲごとの count)
    index("votes_jellyfish_id_idx").on(t.jellyfishId),
    // 「この人が今日何票入れたか」の判定
    index("votes_voter_day_idx").on(t.voterHash, t.votedOn),
  ],
);

export type Jellyfish = typeof jellyfishes.$inferSelect;
export type NewJellyfish = typeof jellyfishes.$inferInsert;
export type Vote = typeof votes.$inferSelect;
export type NewVote = typeof votes.$inferInsert;

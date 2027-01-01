import { sql } from "drizzle-orm";
import {
  bigserial,
  date,
  index,
  integer,
  pgTable,
  uniqueIndex,
  serial,
  smallint,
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
 * 総選挙の「回」。第1回、第2回…と複数開ける。票は回ごとに数え、終わった回は過去の結果として残す。
 * 期間は JST の日付(開始日・終了日を含む)。期間の判定は #25、管理画面からの追加・編集は #13。
 */
export const elections = pgTable("elections", {
  id: serial("id").primaryKey(),
  /** URL に使う識別子(例: 2026-spring)。過去の結果ページ用 */
  slug: text("slug").notNull().unique(),
  /** 表示名(例: 第1回 クラゲ総選挙) */
  title: text("title").notNull(),
  startsOn: date("starts_on", { mode: "string" }).notNull(),
  endsOn: date("ends_on", { mode: "string" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * 投票 1 票 = 1 行。どの回の票かを `electionId` で持つ(回を消すときは票が残っていれば拒否する)。
 * `voterHash` は投票者 Cookie のハッシュ、`ipHash` は IP のハッシュ(どちらも生では保存しない。作り方は `src/lib/vote/hash.ts`)。
 * `votedOn` は JST の日付で、1日3票の判定に使う。
 */
export const votes = pgTable(
  "votes",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    electionId: integer("election_id")
      .notNull()
      .references(() => elections.id),
    jellyfishId: integer("jellyfish_id")
      .notNull()
      .references(() => jellyfishes.id, { onDelete: "cascade" }),
    voterHash: text("voter_hash").notNull(),
    /** IP のハッシュ(生の IP は保存しない)。同じ IP からの連投・大量投票の上限に使う */
    ipHash: text("ip_hash").notNull(),
    /** 投票者がその日に使った枠の番号(1〜3)。同じ枠は二度使えない(ユニーク制約)ので、同時に届いても3票を超えない */
    voterSlot: smallint("voter_slot").notNull(),
    /** 同じ IP のその日の枠の番号(1〜上限)。仕組みは voterSlot と同じ */
    ipSlot: smallint("ip_slot").notNull(),
    votedOn: date("voted_on", { mode: "string" })
      .notNull()
      .default(sql`(now() AT TIME ZONE 'Asia/Tokyo')::date`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // 票数の集計(回ごと・クラゲごとの count)
    index("votes_election_jellyfish_idx").on(t.electionId, t.jellyfishId),
    // 1人1日の票数の上限を、データベース自身が守る(票の数え間違い・同時投票の取りこぼしを防ぐ)。
    // 「今日何票入れたか」の判定にも、この先頭3列のインデックスを使う
    uniqueIndex("votes_voter_slot_uq").on(t.electionId, t.voterHash, t.votedOn, t.voterSlot),
    // 同じ IP の1日の票数の上限も同じ仕組みで守る
    uniqueIndex("votes_ip_slot_uq").on(t.electionId, t.ipHash, t.votedOn, t.ipSlot),
    // 「この IP が直近1分に何票入れたか」の判定(連打の制限)
    index("votes_ip_time_idx").on(t.ipHash, t.createdAt),
    // クラゲ削除時の外部キー確認用
    index("votes_jellyfish_id_idx").on(t.jellyfishId),
  ],
);

/**
 * コメント(#11)。クラゲの詳細ページに出す。ログインはなく、ニックネームは任意(空なら null)。
 * 投票と同じく、投稿者 Cookie と IP はハッシュにして持つ(連投の制限に使う。生では保存しない)。
 * クラゲを消すとコメントも消える。不適切なものは管理画面から消す。
 */
export const comments = pgTable(
  "comments",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    jellyfishId: integer("jellyfish_id")
      .notNull()
      .references(() => jellyfishes.id, { onDelete: "cascade" }),
    nickname: text("nickname"),
    body: text("body").notNull(),
    voterHash: text("voter_hash").notNull(),
    ipHash: text("ip_hash").notNull(),
    /** 投稿者がその日(JST)に使った枠の番号(1〜1日の上限)。同じ枠は二度使えないので、同時に届いても上限を超えない */
    voterSlot: smallint("voter_slot").notNull(),
    /** 同じ IP のその1時間(毎時0分区切り)の枠の番号(1〜上限)。仕組みは voterSlot と同じ */
    ipSlot: smallint("ip_slot").notNull(),
    /** 書いた日(JST)。1日の上限の区切り */
    postedOn: date("posted_on", { mode: "string" })
      .notNull()
      .default(sql`(now() AT TIME ZONE 'Asia/Tokyo')::date`),
    /** 書いた時刻を毎時0分に切り捨てたもの。IP の1時間の上限の区切り */
    postedHour: timestamp("posted_hour", { withTimezone: true })
      .notNull()
      .default(sql`date_trunc('hour', now())`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // クラゲごとの新しい順の一覧
    index("comments_jellyfish_time_idx").on(t.jellyfishId, t.createdAt),
    // 1人1日・1つの IP の1時間の件数の上限を、データベース自身が守る(投票の枠と同じ仕組み)
    uniqueIndex("comments_voter_slot_uq").on(t.voterHash, t.postedOn, t.voterSlot),
    uniqueIndex("comments_ip_slot_uq").on(t.ipHash, t.postedHour, t.ipSlot),
    // 「この人が直近30秒に書いたか」の判定(連投の制限)
    index("comments_voter_time_idx").on(t.voterHash, t.createdAt),
    // 管理画面の新しい順の一覧
    index("comments_time_idx").on(t.createdAt),
  ],
);

/**
 * NG ワード(#80)。本文かニックネームに含まれていたらコメントを受け付けない。管理画面で足し引きする。
 * `normalized` は表記ゆれ(全角/半角・大文字/小文字・カタカナ/ひらがな・空白)をならしたもので、照合と重複の判定に使う。
 */
export const ngWords = pgTable("ng_words", {
  id: serial("id").primaryKey(),
  /** 管理画面で入力したままの言葉(一覧に出す) */
  word: text("word").notNull(),
  normalized: text("normalized").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * コメントのブロック(#80)。`kind` が "voter" なら投稿者 Cookie、"ip" なら回線のハッシュ。
 * どちらもコメントと同じハッシュで、生の値は持たない。解除すると行ごと消す。
 */
export const commentBlocks = pgTable(
  "comment_blocks",
  {
    id: serial("id").primaryKey(),
    kind: text("kind", { enum: ["voter", "ip"] }).notNull(),
    hash: text("hash").notNull(),
    /** どのコメントでブロックしたかの控え(管理画面で見分けるため。本文の先頭だけ) */
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("comment_blocks_kind_hash_uq").on(t.kind, t.hash)],
);

/**
 * 投票を断る回線(不正投票の対策)。`ipHash` は `votes.ip_hash` と同じハッシュで、生の IP は持たない。解除すると行ごと消す。
 * コメントのブロック(`comment_blocks`)とは別(コメントを止めたいだけの回線の票まで止めないため)。
 */
export const voteBlocks = pgTable("vote_blocks", {
  id: serial("id").primaryKey(),
  ipHash: text("ip_hash").notNull().unique(),
  /** 管理画面で見分けるための控え(任意) */
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Jellyfish = typeof jellyfishes.$inferSelect;
export type NewJellyfish = typeof jellyfishes.$inferInsert;
export type Election = typeof elections.$inferSelect;
export type NewElection = typeof elections.$inferInsert;
export type Vote = typeof votes.$inferSelect;
export type NewVote = typeof votes.$inferInsert;
export type Comment = typeof comments.$inferSelect;
export type NgWord = typeof ngWords.$inferSelect;
export type CommentBlock = typeof commentBlocks.$inferSelect;
export type VoteBlock = typeof voteBlocks.$inferSelect;

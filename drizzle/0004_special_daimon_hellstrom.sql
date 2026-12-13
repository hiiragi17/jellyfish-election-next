CREATE TABLE "comment_blocks" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"hash" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ng_words" (
	"id" serial PRIMARY KEY NOT NULL,
	"word" text NOT NULL,
	"normalized" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ng_words_normalized_unique" UNIQUE("normalized")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "comment_blocks_kind_hash_uq" ON "comment_blocks" USING btree ("kind","hash");
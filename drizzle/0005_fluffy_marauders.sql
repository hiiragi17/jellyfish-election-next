CREATE TABLE "vote_blocks" (
	"id" serial PRIMARY KEY NOT NULL,
	"ip_hash" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vote_blocks_ip_hash_unique" UNIQUE("ip_hash")
);

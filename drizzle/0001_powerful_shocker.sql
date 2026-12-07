CREATE TABLE "elections" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "elections_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
DROP INDEX "votes_voter_day_idx";--> statement-breakpoint
ALTER TABLE "votes" ADD COLUMN "election_id" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_election_id_elections_id_fk" FOREIGN KEY ("election_id") REFERENCES "public"."elections"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "votes_election_jellyfish_idx" ON "votes" USING btree ("election_id","jellyfish_id");--> statement-breakpoint
CREATE INDEX "votes_voter_day_idx" ON "votes" USING btree ("election_id","voter_hash","voted_on");
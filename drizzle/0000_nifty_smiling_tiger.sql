CREATE TABLE "jellyfishes" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"summary" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"scientific_name" text,
	"phylum" text,
	"tax_class" text,
	"tax_order" text,
	"family" text,
	"genus" text,
	"habitat" text,
	"image_file" text,
	"image_alt" text,
	"color" text DEFAULT '#ff9ecb' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jellyfishes_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "votes" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"jellyfish_id" integer NOT NULL,
	"voter_hash" text NOT NULL,
	"voted_on" date DEFAULT (now() AT TIME ZONE 'Asia/Tokyo')::date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_jellyfish_id_jellyfishes_id_fk" FOREIGN KEY ("jellyfish_id") REFERENCES "public"."jellyfishes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "votes_jellyfish_id_idx" ON "votes" USING btree ("jellyfish_id");--> statement-breakpoint
CREATE INDEX "votes_voter_day_idx" ON "votes" USING btree ("voter_hash","voted_on");
CREATE TABLE "comments" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"jellyfish_id" integer NOT NULL,
	"nickname" text,
	"body" text NOT NULL,
	"voter_hash" text NOT NULL,
	"ip_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_jellyfish_id_jellyfishes_id_fk" FOREIGN KEY ("jellyfish_id") REFERENCES "public"."jellyfishes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comments_jellyfish_time_idx" ON "comments" USING btree ("jellyfish_id","created_at");--> statement-breakpoint
CREATE INDEX "comments_voter_time_idx" ON "comments" USING btree ("voter_hash","created_at");--> statement-breakpoint
CREATE INDEX "comments_ip_time_idx" ON "comments" USING btree ("ip_hash","created_at");--> statement-breakpoint
CREATE INDEX "comments_time_idx" ON "comments" USING btree ("created_at");
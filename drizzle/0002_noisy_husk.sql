ALTER TABLE "votes" ADD COLUMN "ip_hash" text NOT NULL;--> statement-breakpoint
CREATE INDEX "votes_ip_day_idx" ON "votes" USING btree ("election_id","ip_hash","voted_on");--> statement-breakpoint
CREATE INDEX "votes_ip_time_idx" ON "votes" USING btree ("ip_hash","created_at");
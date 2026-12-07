DROP INDEX "votes_voter_day_idx";--> statement-breakpoint
ALTER TABLE "votes" ADD COLUMN "ip_hash" text NOT NULL;--> statement-breakpoint
ALTER TABLE "votes" ADD COLUMN "voter_slot" smallint NOT NULL;--> statement-breakpoint
ALTER TABLE "votes" ADD COLUMN "ip_slot" smallint NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "votes_voter_slot_uq" ON "votes" USING btree ("election_id","voter_hash","voted_on","voter_slot");--> statement-breakpoint
CREATE UNIQUE INDEX "votes_ip_slot_uq" ON "votes" USING btree ("election_id","ip_hash","voted_on","ip_slot");--> statement-breakpoint
CREATE INDEX "votes_ip_time_idx" ON "votes" USING btree ("ip_hash","created_at");
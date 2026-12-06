ALTER TABLE "versus_match" ALTER COLUMN "winner" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "versus_room" ADD COLUMN "race_text" text DEFAULT 'words' NOT NULL;--> statement-breakpoint
ALTER TABLE "versus_round" ADD COLUMN "p1_typed" text[];--> statement-breakpoint
ALTER TABLE "versus_round" ADD COLUMN "p2_typed" text[];
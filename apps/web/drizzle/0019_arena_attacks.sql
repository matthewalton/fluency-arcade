ALTER TABLE "arena_match" ADD COLUMN "p1_attacks_sent" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "arena_match" ADD COLUMN "p1_attacks_cancelled" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "arena_match" ADD COLUMN "p1_attacks_landed" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "arena_match" ADD COLUMN "p2_attacks_sent" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "arena_match" ADD COLUMN "p2_attacks_cancelled" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "arena_match" ADD COLUMN "p2_attacks_landed" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "arena_round" ADD COLUMN "rating" integer;--> statement-breakpoint
ALTER TABLE "arena_round" ADD COLUMN "attacks" text[];
ALTER TABLE "versus_round" ADD COLUMN "minigame" text;--> statement-breakpoint
ALTER TABLE "versus_round" ADD COLUMN "direction" text;--> statement-breakpoint
UPDATE "versus_round" SET "minigame" = "versus_room"."minigame", "direction" = "versus_room"."direction" FROM "versus_room" WHERE "versus_round"."room_id" = "versus_room"."id" AND "versus_round"."minigame" IS NULL;

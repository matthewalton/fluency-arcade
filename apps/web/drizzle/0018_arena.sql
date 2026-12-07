CREATE TABLE "arena_match" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"p1_user_id" text,
	"p1_pack_id" text NOT NULL,
	"p1_rating_before" integer NOT NULL,
	"p1_rating_after" integer,
	"p2_user_id" text,
	"p2_pack_id" text,
	"p2_rating_before" integer,
	"p2_rating_after" integer,
	"p1_hearts" integer,
	"p2_hearts" integer,
	"winner" text,
	"reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"search_since" timestamp,
	"p1_rematch" boolean DEFAULT false NOT NULL,
	"p2_rematch" boolean DEFAULT false NOT NULL,
	"rematch_id" uuid,
	"ended_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "arena_rating" (
	"user_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"rating" integer NOT NULL,
	"matches" integer NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "arena_rating_user_id_pack_id_pk" PRIMARY KEY("user_id","pack_id")
);
--> statement-breakpoint
CREATE TABLE "arena_round" (
	"match_id" uuid NOT NULL,
	"seat" text NOT NULL,
	"n" integer NOT NULL,
	"minigame" text NOT NULL,
	"prompt_id" text NOT NULL,
	"prompt_kind" text NOT NULL,
	"fuse_ms" integer NOT NULL,
	"starts_at" timestamp NOT NULL,
	"deadline" timestamp NOT NULL,
	"outcome" text,
	"given" text,
	"pairs" text[],
	"resolved_at" timestamp,
	CONSTRAINT "arena_round_match_id_seat_n_pk" PRIMARY KEY("match_id","seat","n")
);
--> statement-breakpoint
ALTER TABLE "arena_match" ADD CONSTRAINT "arena_match_p1_user_id_user_id_fk" FOREIGN KEY ("p1_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arena_match" ADD CONSTRAINT "arena_match_p2_user_id_user_id_fk" FOREIGN KEY ("p2_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arena_rating" ADD CONSTRAINT "arena_rating_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arena_round" ADD CONSTRAINT "arena_round_match_id_arena_match_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."arena_match"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "arena_match_search_idx" ON "arena_match" USING btree ("search_since") WHERE "arena_match"."search_since" is not null;--> statement-breakpoint
CREATE INDEX "arena_match_p1_user_idx" ON "arena_match" USING btree ("p1_user_id","ended_at");--> statement-breakpoint
CREATE INDEX "arena_match_p2_user_idx" ON "arena_match" USING btree ("p2_user_id","ended_at");
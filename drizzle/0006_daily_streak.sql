CREATE TABLE "daily_streak" (
	"user_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"last_day" date NOT NULL,
	"current" integer NOT NULL,
	"best" integer NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "daily_streak_user_id_pack_id_pk" PRIMARY KEY("user_id","pack_id")
);
--> statement-breakpoint
ALTER TABLE "daily_streak" ADD CONSTRAINT "daily_streak_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
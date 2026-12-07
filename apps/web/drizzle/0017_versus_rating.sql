CREATE TABLE "versus_rating" (
	"user_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"rating" integer NOT NULL,
	"matches" integer NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "versus_rating_user_id_pack_id_pk" PRIMARY KEY("user_id","pack_id")
);
--> statement-breakpoint
ALTER TABLE "versus_room" ADD COLUMN "matchmade" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "versus_rating" ADD CONSTRAINT "versus_rating_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
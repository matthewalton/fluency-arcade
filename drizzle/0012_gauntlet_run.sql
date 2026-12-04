CREATE TABLE "gauntlet_run" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"mode" text NOT NULL,
	"rounds" integer NOT NULL,
	"finished_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "gauntlet_run" ADD CONSTRAINT "gauntlet_run_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "gauntlet_run_best_idx" ON "gauntlet_run" USING btree ("user_id","pack_id","mode","rounds");--> statement-breakpoint
CREATE INDEX "gauntlet_run_week_idx" ON "gauntlet_run" USING btree ("pack_id","mode","finished_at");
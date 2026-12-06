CREATE TABLE "challenge_rating" (
	"pack_id" text NOT NULL,
	"item_id" text NOT NULL,
	"prompt_kind" text NOT NULL,
	"rating" integer NOT NULL,
	"answers" integer NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "challenge_rating_pack_id_item_id_prompt_kind_pk" PRIMARY KEY("pack_id","item_id","prompt_kind")
);

-- Alergeek patch. Its journal time sits right after 2.53's last migration, so
-- Drizzle does not skip newer upstream migrations. It can run again, because a
-- later release line carries it under another number.
CREATE TABLE IF NOT EXISTS "app" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"user_id" text NOT NULL,
	"description" text,
	"is_public" boolean DEFAULT false NOT NULL,
	"webhook_url" text,
	"webhook_secret" text,
	"last_delivery_at" timestamp,
	"last_delivery_error" text,
	"created_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	"updated_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	CONSTRAINT "app_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "is_app" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "app" DROP CONSTRAINT IF EXISTS "app_workspace_id_workspace_id_fk";--> statement-breakpoint
ALTER TABLE "app" ADD CONSTRAINT "app_workspace_id_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app" DROP CONSTRAINT IF EXISTS "app_user_id_user_id_fk";--> statement-breakpoint
ALTER TABLE "app" ADD CONSTRAINT "app_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "app_workspaceId_idx" ON "app" USING btree ("workspace_id");
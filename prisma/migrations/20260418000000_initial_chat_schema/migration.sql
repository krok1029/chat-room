CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE "rooms" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL,
  "name" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "last_activity_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "rooms_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "rooms_code_key" UNIQUE ("code"),
  CONSTRAINT "rooms_code_length_check" CHECK (char_length("code") >= 4),
  CONSTRAINT "rooms_status_check" CHECK ("status" IN ('active', 'expired', 'closed'))
);

CREATE TABLE "messages" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "room_id" UUID NOT NULL,
  "sender_name" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "message_type" TEXT NOT NULL DEFAULT 'user',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "messages_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "messages_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "messages_body_length_check" CHECK (char_length(trim("body")) > 0 AND char_length("body") <= 1000),
  CONSTRAINT "messages_sender_name_length_check" CHECK (char_length(trim("sender_name")) > 0 AND char_length("sender_name") <= 32),
  CONSTRAINT "messages_message_type_check" CHECK ("message_type" IN ('user', 'system'))
);

CREATE INDEX "rooms_status_expires_at_idx" ON "rooms"("status", "expires_at");
CREATE INDEX "messages_room_id_created_at_idx" ON "messages"("room_id", "created_at");

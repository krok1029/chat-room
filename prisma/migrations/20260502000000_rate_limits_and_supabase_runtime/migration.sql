CREATE TABLE "rate_limit_hits" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "rate_limit_key" TEXT NOT NULL,
  "hit_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "rate_limit_hits_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "rate_limit_hits_key_hit_at_idx" ON "rate_limit_hits"("rate_limit_key", "hit_at");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
END $$;

ALTER TABLE "rooms" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "messages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "rate_limit_hits" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rooms_are_publicly_readable"
  ON "rooms"
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "messages_are_publicly_readable"
  ON "messages"
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "rate_limit_hits_are_server_only"
  ON "rate_limit_hits"
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1
       FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'messages'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE "messages";
  END IF;
END $$;

CREATE OR REPLACE FUNCTION delete_expired_chat_data()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM "rooms"
  WHERE "status" <> 'active'
     OR "expires_at" <= now();

  DELETE FROM "rate_limit_hits"
  WHERE "hit_at" <= now() - interval '1 hour';
$$;

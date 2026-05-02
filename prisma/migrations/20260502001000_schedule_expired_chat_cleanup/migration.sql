CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
  'delete-expired-chat-data',
  '*/15 * * * *',
  $$SELECT public.delete_expired_chat_data();$$
);

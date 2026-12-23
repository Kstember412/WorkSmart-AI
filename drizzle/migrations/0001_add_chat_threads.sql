CREATE TABLE public.chat_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL DEFAULT 'New conversation',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX chat_threads_user_updated_idx ON public.chat_threads (user_id, updated_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_threads TO authenticated;
GRANT ALL ON public.chat_threads TO service_role;
ALTER TABLE public.chat_threads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read threads" ON public.chat_threads FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners add threads" ON public.chat_threads FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners edit threads" ON public.chat_threads FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners delete threads" ON public.chat_threads FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

ALTER TABLE public.chat_messages ADD COLUMN thread_id uuid REFERENCES public.chat_threads(id) ON DELETE CASCADE;
CREATE INDEX chat_messages_thread_created_idx ON public.chat_messages (thread_id, created_at);
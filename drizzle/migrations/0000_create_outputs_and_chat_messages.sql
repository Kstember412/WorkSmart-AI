CREATE TABLE public.outputs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  tool text NOT NULL,
  title text NOT NULL DEFAULT '',
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outputs_user_created_idx ON public.outputs (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.outputs TO authenticated;
GRANT ALL ON public.outputs TO service_role;
ALTER TABLE public.outputs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read outputs" ON public.outputs FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners add outputs" ON public.outputs FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners edit outputs" ON public.outputs FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners delete outputs" ON public.outputs FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  role text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX chat_messages_user_created_idx ON public.chat_messages (user_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.chat_messages TO authenticated;
GRANT ALL ON public.chat_messages TO service_role;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read chat" ON public.chat_messages FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners add chat" ON public.chat_messages FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners delete chat" ON public.chat_messages FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
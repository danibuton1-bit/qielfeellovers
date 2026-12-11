ALTER TABLE public.personal_messages ADD COLUMN short_code text, ADD COLUMN music_path text NOT NULL DEFAULT '';
CREATE UNIQUE INDEX personal_messages_short_code_key ON public.personal_messages (short_code);
ALTER TABLE public.admin_templates ADD COLUMN thumbnail text NOT NULL DEFAULT '';

CREATE TABLE public.payment_settings (id int PRIMARY KEY DEFAULT 1, methods jsonb NOT NULL DEFAULT '[]'::jsonb, note text NOT NULL DEFAULT '', updated_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.payment_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.premium_users (user_id uuid PRIMARY KEY, email text NOT NULL DEFAULT '', granted_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.premium_users ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.payment_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, email text NOT NULL DEFAULT '', name text NOT NULL DEFAULT '',
 template_id text NOT NULL DEFAULT '', voucher_code text NOT NULL DEFAULT '', amount integer NOT NULL, method text NOT NULL DEFAULT '',
 proof_path text NOT NULL, status text NOT NULL DEFAULT 'pending', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX payment_requests_user_idx ON public.payment_requests (user_id, created_at DESC);
CREATE INDEX payment_requests_status_idx ON public.payment_requests (status, created_at DESC);
ALTER TABLE public.payment_requests ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.chat_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, name text NOT NULL, avatar text NOT NULL DEFAULT '',
 content text NOT NULL DEFAULT '', image_path text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX chat_messages_created_idx ON public.chat_messages (created_at DESC);
CREATE INDEX chat_messages_user_idx ON public.chat_messages (user_id);
GRANT SELECT ON public.chat_messages TO anon, authenticated;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Chat global dapat dibaca" ON public.chat_messages FOR SELECT TO anon, authenticated USING (true);
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
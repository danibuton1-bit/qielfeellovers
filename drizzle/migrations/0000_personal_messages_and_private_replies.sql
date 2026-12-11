CREATE TABLE public.personal_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_hash text NOT NULL,
 template_id text NOT NULL,
 recipient text NOT NULL,
 sender text NOT NULL,
 slides jsonb NOT NULL,
 wallpaper text NOT NULL DEFAULT '',
 photo_path text NOT NULL DEFAULT '',
 music text NOT NULL DEFAULT '',
 whatsapp text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now(),
 opened_at timestamptz
);
CREATE INDEX personal_messages_owner_created_idx ON public.personal_messages(owner_hash,created_at DESC);
GRANT ALL ON public.personal_messages TO service_role;
ALTER TABLE public.personal_messages ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.message_replies (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 message_id uuid NOT NULL REFERENCES public.personal_messages(id) ON DELETE CASCADE,
 content text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX message_replies_message_created_idx ON public.message_replies(message_id,created_at);
GRANT ALL ON public.message_replies TO service_role;
ALTER TABLE public.message_replies ENABLE ROW LEVEL SECURITY;
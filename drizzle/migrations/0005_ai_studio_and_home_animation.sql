CREATE TABLE public.ai_template_drafts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL DEFAULT 'Template AI baru', html text NOT NULL DEFAULT '', messages jsonb NOT NULL DEFAULT '[]'::jsonb, template_id uuid REFERENCES public.admin_templates(id) ON DELETE SET NULL, updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX ai_template_drafts_updated_idx ON public.ai_template_drafts(updated_at DESC);
GRANT ALL ON public.ai_template_drafts TO service_role;
ALTER TABLE public.ai_template_drafts ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.site_animation_settings (id integer PRIMARY KEY DEFAULT 1, style text NOT NULL DEFAULT 'pulse', enabled boolean NOT NULL DEFAULT true);
GRANT ALL ON public.site_animation_settings TO service_role;
ALTER TABLE public.site_animation_settings ENABLE ROW LEVEL SECURITY;
INSERT INTO public.site_animation_settings(id, style, enabled) VALUES (1, 'pulse', true);
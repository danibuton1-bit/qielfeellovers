import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { isAdmin, requireAdmin, startSession, endSession, sameText } from './admin.server';
const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,40}$/, 'Slug hanya huruf kecil, angka, dan tanda minus.');
export const adminStatus = createServerFn({ method: 'GET' }).handler(async () => ({ admin: await isAdmin() }));
export const adminLogin = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ email: z.string().trim().max(200), pin: z.string().trim().max(20) }).parse(d)).handler(async ({ data }) => {
 const ok = sameText(data.email.toLowerCase(), (process.env['ADMIN_EMAIL'] ?? '').toLowerCase()) && sameText(data.pin, process.env['ADMIN_PIN'] ?? '\0');
 if (!ok || !process.env['ADMIN_PIN']) throw new Error('Email atau PIN salah.');
 await startSession(); return { ok: true };
});
export const adminLogout = createServerFn({ method: 'POST' }).handler(async () => { await endSession(); return { ok: true }; });
export const adminData = createServerFn({ method: 'GET' }).handler(async () => {
 const db = await requireAdmin();
 const [t, m, v, s] = await Promise.all([db.from('admin_templates').select('id,slug,title,category,premium,published,created_at').order('created_at', { ascending: false }), db.from('media_library').select('*').order('created_at', { ascending: false }), db.from('vouchers').select('*').order('created_at', { ascending: false }), db.from('template_settings').select('*')]);
 return { templates: t.data ?? [], media: m.data ?? [], vouchers: v.data ?? [], settings: s.data ?? [] };
});
export const getAdminTemplate = createServerFn({ method: 'GET' }).inputValidator((d: unknown) => z.object({ id: z.uuid() }).parse(d)).handler(async ({ data }) => {
 const db = await requireAdmin(); const { data: row } = await db.from('admin_templates').select('*').eq('id', data.id).single(); return row;
});
const fileSchema = z.object({ path: z.string().max(200).regex(/^[\w./-]+$/).refine(p => !p.includes('..')), bytes: z.string().max(14_000_000) });
async function put(db: Awaited<ReturnType<typeof requireAdmin>>, path: string, bytes: Uint8Array, type?: string) {
 const { error } = await db.storage.from('admin-files').upload(path, bytes, { upsert: true, contentType: type ?? 'application/octet-stream' }); if (error) throw new Error('Unggah gagal: ' + path);
}
const b64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const saveAdminTemplate = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ id: z.uuid().optional(), slug, title: z.string().trim().min(1).max(80), category: z.string().trim().min(1).max(40), html: z.string().max(2_000_000), premium: z.boolean(), published: z.boolean() }).parse(d)).handler(async ({ data }) => {
 const db = await requireAdmin();
 const { id, ...row } = data;
 const q = id ? db.from('admin_templates').update(row).eq('id', id).select('id').single() : db.from('admin_templates').insert(row).select('id').single();
 const { data: saved, error } = await q; if (error) throw new Error(error.code === '23505' ? 'Slug sudah dipakai.' : 'Template belum tersimpan.');
 if (data.html.trim()) await put(db, `templates/${data.slug}/index.html`, new TextEncoder().encode(data.html), 'text/html');
 return saved;
});
export const uploadTemplateFile = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => fileSchema.extend({ slug }).parse(d)).handler(async ({ data }) => {
 const db = await requireAdmin(); await put(db, `templates/${data.slug}/${data.path}`, b64(data.bytes)); return { ok: true };
});
export const deleteAdminTemplate = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ id: z.uuid() }).parse(d)).handler(async ({ data }) => {
 const db = await requireAdmin(); await db.from('admin_templates').delete().eq('id', data.id); return { ok: true };
});
export const setTemplatePremium = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ template_id: z.string().max(60), premium: z.boolean() }).parse(d)).handler(async ({ data }) => {
 const db = await requireAdmin(); await db.from('template_settings').upsert(data); return { ok: true };
});
export const addMedia = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ kind: z.enum(['wallpaper', 'music']), title: z.string().trim().min(1).max(80), name: z.string().max(120), mime: z.string().regex(/^(image|audio)\//), bytes: z.string().max(14_000_000) }).parse(d)).handler(async ({ data }) => {
 const db = await requireAdmin();
 if ((data.kind === 'wallpaper') !== data.mime.startsWith('image/')) throw new Error('Jenis file tidak sesuai.');
 const path = `media/${crypto.randomUUID()}-${data.name.replace(/[^\w.-]/g, '_')}`;
 await put(db, path, b64(data.bytes), data.mime);
 const { error } = await db.from('media_library').insert({ kind: data.kind, title: data.title, url: `/api/public/f/${path}` }); if (error) throw new Error('Media belum tersimpan.');
 return { ok: true };
});
export const deleteMedia = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ id: z.uuid() }).parse(d)).handler(async ({ data }) => { const db = await requireAdmin(); await db.from('media_library').delete().eq('id', data.id); return { ok: true }; });
export const createVoucher = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,20}$/), percent: z.number().int().min(1).max(100), expires_at: z.string().min(8) }).parse(d)).handler(async ({ data }) => {
 const db = await requireAdmin(); const { error } = await db.from('vouchers').insert({ ...data, expires_at: new Date(data.expires_at).toISOString() }); if (error) throw new Error(error.code === '23505' ? 'Kode sudah ada.' : 'Voucher belum tersimpan.'); return { ok: true };
});
export const deleteVoucher = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ id: z.uuid() }).parse(d)).handler(async ({ data }) => { const db = await requireAdmin(); await db.from('vouchers').delete().eq('id', data.id); return { ok: true }; });
export const publicCatalogExtras = createServerFn({ method: 'GET' }).handler(async () => {
 const { supabaseAdmin: db } = await import('../integrations/supabase/client.server');
 const [t, s, m] = await Promise.all([db.from('admin_templates').select('slug,title,category,premium').eq('published', true).order('created_at', { ascending: false }), db.from('template_settings').select('*').eq('premium', true), db.from('media_library').select('kind,title,url')]);
 return { templates: t.data ?? [], premiumIds: (s.data ?? []).map(r => r.template_id), media: m.data ?? [] };
});

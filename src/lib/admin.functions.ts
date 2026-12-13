import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { randomCode } from './pricing';
import { withBase } from './template-html';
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
 const [t, m, v, s] = await Promise.all([db.from('admin_templates').select('id,slug,title,category,premium,published,thumbnail,created_at').order('created_at', { ascending: false }), db.from('media_library').select('*').order('created_at', { ascending: false }), db.from('vouchers').select('*').order('created_at', { ascending: false }), db.from('template_settings').select('*')]);
 return { templates: t.data ?? [], media: m.data ?? [], vouchers: v.data ?? [], settings: s.data ?? [] };
});
export const getAdminTemplate = createServerFn({ method: 'GET' }).inputValidator((d: unknown) => z.object({ id: z.uuid() }).parse(d)).handler(async ({ data }) => {
 const db = await requireAdmin(); const { data: row } = await db.from('admin_templates').select('*').eq('id', data.id).single(); return row;
});
const fileSchema = z.object({ path: z.string().min(1).max(240).regex(/^[^\0<>"\\|?#%]+$/).refine(p => !p.includes('..') && !p.startsWith('/')), bytes: z.string().max(14_000_000), mime: z.string().max(100).optional() });
async function put(db: Awaited<ReturnType<typeof requireAdmin>>, path: string, bytes: Uint8Array, type?: string) {
 const { error } = await db.storage.from('admin-files').upload(path, bytes, { upsert: true, contentType: type ?? 'application/octet-stream' }); if (error) throw new Error('Unggah gagal: ' + path);
}
const b64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const saveAdminTemplate = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ id: z.uuid().optional(), slug, title: z.string().trim().min(1).max(80), category: z.string().trim().min(1).max(40), html: z.string().max(2_000_000), thumbnail: z.string().max(300).default(''), premium: z.boolean(), published: z.boolean() }).parse(d)).handler(async ({ data }) => {
 const db = await requireAdmin();
 const { id, ...row } = data;
 const q = id ? db.from('admin_templates').update(row).eq('id', id).select('id').single() : db.from('admin_templates').insert(row).select('id').single();
 const { data: saved, error } = await q; if (error) throw new Error(error.code === '23505' ? 'Slug sudah dipakai.' : 'Template belum tersimpan.');
 if (data.html.trim()) await put(db, `templates/${data.slug}/index.html`, new TextEncoder().encode(withBase(data.html, `/api/public/f/templates/${data.slug}/`)), 'text/html');
 return saved;
});
export const uploadTemplateFile = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => fileSchema.extend({ slug }).parse(d)).handler(async ({ data }) => {
 const db = await requireAdmin(); await put(db, `templates/${data.slug}/${data.path}`, b64(data.bytes), data.mime || undefined); return { ok: true };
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
export const createVoucher = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ percent: z.number().int().min(1).max(100), days: z.number().int().min(1).max(365) }).parse(d)).handler(async ({ data }) => {
 const db = await requireAdmin();
 for (let i = 0; i < 5; i++) {
  const code = `QIEL${data.percent}-${randomCode(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789')}`;
  const { error } = await db.from('vouchers').insert({ code, percent: data.percent, expires_at: new Date(Date.now() + data.days * 864e5).toISOString() });
  if (!error) return { code }; if (error.code !== '23505') break;
 }
 throw new Error('Voucher belum tersimpan.');
});
export const deleteVoucher = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ id: z.uuid() }).parse(d)).handler(async ({ data }) => { const db = await requireAdmin(); await db.from('vouchers').delete().eq('id', data.id); return { ok: true }; });
export const publicCatalogExtras = createServerFn({ method: 'GET' }).handler(async () => {
 const { supabaseAdmin: db } = await import('../integrations/supabase/client.server');
 const [t, s, m] = await Promise.all([db.from('admin_templates').select('slug,title,category,premium,thumbnail').eq('published', true).order('created_at', { ascending: false }), db.from('template_settings').select('*').eq('premium', true), db.from('media_library').select('kind,title,url')]);
 return { templates: t.data ?? [], premiumIds: (s.data ?? []).map(r => r.template_id), media: m.data ?? [] };
});
const method = z.object({ name: z.string().trim().min(1).max(40), number: z.string().trim().min(3).max(40), holder: z.string().trim().min(1).max(60) });
export const paymentAdmin = createServerFn({ method: 'GET' }).handler(async () => {
 const db = await requireAdmin(); const { signed } = await import('./account.server');
 const [s, r] = await Promise.all([db.from('payment_settings').select('methods,note').eq('id', 1).maybeSingle(), db.from('payment_requests').select('*').order('created_at', { ascending: false }).limit(100)]);
 const requests = await Promise.all((r.data ?? []).map(async x => ({ id: x.id, email: x.email, name: x.name, template_id: x.template_id, voucher_code: x.voucher_code, amount: x.amount, method: x.method, status: x.status, created_at: x.created_at, proof: await signed('user-uploads', x.proof_path) })));
 return { methods: z.array(method).catch([]).parse(s.data?.methods ?? []), note: s.data?.note ?? '', requests };
});
export const savePaymentSettings = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ methods: z.array(method).max(10), note: z.string().trim().max(500) }).parse(d)).handler(async ({ data }) => {
 const db = await requireAdmin(); const { error } = await db.from('payment_settings').upsert({ id: 1, methods: data.methods, note: data.note, updated_at: new Date().toISOString() }); if (error) throw new Error('Pengaturan belum tersimpan.'); return { ok: true };
});
export const reviewPayment = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ id: z.uuid(), approve: z.boolean() }).parse(d)).handler(async ({ data }) => {
 const db = await requireAdmin();
 const { data: row } = await db.from('payment_requests').select('user_id,email').eq('id', data.id).maybeSingle(); if (!row) throw new Error('Pengajuan tidak ditemukan.');
 await db.from('payment_requests').update({ status: data.approve ? 'approved' : 'rejected' }).eq('id', data.id);
 if (data.approve) await db.from('premium_users').upsert({ user_id: row.user_id, email: row.email });
 return { ok: true };
});

// AI template generator (Groq): returns a full standalone HTML page for the admin editor.
export const generateTemplateAI = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ prompt: z.string().trim().min(5).max(2000) }).parse(d)).handler(async ({ data }) => {
 await requireAdmin();
 const key = process.env['GROQ_API_KEY']; if (!key) throw new Error('Kunci AI belum diatur.');
 const system = 'Kamu desainer web. Buat SATU file HTML lengkap (<!DOCTYPE html> sampai </html>) berisi CSS dan JavaScript inline, responsif untuk HP, untuk template pesan cinta/ucapan digital berbahasa Indonesia. Animasi manis, tanpa library eksternal kecuali Google Fonts. Taruh semua kata-kata pesan di elemen <h1>, <h2>, <p> atau <div class="surat"> agar bisa diedit. Gunakan <img id="wallpaper"> bila ada foto latar dan <audio> bila ada musik. Untuk pengaturan khusus gunakan variabel literal inline const pinKado = \"1234\", const targetDate = \"2027-01-01T00:00:00\"; foto/video memakai elemen img/video dengan src. Tandai pengaturan tambahan dengan data-qiel-field=\"namaUnik\", data-qiel-label=\"Label Indonesia\", data-qiel-type=\"text|number|color|datetime-local|pin|image|video\", dan data-qiel-attr=\"atribut yang diganti\" (kosong berarti teks). Runtime harus membaca nilai dari elemen bertanda itu, jangan hardcode nilai lain. PIN kado hanya kejutan, bukan keamanan data. Balas HANYA kode HTML, tanpa penjelasan dan tanpa ```.';
 const { groqCompletion } = await import('./groq.server');
 let html = await groqCompletion(key, [{ role: 'system', content: system }, { role: 'user', content: data.prompt }], 12000, 0.8);
 html = html.replace(/^```(?:html)?\s*/i, '').replace(/```\s*$/, '').trim();
 const start = html.search(/<!DOCTYPE|<html/i); if (start > 0) html = html.slice(start);
 if (!/<html|<body/i.test(html)) throw new Error('AI tidak menghasilkan HTML. Coba ubah idenya.');
 return { html };
});

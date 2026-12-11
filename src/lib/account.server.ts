import { getRequestHeader } from '@tanstack/react-start/server';
export async function db() { const { supabaseAdmin } = await import('../integrations/supabase/client.server'); return supabaseAdmin; }
// Optional sign-in: verifies the bearer token the client attaches, returns null for visitors.
export async function currentUser() {
 const auth = getRequestHeader('authorization') ?? '';
 const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
 if (!token || token.startsWith('sb_')) return null;
 const { data } = await (await db()).auth.getUser(token);
 const u = data.user; if (!u) return null;
 const meta = u.user_metadata as Record<string, unknown>;
 return { id: u.id, email: u.email ?? '', name: String(meta['full_name'] ?? meta['name'] ?? u.email ?? 'Pengguna'), avatar: String(meta['avatar_url'] ?? '') };
}
export async function isPremium(userId: string) {
 const { data } = await (await db()).from('premium_users').select('user_id').eq('user_id', userId).maybeSingle();
 return !!data;
}
export async function templateIsPremium(templateId: string) {
 const d = await db();
 if (templateId.startsWith('admin-')) { const { data } = await d.from('admin_templates').select('premium').eq('slug', templateId.slice(6)).maybeSingle(); return !!data?.premium; }
 const { data } = await d.from('template_settings').select('premium').eq('template_id', templateId).maybeSingle(); return !!data?.premium;
}
export async function signed(bucket: string, path: string) {
 if (!path) return '';
 const { data } = await (await db()).storage.from(bucket).createSignedUrl(path, 3600);
 if (!data) return '';
 const pub = process.env['VITE_SUPABASE_URL']; const srv = process.env['SUPABASE_URL'];
 return pub && srv ? data.signedUrl.replace(srv, pub) : data.signedUrl;
}
export function imageBytes(b64: string, mime: string) {
 const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
 if (bytes.length > 5 * 1024 * 1024 || bytes.length < 12) throw new Error('Gambar maksimal 5 MB.');
 const png = bytes[0] === 137 && bytes[1] === 80; const jpg = bytes[0] === 255 && bytes[1] === 216; const gif = bytes[0] === 71 && bytes[1] === 73;
 const webp = new TextDecoder().decode(bytes.slice(8, 12)) === 'WEBP';
 if (!((mime === 'image/png' && png) || (mime === 'image/jpeg' && jpg) || (mime === 'image/webp' && webp) || (mime === 'image/gif' && gif))) throw new Error('Pilih gambar JPG, PNG, WebP, atau GIF.');
 return bytes;
}
export async function paymentInfoRow() {
 const { data } = await (await db()).from('payment_settings').select('methods,note').eq('id', 1).maybeSingle();
 return { methods: (Array.isArray(data?.methods) ? data.methods : []) as { name: string; number: string; holder: string }[], note: data?.note ?? '' };
}
export async function voucherPercent(code: string) {
 if (!code) return 0;
 const { data } = await (await db()).from('vouchers').select('percent,expires_at').eq('code', code.trim().toUpperCase()).maybeSingle();
 if (!data) throw new Error('Kode voucher tidak ditemukan.');
 if (new Date(data.expires_at) < new Date()) throw new Error('Masa berlaku voucher ini telah kadaluarsa.');
 return data.percent;
}

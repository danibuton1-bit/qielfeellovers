import { getCookie, setCookie, deleteCookie, setResponseHeader } from '@tanstack/react-start/server';
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
export const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
export function sameText(a: string, b: string) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
async function admin() { const { supabaseAdmin } = await import('../integrations/supabase/client.server'); return supabaseAdmin; }
export async function startSession() {
 const token = hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
 const db = await admin();
 const { error } = await db.from('admin_sessions').insert({ token_hash: await sha(token), expires_at: new Date(Date.now() + 864e5 * 7).toISOString() });
 if (error) throw new Error('Gagal masuk.');
 setCookie('qielfeel-admin', token, { httpOnly: true, secure: true, sameSite: 'none', path: '/', maxAge: 604800 });
}
export async function endSession() { const t = getCookie('qielfeel-admin'); if (t) await (await admin()).from('admin_sessions').delete().eq('token_hash', await sha(t)); deleteCookie('qielfeel-admin', { path: '/' }); }
export async function isAdmin() {
 setResponseHeader('Cache-Control', 'no-store');
 const t = getCookie('qielfeel-admin'); if (!t || !/^[a-f0-9]{64}$/.test(t)) return false;
 const { data } = await (await admin()).from('admin_sessions').select('expires_at').eq('token_hash', await sha(t)).maybeSingle();
 return !!data && new Date(data.expires_at) > new Date();
}
export async function requireAdmin() { if (!(await isAdmin())) throw new Error('Silakan masuk sebagai admin.'); return admin(); }

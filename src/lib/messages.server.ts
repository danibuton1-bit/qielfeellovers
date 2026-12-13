import { getCookie, setCookie, setResponseHeader } from '@tanstack/react-start/server';
export async function deviceHash(create = false) {
 setResponseHeader('Cache-Control', 'no-store');
 let token = getCookie('qielfeel-device');
 if (!token || !/^[a-f0-9]{64}$/.test(token)) {
  if (!create) return null;
  token = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
  setCookie('qielfeel-device', token, { httpOnly: true, secure: true, sameSite: 'none', path: '/', maxAge: 60 * 60 * 24 * 365 });
 }
 const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
 return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}
export async function photoUrl(path: string, bucket = 'message-photos') {
 if (!path) return '';
 const { supabaseAdmin } = await import('../integrations/supabase/client.server');
 const { data, error } = await supabaseAdmin.storage.from(bucket).createSignedUrl(path, 3600);
 if (error) throw new Error('Foto tidak dapat dimuat. Coba lagi.');
 const publicOrigin = process.env['VITE_SUPABASE_URL'];
 const serverOrigin = process.env['SUPABASE_URL'];
 return publicOrigin && serverOrigin ? data.signedUrl.replace(serverOrigin, publicOrigin) : data.signedUrl;
}

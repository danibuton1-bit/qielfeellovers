import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { notFound } from '@tanstack/react-router';
import { messageSchema, templateOptionsSchema, type PersonalMessage } from './personal-messages';
import { deviceHash, photoUrl } from './messages.server';
import { randomCode } from './pricing';
const idSchema = z.object({ id: z.uuid() });
const refSchema = z.object({ id: z.string().regex(/^([a-z0-9]{6,12}|[0-9a-f-]{36})$/) });
export const createMessage = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => messageSchema.parse(d)).handler(async ({ data }) => {
 const owner = await deviceHash(true);
 if (!owner || (data.photo_path && !data.photo_path.startsWith(owner + '/')) || (data.music_path && !data.music_path.startsWith(owner + '/'))) throw new Error('File bukan milik perangkat ini.');
 for (const option of Object.values(data.template_options)) { if (option.path && !option.path.startsWith(owner + '/')) throw new Error('File bukan milik perangkat ini.'); }
 const { currentUser, isPremium, templateIsPremium } = await import('./account.server');
 if (await templateIsPremium(data.template_id)) { const u = await currentUser(); if (!u || !(await isPremium(u.id))) throw new Error('Template ini khusus akun Premium.'); }
 const { supabaseAdmin } = await import('../integrations/supabase/client.server');
 for (let i = 0; i < 5; i++) {
  const short_code = randomCode(8);
  const { data: row, error } = await supabaseAdmin.from('personal_messages').insert({ ...data, owner_hash: owner, short_code }).select('id,short_code').single();
  if (!error) return row; if (error.code !== '23505') break;
 }
 throw new Error('Pesan belum tersimpan. Silakan coba lagi.');
});
export const readMessage = createServerFn({ method: 'GET' }).inputValidator((d: unknown) => refSchema.parse(d)).handler(async ({ data }) => {
 await deviceHash();
 const { supabaseAdmin } = await import('../integrations/supabase/client.server');
 const { data: row, error } = await supabaseAdmin.from('personal_messages').select('id,short_code,template_id,recipient,sender,slides,wallpaper,photo_path,music,music_path,template_options,whatsapp,created_at,opened_at').eq(data.id.length === 36 ? 'id' : 'short_code', data.id).maybeSingle();
 if (error) throw new Error('Pesan tidak dapat dimuat.');
 if (!row) throw notFound();
 const template_options = templateOptionsSchema.parse(row.template_options ?? {});
 for (const option of Object.values(template_options)) { if (option.path) option.value = await photoUrl(option.path, /\.(mp4|webm)$/.test(option.path) ? 'message-videos' : 'message-photos'); }
 return { ...row, template_options, slides: z.array(z.string()).parse(row.slides), photo_url: await photoUrl(row.photo_path), music_url: await photoUrl(row.music_path) } satisfies PersonalMessage;
});
export const listMyMessages = createServerFn({ method: 'GET' }).handler(async () => {
 const owner = await deviceHash();
 if (!owner) return [];
 const { supabaseAdmin } = await import('../integrations/supabase/client.server');
 const { data, error } = await supabaseAdmin.from('personal_messages').select('id,short_code,recipient,sender,template_id,created_at,opened_at,message_replies(id,content,created_at)').eq('owner_hash', owner).order('created_at', { ascending: false }).limit(100);
 if (error) throw new Error('Riwayat tidak dapat dimuat.');
 return data;
});
export const markOpened = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => idSchema.parse(d)).handler(async ({ data }) => {
 const { supabaseAdmin } = await import('../integrations/supabase/client.server');
 const { error } = await supabaseAdmin.from('personal_messages').update({ opened_at: new Date().toISOString() }).eq('id', data.id).is('opened_at', null);
 if (error) throw new Error('Status belum diperbarui.');
 return { ok: true };
});
export const sendReply = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => idSchema.extend({ content: z.string().trim().min(1).max(2000) }).parse(d)).handler(async ({ data }) => {
 const { supabaseAdmin } = await import('../integrations/supabase/client.server');
 const { data: message, error: readError } = await supabaseAdmin.from('personal_messages').select('id').eq('id', data.id).maybeSingle();
 if (readError || !message) throw new Error('Pesan tidak ditemukan.');
 const { error } = await supabaseAdmin.from('message_replies').insert({ message_id: data.id, content: data.content });
 if (error) throw new Error('Balasan belum terkirim. Coba lagi.');
 return { ok: true };
});
export const uploadPhoto = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ bytes: z.string().max(7_000_000), mime: z.enum(['image/jpeg','image/png','image/webp']) }).parse(d)).handler(async ({ data }) => {
 const owner = await deviceHash(true);
 const binary = atob(data.bytes); const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
 if (bytes.length > 5 * 1024 * 1024 || bytes.length < 12) throw new Error('Foto maksimal 5 MB.');
 const png = bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
 const jpg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
 const webp = new TextDecoder().decode(bytes.slice(0,4)) === 'RIFF' && new TextDecoder().decode(bytes.slice(8,12)) === 'WEBP';
 if (!((data.mime === 'image/png' && png) || (data.mime === 'image/jpeg' && jpg) || (data.mime === 'image/webp' && webp))) throw new Error('Pilih foto JPG, PNG, atau WebP asli.');
 const path = `${owner}/${crypto.randomUUID()}.${data.mime === 'image/jpeg' ? 'jpg' : data.mime.split('/')[1]}`;
 const { supabaseAdmin } = await import('../integrations/supabase/client.server');
 const { error } = await supabaseAdmin.storage.from('message-photos').upload(path, bytes, { contentType: data.mime });
 if (error) throw new Error('Foto belum terunggah. Coba lagi.');
 return { path, url: await photoUrl(path) };
});
export const uploadMusic = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ bytes: z.string().max(14_000_000), mime: z.enum(['audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/x-m4a']) }).parse(d)).handler(async ({ data }) => {
 const owner = await deviceHash(true); if (!owner) throw new Error('Perangkat belum dikenali.');
 const bytes = Uint8Array.from(atob(data.bytes), c => c.charCodeAt(0));
 if (bytes.length > 10 * 1024 * 1024 || bytes.length < 64) throw new Error('Lagu maksimal 10 MB.');
 const ext = { 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav' }[data.mime];
 const path = `${owner}/${crypto.randomUUID()}.${ext}`;
 const { supabaseAdmin } = await import('../integrations/supabase/client.server');
 const { error } = await supabaseAdmin.storage.from('message-photos').upload(path, bytes, { contentType: data.mime });
 if (error) throw new Error('Lagu belum terunggah. Coba lagi.');
 return { path, url: await photoUrl(path) };
});

export const uploadVideo = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ bytes: z.string().max(14_000_000), mime: z.enum(['video/mp4', 'video/webm']) }).parse(d)).handler(async ({ data }) => {
 const owner = await deviceHash(true); if (!owner) throw new Error('Perangkat belum dikenali.');
 const bytes = Uint8Array.from(atob(data.bytes), c => c.charCodeAt(0));
 if (bytes.length < 16 || bytes.length > 10 * 1024 * 1024) throw new Error('Video maksimal 10 MB.');
 const mp4 = new TextDecoder().decode(bytes.slice(4, 8)) === 'ftyp';
 const webm = bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
 if (!(data.mime === 'video/mp4' ? mp4 : webm)) throw new Error('Pilih video MP4 atau WebM asli.');
 const path = `${owner}/${crypto.randomUUID()}.${data.mime === 'video/mp4' ? 'mp4' : 'webm'}`;
 const { supabaseAdmin } = await import('../integrations/supabase/client.server');
 const { error } = await supabaseAdmin.storage.from('message-videos').upload(path, bytes, { contentType: data.mime });
 if (error) throw new Error('Video belum terunggah. Coba lagi.');
 return { path, url: await photoUrl(path, 'message-videos') };
});

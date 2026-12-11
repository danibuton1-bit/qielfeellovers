import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { notFound } from '@tanstack/react-router';
import { messageSchema, type PersonalMessage } from './personal-messages';
import { deviceHash, photoUrl } from './messages.server';
const idSchema = z.object({ id: z.uuid() });
export const createMessage = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => messageSchema.parse(d)).handler(async ({ data }) => {
 const owner = await deviceHash(true);
 if (!owner || (data.photo_path && !data.photo_path.startsWith(owner + '/'))) throw new Error('Foto bukan milik perangkat ini.');
 const { supabaseAdmin } = await import('../integrations/supabase/client.server');
 const { data: row, error } = await supabaseAdmin.from('personal_messages').insert({ ...data, owner_hash: owner }).select('id').single();
 if (error) throw new Error('Pesan belum tersimpan. Silakan coba lagi.');
 return row;
});
export const readMessage = createServerFn({ method: 'GET' }).inputValidator((d: unknown) => idSchema.parse(d)).handler(async ({ data }) => {
 await deviceHash();
 const { supabaseAdmin } = await import('../integrations/supabase/client.server');
 const { data: row, error } = await supabaseAdmin.from('personal_messages').select('id,template_id,recipient,sender,slides,wallpaper,photo_path,music,whatsapp,created_at,opened_at').eq('id', data.id).maybeSingle();
 if (error) throw new Error('Pesan tidak dapat dimuat.');
 if (!row) throw notFound();
 return { ...row, slides: z.array(z.string()).parse(row.slides), photo_url: await photoUrl(row.photo_path) } satisfies PersonalMessage;
});
export const listMyMessages = createServerFn({ method: 'GET' }).handler(async () => {
 const owner = await deviceHash();
 if (!owner) return [];
 const { supabaseAdmin } = await import('../integrations/supabase/client.server');
 const { data, error } = await supabaseAdmin.from('personal_messages').select('id,recipient,sender,template_id,created_at,opened_at,message_replies(id,content,created_at)').eq('owner_hash', owner).order('created_at', { ascending: false }).limit(100);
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

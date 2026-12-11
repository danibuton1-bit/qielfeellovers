import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { currentUser, isPremium, db, imageBytes, paymentInfoRow, voucherPercent, signed } from './account.server';
import { priceFor, rupiah, ORIGINAL_PRICE, PROMO_PRICE } from './pricing';
const mime = z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
export const myAccount = createServerFn({ method: 'GET' }).handler(async () => {
 const u = await currentUser(); if (!u) return { user: null, premium: false, pending: false };
 const { data } = await (await db()).from('payment_requests').select('id').eq('user_id', u.id).eq('status', 'pending').limit(1);
 return { user: { name: u.name, email: u.email, avatar: u.avatar }, premium: await isPremium(u.id), pending: !!data?.length };
});
export const paymentInfo = createServerFn({ method: 'GET' }).handler(async () => paymentInfoRow());
export const checkVoucher = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ code: z.string().trim().max(30) }).parse(d)).handler(async ({ data }) => {
 const percent = await voucherPercent(data.code); return { percent, amount: priceFor(percent) };
});
export const submitPayment = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ template_id: z.string().max(60), voucher_code: z.string().trim().max(30), method: z.string().max(60), bytes: z.string().max(7_000_000), mime }).parse(d)).handler(async ({ data }) => {
 const u = await currentUser(); if (!u) throw new Error('Masuk dengan Google dulu ya.');
 const percent = await voucherPercent(data.voucher_code);
 const bytes = imageBytes(data.bytes, data.mime);
 const d = await db(); const path = `proofs/${u.id}/${crypto.randomUUID()}`;
 const { error: upErr } = await d.storage.from('user-uploads').upload(path, bytes, { contentType: data.mime }); if (upErr) throw new Error('Bukti belum terunggah. Coba lagi.');
 const { error } = await d.from('payment_requests').insert({ user_id: u.id, email: u.email, name: u.name, template_id: data.template_id, voucher_code: percent ? data.voucher_code.toUpperCase() : '', amount: priceFor(percent), method: data.method, proof_path: path });
 if (error) throw new Error('Pengajuan belum tersimpan.');
 return { ok: true, amount: priceFor(percent) };
});
const aiMsg = z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(2000) });
export const askAI = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ messages: z.array(aiMsg).min(1).max(20), premium: z.boolean(), voucher: z.number().int().min(0).max(100) }).parse(d)).handler(async ({ data }) => {
 const key = process.env['GROQ_API_KEY']; if (!key) return { reply: 'Asisten AI belum aktif. Coba lagi nanti ya.' };
 const pay = await paymentInfoRow();
 const { templates } = await import('./template-catalog');
 const methods = pay.methods.map(m => `${m.name}: ${m.number} a.n. ${m.holder}`).join('; ') || 'belum diatur admin';
 const system = `Kamu asisten ramah website Qielfeel lovers (template pesan cinta digital). Jawab singkat dalam bahasa Indonesia santai dan hangat.
Info website: pengunjung memilih template, tekan Demo untuk melihat, tekan Buat untuk mengganti nama, pesan, wallpaper (preset atau unggah foto) dan musik (preset atau unggah lagu), lalu dapat tautan unik untuk dibagikan ke WhatsApp. Balasan penerima bisa via WhatsApp atau di website, dibaca di menu Hasil Kustomisasi Saya. Ada Chat Global untuk pengguna yang masuk dengan Google.
Template: ${templates.filter(t => t.available).map(t => t.title).join(', ')}.
Premium: template Premium bisa dilihat demonya, tapi untuk membuat perlu akun Premium. Harga normal ${rupiah(ORIGINAL_PRICE)}, promo bulan pertama ${rupiah(PROMO_PRICE)}. Voucher diskon menurunkan harga (minimal Rp 1.000). Cara: masuk dengan Google, masukkan voucher di kartu pembayaran (opsional), transfer ke salah satu metode (${methods}), lalu unggah foto bukti transfer di kartu pembayaran pada chat ini. Setelah bukti terkirim, minta pengguna menunggu konfirmasi admin.
${pay.note ? 'Catatan admin: ' + pay.note : ''}
${data.premium ? `Pengguna sedang dalam alur berlangganan Premium. Total yang harus dibayar saat ini: ${rupiah(priceFor(data.voucher))}. Bimbing langkah demi langkah.` : ''}
Jangan mengarang nomor rekening lain, jangan mengaku sudah mengonfirmasi pembayaran. Kamu juga boleh membantu menulis kata-kata romantis.`;
 try {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'llama-3.3-70b-versatile', temperature: 0.6, max_tokens: 600, messages: [{ role: 'system', content: system }, ...data.messages] }) });
  if (!res.ok) { console.error('groq', res.status, await res.text()); return { reply: 'Maaf, asisten sedang sibuk. Coba sebentar lagi ya 💗' }; }
  const j = await res.json() as { choices?: { message?: { content?: string } }[] };
  return { reply: j.choices?.[0]?.message?.content?.trim() || 'Maaf, aku belum bisa menjawab itu.' };
 } catch (e) { console.error(e); return { reply: 'Maaf, asisten sedang sibuk. Coba sebentar lagi ya 💗' }; }
});
export const listChat = createServerFn({ method: 'GET' }).handler(async () => {
 const { data } = await (await db()).from('chat_messages').select('id,name,avatar,content,image_path,created_at').order('created_at', { ascending: false }).limit(60);
 const rows = (data ?? []).reverse();
 return Promise.all(rows.map(async r => ({ id: r.id, name: r.name, avatar: r.avatar, content: r.content, created_at: r.created_at, image: await signed('user-uploads', r.image_path) })));
});
export const sendChat = createServerFn({ method: 'POST' }).inputValidator((d: unknown) => z.object({ content: z.string().trim().max(1000), bytes: z.string().max(7_000_000).optional(), mime: mime.optional() }).parse(d)).handler(async ({ data }) => {
 const u = await currentUser(); if (!u) throw new Error('Masuk dengan Google untuk ikut mengobrol.');
 if (!data.content && !data.bytes) throw new Error('Tulis pesan atau pilih gambar.');
 const d = await db(); let image_path = '';
 if (data.bytes && data.mime) { const bytes = imageBytes(data.bytes, data.mime); image_path = `chat/${u.id}/${crypto.randomUUID()}`; const { error } = await d.storage.from('user-uploads').upload(image_path, bytes, { contentType: data.mime }); if (error) throw new Error('Gambar belum terunggah.'); }
 const { error } = await d.from('chat_messages').insert({ user_id: u.id, name: u.name.slice(0, 60), avatar: u.avatar.slice(0, 500), content: data.content, image_path });
 if (error) throw new Error('Pesan belum terkirim.');
 return { ok: true };
});

import { z } from 'zod';
import { templates } from './template-catalog';
import night from '../assets/feeldream/pics/nightcar.jpg.asset.json';
import road from '../assets/feeldream/wpjalanan.jpg.asset.json';
import thousand from '../assets/feeldream/audio/thousand.mp3.asset.json';
import yakamu from '../assets/feeldream/yakamu.mp3.asset.json';
export const wallpapers = [{ label: 'Bawaan template', value: '' }, { label: 'Malam yang tenang', value: night.url }, { label: 'Perjalanan berdua', value: road.url }];
export const songs = [{ label: 'Bawaan template', value: '' }, { label: 'A Thousand Years', value: thousand.url }, { label: 'Ya Kamu', value: yakamu.url }];
export const templateOptionsSchema = z.record(z.string().regex(/^[a-zA-Z0-9_$-]{1,100}$/), z.object({ value: z.string().max(2000), path: z.string().max(240).optional() })).refine(v => Object.keys(v).length <= 60, 'Terlalu banyak pengaturan.');
export const messageSchema = z.object({
 template_id: z.string().refine(id => templates.some(t => t.id === id && t.available) || /^admin-[a-z0-9-]{2,40}$/.test(id), 'Template belum tersedia'),
 recipient: z.string().trim().min(1).max(60), sender: z.string().trim().min(1).max(60),
 slides: z.array(z.string().trim().min(1).max(2000)).max(30),
 template_options: templateOptionsSchema.default({}),
 wallpaper: z.string().max(500).refine(mediaUrl, 'Wallpaper tidak valid'),
 music: z.string().max(500).refine(mediaUrl, 'Musik tidak valid'),
 music_path: z.string().max(200).default(''),
 photo_path: z.string().max(200),
 whatsapp: z.string().transform(normalizePhone).refine(v => v === '' || /^\d{8,15}$/.test(v), 'Nomor WhatsApp tidak valid'),
});
// Presets, admin library files (/api/public/f/media/...) or bundled CDN assets.
export function mediaUrl(v: string) { return v === '' || /^\/api\/public\/f\/media\/[^\s"'<>]+$/.test(v) || /^https:\/\/[^\s"'<>]+$/.test(v); }
export type MessageInput = z.input<typeof messageSchema>;
export type PersonalMessage = z.output<typeof messageSchema> & { id: string; created_at: string; opened_at: string | null; photo_url: string; music_url: string; short_code: string | null };
export function normalizePhone(value: string) { const digits = value.replace(/[\s()+-]/g, ''); return digits.startsWith('0') ? '62' + digits.slice(1) : digits; }
export function whatsappReply(phone: string, sender: string, recipient: string) { return `https://wa.me/${normalizePhone(phone)}?text=${encodeURIComponent(`Hai ${sender}, ini ${recipient}. Terima kasih untuk pesannya 💗` )}`; }
export function messageHead(title: string) { return { meta: [{ title: `${title} · Qielfeel lovers` }, { name: 'description', content: 'Buat dan bagikan pesan personal untuk orang tersayang bersama Qielfeel lovers.' }, { property: 'og:title', content: `${title} · Qielfeel lovers` }, { property: 'og:description', content: 'Sebuah pesan istimewa untuk orang tersayang.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }; }
export const shareLink = (origin: string, m: { id: string; short_code?: string | null }) => `${origin}/p/${m.short_code || m.id}`;

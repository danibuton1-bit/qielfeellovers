import { z } from 'zod';
export const studioMessageSchema = z.object({ role:z.enum(['user','assistant']),content:z.string().max(4000) });
export type StudioMessage = z.infer<typeof studioMessageSchema>;
export function studioResponse(content: string, mode: 'chat' | 'build') {
 const reply=content.match(/<qiel-reply>([\s\S]*?)<\/qiel-reply>/i)?.[1]?.trim();
 if(mode==='chat') return {reply:reply || content.slice(0,4000),html:null};
 const start=content.search(/<!doctype html|<html\b/i); const end=content.toLowerCase().lastIndexOf('</html>');
 if(start<0 || end<start) throw Error('Kode template belum lengkap. Draf lama tetap aman; coba minta versi yang lebih ringkas.');
 return {reply:reply || 'Template sudah diperbarui. Silakan periksa pratinjau sebelum diterbitkan.',html:content.slice(start,end+7)};
}
export const animationStyles = [
 {id:'pulse',label:'Denyut Cinta',description:'Logo mengapung, teks berkilau, hati berdenyut.'},
 {id:'sparkle',label:'Kilau Bintang',description:'Kilau lembut dan bintang di sekitar logo.'},
 {id:'wave',label:'Gelombang Anggun',description:'Logo dan sambutan bergoyang perlahan.'},
 {id:'hearts',label:'Hujan Hati',description:'Hati mungil melayang di sekitar merek.'},
 {id:'breathe',label:'Napas Romantis',description:'Cahaya dan gerakan lembut yang tenang.'},
 {id:'cinema',label:'Pro Cinema Flare',description:'Logo berjalan menutup judul, mengecil-membesar, kilatan cahaya putih.'},
 {id:'aurora',label:'Aurora Glow',description:'Cahaya warna bergerak, judul berkilau gradasi, logo berputar halus.'},
] as const;
export const animationSchema=z.object({style:z.enum(['pulse','sparkle','wave','hearts','breathe','cinema','aurora']),enabled:z.boolean(),theme:z.enum(['royale','blossom','galaxy']).catch('royale').default('royale')});
export type AnimationSettings=z.infer<typeof animationSchema>;

export const siteThemes=[
 {id:'royale',label:'Romantic Royale',description:'Ungu gelap mewah dengan aksen emas.',colors:['#1c1229','#e88bc4','#d9b870']},
 {id:'blossom',label:'Sweet Blossom',description:'Pink pastel lembut dan hangat.',colors:['#fff3f6','#e0567f','#7a2944']},
 {id:'galaxy',label:'Midnight Galaxy',description:'Biru malam dengan kilau perak.',colors:['#0b1330','#5fd0f0','#c9d3e6']},
] as const;

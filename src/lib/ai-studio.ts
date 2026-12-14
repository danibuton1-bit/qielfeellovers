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
] as const;
export const animationSchema=z.object({style:z.enum(['pulse','sparkle','wave','hearts','breathe']),enabled:z.boolean()});
export type AnimationSettings=z.infer<typeof animationSchema>;

import {describe,it,expect} from 'vitest';
import {animationSchema,studioResponse} from '../lib/ai-studio';
import {templateCapabilities} from '../lib/template-capabilities';
describe('Studio AI',()=>{
 it('mode ngobrol tidak mengubah kode walau AI menyertakan HTML',()=>{expect(studioResponse('<qiel-reply>Tambahkan galeri.</qiel-reply><html></html>','chat')).toEqual({reply:'Tambahkan galeri.',html:null});});
 it('mode revisi mengambil HTML lengkap dan penjelasan terpisah',()=>{expect(studioResponse('<qiel-reply>Sudah diperbarui.</qiel-reply>\n<!DOCTYPE html><html><body>Hai</body></html>','build')).toEqual({reply:'Sudah diperbarui.',html:'<!DOCTYPE html><html><body>Hai</body></html>'});});
 it('menolak hasil terpotong agar draf lama tidak ditimpa',()=>{expect(()=>studioResponse('<html><body>Belum lengkap','build')).toThrow('belum lengkap');});
 it('hanya menerima lima pilihan animasi yang tersedia',()=>{for(const style of ['pulse','sparkle','wave','hearts','breathe'])expect(animationSchema.safeParse({style,enabled:true}).success).toBe(true);expect(animationSchema.safeParse({style:'unknown',enabled:true}).success).toBe(false);});
});
describe('Form sesuai fitur template',()=>{
 it('tanpa wallpaper atau musik tidak menampilkan pengaturan tersebut',()=>{expect(templateCapabilities('<h1>Surat untukmu</h1><img src="foto.jpg">')).toEqual({wallpaper:false,music:false});});
 it('mengenali wallpaper dan pemutar musik asli',()=>{expect(templateCapabilities('<img id="wallpaper"><script>const audio=new Audio("lagu.mp3")</script>')).toEqual({wallpaper:true,music:true});});
});

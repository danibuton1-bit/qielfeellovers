import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { messageSchema, normalizePhone, whatsappReply } from '../lib/personal-messages';
import { templates } from '../lib/template-catalog';
import { escapeHtml, personalizeTemplate, templateFields, templateSelectors } from '../lib/template-personalization';
const valid = { template_id:'haibuatkamu',recipient:'Dinda',sender:'Jafar',slides:['Aku sayang kamu'],wallpaper:'',music:'',photo_path:'',whatsapp:'081234567890' };
describe('Aturan pesan personal',()=>{
 it('mengizinkan kustomisasi template tersedia',()=>expect(messageSchema.parse(valid).recipient).toBe('Dinda'));
 it('tidak mengizinkan template hanya pengalihan',()=>expect(messageSchema.safeParse({...valid,template_id:'apapuntetap'}).success).toBe(false));
 it('menyimpan nomor Indonesia untuk draf balasan WhatsApp',()=>expect(normalizePhone('081234567890')).toBe('6281234567890'));
 it('mengizinkan hanya balasan website tanpa nomor WhatsApp',()=>expect(messageSchema.safeParse({...valid,whatsapp:''}).success).toBe(true));
 it('draf WhatsApp ditujukan kepada pembuat',()=>expect(whatsappReply('081234567890','Jafar','Dinda')).toBe('https://wa.me/6281234567890?text='+encodeURIComponent('Hai Jafar, ini Dinda. Terima kasih untuk pesannya 💗')));
 it('menolak musik di luar pilihan yang tersedia',()=>expect(messageSchema.safeParse({...valid,music:'https://evil.test/x'}).success).toBe(false));
 it('menolak pesan kosong',()=>expect(messageSchema.safeParse({...valid,slides:['  ']}).success).toBe(false));
 it('mempunyai pemetaan pesan untuk setiap template tersedia',()=>{for(const t of templates.filter(t=>t.available)){expect(templateSelectors[t.id]).toBeTruthy();expect(templateFields(readFileSync('public'+t.path,'utf8'),t.id).length,t.id).toBeGreaterThan(0);}});
 it('mengubah teks pesan tanpa menjalankan HTML dari pengunjung',()=>{const html=readFileSync('public/haibuatkamu/index.html','utf8');const result=personalizeTemplate(html,'haibuatkamu',['<img src=x onerror=alert(1)>'], '', '');const doc=new DOMParser().parseFromString(result,'text/html');expect(doc.querySelector('#pergeseran span')?.textContent).toBe('<img src=x onerror=alert(1)>');expect(doc.querySelector('#pergeseran span img')).toBeNull();});
 it('tidak menghapus skrip runtime dan atribusi sumber',()=>{const result=personalizeTemplate(readFileSync('public/haibuatkamu/index.html','utf8'),'haibuatkamu',['Pesan Dinda'],'','');expect(result).toContain('/haibuatkamu/script.js');expect(result).toContain('Made with love by Rayys');});
 it('menjaga karakter teks menjadi teks biasa',()=>expect(escapeHtml('<script>')).toBe('&lt;script&gt;'));
});

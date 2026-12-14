import { describe, it, expect } from 'vitest';
import { applyTemplateSettings, templateSettings } from '../lib/template-options';
import { messageSchema } from '../lib/personal-messages';
const html = '<html><body><img src="foto.jpg" alt="Kenangan"><video><source src="video.mp4"></video><input data-qiel-field="warna" data-qiel-type="color" value="#ffffff"><script>const pinKado = "1234"; const targetDate = new Date("2027-01-01T00:00:00");</script></body></html>';
describe('Pengaturan mengikuti template', () => {
 it('mendeteksi slot foto/video, PIN, tanggal dan pengaturan bertanda', () => { expect(templateSettings(html).map(f=>f.type)).toEqual(['color','image','video','pin','datetime-local']); });
 it('mengganti PIN kado pada runtime asli', () => { const doc = new DOMParser().parseFromString(html,'text/html'); applyTemplateSettings(doc, {'script-0-pinKado': {value:'5678'}}); expect(doc.querySelector('script')?.textContent).toContain('pinKado = "5678"'); });
 it('mengganti waktu hitungan mundur tanpa menghapus new Date', () => { const doc = new DOMParser().parseFromString(html,'text/html'); applyTemplateSettings(doc, {'script-0-targetDate': {value:'2028-05-10T12:00:00'}}); expect(doc.querySelector('script')?.textContent).toContain('new Date("2028-05-10T12:00:00")'); });
 it('foto dan video masing-masing memakai unggahan terpilih', () => { const doc = new DOMParser().parseFromString(html,'text/html'); applyTemplateSettings(doc, {'media-0':{value:'https://cdn.test/foto.png'},'media-1':{value:'https://cdn.test/video.mp4'}}); expect(doc.querySelector('img')?.getAttribute('src')).toBe('https://cdn.test/foto.png'); expect(doc.querySelector('video source')?.getAttribute('src')).toBe('https://cdn.test/video.mp4'); });
 it('tidak mengizinkan URL media menjalankan kode', () => { const doc = new DOMParser().parseFromString(html,'text/html'); applyTemplateSettings(doc, {'media-0':{value:'javascript:alert(1)'}}); expect(doc.querySelector('img')?.getAttribute('src')).toBe('foto.jpg'); });
 it('mempertahankan bawaan jika tidak ada perubahan', () => { const doc = new DOMParser().parseFromString(html,'text/html'); applyTemplateSettings(doc, {}); expect(doc.querySelector('script')?.textContent).toContain('pinKado = "1234"'); });
 it('menyimpan template khusus meskipun hanya memiliki pengaturan, bukan paragraf', () => { const result = messageSchema.safeParse({template_id:'admin-kado',recipient:'Dinda',sender:'Jafar',slides:[],wallpaper:'',music:'',photo_path:'',whatsapp:'',template_options:{'script-0-pinKado':{value:'5678'}}}); expect(result.success).toBe(true); });
});

describe('Objek konfigurasi dan slot opsional',()=>{
 it('mendeteksi slot foto kosong dan tanggal pada CONFIG tanpa menjalankan skrip',()=>{
  const source='<script>const CONFIG = {pin:"1234",hari:{tanggal:"2024-02-14",jam:"12:30"},moments:[{foto:"",teks:"Kenangan"},{foto:"",teks:"Kedua"}]}; throw Error("Tidak boleh dijalankan");</script>';
  const fields=templateSettings(source);expect(fields.filter(f=>f.type==='image')).toHaveLength(2);expect(fields.find(f=>f.type==='date')?.value).toBe('2024-02-14');expect(fields.find(f=>f.type==='time')?.value).toBe('12:30');
 });
 it('mengganti foto array yang sama namanya secara terpisah dan mempertahankan PIN',()=>{
  const doc=new DOMParser().parseFromString('<script>const CONFIG={pin:"1234",moments:[{foto:""},{foto:""}]};</script>','text/html');
  const fields=templateSettings(doc.documentElement.outerHTML).filter(f=>f.type==='image');const first=fields[0];const second=fields[1];expect(first).toBeDefined();expect(second).toBeDefined();
  applyTemplateSettings(doc,{[first!.key]:{value:'https://cdn.test/one.jpg'},[second!.key]:{value:'https://cdn.test/two.jpg'}});expect(doc.querySelector('script')?.textContent).toBe('const CONFIG={pin:"1234",moments:[{foto:"https://cdn.test/one.jpg"},{foto:"https://cdn.test/two.jpg"}]};');
 });
 it('tidak menawarkan foto pada template teks atau logo dekoratif',()=>{
  expect(templateSettings('<h1>Halo</h1><img class="logo" src="logo.png"><img src="sticker.gif">').filter(f=>f.type==='image')).toHaveLength(0);
 });
});

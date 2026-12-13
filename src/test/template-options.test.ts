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

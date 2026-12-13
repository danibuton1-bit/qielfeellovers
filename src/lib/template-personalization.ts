import { applyTemplateSettings, type TemplateOptions } from './template-options';
// Only message nodes are editable; controls, original scripts and attribution remain intact.
const scrollStory = '#pergeseran p span';
const letter = '#kalimat, #kalimatb, #kalimatbb, #kalimatb2, #kalimatc, #kalimatd, #kalimat2, #kalimatb2, #kalimatc2, #kalimat3, #kalimatb3, #kalimatc3';
const sections = '#teks1, #teks2, #teks3, #teks4, #teks5, #textsec2';
const short = '#kalimat, #text-container, #kalimatc';
export const templateSelectors: Record<string, string> = {
 haibuatkamu: scrollStory, pesanforkamu: scrollStory, hbd: scrollStory,
 buatsayangku: sections, kamuseperti: sections, punyasesuatu: sections,
 pesanbuatmu: letter, PesanBuatmu: letter, hayoloh: letter, haikamu: letter, heibukayuk: letter, kudapatkan: letter, yakamu: letter,
 maubilang: short, akugagal: short, akusangat: short, akuterlalu: short, apakahpernah: short, cobabagi: short, kokamu: short, malamcantik: short, sygbanget: short, teruntukkamu: short,
 bacainiya: '#halo, #kalimat, #kalimat1, #kalimat2, #kalimat3, #kalimat4, #kalimat5, #kalimat6ngetik',
 kalokita: '#kalimat, #kalimat1, #kalimat2ngetikv2, #kalimat3ngetik',
 buatkamuaja: '#textsec2, #textsec2b, #textsec3, #textsec3b, #judulakhir, #kalimatakhir, #palingakhir',
 untukmuselalu: '#textsec2, #textsec3, #textsec3b, #judulakhir, #kalimatakhir, #palingakhir',
 sebuahforyou: '#textsec2',
 forkamuaja: '#pesanPertama, #pesanKedua, #pesanKetiga, #pesanKeempat, #pesanKelima, #pesanAkhir',
};
export function escapeHtml(value: string) { return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
export function editableNodes(doc: Document, id: string) { return Array.from(doc.querySelectorAll(templateSelectors[id] ?? (id.startsWith('admin-') ? 'h1, h2, h3, h4, p, li, blockquote, [data-pesan], .surat, .pesan, .kalimat, .text, #kalimat, #teks1, #teks2, #teks3' : '#kalimat'))).filter(n => !n.closest('script,style,button,footer') && !(id.startsWith('admin-') && n.querySelector('h1,h2,h3,h4,p,li,blockquote,.surat,.pesan'))).filter(n => n.textContent?.trim()); }
const variablePattern = /\b(kata\d+|pesan\d+|katangetik\d*|katamuncul|akhirkata\d*|Pertama|Kedua|Ketiga|Keempat|Kelima|Keenam|Pesan|PesanAkhir)\s*=\s*(["'])((?:\\.|(?!\2)[^\\])*?)\2/g;
function scriptFields(doc: Document) { return Array.from(doc.querySelectorAll('script:not([src])')).flatMap(script => Array.from((script.textContent ?? '').matchAll(variablePattern)).filter(match => match[3]?.trim()).map(match => ({ script, match }))); }
function plainText(html: string) { const doc = new DOMParser().parseFromString(html.replace(/<br\s*\/?\s*>/gi,'\n'), 'text/html'); return doc.body.textContent?.trim() ?? ''; }
export function templateFields(html: string, id: string) { const doc = new DOMParser().parseFromString(html, 'text/html'); return [...editableNodes(doc, id).map(n => n.textContent?.trim() ?? ''), ...scriptFields(doc).map(f => plainText(f.match[3] ?? ''))].slice(0,30); }
export function personalizeTemplate(html: string, id: string, slides: string[], wallpaper: string, music: string, basePath = '/', options: TemplateOptions = {}) {
 const doc = new DOMParser().parseFromString(html, 'text/html');
 editableNodes(doc, id).forEach((node, index) => {
  const text = slides[index]; if (text === undefined) return;
  node.innerHTML = escapeHtml(text).replace(/\n/g, '<br>');
 });
 const nodeCount = editableNodes(new DOMParser().parseFromString(html, 'text/html'), id).length;
 scriptFields(doc).forEach((field,index) => {
  const text = slides[nodeCount + index]; if (text === undefined) return;
  const literal = JSON.stringify(escapeHtml(text).replace(/\n/g,'<br>')).replace(/</g,'\\u003c');
  const name = field.match[1]; const full = field.match[0];
  if (name && full) field.script.textContent = (field.script.textContent ?? '').replace(full, `${name} = ${literal}`);
 });
 applyTemplateSettings(doc, options);
 if (wallpaper) doc.querySelectorAll('#wallpaper, #bgbelakang img, #bodyblur img').forEach(node => node.setAttribute('src', wallpaper));
 if (music) doc.querySelectorAll('audio').forEach(node => node.setAttribute('src', music));
 // Run before original runtime: dynamically constructed Audio also uses the selected track.
 const script = doc.createElement('script');
 script.textContent = `(() => { const music=${JSON.stringify(music).replace(/</g,'\\u003c')};const wallpaper=${JSON.stringify(wallpaper).replace(/</g,'\\u003c')};const NativeAudio=window.Audio; if(music){window.Audio=function(url){return new NativeAudio(music)};window.Audio.prototype=NativeAudio.prototype;} document.addEventListener('DOMContentLoaded',()=>{if(wallpaper){const image=document.getElementById('wallpaper');if(image){new MutationObserver(()=>{if(image.getAttribute('src')!==wallpaper)image.setAttribute('src',wallpaper)}).observe(image,{attributes:true,attributeFilter:['src']});image.src=wallpaper;}} const done=()=>parent.postMessage({type:'qielfeel-finished'},'*');['menuju','jawab','balas','balasWa','sjawab'].forEach(key=>{if(typeof window[key]==='function')window[key]=done});document.querySelectorAll('a').forEach(a=>{if(/whatsapp|wa.me/.test(a.href)){a.removeAttribute('href');a.onclick=done}});});})();`;
 doc.head.prepend(script);
 const base = doc.createElement('base'); base.href = window.location.origin + basePath; doc.querySelectorAll('base').forEach(b => b.remove()); doc.head.prepend(base);
 return '<!DOCTYPE html>' + doc.documentElement.outerHTML;
}

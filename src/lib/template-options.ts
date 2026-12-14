import { parse } from 'acorn';
export type TemplateOption = { value: string; path?: string | undefined };
export type TemplateOptions = Record<string, TemplateOption>;
export type TemplateSetting = { key: string; label: string; type: string; value: string; node?: Element; attribute?: string; script?: Element; literal?: string; name?: string; numeric?: boolean; start?: number; end?: number };
const assignments = /\b([A-Za-z_$][\w$]*)\s*=\s*(?:new\s+Date\(\s*)?(?:(["'`])([^"'`\n]*)\2|(\d+(?:\.\d+)?))/g;
function kind(name: string, value: string) {
 if (/^(pin|pinKado|giftPin|password|passcode|kodeKado|kunciKado|correctPin|secretCode)$/i.test(name)) return 'pin';
 if (/date|tanggal|countdown|deadline|waktuTarget/i.test(name) && /^\d{4}-\d{2}-\d{2}/.test(value)) return 'datetime-local';
 if (/^(foto|photo|image|gambar|cover|wallpaper)\d*$/i.test(name) && (!value || /\.(png|jpe?g|webp|gif)(\?|$)/i.test(value) || /^https?:/.test(value))) return 'image';
 if (/^video\d*$/i.test(name) && (!value || /\.(mp4|webm)(\?|$)/i.test(value) || /^https?:/.test(value))) return 'video';
 if (/^(tanggal|date)$/i.test(name) && /^\d{4}-\d{2}-\d{2}$/.test(value)) return 'date';
 if (/^(jam|time)$/i.test(name) && /^\d{2}:\d{2}/.test(value)) return 'time';
 return '';
}
export function detectTemplateSettings(doc: Document): TemplateSetting[] {
 const fields: TemplateSetting[] = [];
 doc.querySelectorAll('[data-qiel-field]').forEach((node, i) => {
  const type = node.getAttribute('data-qiel-type') || 'text';
  const attribute = node.getAttribute('data-qiel-attr') || (node.matches('img,video,audio,source') ? 'src' : node.matches('input') ? 'value' : '');
  fields.push({ key: `field-${i}`, label: node.getAttribute('data-qiel-label') || node.getAttribute('data-qiel-field') || `Pengaturan ${i + 1}`, type, value: attribute ? node.getAttribute(attribute) || '' : node.textContent || '', node, attribute });
 });
 doc.querySelectorAll('img:not([data-qiel-field]), video:not([data-qiel-field])').forEach((node, i) => {
  if (node.closest('#wallpaper,#bodyblur,#bgbelakang') || node.id === 'wallpaper' || /logo|icon|ikon|stiker|sticker|decor|emoji/i.test([node.id,node.getAttribute('class'),node.getAttribute('alt'),node.getAttribute('src')].join(' ')) || /\.gif(?:\?|$)/i.test(node.getAttribute('src') || '')) return;
  fields.push({ key: `media-${i}`, label: node.getAttribute('alt') || `${node.tagName === 'VIDEO' ? 'Video' : 'Foto'} ${i + 1}`, type: node.tagName === 'VIDEO' ? 'video' : 'image', value: node.getAttribute('src') || node.querySelector('source')?.getAttribute('src') || '', node, attribute: 'src' });
 });
 doc.querySelectorAll('script:not([src]):not([type="application/json"])').forEach((script, i) => {
  fields.push(...objectSettings(script, i));
  for (const match of (script.textContent || '').matchAll(assignments)) {
   const name = match[1] || ''; const value = match[3] ?? match[4] ?? ''; const type = kind(name, value); if (!type) continue;
   fields.push({ key: `script-${i}-${name}`, label: type === 'pin' ? `PIN kado (${name})` : type === 'datetime-local' ? `Tanggal & jam (${name})` : `${type === 'video' ? 'Video' : 'Foto'} (${name})`, type, value, script, literal: match[0], name, numeric: match[4] !== undefined });
  }
 });
 return fields.slice(0, 60);
}
export function templateSettings(html: string) { return detectTemplateSettings(new DOMParser().parseFromString(html, 'text/html')).map(({ node, script, literal, attribute, name, numeric, start, end, ...field }) => field); }
export function applyTemplateSettings(doc: Document, options: TemplateOptions) {
 const replacements = new Map<Element, {start: number; end: number; value: string}[]>();
 for (const field of detectTemplateSettings(doc)) {
  const selected = options[field.key]; if (!selected) continue; const value = selected.value;
  if ((field.type === 'image' || field.type === 'video') && !/^(https:\/\/|\/api\/public\/f\/)[^\s"'<>]+$/.test(value)) continue;
  if (field.script && field.start !== undefined && field.end !== undefined) {
   const valueLiteral = field.numeric && /^\d+(\.\d+)?$/.test(value) ? value : JSON.stringify(value).replace(/</g, '\\u003c');
   const edits = replacements.get(field.script) ?? []; edits.push({start:field.start,end:field.end,value:valueLiteral}); replacements.set(field.script, edits);
  } else if (field.script && field.literal && field.name) {
   const literal = field.numeric && /^\d+(\.\d+)?$/.test(value) ? value : JSON.stringify(value).replace(/</g, '\\u003c');
   const original = field.literal; const replacement = original.replace(/(["'`])[^"'`\n]*\1$|\d+(?:\.\d+)?$/, literal);
   const start = (field.script.textContent || '').indexOf(original); if (start >= 0) { const edits = replacements.get(field.script) ?? []; edits.push({start,end:start+original.length,value:replacement}); replacements.set(field.script,edits); }
  } else if (field.node) {
   if (field.attribute) { field.node.setAttribute(field.attribute, value); if (field.type === 'video') field.node.querySelectorAll('source').forEach(n => n.setAttribute('src', value)); }
   else field.node.textContent = value;
  }
 }
 for (const [script, edits] of replacements) { let text=script.textContent || ''; for (const edit of edits.sort((a,b)=>b.start-a.start)) text=text.slice(0,edit.start)+edit.value+text.slice(edit.end); script.textContent=text; }
}

type SyntaxNode = { type: string; start: number; end: number; value?: unknown; name?: string; init?: SyntaxNode; id?: SyntaxNode; properties?: SyntaxNode[]; elements?: (SyntaxNode | null)[]; key?: SyntaxNode; computed?: boolean; [key: string]: unknown };
function objectSettings(script: Element, index: number): TemplateSetting[] {
 const result: TemplateSetting[] = [];
 function values(node: SyntaxNode, path: string[], fieldName = '') {
  if (node.type === 'ObjectExpression') { for (const property of node.properties ?? []) { if (property.type !== 'Property' || property.computed) continue; const key=property.key?.name ?? property.key?.value; const value=property['value'] as SyntaxNode | undefined; if (typeof key === 'string' && value) values(value,[...path,key],key); } }
  else if (node.type === 'ArrayExpression') { node.elements?.forEach((item,i)=>{if(item) values(item,[...path,String(i+1)],fieldName);}); }
  else if (node.type === 'Literal' && (typeof node.value === 'string' || typeof node.value === 'number')) {
   const value=String(node.value); let type=kind(fieldName,value);
   if (/^(judul|teks|pesan|hint|kata|nama|artis|waktu|t|p|fortune|things|wishlist)$/i.test(fieldName)) type='text';
   if (/^(tanggal|date)$/i.test(fieldName) && /^\d{4}-\d{2}-\d{2}$/.test(value)) type='date';
   if (!type) return;
   result.push({key:`object-${index}-${path.join('-').replace(/[^a-zA-Z0-9_$-]/g,'_')}`.slice(0,100),label:path.join(' › '),type,value,script,start:node.start,end:node.end,numeric:typeof node.value==='number'});
  }
 }
 function walk(node: SyntaxNode) {
  if(node.type==='VariableDeclarator' && node.init && ['ObjectExpression','ArrayExpression'].includes(node.init.type)) values(node.init,[node.id?.name || 'CONFIG']);
  for(const value of Object.values(node)) { if(Array.isArray(value)) value.forEach(item=>{if(item && typeof item==='object' && 'type' in item) walk(item as SyntaxNode);}); else if(value && typeof value==='object' && 'type' in value) walk(value as SyntaxNode); }
 }
 try { walk(parse(script.textContent || '', {ecmaVersion:'latest',sourceType:'script'}) as unknown as SyntaxNode); } catch { /* Unsupported syntax requires explicit data-qiel markers, never eval. */ }
 return result;
}

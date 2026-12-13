export type TemplateOption = { value: string; path?: string | undefined };
export type TemplateOptions = Record<string, TemplateOption>;
export type TemplateSetting = { key: string; label: string; type: string; value: string; node?: Element; attribute?: string; script?: Element; literal?: string; name?: string; numeric?: boolean };
const assignments = /\b([A-Za-z_$][\w$]*)\s*=\s*(?:new\s+Date\(\s*)?(?:(["'`])([^"'`\n]*)\2|(\d+(?:\.\d+)?))/g;
function kind(name: string, value: string) {
 if (/^(pin|pinKado|giftPin|password|passcode|kodeKado|kunciKado|correctPin|secretCode)$/i.test(name)) return 'pin';
 if (/date|tanggal|countdown|deadline|waktuTarget/i.test(name) && /^\d{4}-\d{2}-\d{2}/.test(value)) return 'datetime-local';
 if (/foto|photo|image|gambar/i.test(name) && /\.(png|jpe?g|webp|gif)(\?|$)/i.test(value)) return 'image';
 if (/video/i.test(name) && /\.(mp4|webm)(\?|$)/i.test(value)) return 'video';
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
  if (node.closest('#wallpaper,#bodyblur,#bgbelakang') || node.id === 'wallpaper') return;
  fields.push({ key: `media-${i}`, label: node.getAttribute('alt') || `${node.tagName === 'VIDEO' ? 'Video' : 'Foto'} ${i + 1}`, type: node.tagName === 'VIDEO' ? 'video' : 'image', value: node.getAttribute('src') || node.querySelector('source')?.getAttribute('src') || '', node, attribute: 'src' });
 });
 doc.querySelectorAll('script:not([src]):not([type="application/json"])').forEach((script, i) => {
  for (const match of (script.textContent || '').matchAll(assignments)) {
   const name = match[1] || ''; const value = match[3] ?? match[4] ?? ''; const type = kind(name, value); if (!type) continue;
   fields.push({ key: `script-${i}-${name}`, label: type === 'pin' ? `PIN kado (${name})` : type === 'datetime-local' ? `Tanggal & jam (${name})` : `${type === 'video' ? 'Video' : 'Foto'} (${name})`, type, value, script, literal: match[0], name, numeric: match[4] !== undefined });
  }
 });
 return fields.slice(0, 60);
}
export function templateSettings(html: string) { return detectTemplateSettings(new DOMParser().parseFromString(html, 'text/html')).map(({ node, script, literal, attribute, name, numeric, ...field }) => field); }
export function applyTemplateSettings(doc: Document, options: TemplateOptions) {
 for (const field of detectTemplateSettings(doc)) {
  const selected = options[field.key]; if (!selected) continue; const value = selected.value;
  if ((field.type === 'image' || field.type === 'video') && !/^(https:\/\/|\/api\/public\/f\/)[^\s"'<>]+$/.test(value)) continue;
  if (field.script && field.literal && field.name) {
   const literal = field.numeric && /^\d+(\.\d+)?$/.test(value) ? value : JSON.stringify(value).replace(/</g, '\\u003c');
   const original = field.literal; const replacement = original.replace(/(["'`])[^"'`\n]*\1$|\d+(?:\.\d+)?$/, literal);
   field.script.textContent = (field.script.textContent || '').replace(original, replacement);
  } else if (field.node) {
   if (field.attribute) { field.node.setAttribute(field.attribute, value); if (field.type === 'video') field.node.querySelectorAll('source').forEach(n => n.setAttribute('src', value)); }
   else field.node.textContent = value;
  }
 }
}

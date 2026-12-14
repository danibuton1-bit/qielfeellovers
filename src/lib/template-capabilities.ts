export function templateCapabilities(html: string) {
 const doc = new DOMParser().parseFromString(html, 'text/html');
 return {
  wallpaper: !!doc.querySelector('#wallpaper, #bgbelakang img, #bodyblur img, [data-qiel-field="wallpaper"]'),
  music: !!doc.querySelector('audio, [data-qiel-type="audio"]') || /\bnew\s+Audio\s*\(/.test(html),
 };
}

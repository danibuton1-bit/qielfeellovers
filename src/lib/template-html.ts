// Uploaded templates: point relative links at the template folder and root-absolute links ("/style.css") at it too.
export function withBase(html: string, base: string) {
 const fixed = html.replace(/<base\b[^>]*>/gi, '').replace(/(\s(?:src|href|poster|data-src)\s*=\s*["'])\/(?!\/)/gi, '$1').replace(/url\((["']?)\/(?!\/)/gi, 'url($1');
 const tag = `<base href="${base}">`;
 if (/<head[^>]*>/i.test(fixed)) return fixed.replace(/<head[^>]*>/i, m => m + tag);
 if (/<html[^>]*>/i.test(fixed)) return fixed.replace(/<html[^>]*>/i, m => m + '<head>' + tag + '</head>');
 return tag + fixed;
}
// Picks the main page of an uploaded ZIP: index.html first, then the shallowest other .html file.
export function pickMainHtml(names: string[]) {
 const html = names.filter(n => /\.html?$/i.test(n));
 const depth = (n: string) => n.split('/').length;
 return html.find(n => /(^|\/)index\.html?$/i.test(n) && depth(n) === Math.min(...html.map(depth))) ?? [...html].sort((a, b) => depth(a) - depth(b) || a.length - b.length)[0];
}
// Picks a cover image: a file named like a cover, else the first <img> in the page, else the first image file.
export function pickThumbnail(names: string[], html: string) {
 const images = names.filter(n => /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(n));
 const named = images.find(n => /(^|\/)(thumb|thumbnail|cover|preview|sampul|poster|logo)[^/]*$/i.test(n));
 if (named) return named;
 const src = /<img\b[^>]*\ssrc\s*=\s*["']([^"']+)["']/i.exec(html)?.[1];
 if (src) return src;
 return images[0] ?? '';
}

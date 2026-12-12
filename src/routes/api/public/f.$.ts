import { createFileRoute } from '@tanstack/react-router';
const types: Record<string, string> = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', mp4: 'video/mp4', webm: 'video/webm', htm: 'text/html; charset=utf-8', mjs: 'text/javascript', txt: 'text/plain; charset=utf-8', otf: 'font/otf', avif: 'image/avif', ico: 'image/x-icon', flac: 'audio/flac', aac: 'audio/aac' };
export const Route = createFileRoute('/api/public/f/$')({
 server: { handlers: { GET: async ({ request }) => {
  // Read the full path from the URL: the splat param can lose nested segments.
  let path = decodeURIComponent(new URL(request.url).pathname.replace(/^\/api\/public\/f\//, ''));
  if (!/^(templates|media)\/[^\0]*$/.test(path) || path.includes('..')) return new Response('Not found', { status: 404 });
  if (path.endsWith('/')) path += 'index.html';
  const { supabaseAdmin } = await import('../../../integrations/supabase/client.server');
  const { data } = await supabaseAdmin.storage.from('admin-files').download(path);
  if (!data) return new Response('Not found', { status: 404 });
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  return new Response(data, { headers: { 'Content-Type': types[ext] ?? 'application/octet-stream', 'Cache-Control': 'public, max-age=300', 'Content-Security-Policy': 'sandbox allow-scripts allow-popups allow-forms allow-modals', 'X-Content-Type-Options': 'nosniff' } });
 } } },
});

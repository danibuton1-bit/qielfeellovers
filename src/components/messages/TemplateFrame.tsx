import type { TemplateOptions } from '../../lib/template-options';
import { useEffect, useMemo, useState } from 'react';
import { personalizeTemplate } from '../../lib/template-personalization';
export function TemplateFrame({ html, id, slides, wallpaper, music, onFinish, base, options }: { html: string; id: string; slides: string[]; wallpaper: string; music: string; onFinish?: () => void; base?: string; options?: TemplateOptions }) {
 const [frame, setFrame] = useState<HTMLIFrameElement | null>(null);
 const source = useMemo(() => html ? personalizeTemplate(html, id, slides, wallpaper, music, base, options) : '', [html,id,slides,wallpaper,music,base,options]);
 useEffect(() => { const listener = (e: MessageEvent) => { if (e.source === frame?.contentWindow && e.data?.type === 'qielfeel-finished') onFinish?.(); }; window.addEventListener('message', listener); return () => window.removeEventListener('message', listener); }, [frame,onFinish]);
 return <iframe ref={setFrame} className="q-personal-frame" title="Pratinjau pesan personal" srcDoc={source} sandbox="allow-scripts" allow="autoplay" />;
}

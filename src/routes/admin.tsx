import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { adminStatus, adminLogin, adminLogout, adminData, getAdminTemplate, saveAdminTemplate, uploadTemplateFile, deleteAdminTemplate, setTemplatePremium, addMedia, deleteMedia, createVoucher, deleteVoucher, generateTemplateAI } from '@/lib/admin.functions';
import { templates as builtIn } from '@/lib/template-catalog';
import { templateSettings } from '@/lib/template-options';
import { pickMainHtml, pickThumbnail } from '@/lib/template-html';

export const Route = createFileRoute('/admin')({
 head: () => ({ meta: [{ title: 'Dashboard Admin · Qielfeel lovers' }, { name: 'robots', content: 'noindex' }, { name: 'description', content: 'Kelola template, media dan voucher Qielfeel lovers.' }, { property: 'og:title', content: 'Dashboard Admin · Qielfeel lovers' }, { property: 'og:description', content: 'Kelola template dan media Qielfeel lovers.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
 component: AdminPage,
});
const toB64 = async (b: Blob) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const err = (e: unknown) => e instanceof Error ? e.message : 'Terjadi kesalahan.';

function AdminPage() {
 const status = useQuery({ queryKey: ['admin-status'], queryFn: useServerFn(adminStatus) });
 if (status.isPending) return <main className="a-wrap"><p>Memuat…</p></main>;
 return status.data?.admin ? <Dashboard /> : <Login />;
}
function Login() {
 const qc = useQueryClient(); const login = useServerFn(adminLogin);
 const [email, setEmail] = useState(''); const [pin, setPin] = useState('');
 const m = useMutation({ mutationFn: login, onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-status'] }) });
 return <main className="a-wrap a-login"><form className="a-card" onSubmit={e => { e.preventDefault(); m.mutate({ data: { email, pin } }); }}>
  <h1>Masuk Admin</h1>
  <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
  <label>PIN<input type="password" inputMode="numeric" value={pin} onChange={e => setPin(e.target.value)} required /></label>
  {m.error && <p className="a-err">{err(m.error)}</p>}
  <button className="a-btn" disabled={m.isPending}>{m.isPending ? 'Memeriksa…' : 'Masuk'}</button>
  <Link to="/" className="a-link">← Kembali ke beranda</Link>
 </form></main>;
}
type Tab = 'template' | 'bawaan' | 'media' | 'voucher';
function Dashboard() {
 const qc = useQueryClient(); const [tab, setTab] = useState<Tab>('template');
 const data = useQuery({ queryKey: ['admin-data'], queryFn: useServerFn(adminData) });
 const logout = useMutation({ mutationFn: useServerFn(adminLogout), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-status'] }) });
 const refresh = () => qc.invalidateQueries({ queryKey: ['admin-data'] });
 return <main className="a-wrap">
  <header className="a-head"><h1>Dashboard Admin</h1><div><Link to="/" className="a-link">Beranda</Link> <button className="a-btn a-ghost" onClick={() => logout.mutate({})}>Keluar</button></div></header>
  <nav className="a-tabs">{([['template', 'Template Saya'], ['bawaan', 'Template Bawaan'], ['media', 'Wallpaper & Musik'], ['voucher', 'Voucher']] as const).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</nav>
  {data.isPending ? <p>Memuat…</p> : data.error ? <p className="a-err">{err(data.error)}</p> : <>
   {tab === 'template' && <Templates list={data.data.templates} refresh={refresh} />}
   {tab === 'bawaan' && <BuiltIn settings={data.data.settings} refresh={refresh} />}
   {tab === 'media' && <Media list={data.data.media} refresh={refresh} />}
   {tab === 'voucher' && <Vouchers list={data.data.vouchers} refresh={refresh} />}
  </>}
 </main>;
}
type T = { id: string; slug: string; title: string; category: string; premium: boolean; published: boolean };
const blank = { slug: '', title: '', category: 'Cinta', html: '<!doctype html>\n<html><body style="font-family:sans-serif;text-align:center;padding:40px">\n<h1 id="teks1">Hai kamu 💌</h1>\n</body></html>', premium: false, published: true, thumbnail: '' };
function Templates({ list, refresh }: { list: T[]; refresh: () => void }) {
 const [form, setForm] = useState<typeof blank & { id?: string }>(blank);
 const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
 const save = useServerFn(saveAdminTemplate); const up = useServerFn(uploadTemplateFile); const del = useServerFn(deleteAdminTemplate); const get = useServerFn(getAdminTemplate);
 const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));
 async function run(fn: () => Promise<void>) { setBusy(true); setMsg(''); try { await fn(); refresh(); } catch (e) { setMsg(err(e)); } finally { setBusy(false); } }
 const submit = () => run(async () => { const r = await save({ data: form }); setForm(f => ({ ...f, id: r.id })); setMsg('Template tersimpan ✓'); });
 const ai = useServerFn(generateTemplateAI); const [idea, setIdea] = useState('');
 const genAI = () => run(async () => { const r = await ai({ data: { prompt: idea } }); setForm(f => ({ ...f, html: r.html, title: f.title || idea.slice(0, 40), slug: f.slug || ('ai-' + Date.now().toString(36)) })); setMsg('Template AI siap ✓ Cek pratinjau lalu tekan Simpan & terbitkan.'); });
 const zip = (file: File) => run(async () => {
  const JSZip = (await import('jszip')).default; const z = await JSZip.loadAsync(file);
  const files = Object.values(z.files).filter(f => !f.dir && !f.name.startsWith('__MACOSX') && !f.name.includes('.git/') && !/(^|\/)\.DS_Store$/.test(f.name));
  const mainName = pickMainHtml(files.map(f => f.name)); const idx = files.find(f => f.name === mainName); if (!idx) throw new Error('ZIP tidak berisi file HTML.');
  const root = idx.name.slice(0, idx.name.lastIndexOf('/') + 1);
  const base = file.name.replace(/\.zip$/i, '');
  const title = form.title || base.slice(0, 80);
  const slugV = form.slug || (base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'tpl') + '-' + Math.random().toString(36).slice(2, 6);
  const html = await idx.async('string');
  const inner = files.filter(f => f.name.startsWith(root) && f !== idx);
  const thumb = pickThumbnail(inner.map(f => f.name.slice(root.length)), html);
  const next = { ...form, title, slug: slugV, html, thumbnail: /^https?:/.test(thumb) ? thumb : thumb.replace(/^\.?\//, '') };
  let n = 0; for (const f of inner) { const path = f.name.slice(root.length); await up({ data: { slug: slugV, path, bytes: await toB64(await f.async('blob')) } }); n++; setMsg(`Mengunggah ${n}/${inner.length} file…`); }
  const r = await save({ data: next }); setForm({ ...next, id: r.id });
  setMsg(`ZIP terpasang ✓ (${n + 1} file)`);
 });
 return <section className="a-grid">
  <div className="a-card">
   <h2>{form.id ? 'Edit template' : 'Template baru'}</h2>
   <div className="a-row"><label>Judul<input value={form.title} onChange={e => set('title', e.target.value)} /></label><label>Slug (alamat)<input value={form.slug} disabled={!!form.id} onChange={e => set('slug', e.target.value.toLowerCase())} placeholder="pesan-rindu" /></label></div>
   <div className="a-row"><label>Kategori<input value={form.category} onChange={e => set('category', e.target.value)} /></label>
    <label className="a-check"><input type="checkbox" checked={form.premium} onChange={e => set('premium', e.target.checked)} /> Premium</label>
    <label className="a-check"><input type="checkbox" checked={form.published} onChange={e => set('published', e.target.checked)} /> Tampil di beranda</label></div>
   <div className="a-ai"><label>✨ Buat template dengan AI<textarea rows={3} value={idea} onChange={e => setIdea(e.target.value)} placeholder="Contoh: template nembak gebetan tema malam bintang, surat terbuka, tombol Nggak yang kabur, hujan hati pink" /></label><button className="a-btn" disabled={busy || idea.trim().length < 5} onClick={genAI}>{busy ? 'Memproses…' : '✨ Buat dengan AI'}</button></div>
   <label>Kode HTML<textarea className="a-code" value={form.html} onChange={e => set('html', e.target.value)} spellCheck={false} /></label>
   <TemplateSettingSummary html={form.html} />
   <div className="a-row"><button className="a-btn" disabled={busy} onClick={submit}>Simpan & terbitkan</button>
    <label className="a-btn a-ghost">Upload ZIP<input type="file" accept=".zip" hidden onChange={e => { const f = e.target.files?.[0]; if (f) zip(f); e.target.value = ''; }} /></label>
    <button className="a-btn a-ghost" onClick={() => { setForm(blank); setMsg(''); }}>Baru</button></div>
   {msg && <p className="a-note">{msg}</p>}
  </div>
  <div className="a-card"><h2>Pratinjau langsung</h2><iframe title="Pratinjau" className="a-preview" sandbox="allow-scripts" srcDoc={form.html} /></div>
  <div className="a-card a-span"><h2>Daftar template ({list.length})</h2>
   {list.map(t => <div key={t.id} className="a-item"><span><b>{t.title}</b> · {t.category} · {t.premium ? '💎 Premium' : 'Free'} · {t.published ? 'Tampil' : 'Disembunyikan'}</span>
    <span><a href={`/api/public/f/templates/${t.slug}/`} target="_blank" rel="noreferrer">Lihat</a> <button onClick={() => run(async () => { const r = await get({ data: { id: t.id } }); if (r) setForm({ id: r.id, slug: r.slug, title: r.title, category: r.category, html: r.html, premium: r.premium, published: r.published, thumbnail: r.thumbnail ?? '' }); })}>Edit</button> <button onClick={() => confirm('Hapus template ini?') && run(async () => { await del({ data: { id: t.id } }); })}>Hapus</button></span></div>)}
  </div>
 </section>;
}
function BuiltIn({ settings, refresh }: { settings: { template_id: string; premium: boolean }[]; refresh: () => void }) {
 const m = useMutation({ mutationFn: useServerFn(setTemplatePremium), onSuccess: refresh });
 const prem = new Set(settings.filter(s => s.premium).map(s => s.template_id));
 return <section className="a-card"><h2>Status Free / Premium template bawaan</h2>
  {builtIn.filter(t => t.available).map(t => <div key={t.id} className="a-item"><span><b>{t.title}</b> · {t.category}</span>
   <label className="a-check"><input type="checkbox" checked={prem.has(t.id)} onChange={e => m.mutate({ data: { template_id: t.id, premium: e.target.checked } })} /> Premium</label></div>)}
 </section>;
}
function Media({ list, refresh }: { list: { id: string; kind: string; title: string; url: string }[]; refresh: () => void }) {
 const add = useServerFn(addMedia); const del = useMutation({ mutationFn: useServerFn(deleteMedia), onSuccess: refresh });
 const [kind, setKind] = useState<'wallpaper' | 'music'>('wallpaper'); const [title, setTitle] = useState(''); const [file, setFile] = useState<File | null>(null);
 const m = useMutation({ mutationFn: async () => { if (!file) throw new Error('Pilih file dulu.'); if (file.size > 10 * 1024 * 1024) throw new Error('Maksimal 10 MB.'); await add({ data: { kind, title: title || file.name, name: file.name, mime: file.type, bytes: await toB64(file) } }); }, onSuccess: () => { setTitle(''); setFile(null); refresh(); } });
 return <section className="a-grid">
  <div className="a-card"><h2>Tambah media bawaan</h2>
   <label>Jenis<select value={kind} onChange={e => setKind(e.target.value as 'wallpaper' | 'music')}><option value="wallpaper">Wallpaper</option><option value="music">Musik</option></select></label>
   <label>Nama<input value={title} onChange={e => setTitle(e.target.value)} /></label>
   <label>File<input type="file" accept={kind === 'wallpaper' ? 'image/*' : 'audio/*'} onChange={e => setFile(e.target.files?.[0] ?? null)} /></label>
   {m.error && <p className="a-err">{err(m.error)}</p>}
   <button className="a-btn" disabled={m.isPending} onClick={() => m.mutate()}>{m.isPending ? 'Mengunggah…' : 'Unggah'}</button>
  </div>
  <div className="a-card"><h2>Pustaka ({list.length})</h2>
   {list.map(x => <div key={x.id} className="a-item"><span>{x.kind === 'wallpaper' ? <img src={x.url} alt="" className="a-thumb" /> : '🎵'} {x.title}</span><span>{x.kind === 'music' && <audio src={x.url} controls preload="none" />} <button onClick={() => del.mutate({ data: { id: x.id } })}>Hapus</button></span></div>)}
  </div>
 </section>;
}
function Vouchers({ list, refresh }: { list: { id: string; code: string; percent: number; expires_at: string }[]; refresh: () => void }) {
 const create = useServerFn(createVoucher); const del = useMutation({ mutationFn: useServerFn(deleteVoucher), onSuccess: refresh });
 const [percent, setPercent] = useState(10); const [days, setDays] = useState(7);
 const m = useMutation({ mutationFn: () => create({ data: { percent, days } }), onSuccess: refresh });
 const price = (p: number) => 'Rp ' + Math.max(0, Math.round(20000 * (1 - p / 100))).toLocaleString('id-ID');
 return <section className="a-grid">
  <div className="a-card"><h2>Buat voucher</h2>
   <p className="a-note">Kode voucher dibuat otomatis.</p>
   <div className="a-row">{[5, 10, 99].map(p => <button key={p} className={'a-btn ' + (percent === p ? '' : 'a-ghost')} onClick={() => setPercent(p)}>{p}%</button>)}<label>Lainnya (%)<input type="number" min={1} max={100} value={percent} onChange={e => setPercent(Number(e.target.value))} /></label></div>
   <label>Masa berlaku<select value={days} onChange={e => setDays(Number(e.target.value))}>{[1, 7, 30].map(d => <option key={d} value={d}>{d} hari</option>)}</select></label>
   {m.error && <p className="a-err">{err(m.error)}</p>}
   <button className="a-btn" disabled={m.isPending} onClick={() => m.mutate()}>Buat voucher</button>
  </div>
  <div className="a-card"><h2>Voucher ({list.length})</h2><div className="v-list">
   {list.map(v => { const expired = new Date(v.expires_at) < new Date(); return <div key={v.id} className={'v-card' + (expired ? ' v-exp' : '')}>
    <small>VOUCHER QIELFEEL</small><strong>{v.code}</strong><span>Diskon {v.percent}% · <s>Rp 20.000</s> {price(v.percent)}</span>
    <small>{expired ? 'Kedaluwarsa' : 'Berlaku s/d'} {new Date(v.expires_at).toLocaleDateString('id-ID')}</small>
    <button onClick={() => del.mutate({ data: { id: v.id } })}>Hapus</button></div>; })}
  </div></div>
 </section>;
}

function TemplateSettingSummary({ html }: { html: string }) {
 const [labels, setLabels] = useState<string[]>([]);
 useEffect(() => { setLabels(templateSettings(html).map(f=>f.label)); }, [html]);
 return <div className="a-note"><b>Pengaturan di halaman Buat</b><p>{labels.length ? labels.join(' · ') : 'Belum ada pengaturan khusus yang terdeteksi. Kata-kata tetap dapat diubah.'}</p><p>Foto/video, PIN kado, dan tanggal pada kode yang dikenali akan muncul otomatis. Untuk pengaturan lain, minta AI membuatnya agar dapat diedit di halaman Buat. Template lama dengan kode khusus mungkin perlu penyesuaian.</p></div>;
}

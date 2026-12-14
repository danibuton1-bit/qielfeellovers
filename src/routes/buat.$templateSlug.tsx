import { templateCapabilities } from '../lib/template-capabilities';
import { templateSettings, type TemplateSetting } from '../lib/template-options';
import { TemplateSettings } from '../components/messages/TemplateSettings';
import { createFileRoute, Link, notFound, useHydrated } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { messageHead, messageSchema, songs, wallpapers, type MessageInput } from '../lib/personal-messages';
import { templateFields } from '../lib/template-personalization';
import { createMessage, uploadMusic, uploadPhoto } from '../lib/messages.functions';
import { accountQuery, catalogExtrasQuery, resolveTemplate } from '../lib/catalog-client';
import { fileToB64, openChat, signInGoogle } from '../lib/chat-bus';
import { MessageShell, MessageError, MessageNotFound } from '../components/messages/MessageShell';
import { TemplateFrame } from '../components/messages/TemplateFrame';
export const Route = createFileRoute('/buat/$templateSlug')({
 loader: async ({ context, params }) => { const extras = await context.queryClient.ensureQueryData(catalogExtrasQuery()); if (!resolveTemplate(params.templateSlug, extras)) throw notFound(); },
 head: () => messageHead('Buat pesan personal'), component: CreatePage, errorComponent: MessageError, notFoundComponent: MessageNotFound,
});
const audioTypes = ['audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/x-m4a'] as const;
function CreatePage() {
 const { templateSlug } = Route.useParams(); const { data: extras } = useSuspenseQuery(catalogExtrasQuery());
 const template = resolveTemplate(templateSlug, extras)!;
 const hydrated = useHydrated(); const navigate = Route.useNavigate(); const query = useQueryClient();
 const account = useQuery({ ...accountQuery(), enabled: hydrated && template.premium });
 const [html,setHtml] = useState(''); const [loadError,setLoadError] = useState(''); const [error,setError] = useState(''); const [photo,setPhoto] = useState(''); const [song,setSong] = useState(''); const [preview,setPreview] = useState(false);
 const [capabilities,setCapabilities] = useState({wallpaper:false,music:false});
 const [settings,setSettings] = useState<TemplateSetting[]>([]); const [settingBusy,setSettingBusy] = useState(0);
 const [form,setForm] = useState<MessageInput>({ template_id:templateSlug,recipient:'',sender:'',slides:[],wallpaper:'',music:'',music_path:'',photo_path:'',whatsapp:'',template_options:{} });
 const allWallpapers = [...wallpapers, ...extras.media.filter(m => m.kind === 'wallpaper').map(m => ({ label: m.title, value: m.url }))];
 const allSongs = [...songs, ...extras.media.filter(m => m.kind === 'music').map(m => ({ label: m.title, value: m.url }))];
 useEffect(() => { const abort = new AbortController(); fetch(template.path,{signal:abort.signal}).then(r=>{if(!r.ok)throw Error();return r.text();}).then(text=>{setHtml(text);setCapabilities(templateCapabilities(text));setSettings(templateSettings(text));setForm(f=>({...f,slides:templateFields(text,templateSlug),template_options:{}}));}).catch(e=>{if(e.name!=='AbortError')setLoadError('Template belum dapat dimuat. Muat ulang halaman.');});return()=>abort.abort(); },[template.path,templateSlug]);
 const save = useMutation({ mutationFn:useServerFn(createMessage), onSuccess: async (data: { id: string; short_code: string | null }) => { await query.invalidateQueries({queryKey:['my-messages']}); await navigate({to:'/p/$id',params:{id:data.short_code ?? data.id},search:{created:true}}); } });
 const upload = useMutation({ mutationFn:useServerFn(uploadPhoto), onSuccess:(data: { path: string; url: string })=>{setPhoto(data.url);setForm(f=>({...f,photo_path:data.path}));} });
 const uploadSong = useMutation({ mutationFn:useServerFn(uploadMusic), onSuccess:(data: { path: string; url: string })=>{setSong(data.url);setForm(f=>({...f,music_path:data.path}));} });
 function field(key: 'recipient'|'sender'|'wallpaper'|'music'|'whatsapp',value:string){setForm(f=>({...f,[key]:value}));}
 const locked = template.premium && !account.data?.premium;
 return <MessageShell><Link to="/" className="q-back">← Kembali ke katalog</Link><div className="q-editor-heading"><span className="q-eyebrow">SEBUAH CERITA, DENGAN KATA-KATAMU</span><h1>Buat pesan <span>untuknya.</span></h1><p>{template.title} · {template.premium ? '💎 Premium' : 'Gratis · Tanpa login'}</p></div>
 {locked && <section className="q-success"><h2>💎 Template Premium</h2><p>Kamu bisa melihat Demo-nya, tapi untuk membuat pesan dari template ini perlu akun Premium.</p><div className="q-editor-actions">{account.isPending ? <p>Memeriksa akun…</p> : !account.data?.user ? <button className="q-primary" onClick={() => signInGoogle()}>Masuk dengan Google</button> : account.data.pending ? <p>⏳ Pembayaranmu sedang menunggu konfirmasi admin.</p> : <button className="q-primary" onClick={() => openChat({ tab: 'ai', premium: true, templateId: templateSlug })}>💎 Berlangganan Premium</button>}</div></section>}
 {!locked && <div className="q-editor-layout"><form className="q-editor-card" onSubmit={e=>{e.preventDefault();const parsed=messageSchema.safeParse(form);if(!parsed.success){setError('Lengkapi nama, pesan, dan nomor WhatsApp yang valid.');return;}setError('');save.mutate({data:form});}}><h2>01 · Untuk siapa cerita ini?</h2><div className="q-field-grid"><label>Nama penerima<input required maxLength={60} value={form.recipient} onChange={e=>field('recipient',e.target.value)} placeholder="Nama orang tersayang" /></label><label>Nama pengirim<input required maxLength={60} value={form.sender} onChange={e=>field('sender',e.target.value)} placeholder="Namamu" /></label></div>{!!form.slides.length && <><h2>02 · Kata-kata dari hati</h2><p className="q-field-note">Ubah teks cerita asli di bawah. Petunjuk dan animasi bawaan tetap dipertahankan.</p></>}{form.slides.map((text,i)=><label key={i}>Pesan {i+1}<textarea required maxLength={2000} rows={3} value={text} onChange={e=>setForm(f=>({...f,slides:f.slides.map((s,n)=>n===i?e.target.value:s)}))} /></label>)}{loadError&&<p role="alert">{loadError}</p>}
  {!!settings.length && <TemplateSettings fields={settings} options={form.template_options ?? {}} onBusy={busy=>setSettingBusy(n=>Math.max(0,n+(busy?1:-1)))} onChange={(key,value)=>setForm(f=>{const options={...f.template_options};if(value)options[key]=value;else delete options[key];return {...f,template_options:options};})} />}
  {(capabilities.wallpaper || capabilities.music) && <h2>03 · Suasana yang kamu pilih</h2>}
  {capabilities.wallpaper && <>
  <label>Wallpaper<select value={form.wallpaper} onChange={e=>{field('wallpaper',e.target.value);setPhoto('');setForm(f=>({...f,photo_path:''}));}}>{allWallpapers.map(w=><option key={w.label+w.value} value={w.value}>{w.label}</option>)}</select></label>
  <label>Atau unggah wallpaper / foto berdua<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>5*1024*1024){setError('Foto maksimal 5 MB.');return;} upload.mutate({data:{bytes:await fileToB64(file),mime:file.type as 'image/jpeg'|'image/png'|'image/webp'}});}} /><span className="q-field-note">JPG, PNG, WebP · Maksimal 5 MB. Dapat dilihat siapa pun yang memiliki tautan pesan.</span></label>
  {upload.isPending&&<p role="status">Mengunggah foto…</p>}{photo&&<button type="button" className="q-demo" onClick={()=>{setPhoto('');setForm(f=>({...f,photo_path:''}));}}>Hapus foto unggahan</button>}
  </>}
  {capabilities.music && <>
  <label>Musik pengiring<select value={form.music} onChange={e=>{field('music',e.target.value);setSong('');setForm(f=>({...f,music_path:''}));}}>{allSongs.map(s=><option key={s.label+s.value} value={s.value}>{s.label}</option>)}</select></label>
  <label>Atau unggah lagu sendiri<input type="file" accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/x-m4a,.mp3,.m4a" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;const mime=audioTypes.find(t=>t===file.type)??(file.name.toLowerCase().endsWith('.mp3')?'audio/mpeg':file.name.toLowerCase().endsWith('.m4a')?'audio/mp4':undefined);if(!mime){setError('Pilih lagu MP3, M4A, OGG, atau WAV.');return;}if(file.size>10*1024*1024){setError('Lagu maksimal 10 MB.');return;} uploadSong.mutate({data:{bytes:await fileToB64(file),mime}});}} /><span className="q-field-note">MP3, M4A, OGG, WAV · Maksimal 10 MB.</span></label>
  {uploadSong.isPending&&<p role="status">Mengunggah lagu…</p>}{song&&<button type="button" className="q-demo" onClick={()=>{setSong('');setForm(f=>({...f,music_path:''}));}}>Hapus lagu unggahan</button>}
  </>}
  <h2>Tempat menerima balasan</h2><label>Nomor WhatsApp pembuat (opsional)<input inputMode="tel" placeholder="08xxxxxxxxxx" value={form.whatsapp} onChange={e=>field('whatsapp',e.target.value)} /></label><p className="q-field-note">Kosongkan jika hanya ingin balasan di website. Riwayat dan balasan tersimpan untuk perangkat ini.</p>
  {(error||save.error||upload.error||uploadSong.error)&&<p role="alert" className="q-error">{error||save.error?.message||upload.error?.message||uploadSong.error?.message}</p>}
  <div className="q-editor-actions"><button type="button" className="q-demo" onClick={()=>setPreview(!preview)}>{preview?'Tutup pratinjau':'Lihat pratinjau'}</button><button className="q-primary" disabled={!hydrated||!html||settingBusy>0||save.isPending||upload.isPending||uploadSong.isPending}>{save.isPending?'Menyimpan…':'✨ Buat tautan pesan'}</button></div></form>
  <aside className="q-preview-card"><span className="q-eyebrow">PRATINJAU TEMPLATE ASLI</span><h2>{form.recipient?`Hai ${form.recipient} 💗`:'Cerita istimewamu'}</h2><p>Dari {form.sender||'kamu'}, untuk yang tersayang.</p>{preview&&html?<TemplateFrame html={html} id={templateSlug} base={template.base} slides={form.slides} options={form.template_options ?? {}} wallpaper={photo||form.wallpaper} music={song||form.music} />:<div className="q-preview-placeholder">{template.image&&<img src={template.image} width={120} height={150} alt="Stiker template terpilih" />}<p>Tekan Lihat pratinjau untuk mencoba animasi dan musiknya.</p></div>}<p className="q-field-note">Tautan hanya dibuat setelah kamu menekan Buat tautan pesan.</p></aside></div>}
 </MessageShell>;
}

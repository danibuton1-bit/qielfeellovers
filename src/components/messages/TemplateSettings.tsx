import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { uploadPhoto, uploadVideo } from '../../lib/messages.functions';
import { fileToB64 } from '../../lib/chat-bus';
import type { TemplateOptions, TemplateSetting, TemplateOption } from '../../lib/template-options';
export function TemplateSettings({ fields, options, onChange, onBusy }: { fields: TemplateSetting[]; options: TemplateOptions; onChange: (key: string, value: TemplateOption | null) => void; onBusy: (busy: boolean) => void }) {
 return <section><h2>Pengaturan khusus template</h2><p className="q-field-note">Kolom mengikuti isi template. Kosongkan atau pulihkan untuk memakai bawaan. PIN kado hanya untuk kejutan, bukan pengamanan data.</p>{fields.map(field => <Setting key={field.key} field={field} option={options[field.key]} onChange={value => onChange(field.key, value)} onBusy={onBusy} />)}</section>;
}
function Setting({ field, option, onChange, onBusy }: { field: TemplateSetting; option: TemplateOption | undefined; onChange: (value: TemplateOption | null) => void; onBusy: (busy: boolean) => void }) {
 const photo = useServerFn(uploadPhoto); const video = useServerFn(uploadVideo); const [error, setError] = useState('');
 const upload = useMutation({ mutationFn: async (file: File) => {
  onBusy(true); try {
   const bytes = await fileToB64(file);
   if (field.type === 'video') {
    if (file.size > 10 * 1024 * 1024 || !['video/mp4','video/webm'].includes(file.type)) throw Error('Pilih MP4/WebM maksimal 10 MB.');
    return await video({ data: { bytes, mime: file.type as 'video/mp4' | 'video/webm' } });
   }
   if (file.size > 5 * 1024 * 1024 || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error('Pilih JPG/PNG/WebP maksimal 5 MB.');
   return await photo({ data: { bytes, mime: file.type as 'image/jpeg' | 'image/png' | 'image/webp' } });
  } finally { onBusy(false); }
 }, onSuccess: result => { setError(''); onChange({ value: result.url, path: result.path }); }, onError: e => setError(e.message) });
 const media = field.type === 'image' || field.type === 'video';
 const value = option?.value ?? field.value;
 const localDate = value && !Number.isNaN(Date.parse(value)) ? new Date(Date.parse(value) - new Date(value).getTimezoneOffset() * 60000).toISOString().slice(0,16) : ''; 
 return <div><label>{field.label}{media ? <><input type="file" disabled={upload.isPending} accept={field.type === 'video' ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp'} onChange={e => { const file = e.target.files?.[0]; if (file) upload.mutate(file); }} /><span className="q-field-note">{option?.path ? 'Unggahan dipilih ✓' : 'Memakai media bawaan template'} · {field.type === 'video' ? 'MP4/WebM, maks. 10 MB' : 'JPG/PNG/WebP, maks. 5 MB'}</span></> : <input type={['number','color','date','time','datetime-local'].includes(field.type) ? field.type : 'text'} maxLength={2000} value={field.type === 'datetime-local' ? localDate : value} onChange={e => onChange(e.target.value === '' ? null : { value: field.type === 'datetime-local' && !Number.isNaN(Date.parse(e.target.value)) ? new Date(e.target.value).toISOString() : e.target.value })} />}</label>{media && option?.value && (field.type === 'video' ? <video src={option.value} controls preload="none" style={{maxWidth:'100%',height:160}} /> : <img src={option.value} alt={field.label} width={160} height={120} style={{objectFit:'cover',borderRadius:12}} />)}{option && <button type="button" className="q-demo" onClick={() => onChange(null)}>Pulihkan bawaan</button>}{upload.isPending && <p role="status">Mengunggah…</p>}{error && <p role="alert">{error}</p>}</div>;
}

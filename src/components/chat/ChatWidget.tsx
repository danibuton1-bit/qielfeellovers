import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { MessageCircle, X, ImagePlus, Send, Bot, Users, LogOut } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { askAI, checkVoucher, listChat, paymentInfo, sendChat, submitPayment } from '@/lib/premium.functions';
import { accountQuery } from '@/lib/catalog-client';
import { fileToB64, signInGoogle, type ChatOpen } from '@/lib/chat-bus';
import { ORIGINAL_PRICE, PROMO_PRICE, priceFor, rupiah } from '@/lib/pricing';

type Msg = { role: 'user' | 'assistant'; content: string };
const errText = (e: unknown) => e instanceof Error ? e.message : 'Terjadi kesalahan.';
const imageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
type ImageMime = typeof imageTypes[number];
const asImage = (f: File): ImageMime => { const m = imageTypes.find(t => t === f.type); if (!m) throw new Error('Pilih gambar JPG, PNG, WebP, atau GIF.'); if (f.size > 5 * 1024 * 1024) throw new Error('Gambar maksimal 5 MB.'); return m; };

export function ChatWidget() {
 const [open, setOpen] = useState(false); const [tab, setTab] = useState<'global' | 'ai'>('ai');
 const [premium, setPremium] = useState<{ templateId: string; voucher: string } | null>(null);
 const account = useQuery({ ...accountQuery(), enabled: open || !!premium });
 useEffect(() => {
  const on = (e: Event) => { const d = (e as CustomEvent<ChatOpen>).detail; setOpen(true); setTab(d.tab); if (d.premium) setPremium({ templateId: d.templateId ?? '', voucher: d.voucher ?? '' }); };
  window.addEventListener('qielfeel-chat', on); return () => window.removeEventListener('qielfeel-chat', on);
 }, []);
 const qc = useQueryClient();
 const signOut = async () => { await supabase.auth.signOut(); qc.invalidateQueries({ queryKey: ['account'] }); };
 const user = account.data?.user;
 return <>
  {!open && <button className="c-fab" aria-label="Buka chat" onClick={() => setOpen(true)}><MessageCircle size={24} /></button>}
  {open && <section className="c-panel" role="dialog" aria-label="Chat Qielfeel">
   <header className="c-head">
    <div className="c-tabs" role="tablist">
     <button role="tab" aria-selected={tab === 'global'} className={tab === 'global' ? 'on' : ''} onClick={() => setTab('global')}><Users size={14} /> Global</button>
     <button role="tab" aria-selected={tab === 'ai'} className={tab === 'ai' ? 'on' : ''} onClick={() => setTab('ai')}><Bot size={14} /> AI</button>
    </div>
    {user && <button className="c-icon" aria-label="Keluar akun" title={`Keluar (${user.email})`} onClick={signOut}><LogOut size={16} /></button>}
    <button className="c-icon" aria-label="Tutup chat" onClick={() => setOpen(false)}><X size={18} /></button>
   </header>
   {tab === 'global' ? <GlobalChat signedIn={!!user} /> : <AiChat premium={premium} account={account.data} onDone={() => qc.invalidateQueries({ queryKey: ['account'] })} />}
  </section>}
 </>;
}

function GlobalChat({ signedIn }: { signedIn: boolean }) {
 const qc = useQueryClient();
 const list = useQuery({ queryKey: ['global-chat'], queryFn: useServerFn(listChat), staleTime: 10_000 });
 const send = useMutation({ mutationFn: useServerFn(sendChat), onSuccess: () => { setText(''); qc.invalidateQueries({ queryKey: ['global-chat'] }); } });
 const [text, setText] = useState(''); const [err, setErr] = useState('');
 const end = useRef<HTMLDivElement>(null);
 useEffect(() => {
  const ch = supabase.channel(`chat-${Math.random().toString(36).slice(2)}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, () => qc.invalidateQueries({ queryKey: ['global-chat'] })).subscribe();
  return () => { supabase.removeChannel(ch); };
 }, [qc]);
 useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [list.data]);
 const sendImage = async (f: File) => { setErr(''); try { const mime = asImage(f); send.mutate({ data: { content: text.trim(), bytes: await fileToB64(f), mime } }); } catch (e) { setErr(errText(e)); } };
 return <>
  <div className="c-body">
   {list.isPending && <p className="c-note">Memuat obrolan…</p>}
   {list.data?.length === 0 && <p className="c-note">Belum ada obrolan. Jadilah yang pertama menyapa 💗</p>}
   {list.data?.map(m => <div key={m.id} className="c-msg">
    {m.avatar ? <img src={m.avatar} alt="" width={28} height={28} className="c-avatar" referrerPolicy="no-referrer" /> : <span className="c-avatar">{m.name.slice(0, 1)}</span>}
    <div className="c-bubble"><b>{m.name}</b>{m.content && <p>{m.content}</p>}{m.image && <a href={m.image} target="_blank" rel="noreferrer"><img src={m.image} alt="Gambar kiriman" className="c-image" loading="lazy" /></a>}<small>{new Date(m.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</small></div>
   </div>)}
   <div ref={end} />
  </div>
  {signedIn ? <form className="c-compose" onSubmit={e => { e.preventDefault(); if (text.trim()) send.mutate({ data: { content: text.trim() } }); }}>
   <label className="c-icon" aria-label="Kirim gambar"><ImagePlus size={18} /><input type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) sendImage(f); e.target.value = ''; }} /></label>
   <input aria-label="Tulis pesan" maxLength={1000} value={text} onChange={e => setText(e.target.value)} placeholder="Tulis pesan…" />
   <button className="c-send" aria-label="Kirim" disabled={send.isPending}><Send size={16} /></button>
  </form> : <div className="c-locked"><p>Masuk dengan Google untuk ikut mengobrol.</p><button className="q-primary" onClick={() => signInGoogle()}>Masuk dengan Google</button></div>}
  {(err || send.error) && <p className="c-err" role="alert">{err || errText(send.error)}</p>}
 </>;
}

type Account = { user: { name: string; email: string; avatar: string } | null; premium: boolean; pending: boolean } | undefined;
function AiChat({ premium, account, onDone }: { premium: { templateId: string; voucher: string } | null; account: Account; onDone: () => void }) {
 const intro = premium ? `Hai! Kamu ingin membuka akses template Premium ya? Harganya promo ${rupiah(PROMO_PRICE)} (dari ${rupiah(ORIGINAL_PRICE)}). Punya kode voucher diskon? Masukkan di kartu pembayaran di bawah 💗` : 'Hai! Aku asisten Qielfeel lovers. Tanyakan apa saja tentang cara membuat pesan, template Premium, atau minta ide kata-kata romantis 💗';
 const [msgs, setMsgs] = useState<Msg[]>([{ role: 'assistant', content: intro }]);
 useEffect(() => { setMsgs([{ role: 'assistant', content: intro }]); }, [intro]);
 const [text, setText] = useState(''); const [percent, setPercent] = useState(0);
 const ask = useMutation({ mutationFn: useServerFn(askAI), onSuccess: (r: { reply: string }) => setMsgs(m => [...m, { role: 'assistant', content: r.reply }]) });
 const end = useRef<HTMLDivElement>(null);
 useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs, ask.isPending]);
 const send = (content: string) => { const next = [...msgs, { role: 'user' as const, content }]; setMsgs(next); setText(''); ask.mutate({ data: { messages: next.slice(-20), premium: !!premium, voucher: percent } }); };
 return <>
  <div className="c-body">
   {msgs.map((m, i) => <div key={i} className={'c-ai ' + m.role}><p>{m.content}</p></div>)}
   {ask.isPending && <div className="c-ai assistant"><p>Mengetik…</p></div>}
   {premium && <PaymentCard premium={premium} account={account} onVoucher={setPercent} onSent={amount => { setMsgs(m => [...m, { role: 'assistant', content: `Terima kasih! Bukti pembayaran ${rupiah(amount)} sudah kami terima. Mohon menunggu konfirmasi dari admin ya 💗 Setelah dikonfirmasi, tombol Buat untuk template Premium langsung terbuka.` }]); onDone(); }} />}
   <div ref={end} />
  </div>
  <form className="c-compose" onSubmit={e => { e.preventDefault(); if (text.trim() && !ask.isPending) send(text.trim()); }}>
   <input aria-label="Tanya asisten AI" maxLength={2000} value={text} onChange={e => setText(e.target.value)} placeholder="Tanya tentang website…" />
   <button className="c-send" aria-label="Kirim" disabled={ask.isPending}><Send size={16} /></button>
  </form>
 </>;
}

function PaymentCard({ premium, account, onVoucher, onSent }: { premium: { templateId: string; voucher: string }; account: Account; onVoucher: (p: number) => void; onSent: (amount: number) => void }) {
 const info = useQuery({ queryKey: ['payment-info'], queryFn: useServerFn(paymentInfo) });
 const [code, setCode] = useState(premium.voucher); const [applied, setApplied] = useState(''); const [method, setMethod] = useState('');
 const [amount, setAmount] = useState(PROMO_PRICE); const [err, setErr] = useState('');
 const check = useMutation({ mutationFn: useServerFn(checkVoucher), onSuccess: (r: { percent: number; amount: number }) => { setAmount(r.amount); setApplied(code.trim().toUpperCase()); onVoucher(r.percent); setErr(''); }, onError: e => setErr(errText(e)) });
 const pay = useMutation({ mutationFn: useServerFn(submitPayment), onSuccess: (r: { amount: number }) => onSent(r.amount), onError: e => setErr(errText(e)) });
 useEffect(() => { if (premium.voucher) check.mutate({ data: { code: premium.voucher } }); }, [premium.voucher]); // eslint-disable-line react-hooks/exhaustive-deps
 if (account?.premium) return <div className="c-pay"><b>💎 Akunmu sudah Premium</b><p>Silakan tutup chat dan tekan Buat pada template Premium.</p></div>;
 if (account?.pending && !pay.isSuccess) return <div className="c-pay"><b>⏳ Menunggu konfirmasi admin</b><p>Bukti pembayaranmu sedang diperiksa.</p></div>;
 if (pay.isSuccess) return null;
 const methods = info.data?.methods ?? [];
 return <div className="c-pay">
  <b>💎 Pembayaran Premium</b>
  <p className="c-price"><s>{rupiah(ORIGINAL_PRICE)}</s> <strong>{rupiah(amount)}</strong>{applied && <span> · voucher {applied}</span>}</p>
  <div className="c-row"><input aria-label="Kode voucher" placeholder="Kode voucher (opsional)" value={code} onChange={e => setCode(e.target.value.toUpperCase())} /><button type="button" className="q-demo" disabled={!code.trim() || check.isPending} onClick={() => check.mutate({ data: { code } })}>Gunakan</button></div>
  {!account?.user ? <><p>Masuk dengan Google dulu untuk berlangganan.</p><button type="button" className="q-primary" onClick={() => signInGoogle()}>Masuk dengan Google</button></> : <>
   <p>Transfer tepat <b>{rupiah(amount)}</b> ke salah satu:</p>
   {methods.length === 0 && <p className="c-note">Metode pembayaran belum diatur admin.</p>}
   {methods.map(m => <label key={m.name + m.number} className="c-method"><input type="radio" name="method" checked={method === m.name} onChange={() => setMethod(m.name)} /> <span><b>{m.name}</b> {m.number}<br /><small>a.n. {m.holder}</small></span></label>)}
   {info.data?.note && <p className="c-note">{info.data.note}</p>}
   <label className="q-primary c-upload">{pay.isPending ? 'Mengirim…' : '📷 Unggah bukti transfer'}<input type="file" accept="image/*" hidden disabled={pay.isPending || !methods.length} onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { if (!method) throw new Error('Pilih metode pembayaran dulu.'); const mime = asImage(f); pay.mutate({ data: { template_id: premium.templateId, voucher_code: applied, method, bytes: await fileToB64(f), mime } }); } catch (x) { setErr(errText(x)); } }} /></label>
  </>}
  {err && <p className="c-err" role="alert">{err}</p>}
  <small className="c-note">Total sudah termasuk diskon: {rupiah(priceFor(0))} tanpa voucher.</small>
 </div>;
}

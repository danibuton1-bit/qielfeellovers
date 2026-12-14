import {useState} from 'react';
import {useServerFn} from '@tanstack/react-start';
import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query';
import {animationStyles,type AnimationSettings} from '../../lib/ai-studio';
import {getHomeAnimation,saveHomeAnimation} from '../../lib/ai-studio.functions';
import logo from '../../assets/qielfeel/qielfeel-official-logo.jpg.asset.json';
export function HomeAnimationSettings(){
 const qc=useQueryClient();const query=useQuery({queryKey:['home-animation'],queryFn:useServerFn(getHomeAnimation)});
 const [choice,setChoice]=useState<AnimationSettings|null>(null);const settings=choice??query.data??{style:'pulse',enabled:true};
 const save=useMutation({mutationFn:useServerFn(saveHomeAnimation),onSuccess:()=>qc.invalidateQueries({queryKey:['home-animation']})});
 return <section className="a-card"><h2>Animasi beranda</h2><p className="a-note">Pilih gerakan untuk logo resmi, nama di sampingnya, sambutan, dan hati. Logo tidak diganti.</p><label className="a-check"><input type="checkbox" checked={settings.enabled} onChange={e=>setChoice({...settings,enabled:e.target.checked})}/> Aktifkan animasi</label><div className="a-animation-choices">{animationStyles.map(style=><button key={style.id} className={'a-animation-choice '+(settings.style===style.id?'on':'')} aria-pressed={settings.style===style.id} onClick={()=>setChoice({...settings,style:style.id})}><b>{style.label}</b><span>{style.description}</span></button>)}</div><div className="a-animation-demo" data-home-animation={settings.enabled?settings.style:'none'}><div className="q-brand"><img src={logo.url} alt="Logo resmi Qielfeel" width={64} height={64}/><span>Qielfeel<span className="q-brand-sub">LOVERS</span></span></div><h3>Selamat datang di <span className="q-animated-title">Qielfeel lovers</span> <span className="q-heading-heart">♥</span></h3></div><button className="a-btn" disabled={query.isPending||save.isPending} onClick={()=>save.mutate({data:settings})}>{save.isPending?'Menyimpan…':'Simpan animasi beranda'}</button>{save.isSuccess&&<p role="status">Animasi tersimpan ✓</p>}{(query.error||save.error)&&<p role="alert" className="a-err">{query.error?.message||save.error?.message}</p>}<p className="a-note">Gerakan otomatis dimatikan bagi pengunjung yang memilih pengurangan gerakan di perangkatnya.</p></section>;
}

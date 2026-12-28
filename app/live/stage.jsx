'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {History,Maximize,Settings2,ArrowLeft,Share2,Check,Ticket,X,Play,Square} from 'lucide-react';
import confetti from 'canvas-confetti';
import {entries,readPeople,defaults,transition,available} from './draw';
import './draw.css';


function Reels({target,open}){
 const [tick,setTick]=useState(0);
 useEffect(()=>{
  if(!open)return;
  const timer=setInterval(()=>setTick(t=>t+1),85);
  return ()=>clearInterval(timer);
 },[open]);
 return <div className="reels" style={{'--count':[...target].length}} aria-label={open?'Đang quay':target}>
  {[...target].map((c,i)=>{
   const chars=/\d/.test(c)?'0123456789':'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
   return <b aria-hidden="true" key={i} className={i<open?'running':''}>{i<open?chars[(tick*3+i*7)%chars.length]:c}</b>
  })}
 </div>
}
function useMedia(file){
 const [url,setUrl]=useState('');
 useEffect(()=>{
  const src=file?URL.createObjectURL(file):'';
  setUrl(src);
  return ()=>URL.revokeObjectURL(src);
 },[file]);
 return url;
}
const storageKey='lucky-live-v1:standalone';
export default function Live({host,token,back,watch,title}){
 const [data,setData]=useState(()=>({
  session:1,wins:[],open:0,config:{...defaults,title:host?.title||defaults.title},
  ...host?.lottery_state,active:host?host.active:!watch,revision:host?.revision
 }));
 const {config,session,wins,pending,result,active}=data;
 const [draft,setDraft]=useState(config),[ready,setReady]=useState(false),[error,setError]=useState('');
 const [loading,setLoading]=useState(false),[image,setImage]=useState(null),[song,setSong]=useState(null);
 const [feed,setFeed]=useState(null),[ticket,setTicket]=useState(''),[copied,setCopied]=useState(false);
 const settings=useRef(),history=useRef(),share=useRef(),audio=useRef(),version=useRef(null);
 const bg=useMedia(image),music=useMedia(song);
 const api='/api/lottery?campaign='+encodeURIComponent(watch||host?.slug||'');
 useEffect(()=>{
  if(watch){
   let stopped=false,timer,last;
   async function sync(){
    try{
     const r=await fetch(api,{cache:'no-store',signal:AbortSignal.timeout(7000)});
     if(!r.ok)throw Error();
     const next=await r.json();
     if(stopped)return;
     if(last&&next.result&&next.history.length>last.history?.length)celebrate();
     last=next;setFeed(next);setError('');
    }catch{if(!stopped)setError('Đang kết nối lại…')}
    if(!stopped)timer=setTimeout(sync,document.hidden?5000:1200);
   }
   sync();return ()=>{stopped=true;clearTimeout(timer)}
  }
  if(!host){
   try{
    version.current=localStorage.getItem(storageKey);
    const raw=version.current||localStorage.getItem('lucky-live-v1');
    if(raw){
     const saved=JSON.parse(raw);
     const config={...defaults,...saved.config};
     entries(config);
     setData({...saved,config,open:saved.open||0,active:true});
    }
   }catch{setError('Không đọc được dữ liệu cũ. Kiểm tra bộ nhớ trình duyệt.');return}
  }else if(!host.lottery_state)settings.current.showModal();
  setReady(true);
 },[watch,api]);
 const pool=useMemo(()=>available(data),[data]);
 const count=watch?feed?.count:pool.length;
 const open=watch?feed?.open||0:data.open;
 const winner=watch?feed?.result?{code:feed.result}:null:pending||result;
 const target=watch?feed?.result||'0'.repeat(open||feed?.width||3)+(feed?.suffix||''):winner?.code||entries(config)[0].code.replace(/./gu,'0');
 const locked=!!pending||loading;
 function celebrate(){confetti({particleCount:115,spread:90,colors:['#ffbc36','#fff4ca','#ff6154'],disableForReducedMotion:true})}

 async function act(action){
  if(loading)return;
  setLoading(true);setError('');
  try{
   let next;
   if(host){
    const r=await fetch(api,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
     body:JSON.stringify({action,revision:data.revision,config:action==='save'?draft:undefined})});
    next=await r.json();
    if(!r.ok)throw Error(next.error);
   }else{
    if(localStorage.getItem(storageKey)!==version.current)throw Error('Phiên đã thay đổi. Tải lại trang.');
    next=transition(data,action,draft);
    const raw=JSON.stringify(next);
    localStorage.setItem(storageKey,raw);version.current=raw;
   }
   setData(next);
   if(action==='save'||action==='reset')settings.current.close();
   if(action==='publish')share.current.showModal();
   if(action==='confirm')celebrate();
  }catch(e){setError(e.message||'Không lưu được phiên quay.')}
  finally{setLoading(false)}
 }
 async function upload(file){
  if(!file)return;
  setLoading(true);setError('');
  try{
   const people=await readPeople(file);
   setDraft(d=>({...d,people}));
  }catch(e){setError(e.message);setDraft(d=>({...d,people:[]}))}
  finally{setLoading(false)}
 }
 function apply(e){e.preventDefault();act('save')}
 const field=(name,label)=><label>{label}<input maxLength={120} value={draft[name]} onChange={e=>setDraft({...draft,[name]:e.target.value})}/></label>;
 const url=host&&ready?location.origin+'/c/'+host.slug:'';
 const mine=feed?.history?.find(w=>w.code===ticket);
 const prize=watch?feed?.prize:config.prize;
 const heading=watch?feed?.title||title:config.title;
 return <main className={'lotto'+(bg?' custom':'')} style={bg?{backgroundImage:'linear-gradient(#48051966,#48051988),url('+bg+')'}:{}}>
  <header>
   {host?<button aria-label="Chiến dịch" onClick={back}><ArrowLeft/></button>:<a href="/"><Ticket/>LuckyDraw</a>}
   <nav>
    {host&&<button aria-label="Chia sẻ" onClick={()=>{setCopied(false);share.current.showModal()}}><Share2/></button>}
    {!watch&&<button aria-label="Thiết lập" disabled={!ready||locked} onClick={()=>{setDraft(config);setError('');settings.current.showModal()}}><Settings2/><span>Thiết lập</span></button>}
    <button aria-label="Lịch sử" onClick={()=>history.current.showModal()}><History/><span>Lịch sử</span></button>
    <button aria-label="Toàn màn hình" onClick={()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()}><Maximize/></button>
   </nav>
  </header>
  <section>
   <h1>{heading}</h1>
   <h2>{prize||(feed?'Chưa mở phiên':'Đang kết nối…')}</h2>
   <Reels target={target} open={open}/>
   <div className="announcement" role="status">
    {open?(watch?'Đang quay…':config.manual?'Còn '+open+' ô · Dừng từ phải sang trái':'Đang quay…'):winner?<><strong>{winner.name||'Mã '+winner.code}</strong>{winner.name&&<p>{winner.unit} · {winner.dept}</p>}</>:watch&&!feed?.active?'Chờ ban tổ chức mở phiên':host&&!active?'Bản nháp · Chỉ bạn xem được':null}
   </div>
   {watch?feed?.active&&<div className="follow">
    <input aria-label="Mã của bạn" maxLength={16} placeholder="Nhập mã để theo dõi" value={ticket} onChange={e=>setTicket(e.target.value.trim())}/>
    <p role="status">{mine?'Bạn đã trúng '+mine.prize+'!':ticket?'Mã '+ticket+' chưa có trong kết quả':count?'Kết quả tự cập nhật':'Đã quay hết mã'}</p>
   </div>:pending&&!open?<div className="decision">
    <button disabled={loading} onClick={()=>act('cancel')}>Hủy lượt</button>
    <button className="go" disabled={loading} onClick={()=>act('confirm')}><Check/>Xác nhận</button>
   </div>:<button className="go" disabled={!ready||loading||(active&&!count)} onClick={()=>{
    if(!open&&active&&music)audio.current.play().catch(()=>setError('Không phát được nhạc.'));
    act(!active?'publish':open?'stop':'start')
   }}>{open?<Square fill="currentColor"/>:<Play fill="currentColor"/>}{!active?'Mở phiên quay':open?config.manual?'Dừng 1 ô':'Dừng':!count?'Đã hết mã':winner?'Quay tiếp':'Quay ngay'}</button>}
   {(!watch||feed?.active)&&<div className="session-meta">Phiên {watch?feed.session:session} <i/> {(watch?feed.mode:config.mode)==='person'?'Cá nhân':'Theo mã'} <i/> Còn {count} mã</div>}
   {music&&<audio ref={audio} controls loop src={music}/>}
   {error&&!settings.current?.open&&<p role="alert">{error}</p>}
  </section>
  {!watch&&<>
  <dialog ref={settings} aria-label="Thiết lập" onCancel={e=>{if(loading)e.preventDefault()}} onClose={()=>setError('')}>
   <button className="dismiss" aria-label="Đóng" disabled={loading} onClick={()=>settings.current.close()}><X/></button>
   <h3>Thiết lập phiên {session}</h3>
   <form onSubmit={apply}>
    {field('title','Chương trình')}{field('prize','Tên giải')}
    <label>Hình thức quay<select disabled={loading} value={draft.mode} onChange={e=>{setError('');setDraft({...draft,mode:e.target.value})}}>
     <option value="range">Dãy số có thể kèm tiền tố</option><option value="list">Danh sách chữ và số</option><option value="person">Theo cá nhân</option>
    </select></label>
    {draft.mode==='range'?<div className="bounds">{field('prefix','Tiền tố')}{field('start','Từ')}{field('end','Đến')}</div>:draft.mode==='list'?<label>Mã cách nhau bằng dấu phẩy hoặc xuống dòng<textarea rows={4} value={draft.list} onChange={e=>setDraft({...draft,list:e.target.value})}/></label>:<>
     <label>Danh sách Excel (.xlsx) hoặc CSV<input type="file" disabled={loading} accept=".xlsx,.csv" onChange={e=>upload(e.target.files[0])}/></label>
     <p>Họ và tên, Đơn vị, Phòng ban, Mã dự thưởng. Dùng định dạng văn bản để giữ số 0 đầu mã.</p>
     <b>{loading?'Đang đọc…':draft.people.length+' cá nhân'}</b></>}
    <label>Cách dừng<select value={draft.manual?'manual':'all'} onChange={e=>setDraft({...draft,manual:e.target.value==='manual'})}><option value="all">Một lần cho toàn bộ mã</option><option value="manual">Từng ô từ phải sang trái</option></select></label>
    {error&&<p role="alert">{error}</p>}
    <button disabled={loading}>Áp dụng</button>
   </form>
   <details><summary>Hình nền và nhạc nền</summary>
    <label>Hình nền<input type="file" accept="image/*" onChange={e=>setImage(e.target.files[0])}/></label>
    <label>Nhạc nền<input type="file" accept="audio/*" onChange={e=>setSong(e.target.files[0])}/></label>
    <button onClick={()=>{setImage(null);setSong(null);settings.current.querySelectorAll('details input').forEach(i=>i.value='')}}>Dùng nền mặc định, tắt nhạc</button>
   </details>
   <button disabled={loading} onClick={()=>{if(confirm('Giữ lịch sử và cho phép quay lại tất cả mã?'))act('reset')}}>Bắt đầu phiên mới</button>
   {host&&active&&<button disabled={loading} onClick={async()=>{await act('pause');settings.current.close()}}>Tạm dừng công bố</button>}
  </dialog>
  <dialog ref={share} aria-label="Chia sẻ chiến dịch">
   <button className="dismiss" aria-label="Đóng" onClick={()=>share.current.close()}><X/></button>
   <h3>Chia sẻ phiên quay</h3>
   <p>{active?'Người tham gia nhập mã để theo dõi kết quả.':'Mở phiên quay để người tham gia xem kết quả.'}</p>
   <input readOnly aria-label="Liên kết" onFocus={e=>e.target.select()} value={url}/>
   <button onClick={async()=>{try{await navigator.clipboard.writeText(url);setCopied(true)}catch{share.current.querySelector('input').select()}}}>{copied?'Đã sao chép':'Sao chép đường dẫn'}</button>
   <a href={url} target="_blank" rel="noreferrer">Xem trang người chơi</a>
  </dialog>
  </>}
  <dialog ref={history} aria-label="Lịch sử quay">
   <button className="dismiss" aria-label="Đóng" onClick={()=>history.current.close()}><X/></button>
   <h3>Lịch sử quay</h3>
   {!(watch?feed?.history:wins)?.length&&<p>Chưa có kết quả xác nhận.</p>}
   {(watch?feed?.history||[]:wins).map((x,i)=><article key={i}><small>Phiên {x.session||feed?.session} · {x.prize} {x.at}</small><h4>{x.code} {x.name}</h4>{[x.unit,x.dept].filter(Boolean).join(' · ')}</article>)}
  </dialog>
 </main>
}

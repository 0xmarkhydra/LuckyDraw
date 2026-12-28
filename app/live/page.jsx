'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {History,Maximize,Settings2,Trophy,X,Play,Square} from 'lucide-react';
import confetti from 'canvas-confetti';
import {entries,pick,readPeople} from './draw';
import './draw.css';

const initial={mode:'range',start:'001',end:'099',prefix:'',list:'A B C',people:[],title:'LUCKY DRAW',prize:'Giải nhất'};
const key='lucky-live-v1';
function Reels({target,open}){
 const [tick,setTick]=useState(0);
 useEffect(()=>{
  if(!open)return;
  const timer=setInterval(()=>setTick(t=>t+1),85);
  return ()=>clearInterval(timer);
 },[open]);
 return <div className="reels" style={{'--count':target.length}} aria-label={open?'Đang quay':target}>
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
export default function Live(){
 const [data,setData]=useState({config:initial,session:1,wins:[]});
 const {config,session,wins}=data;
 const [draft,setDraft]=useState(initial),[ready,setReady]=useState(false),[error,setError]=useState('');
 const [winner,setWinner]=useState(null),[open,setOpen]=useState(0),[pending,setPending]=useState(null),[loading,setLoading]=useState(false);
 const [image,setImage]=useState(null),[song,setSong]=useState(null);
 const bg=useMedia(image),music=useMedia(song);
 const settings=useRef(),history=useRef(),audio=useRef(),version=useRef(null);
 useEffect(()=>{
  try{
   version.current=localStorage.getItem(key);
   if(version.current)setData(JSON.parse(version.current));
   setReady(true);
  }catch{setError('Không đọc được phiên đã lưu. Kiểm tra bộ nhớ trình duyệt.')}
 },[]);
 const rows=useMemo(()=>entries(config),[config]);
 const pool=useMemo(()=>{
  const used=new Set(wins.filter(x=>x.session===session).map(x=>x.code));
  return rows.filter(x=>!used.has(x.code));
 },[rows,wins,session]);
 function save(next){
  try{
   if(localStorage.getItem(key)!==version.current)throw Error('Phiên đã thay đổi ở tab khác. Tải lại trang.');
   const json=JSON.stringify(next);
   localStorage.setItem(key,json);
   version.current=json;
   setData(next);setError('');return true;
  }catch(e){setError(e.name==='Error'?e.message:'Không lưu được phiên. Kiểm tra dung lượng trình duyệt.');return false}
 }
 function draw(){
  if(!open){
   const next=pick(pool);
   setWinner(next);setOpen(next.code.length);
   if(music&&audio.current.paused)audio.current.play().catch(()=>setError('Không phát được nhạc. Chọn tệp khác.'));
  }else if(open>1)setOpen(open-1);
  else{
   const win={...winner,session,at:new Date().toLocaleString('vi-VN'),prize:config.prize,title:config.title};
   setPending(win);setOpen(0);
  }
 }
 function confirmWinner(){if(!pending)return;if(save({...data,wins:[pending,...wins]})){setWinner(pending);setPending(null);confetti({particleCount:150,spread:100,disableForReducedMotion:true})}}
 function cancelWinner(){setPending(null);setWinner(null)}
 async function upload(file){
  if(!file)return;
  setLoading(true);setError('');
  try{
   const people=await readPeople(file);
   setDraft(d=>({...d,people}));
  }catch(e){setError(e.message);setDraft(d=>({...d,people:[]}))}
  finally{setLoading(false)}
 }
 function apply(e){
  e.preventDefault();
  try{
   if(!entries(draft).length)throw Error('Chọn tệp danh sách cá nhân.');
   if(!draft.title.trim()||!draft.prize.trim())throw Error('Điền tên chương trình và giải.');
   if(save({...data,config:draft})){setWinner(null);settings.current.close()}
  }catch(e){setError(e.message)}
 }
 const target=winner?.code||rows[0].code.replace(/\d/g,'0');
 const field=(name,label)=><label>{label}<input maxLength={60} value={draft[name]} onChange={e=>setDraft({...draft,[name]:e.target.value})}/></label>;
 return <main className="lotto" style={bg?{backgroundImage:'linear-gradient(#170a18cc,#170a18cc),url('+bg+')'}:{}}>
  <header><div className="live-brand"><div><b>LUCKY DRAW</b><small>AMAZING INC.</small></div></div><div className="live-tools"><button disabled={!ready||!!open||!!pending} onClick={()=>{setDraft(config);setError('');settings.current.showModal()}}><Settings2/>Thiết lập</button>
  <button onClick={()=>history.current.showModal()}><History/>Lịch sử</button>
  <button aria-label="Toàn màn hình" onClick={()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()}><Maximize/></button></div></header>
  <section>
   <div className="stage-kicker"><span/> OFFICIAL DRAWING SESSION <span/></div><h1>LUCKY DRAW</h1><div className="inc-name">AMAZING INC.</div>
   <div className="session-meta">Phiên {session} · {config.mode==='person'?'Theo cá nhân':'Theo mã'} · Còn {pool.length} mã</div>
   <Trophy className="cup"/>
   <h2>{config.prize}</h2>
   <Reels target={target} open={open}/>
   <div className="announcement" role="status">{open?'Bấm Dừng để chốt từng ô từ phải sang trái':winner?<><strong>{winner.name||'Chúc mừng mã '+winner.code}</strong>{winner.name&&<p>{winner.unit} · {winner.dept}</p>}</>:null}</div>
   {pending?<div className="decision"><button className="confirm" onClick={confirmWinner}><Play fill="currentColor"/> CONFIRM</button><button className="cancel" onClick={cancelWinner}>CANCEL</button></div>:<button className="go" disabled={!ready||!pool.length} onClick={draw}>{open?<Square fill="currentColor"/>:<Play fill="currentColor"/>}{open?'Dừng':!pool.length?'Đã quay hết':winner?'Quay tiếp':'Quay'}</button>}
   {music&&<audio ref={audio} controls loop src={music}/>}
   {error&&!settings.current?.open&&<p role="alert">{error}</p>}
  </section>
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
    {error&&<p role="alert">{error}</p>}
    <button disabled={loading}>Áp dụng</button>
   </form>
   <details><summary>Hình nền và nhạc nền</summary>
    <label>Hình nền<input type="file" accept="image/*" onChange={e=>setImage(e.target.files[0])}/></label>
    <label>Nhạc nền<input type="file" accept="audio/*" onChange={e=>setSong(e.target.files[0])}/></label>
    <button onClick={()=>{setImage(null);setSong(null);settings.current.querySelectorAll('details input').forEach(i=>i.value='')}}>Dùng nền mặc định, tắt nhạc</button>
   </details>
   <button disabled={loading} className="secondary" onClick={()=>{
    if(confirm('Giữ lịch sử, cho phép quay lại mọi mã trong phiên mới?')&&save({...data,session:session+1})){setWinner(null);settings.current.close()}
   }}>Bắt đầu phiên mới</button>
  </dialog>
  <dialog ref={history} aria-label="Lịch sử">
   <button className="dismiss" aria-label="Đóng" onClick={()=>history.current.close()}><X/></button>
   <h3>Lịch sử quay</h3><p>Lưu trên trình duyệt này.</p>
   {!wins.length&&<p>Chưa có kết quả.</p>}
   {wins.map((row,i)=><article key={i}><small>Phiên {row.session} · {row.title} · {row.at}</small><h4>{row.prize} · {row.code}</h4>{[row.name,row.unit,row.dept].filter(Boolean).join(' · ')}</article>)}
  </dialog>
 </main>
}

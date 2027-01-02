'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Volume2,VolumeX,History,Maximize,Settings2,ArrowLeft,Share2,Check,Ticket,X,Play,Square,HelpCircle,Palette,Image as ImageIcon} from 'lucide-react';
import confetti from 'canvas-confetti';
import {entries,readPeople,defaults,transition,available,prizeTiers,samplePrizes} from './draw';
import './draw.css';


import Reels from './reels';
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
 const [draft,setDraft]=useState(()=>config.mode==='list'?config:{...config,list:''}),[ready,setReady]=useState(false),[error,setError]=useState('');
 const [step,setStep]=useState(host?.lottery_state?3:1);
 const setup=host&&!active;
 const [loading,setLoading]=useState(false),[image,setImage]=useState(null),[song,setSong]=useState(null);
 const [feed,setFeed]=useState(null),[copied,setCopied]=useState(false);
 const settings=useRef(),history=useRef(),share=useRef(),help=useRef(),audio=useRef(),version=useRef(null);
 const sound=useRef(null),victory=useRef(null);
 const [hush,setHush]=useState(false);
 const [brake,setBrake]=useState(0);
 const [muted,setMuted]=useState(false);
 useEffect(()=>()=>{sound.current?.close()},[]);
 function beat(chime=false,delay=0){
  const ctx=sound.current;
  if(ctx?.state!=='running')return;
  const t=ctx.currentTime+delay,osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.frequency.setValueAtTime(chime?1046:220,t);
  if(!chime)osc.frequency.exponentialRampToValueAtTime(70,t+.09);
  gain.gain.setValueAtTime(chime ? .09 : .24,t);
  gain.gain.exponentialRampToValueAtTime(.0001,t+(chime ? .55 : .16));
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);osc.stop(t+.6);
 }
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
  }
  setReady(true);
 },[watch,api]);
 const pool=useMemo(()=>available(data),[data]);
 const count=watch?feed?.count:pool.length;
 const open=watch?feed?.open||0:data.open;
 const winner=watch?feed?.result?{code:feed.result}:null:pending||result;
 const target=watch?feed?.result||(feed?.waiting?'?'.repeat(feed.width-[...feed.suffix].length):'0'.repeat(open||feed?.width||3))+(feed?.suffix||''):winner?.code||entries(config)[0].code.replace(/./gu,'0');
 const locked=!!pending||loading;
 function celebrate(){
  if(victory.current&&!victory.current.muted)victory.current.play().catch(()=>{});
  for(const x of [.2,.8]){
   confetti({origin:{x,y:.43},particleCount:85,spread:360,startVelocity:36,
    colors:['#ffbc36','#fff4ca','#ffda64'],disableForReducedMotion:true});
  }
 }

 async function act(action,prize){
  if(loading)return;
  setLoading(true);setError('');
  try{
   if(action==='stop'&&config.manual&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const final=open===1;
    const duration=final?5700:open===2?4000:3000;
    const steps=final?20:open===2?16:13;
    const start=performance.now();
    for(let i=1;i<=steps;i++){
     if(!settings.current)return;
     const end=125*i+(duration-125*steps)*(i/steps)**3;
     const ms=start+end-performance.now();
     if(ms<=0)continue;
     setBrake(i);
     beat();
     const interval=final ? .075 : open===2 ? .105 : .15;
     for(let t=interval;t<ms/1000-.16;t+=interval)beat(false,t);
     await new Promise(resolve=>setTimeout(resolve,ms));
    }
    if(!settings.current)return;
    if(final){
     setHush(true);
     const track=audio.current,wasMuted=track?.muted;
     if(track)track.muted=true;
     await new Promise(resolve=>setTimeout(resolve,800));
     if(track)track.muted=wasMuted;
     setHush(false);
     if(!settings.current)return;
    }
   }
   let next;
   if(host){
    const r=await fetch(api,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
     body:JSON.stringify({action,prize,revision:data.revision,config:action==='save'?draft:undefined})});
    next=await r.json();
    if(!r.ok)throw Error(next.error);
   }else{
    if(localStorage.getItem(storageKey)!==version.current)throw Error('Phiên đã thay đổi. Tải lại trang.');
    next=transition(data,action,action==='select'?prize:draft);
    const raw=JSON.stringify(next);
    localStorage.setItem(storageKey,raw);version.current=raw;
   }
   setData(next);
   if(action==='stop')beat(true);
   if(action==='save'||action==='pause')setStep(3);
   if(settings.current?.open)settings.current.close();
   if(action==='publish'){setCopied(false);share.current.showModal()}
   if(action==='confirm')celebrate();
  }catch(e){setError(e.message||'Không lưu được phiên quay.')}
  finally{setBrake(0);setLoading(false)}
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
 const preview=useMemo(()=>{
  if(watch||step!==1)return {};
  try{
   if(draft.mode==='list'&&!draft.list.trim())return {issue:'Nhập ít nhất một mã.'};
   const rows=available({...data,config:draft});
   if(!rows.length)return {issue:draft.mode==='person'&&!draft.people.length?'Chọn tệp để tải danh sách.':'Không còn mã chưa trúng trong phiên này.'};
   return {rows};
  }catch(e){return {issue:e.message}}
 },[draft,data,step,watch]);
 function edit(){
  setDraft({...config,list:config.mode==='list'?config.list:''});setError('');setStep(1);
  if(!setup)settings.current.showModal();
 }
 const field=(name,label)=><label>{label}<input maxLength={120} value={draft[name]} onChange={e=>setDraft({...draft,[name]:e.target.value})}/></label>;
 const url=host&&ready?location.origin+'/c/'+host.slug:'';
 const tiers=prizeTiers(data);
 const done=tiers.length>0&&tiers.every(p=>!p.left);
 const prize=watch?feed?.prize:result?.prize||config.prize;
 const awards=draft.prizes||[{name:draft.prize,count:1+wins.filter(w=>w.session===session&&w.prize===draft.prize).length}];
 function changeAwards(prizes){setDraft({...draft,prizes});setError('')}
 function changeRow(i,patch){changeAwards(awards.map((p,j)=>i===j?{...p,...patch}:p))}

 const heading=watch?feed?.title||title:config.title;
 const form=!watch&&<form className="draw-form" onSubmit={e=>{
  e.preventDefault();
  if(loading||!ready)return;
  setError('');
  if(step===1){if(preview.rows){changeAwards(awards);setStep(2)}}
  else act(step===2?'save':'publish')
 }}>
  <ol>{(setup?['Danh sách','Giải thưởng','Mở phiên']:['Danh sách','Giải thưởng']).map((label,i)=>
   <li key={label} aria-current={step===i+1?'step':undefined}>{i+1}. {label}</li>)}</ol>
  {step===1?<>
   <h3>Danh sách mã quay thưởng</h3>
   <p className="step-note">Chọn tạo nhanh theo khoảng số hoặc dán danh sách mã có sẵn. Mã số và chữ đều dùng được.</p>
   <div className="sources">{[['range','Tạo tự động','Mặc định 001 đến 099, có thể thêm chữ đầu'],['list','Dán danh sách mã','Mỗi dòng một mã số hoặc chữ, ví dụ VIP01'],['person','Tải danh sách người','Excel/CSV gồm họ tên, đơn vị và mã']].map(([mode,label,hint])=>
    <button key={mode} type="button" disabled={loading} aria-pressed={draft.mode===mode} onClick={()=>{setError('');setDraft({...draft,mode})}}>
     <span>{label}<small>{hint}</small></span>{draft.mode===mode&&<Check size={18}/>}
    </button>)}</div>
    {draft.mode==='range'?<div className="bounds">{field('start','Từ số')}{field('end','Đến số')}{field('prefix','Chữ đầu (nếu có)')}</div>:draft.mode==='list'?
    <label>Dán mã, mỗi mã một dòng hoặc cách nhau bằng dấu phẩy<textarea rows={5} placeholder={'001\n002\nVIP01\nVIP02'} value={draft.list} onChange={e=>setDraft({...draft,list:e.target.value})}/></label>:<>
    <label>Danh sách (.xlsx hoặc .csv)<input type="file" disabled={loading} accept=".xlsx,.csv" onChange={e=>upload(e.target.files[0])}/></label>
    <p><a download="mau.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFFHọ và tên,Đơn vị,Phòng ban,Mã dự thưởng\r\nNguyễn An,Hà Nội,Kế toán,0001')}>Tải mẫu CSV</a> · Đặt cột mã ở dạng văn bản để giữ số 0 đầu.</p></>}
   <p className="sample" role="status">{loading?'Đang đọc…':preview.issue||<><b>{preview.rows.length} mã có thể quay</b> · {preview.rows.slice(0,3).map(r=>r.code).join(', ')}{preview.rows.length>3?'…':''}</>}</p>
  </>:step===2?<>
   {field('title','Tên chương trình')}
   <div className="award-list">
    <h3>Cơ cấu giải thưởng</h3>
    <p>Quay từ trên xuống. Mỗi suất dành cho một mã khác nhau.</p>
    <div className="award-line"><b>Tên giải</b><b>Số suất</b></div>
    {awards.map((p,i)=><div className="award-line" key={i}>
     <input aria-label={'Tên giải '+(i+1)} required maxLength={120} value={p.name} placeholder="Tên giải" onChange={e=>changeRow(i,{name:e.target.value})}/>
     <input aria-label={'Số suất giải '+(i+1)} required type="number" min="1" max="50000" value={p.count||''} onChange={e=>changeRow(i,{count:Number(e.target.value)})}/>
     <button type="button" aria-label={'Xóa giải '+(i+1)} disabled={awards.length===1} onClick={()=>changeAwards(awards.filter((_,j)=>i!==j))}><X size={17}/></button>
    </div>)}
    <div className="award-tools">
     <button type="button" disabled={awards.length>=100} onClick={()=>changeAwards([...awards,{name:'',count:1}])}>+ Thêm giải</button>
     <button type="button" onClick={()=>changeAwards(samplePrizes)}>Dùng mẫu 19 suất</button>
    </div>
    <strong>Tổng: {awards.reduce((sum,p)=>sum+p.count,0)} suất</strong>
   </div>
   <label>Khi bấm Dừng<select value={draft.manual?'manual':'all'} onChange={e=>setDraft({...draft,manual:e.target.value==='manual'})}>
    <option value="manual">Mỗi lần dừng một ô từ phải sang trái</option><option value="all">Dừng tất cả các ô trong một lần</option>
   </select></label>
   <p>Sau khi xác nhận, mã trúng sẽ được loại khỏi các lượt tiếp theo trong phiên.</p>
   <div className="appearance-row"><span><ImageIcon size={17}/> Hình nền Tết</span><span><Palette size={17}/> Màu đỏ vàng</span><span>♫ Nhạc nền</span></div>
   <details><summary>Tùy chỉnh hình nền và nhạc</summary>
    <label>Hình nền<input type="file" accept="image/*" onChange={e=>setImage(e.target.files[0])}/></label>
    <label>Nhạc nền<input type="file" accept="audio/*" onChange={e=>setSong(e.target.files[0])}/></label>
    <button type="button" onClick={e=>{setImage(null);setSong(null);e.currentTarget.closest('details').querySelectorAll('input').forEach(i=>i.value='')}}>Dùng nền mặc định, tắt nhạc</button>
   </details>
  </>:<>
   <h3>Cơ cấu giải thưởng</h3>
   {tiers.length?tiers.map(p=><div className="award-summary" key={p.name}><b>{p.name}</b><span>Còn {p.left}/{p.count} suất</span></div>):config.prize}
   <p className="sample">{count} mã có thể quay · {config.manual?'Dừng từng ô':'Dừng một lần'}</p>
   <p>Phát mã cho từng người trước khi quay. Khi mở phiên, bạn sẽ nhận được link để gửi khán giả. Link chỉ để xem, không dùng để đăng ký.</p>
  </>}
  {error&&<p role="alert">{error}</p>}
  <div className="draw-actions">
   {step>1&&<button type="button" disabled={loading} onClick={()=>{setError('');step===3?edit():setStep(1)}}>{step===3?'Chỉnh sửa':'Quay lại'}</button>}
   <button key={step} disabled={!ready||loading||(step===1&&!preview.rows)}>{step===1?'Tiếp tục: Giải thưởng':step===2?'Lưu thiết lập':'Mở phiên & chia sẻ'}</button>
  </div>
 </form>;
 return <main className={'lotto'+(bg?' custom':'')+(open===1&&(watch||config.manual)?' finale':'')+(hush?' hush':'')+(result||feed?.result?' awarded':'')} style={bg?{backgroundImage:'linear-gradient(#48051966,#48051988),url('+bg+')'}:{}}>
  <header>
   {host?<button aria-label="Chiến dịch" onClick={back}><ArrowLeft/></button>:<a href="/"><Ticket/>LuckyDraw</a>}
   <nav>
    {!watch&&!setup&&<button aria-label={muted?'Bật âm thanh quay':'Tắt âm thanh quay'} onClick={()=>{
     if(!muted){sound.current?.close();sound.current=null}
     setMuted(!muted);
    }}>{muted?<VolumeX/>:<Volume2/>}</button>}
    {host&&active&&<button aria-label="Chia sẻ" onClick={()=>{setCopied(false);share.current.showModal()}}><Share2/><span>Chia sẻ</span></button>}
    {!watch&&!setup&&<button aria-label="Thiết lập" disabled={!ready||locked} onClick={edit}><Settings2/><span>Thiết lập</span></button>}
    <button aria-label="Lịch sử" onClick={()=>history.current.showModal()}><History/><span>Kết quả</span></button>
    <button aria-label="Hướng dẫn" onClick={()=>help.current.showModal()}><HelpCircle/><span>Hướng dẫn</span></button>
    <button aria-label="Toàn màn hình" onClick={()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()}><Maximize/></button>
   </nav>
  </header>
  {setup?<div className="setup-panel">
   <small>Lucky Draw · Phiên {session}</small>
   <h1>{heading}</h1>
   {form}
  </div>:<section>
   <h1>{heading}</h1>
   <h2>{prize||(feed?'Chưa mở phiên':'Đang kết nối…')}</h2>
   <Reels target={target} open={open} brake={brake} spotlight={watch||config.manual}/>
   <div className="announcement" role="status">
    {open?(open===1&&(watch||config.manual)?'Ô cuối cùng…':watch?'Đang quay…':config.manual?'Còn '+open+' ô · Dừng từ phải sang trái':'Đang quay…'):winner?<><strong>{winner.name||'Mã '+winner.code}</strong>{winner.name&&<p>{winner.unit} · {winner.dept}</p>}</>:feed?.waiting?'Chờ ban tổ chức xác nhận':watch&&!feed?.active?'Chờ ban tổ chức mở phiên':null}
   </div>
   {!watch&&tiers.length>0&&!done&&<select className="award-select" aria-label="Chọn giải quay" value={config.prize} disabled={locked} onChange={e=>act('select',e.target.value)}>
    {tiers.map(p=><option key={p.name} value={p.name} disabled={!p.left}>{p.name} · Còn {p.left}/{p.count} suất</option>)}
   </select>}
   {watch?feed?.active?<div className="audience-note">Màn hình chỉ để xem · Ban tổ chức đã phát mã dự thưởng trước khi quay · Kết quả tự cập nhật</div>:null:pending&&!open?<div className="decision">
    <button disabled={loading} onClick={()=>act('cancel')}>Hủy lượt</button>
    <button className="go" disabled={loading} onClick={()=>act('confirm')}><Check/>Xác nhận</button>
   </div>:<button className="go" disabled={!ready||loading||!count||done} onClick={()=>{
    if(!open&&victory.current){victory.current.pause();victory.current.currentTime=0}
    if(!open&&music)audio.current.play().catch(()=>setError('Không phát được nhạc.'));
    if(!muted&&window.AudioContext){
     try{
      sound.current??=new AudioContext();
      sound.current.resume().catch(()=>{});
     }catch{setMuted(true)}
    }
    act(open?'stop':'start')
   }}>{open?<Square fill="currentColor"/>:<Play fill="currentColor"/>}{open?config.manual?loading?'Đang chốt…':'Dừng 1 ô':'Dừng':done?'Đã trao hết giải':!count?'Đã hết mã':winner?'Quay tiếp':'Quay ngay'}</button>}
   {(!watch||feed?.active)&&<div className="session-meta">Phiên {watch?feed.session:session} <i/> {(watch?feed.mode:config.mode)==='person'?'Cá nhân':'Theo mã'} <i/> Còn {count} mã</div>}
   {!watch&&<audio ref={victory} muted={muted} preload="auto" src="/event-victory.mp3"/>}
   {music&&<audio ref={audio} controls loop src={music}/>}
   {error&&!settings.current?.open&&<p role="alert">{error}</p>}
   {!host&&!watch&&<div className="demo">Quay thử trên máy này · <a href="/admin?create=event">Tạo sự kiện để chia sẻ</a></div>}
  </section>}
  {!watch&&<>
  <dialog ref={settings} aria-label="Thiết lập" onCancel={e=>{if(loading)e.preventDefault()}} onClose={()=>setError('')}>
   <button className="dismiss" aria-label="Đóng" disabled={loading} onClick={()=>settings.current.close()}><X/></button>
   <h3>Thiết lập phiên {session}</h3>
   {!setup&&form}
   <details><summary>Quản lý phiên quay</summary>
    <button disabled={loading} onClick={()=>{if(confirm('Giữ lịch sử và cho phép quay lại tất cả mã?'))act('reset')}}>Bắt đầu phiên mới</button>
    {host&&<button disabled={loading} onClick={()=>act('pause')}>Tạm dừng phát cho khán giả</button>}
   </details>
  </dialog>
  <dialog className="share" ref={share} aria-label="Chia sẻ chiến dịch">
   <button className="dismiss" aria-label="Đóng" onClick={()=>share.current.close()}><X/></button>
   <h3>Gửi màn hình cho khán giả</h3>
   <p className="share-help">Gửi link này cho khán giả để xem kết quả trực tiếp. Bạn giữ trang hiện tại để điều khiển lượt quay.</p>
   <input readOnly aria-label="Liên kết" onFocus={e=>e.target.select()} value={url}/>
   <button className="copy" onClick={async()=>{try{await navigator.clipboard.writeText(url);setCopied(true)}catch{share.current.querySelector('input').select()}}}>{copied?'Đã sao chép':'Sao chép đường dẫn'}</button>
   <a href={url} target="_blank" rel="noreferrer">Mở màn hình khán giả</a>
  <button onClick={()=>share.current.close()}>Vào phòng quay</button>
  </dialog>
  </>}
  <dialog ref={history} aria-label="Lịch sử quay">
   <button className="dismiss" aria-label="Đóng" onClick={()=>history.current.close()}><X/></button>
   <h3>Lịch sử quay</h3>
   {!(watch?feed?.history:wins)?.length&&<p>Chưa có kết quả xác nhận.</p>}
   {(watch?feed?.history||[]:wins).map((x,i)=><article key={i}><small>Phiên {x.session||feed?.session} · {x.prize} {x.at}</small><h4>{x.code} {x.name}</h4>{[x.unit,x.dept].filter(Boolean).join(' · ')}</article>)}
  </dialog>
  <dialog ref={help} aria-label="Hướng dẫn quay số">
   <button className="dismiss" aria-label="Đóng" onClick={()=>help.current.close()}><X/></button>
   <h3>Hướng dẫn quay số</h3>
   <ol className="help-list"><li>Thiết lập danh sách mã: tạo tự động hoặc dán mã chữ/số.</li><li>Thêm từng giải và số suất. Bạn có thể đổi giải trước khi quay. Khi đủ suất, hệ thống chuyển sang giải còn trống.</li><li>Bấm <strong>Mở phiên & chia sẻ</strong> để gửi link màn hình cho khán giả.</li><li>Bấm <strong>Quay ngay</strong>, kiểm tra mã rồi xác nhận kết quả.</li></ol>
  </dialog>
 </main>
}

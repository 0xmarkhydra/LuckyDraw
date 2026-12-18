import {useState,useEffect,useRef} from 'react';
import {questNames,realms,missionGain} from '../lib/quest';
import {Play,RotateCw,VolumeX,Volume2,ChevronLeft,Trophy,X,CircleHelp} from 'lucide-react';
import './quest-scene.css';

const fmt=n=>n==null?'—':n.toLocaleString('vi-VN');
export function ScoreCounter({value,from=value}){const [shown,setShown]=useState(from),previous=useRef(from);useEffect(()=>{const start=previous.current;if(start===value)return;if(value<start||window.matchMedia('(prefers-reduced-motion: reduce)').matches){previous.current=value;setShown(value);return}let raf;const begin=performance.now();function tick(now){const p=Math.min(1,(now-begin)/220),n=Math.round(start+(value-start)*(1-Math.pow(1-p,3)));previous.current=n;setShown(n);if(p<1)raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[value]);return <strong aria-label={fmt(value)+' điểm'}>{fmt(shown)}</strong>}
export function useMission(key){
 const [world,setWorld]=useState(0),[count,setCount]=useState(0);
 useEffect(()=>{
  if(!key)return;
  try{
   const saved=JSON.parse(sessionStorage.getItem(key));
   if(saved&&realms[saved.world]&&Number.isInteger(saved.count)){
    setWorld(saved.world);setCount(saved.count);
   }
  }catch{}
 },[key]);
 function update(index,value){
  setWorld(index);setCount(value);
  if(key)try{sessionStorage.setItem(key,JSON.stringify({world:index,count:value}))}catch{}
 }
 return {world,count,choose:index=>update(index,0),reset:()=>update(world,0),
  advance:(board,combo,points)=>update(world,Math.min(realms[world].goal,count+missionGain(world,board,combo,points)))};
}
const items=[6,8,9,11,10];
const effects=['rocket','rocket','rainbow','bomb','snow','hammer'];
const titles=['Tên lửa','Tên lửa','Cầu vồng','Bom kiến thức','Cú tuyết Reka','Búa Archi'];
const poses=['read','mini','happy','arms'];
const sprites=['book-blue','book-red','book-gold','snow'];
const tips=['Đổi sách xanh ↔ hoặc ↕ để xóa hàng hoặc cột.','Đổi sách xanh ↕ để xóa cả cột.','Đổi sách đỏ với một hình để xóa tất cả hình cùng loại.','Đổi sách vàng với ô bên cạnh để xóa vùng 3 × 3.','Đổi với ô bên cạnh để xóa cụm ngẫu nhiên và nhận 30 điểm thưởng.','Búa xuất hiện khi ghép đúng để đánh dấu các ô vừa phá.'];
export function QuestRules(){
 return <><h3>Các miền đất</h3><div className="qs-blank"/><h3>Ghép hình, vật phẩm và quyền lợi</h3><div className="qs-blank"/></>
}
export function QuestTile({value}){
 const item=value>7?value-1:value===7?6:value;
 return <><img className={'qs-item item'+item} draggable="false" alt="" src={'/quest/'+(item<6?'item'+item:sprites[item-6])+'.webp'}/>{(value===6||value===7)&&<em>{value===6?'↔':'↕'}</em>}</>
}

export default function QuestScene({mission,selected,board,best,total,more,status,burst,screen,score,rank,rows,seconds,duration=90,sound,toggle,onStart,onTop,onClose,onHelp,disabled,label,children,note,local=false}){
 const [tip,setTip]=useState(null),[choosing,choose]=useState(false);
 const {world,count}=mission,realm=realms[world];
 const progress=world===3?score:count;
 const done=progress>=realm.goal;
 useEffect(()=>{if(screen==='play')choose(false)},[screen]);
 useEffect(()=>{if(screen==='play')setTip(selected==null?null:board?.[selected])},[selected,screen]);
 const pick=screen==='home'&&choosing;
 useEffect(()=>{setTip(null)},[screen]);
 useEffect(()=>{
  if(tip==null)return;
  const timer=setTimeout(()=>setTip(null),2400);
  return ()=>clearTimeout(timer);
 },[tip]);
 const [reaction,react]=useState(false);
 useEffect(()=>{
  if(!burst){react(false);return}
  react(true);
  const timer=setTimeout(()=>react(false),700);
  return ()=>clearTimeout(timer);
 },[burst]);
 const cell=burst?.cell??27;
 const combo=burst?.combo??burst?.level;
 const time=Math.min(duration,seconds);
 const clock=[Math.floor(time/60),time%60].map(n=>String(n).padStart(2,'0')).join(':');
 return <section key={pick?'pick':screen} className={'qs qs-'+(pick?'pick':screen)+' realm'+world} aria-label={screen==='top'?'Bảng xếp hạng Knowledge Quest':screen==='result'?'Kết quả Knowledge Quest':'Archimedes Books · Knowledge Quest'}>
 {pick&&<>
 <button className="qs-back" aria-label="Quay lại" onClick={()=>choose(false)}><ChevronLeft/></button>
 <h1>Chọn miền đất</h1>
 <div className="qs-cards">{realms.map(({name,task,guide},i)=><button key={name} disabled={disabled} onClick={()=>{mission.choose(i);onStart()}}>
 <img src={'/quest/card'+i+'.webp'} alt=""/><span>Miền {name}</span><b>{task}</b><small>{guide}</small></button>)}</div>
 <p>{duration} giây · Cùng cách tính điểm, chung bảng hạng</p>
 <button className="qs-rules" onClick={onHelp}>Thể lệ</button>
 </>}
 {screen==='home'&&!pick&&<>
 <button className="qs-help" onClick={onHelp}><CircleHelp/>Thể lệ</button>
 <button className="qs-start" disabled={disabled} onClick={()=>choose(true)}><Play fill="currentColor"/>{label||'Bắt đầu'}</button>
 <button className="qs-ranks" onClick={onTop}><Trophy/>Bảng xếp hạng</button>
 </>}
 {screen==='play'&&<>
 <img className="qs-reader-owl" src={'/quest/'+(reaction?(combo>1?'wand':'wave'):poses[world])+'.webp'} alt="Reka"/>
 <button className="qs-audio" aria-pressed={sound} aria-label={sound?'Tắt âm':'Bật âm'} onClick={toggle}>{sound?<Volume2/>:<VolumeX/>}</button>
 <div className="qs-points"><ScoreCounter value={score}/></div>
 <strong className={time<=10?"qs-clock qs-urgent":"qs-clock"} style={{color:time<=10?'#ffcd7d':'white'}} aria-label={'Thời gian '+clock}>{clock}</strong>
 <div className="qs-time"><i style={{width:100*time/duration+'%'}}/><span>★　★　★</span></div>
 {children}
 {burst&&<b className="qs-burst" aria-hidden="true" key={burst.score??burst.key} style={{left:Math.min(79,Math.max(21,8+12*(cell%8)))+'%',top:(32+7*Math.floor(cell/8))+'%'}}>
 <img src={'/quest/'+(effects[burst.power-6]||'hammer')+'.webp'} alt=""/>
 {combo>1&&<small>Combo ×{combo}</small>}+{fmt(burst.points)}
 </b>}
 <div className="qs-tools">{items.map(v=><button key={v} aria-label={'Cách dùng '+titles[v-6]} aria-pressed={tip===v} onClick={()=>setTip(tip===v?null:v)}><img draggable="false" src={'/quest/'+effects[v-6]+'.webp'} alt=""/></button>)}</div>
 {tip!=null&&<button className="qs-tip" aria-live="polite" onClick={()=>setTip(null)}><strong>{titles[tip-6]||questNames[tip]}</strong> {tip<6?'Đổi hai ô liền kề để ghép ít nhất 3 hình giống nhau.':tips[tip-6]}</button>}
 </>}
 {screen==='result'&&<>
 <div className="qs-final"><ScoreCounter value={score} from={0}/></div><strong aria-label={rank?'Hạng '+rank:'Chưa xếp hạng'} className="qs-position">{rank?'#'+fmt(rank):'—'}</strong>
 <button className="qs-replay" onClick={onStart} disabled={disabled}><RotateCw/>{label||'Chơi lại'}</button>
 <button className="qs-view" onClick={onTop}><Trophy/>Bảng xếp hạng</button>
 </>}
 {screen==='top'&&<>
 <button className="qs-close" onClick={onClose} aria-label="Đóng bảng xếp hạng"><X/></button>
 {[1,2,3].map(n=><strong key={n} className={'qs-podium qs-p'+n}>{fmt(rows[n-1]?.score)}</strong>)}
 <div className="qs-list" aria-label="Bảng xếp hạng chung" tabIndex={0}>
 <small>{status||"Bảng xếp hạng chung"}</small>
 {!status&&!rows.length&&<p>Chưa có lượt chơi hoàn thành.</p>}
 {rows.map(r=><div key={r.rank} className={rank===r.rank?'qs-me':''}><b>{r.rank}</b><img src="/quest/wave.webp" alt=""/><span>{r.rank===rank?'Bạn':'Người chơi '+String(r.rank).padStart(2,'0')}</span><b>{fmt(r.score)}</b></div>)}
 {rows.length<total&&<button className="qs-more" onClick={more}>Xem thêm</button>}
 </div>
 <strong className="qs-best">{fmt(local?best:score)}</strong><strong className="qs-high">{rank?'#'+rank:'—'}</strong>
 </>}
  {screen==='play'&&<small className="qs-realm">{status||'Miền '+realm.name}</small>}
 {screen==='play'&&<div className="qs-task" aria-live="polite">{done?'✓ Hoàn thành':realm.task} · {fmt(Math.min(progress,realm.goal))}/{fmt(realm.goal)}</div>}
 {screen==='result'&&<div className="qs-task">{realm.name} · {done?'✓ Hoàn thành':fmt(progress)+' / '+fmt(realm.goal)}</div>}
 {screen!=='play'&&note&&<small className="qs-note" title={note}>{note}</small>}
 </section>
}

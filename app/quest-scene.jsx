import {useState,useEffect,useRef} from 'react';
import {Play,RotateCw,Volume2,VolumeX,CircleHelp} from 'lucide-react';
import './quest-scene.css';

const fmt=n=>n==null?'—':n.toLocaleString('vi-VN');
export function ScoreCounter({value,from=value}){const [shown,setShown]=useState(from),previous=useRef(from);useEffect(()=>{const start=previous.current;if(start===value)return;if(value<start||window.matchMedia('(prefers-reduced-motion: reduce)').matches){previous.current=value;setShown(value);return}let raf;const begin=performance.now();function tick(now){const p=Math.min(1,(now-begin)/220),n=Math.round(start+(value-start)*(1-Math.pow(1-p,3)));previous.current=n;setShown(n);if(p<1)raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[value]);return <strong aria-label={fmt(value)+' điểm'}>{fmt(shown)}</strong>}
const tips=[
 ['4','Sách Toán · Đổi với ô bên cạnh để xóa một hàng hoặc cột.'],
 ['5','Sách TA · Đổi với một hình để xóa tất cả hình cùng loại.'],
 ['7+','Reka · Xóa một cụm ngẫu nhiên và thưởng 30 điểm.'],
 ['6','Sách TV · Ghép 6 hoặc chữ T/L để tạo sách xóa vùng 3 × 3.']
];

export function QuestTile({value}){
 return value<6||value===10?<img draggable="false" alt="" src={'/quest/'+(value===10?'owl':'tile'+value)+'.webp'}/>:<b>{['T ↔','T ↕','TA','TV'][value-6]}</b>
}

export default function QuestScene({burst,screen,score,rank,rows,seconds,duration=90,sound,toggle,onStart,onTop,onClose,onHelp,disabled,label,children,note,local=false}){
 const [tip,setTip]=useState(null);
 useEffect(()=>{setTip(null)},[screen]);
 useEffect(()=>{
  if(tip==null)return;
  const timer=setTimeout(()=>setTip(null),2400);
  return ()=>clearTimeout(timer);
 },[tip]);
 const cell=burst?.cell??27;
 const combo=burst?.combo??burst?.level;
 const time=Math.min(duration,seconds);
 const clock=[Math.floor(time/60),time%60].map(n=>String(n).padStart(2,'0')).join(':');
 return <section key={screen} className={'qs qs-'+screen} aria-label={screen==='top'?'Bảng xếp hạng Knowledge Quest':screen==='result'?'Kết quả Knowledge Quest':'Archimedes Books · Knowledge Quest'}>
 {screen==='home'&&<>
 <button className="qs-help" aria-label="Cách chơi" onClick={onHelp}><CircleHelp/></button>
 <button className="qs-start" disabled={disabled} onClick={onStart}><Play fill="currentColor"/>{label||'Bắt đầu'}</button>
 <button className="qs-ranks" onClick={onTop}>Bảng xếp hạng</button>
 </>}
 {screen==='play'&&<>
 <button className="qs-audio" aria-label={sound?'Tắt âm':'Bật âm'} onClick={toggle}>{sound?<Volume2/>:<VolumeX/>}</button>
 <div className="qs-points"><ScoreCounter value={score}/></div>
 <strong className={time<=10?"qs-clock qs-urgent":"qs-clock"} style={{color:time<=10?'#ffcd7d':'white'}} aria-label={'Thời gian '+clock}>{clock}</strong>
 <div className="qs-time"><i style={{width:100*time/duration+'%'}}/><span>★　★　★</span></div>
 {children}
 {burst&&<b className="qs-burst" aria-hidden="true" key={burst.score??burst.key} style={{left:Math.min(79,Math.max(21,8+12*(cell%8)))+'%',top:(32+7*Math.floor(cell/8))+'%'}}>
 {combo>1&&<small>Combo ×{combo}</small>}+{fmt(burst.points)}
 </b>}
 <div className="qs-tools">{tips.map(([size,text],i)=><button key={size} aria-label={'Ghép '+size+' · '+text} aria-pressed={tip===i} onClick={()=>setTip(tip===i?null:i)}><b>{size}</b></button>)}</div>
 {tip!=null&&<button className="qs-tip" onClick={()=>setTip(null)}>{tips[tip][1]} ×</button>}
 </>}
 {screen==='result'&&<>
 <div className="qs-final"><ScoreCounter value={score} from={0}/></div><strong aria-label={rank?'Hạng '+rank:'Chưa xếp hạng'} className="qs-position">{rank?'#'+fmt(rank):'—'}</strong>
 <button className="qs-replay" onClick={onStart} disabled={disabled}><RotateCw/>{label||'Chơi lại'}</button>
 <button className="qs-view" onClick={onTop}>Về bảng xếp hạng</button>
 </>}
 {screen==='top'&&<>
 <button className="qs-close" onClick={onClose} aria-label="Đóng bảng xếp hạng"/>
 {[1,2,3].map(n=><strong key={n} className={'qs-podium qs-p'+n}>{fmt(rows[n-1]?.score)}</strong>)}
 <div className="qs-list" aria-label="Top 20" tabIndex={0}>
 {local&&<small>Top 20 lượt chơi trên máy này</small>}
 {!rows.length&&<p>Chưa có lượt chơi hoàn thành.</p>}
 {rows.map(r=><div key={r.rank} className={rank===r.rank?'qs-me':''}><b>{r.rank}</b><img src="/quest/owl.webp" alt=""/><span>{r.rank===rank?(local?'Lượt vừa chơi':'Bạn'):r.phone||'Lượt chơi #'+r.rank}</span><b>{fmt(r.score)}</b></div>)}
 </div>
 <strong className="qs-best">{fmt(local?rows[0]?.score:score)}</strong><strong className="qs-high">{local?(rows.length?'#1':'—'):rank?'#'+rank:'—'}</strong>
 </>}
 {note&&<small className="qs-note" title={note}>{note}</small>}
 </section>
}

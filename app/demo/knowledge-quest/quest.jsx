'use client';
import {useEffect,useRef,useState} from 'react';
import {Play,Trophy,Volume2,VolumeX,House,BookOpen} from 'lucide-react';
import {createBoard,adjacent} from '../../../lib/match3';
import {questNames as names,questHint,questMove} from '../../../lib/quest';
import {createMatchAudio} from '../../../lib/match-audio';
import './quest.css';


const worlds=['Miền khám phá','Miền tư duy','Miền sáng tạo','Miền chinh phục'];
const key='ab:quest:1';
const fmt=n=>n.toLocaleString('vi-VN');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export default function Quest(){
 const [screen,show]=useState('home'),[game,setGame]=useState(null),[stage,setStage]=useState(null);
 const [selected,select]=useState(null),[hint,setHint]=useState([]),[seconds,tick]=useState(93);
 const [message,say]=useState(''),[sound,mute]=useState(true),[saved,save]=useState(true);
 const [history,record]=useState({level:1,rows:[]}),[rank,setRank]=useState(0);
 const end=useRef(0),lock=useRef(false),touch=useRef(null),audio=useRef(),ctx=useRef(),skip=useRef(false);
 const level=history.level,world=Math.min(3,Math.floor((level-1)/10));
 useEffect(()=>{
  try{const data=JSON.parse(localStorage.getItem(key));if(data&&Number.isSafeInteger(data.level)&&data.level>0&&Array.isArray(data.rows)&&data.rows.every(Number.isFinite))record(data)}catch{save(false)}
  return ()=>{ctx.current?.close()};
 },[]);
 function play(name,n){if(sound)audio.current?.play(name,n)}
 function start(){
  try{ctx.current??=new AudioContext();audio.current??=createMatchAudio(ctx.current);void ctx.current.resume()}catch{}
  play('select');select(null);setStage(null);say('Vuốt hoặc chạm hai ô cạnh nhau để đổi chỗ');
  setGame({...createBoard(crypto.getRandomValues(new Uint32Array(1))[0]),score:0});
  end.current=Date.now()+93000;tick(93);show('play');
 }
 useEffect(()=>{
  if(screen!=='play')return;
  const timer=setInterval(()=>tick(Math.max(0,Math.ceil((end.current-Date.now())/1000))),100);
  return ()=>clearInterval(timer);
 },[screen]);
 useEffect(()=>{
  if(screen!=='play')return;
  if(seconds===90)play('start');
  else if(seconds>90||seconds>0&&seconds<=10)play('tick');
 },[seconds,screen]);
 useEffect(()=>{
  if(screen!=='play'||seconds||lock.current)return;
  play('finish');
  const rows=[...history.rows,game.score].sort((a,b)=>b-a);
  setRank(rows.lastIndexOf(game.score)+1);
  const next={level:level+Number(game.score>0),rows:rows.slice(0,20)};
  record(next);try{localStorage.setItem(key,JSON.stringify(next))}catch{save(false)}
  show('result');
 },[seconds,screen,game]);
 const active=screen==='play'&&seconds<=90&&seconds>0;
 useEffect(()=>{
  setHint([]);
  if(!active||stage)return;
  const timer=setTimeout(()=>setHint(questHint(game.board)),4000);
  return ()=>clearTimeout(timer);
 },[active,game,stage,selected]);
 async function move(a,b){
  if(!active||lock.current||Date.now()>=end.current)return;
  if(a==null||!adjacent(a,b)){select(a===b?null:b);play('select');return}
  select(null);setHint([]);
  const result=questMove(game.board,game.rng,a,b);
  if(!result){say('Chưa ghép được. Thử một cặp khác nhé!');play('invalid');select(b);return}
  lock.current=true;
  const fast=matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(const [i,s] of result.stages.entries()){
   play(i?'combo':'pop',i+1);say((i?'Combo ×'+(i+1)+'   ':'')+'+'+fmt(s.delta)+' điểm');
   setStage({board:s.before,removed:s.removed});await delay(fast?0:115);
   setStage(s);await delay(fast?0:155);
  }
  lock.current=false;setStage(null);setGame({board:result.board,rng:result.rng,score:game.score+result.score});
 }
 function swipe(e){
  const p=touch.current;touch.current=null;
  if(!p)return;
  const x=e.clientX-p.x,y=e.clientY-p.y;
  skip.current=Math.max(Math.abs(x),Math.abs(y))>12;
  if(skip.current)void move(p.i,p.i+(Math.abs(x)>Math.abs(y)?Math.sign(x):8*Math.sign(y)));
 }
 return <main className={'quest world'+world}><section className={'q-panel '+screen}>
 {screen==='home'&&<>
 <img className="q-cover" src="/quest/cover.webp" alt="Archimedes Books · Knowledge Quest · Hành trình chinh phục tri thức"/>
 <button className="q-gold" onClick={start}><Play fill="currentColor"/> Bắt đầu</button>
 <nav><button onClick={()=>show('guide')}><BookOpen/> Cách chơi</button><button onClick={()=>show('top')}><Trophy/> Top 20</button></nav>
 </>}
 {screen==='play'&&<>
 <header><img src="/quest/owl.webp" alt="Reka"/><div>{worlds[world]}<br/><small>Cấp {level} · Knowledge Quest</small></div>
 <button aria-label={sound?'Tắt âm':'Bật âm'} onClick={()=>mute(!sound)}>{sound?<Volume2/>:<VolumeX/>}</button></header>
 <div className="q-stats"><span>Điểm <b>{fmt(game.score)}</b></span><span>Thời gian <b style={{color:seconds<=10?'#ffbdbd':'white'}}>{seconds>=60?'01':'00'}:{String(Math.min(seconds,90)%60).padStart(2,'0')}</b></span></div>
 <progress max="90" value={Math.min(90,seconds)} aria-label="Thời gian còn lại"/>
 <div className="q-grid" onPointerCancel={()=>touch.current=null}>
 {(stage||game).board.map((v,i)=><button key={i} disabled={!active} aria-label={names[v]+' '+(i+1)} aria-pressed={selected===i}
 className={'q'+v+(hint.includes(i)?' lit':'')+(stage?.removed.has(i)&&!stage.falls?' pop':'')}
 onPointerDown={e=>{skip.current=false;touch.current={x:e.clientX,y:e.clientY,i};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={swipe}
 onClick={e=>{if(!skip.current||!e.detail)void move(selected,i)}}>
 <span key={stage?.falls?.[i]||0} style={stage?.falls?.[i]?{'--drop':-stage.falls[i]*100+'%',animation:'qfall .15s ease-out'}:{}}>
 {v<6||v===10?<img draggable="false" alt="" src={'/quest/'+(v===10?'owl':v)+'.webp'}/>:['T ↔','T ↕','TA','TV'][v-6]}</span></button>)}
 {seconds>90&&<strong role="status">{seconds-90}</strong>}</div>
 <p aria-live="polite">{hint.length?'Thử đổi hai ô sáng nhé!':message}</p>
 </>}
 {screen==='guide'&&<><h1>Cách chơi</h1><p>Trong 90 giây, đổi hai ô cạnh nhau để ghép ít nhất 3 hình giống nhau theo hàng hoặc cột. Ghép 3 được 30 điểm.</p>
 <p>Đổi sách đặc biệt hoặc Reka với ô bên cạnh để kích hoạt:</p>
 <p><b>4 · Toán</b> — Xóa hàng ↔ hoặc cột ↕.<br/><b>5 · TA</b> — Xóa loại hình vừa đổi.<br/><b>6 hoặc T/L · TV</b> — Xóa vùng 3 × 3.<br/><b>7+ · Reka</b> — Xóa cụm ngẫu nhiên, thưởng 30 điểm.</p>
 <p>Mỗi lượt có điểm tăng một cấp. Khám phá miền mới ở cấp 11, 21 và 31.</p><button className="q-gold" onClick={start}>Bắt đầu</button></>}
 {screen==='result'&&<><img className="q-win" alt="Reka" src="/quest/win.webp"/><h1>{game.score?'Tuyệt vời!':'Hết giờ!'}</h1><h2>{fmt(game.score)} điểm</h2><p>{rank<=20?'Hạng #'+rank:'Ngoài Top 20'} trên máy này · Kỷ lục {fmt(history.rows[0])}</p><button className="q-gold" onClick={start}>Chơi lại</button><a href="/admin?create=quest" style={{display:"block",color:"white",padding:12}}>Tạo chiến dịch Knowledge Quest</a><button onClick={()=>show('top')}><Trophy/> Top 20</button></>}
 {screen==='top'&&<><h1>Top 20 lượt chơi</h1><p>Chỉ trên thiết bị này</p><ol>{history.rows.map((n,i)=><li key={i}>{fmt(n)} điểm</li>)}</ol>{!history.rows.length&&<p>Chưa có lượt chơi. Lập kỷ lục đầu tiên nhé!</p>}</>}
 {!saved&&<p>Trình duyệt không cho lưu điểm lâu dài.</p>}
 {!['home','play'].includes(screen)&&<button onClick={()=>show('home')}><House/> Trang chủ</button>}
 </section></main>
}

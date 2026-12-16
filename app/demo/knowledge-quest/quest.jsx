'use client';
import {useEffect,useRef,useState} from 'react';
import QuestScene,{QuestTile} from '../../quest-scene';
import {createBoard,adjacent} from '../../../lib/match3';
import {questNames as names,questHint,questMove} from '../../../lib/quest';
import {createMatchAudio} from '../../../lib/match-audio';



const worlds=['Miền khám phá','Miền tư duy','Miền sáng tạo','Miền chinh phục'];
const key='ab:quest:1';
const fmt=n=>n.toLocaleString('vi-VN');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export default function Quest(){
 const [screen,show]=useState('home'),[game,setGame]=useState(null),[stage,setStage]=useState(null);
 const [selected,select]=useState(null),[hint,setHint]=useState([]),[seconds,tick]=useState(93);
 const [message,say]=useState(''),[sound,mute]=useState(true),[saved,save]=useState(true);
 const [history,record]=useState({level:1,rows:[]}),[rank,setRank]=useState(0);
 const queued=useRef(null),[burst,setBurst]=useState(null);
 const end=useRef(0),lock=useRef(false),touch=useRef(null),audio=useRef(),ctx=useRef(),skip=useRef(false);
 const level=history.level,world=Math.min(3,Math.floor((level-1)/10));
 useEffect(()=>{
  try{const data=JSON.parse(localStorage.getItem(key));if(data&&Number.isSafeInteger(data.level)&&data.level>0&&Array.isArray(data.rows)&&data.rows.every(Number.isFinite))record(data)}catch{save(false)}
  return ()=>{ctx.current?.close()};
 },[]);
 function play(name,n){if(sound)audio.current?.play(name,n)}
 function start(){
  try{ctx.current??=new AudioContext();audio.current??=createMatchAudio(ctx.current);void ctx.current.resume()}catch{}
  queued.current=null;setBurst(null);play('select');select(null);setStage(null);say('Vuốt hoặc chạm hai ô cạnh nhau để đổi chỗ');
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
 },[seconds,screen,game,stage]);
 const active=screen==='play'&&seconds<=90&&seconds>0;
 useEffect(()=>{
  setHint([]);
  if(!active||stage)return;
  const timer=setTimeout(()=>setHint(questHint(game.board)),4000);
  return ()=>clearTimeout(timer);
 },[active,game,stage,selected]);
 useEffect(()=>{
  if(stage||!queued.current)return;
  const pair=queued.current;queued.current=null;
  void move(...pair);
 },[stage,game]);
 async function move(a,b){
  if(!active||Date.now()>=end.current)return;
  if(lock.current){
   if(stage?.last&&adjacent(a,b))queued.current=[a,b];
   return;
  }
  if(a==null||!adjacent(a,b)){select(a===b?null:b);play('select');return}
  lock.current=true;
  select(null);setHint([]);
  const fast=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const result=questMove(game.board,game.rng,a,b);
  play('swap');
  if(!fast){
   setStage({board:game.board,pair:[a,b]});
   await delay(85);
  }
  if(!result){
   if(!fast){setStage({board:game.board,returning:true});await delay(85)}
   say('Chưa ghép được. Thử một cặp khác nhé!');play('invalid');
   setStage(null);lock.current=false;return;
  }
  let score=game.score;
  for(const [i,s] of result.stages.entries()){
   score+=s.delta;
   play(i?'combo':'pop',i+1);say((i?'Combo ×'+(i+1)+'   ':'')+'+'+fmt(s.delta)+' điểm');
   setBurst({score,combo:i+1,points:s.delta,cell:[...s.removed][Math.floor(s.removed.size/2)]});
   if(!fast){
    setStage({board:s.before,removed:s.removed});
    await delay(95);
    setStage({...s,last:i===result.stages.length-1});
    await delay(135);
   }
  }
  lock.current=false;setStage(null);setGame({board:result.board,rng:result.rng,score});
 }
 function swipe(e){
  const p=touch.current;
  if(!p||p.id!==e.pointerId)return;
  const x=e.clientX-p.x,y=e.clientY-p.y;
  if(Math.max(Math.abs(x),Math.abs(y))<10){
   if(e.type==='pointerup')touch.current=null;
   return;
  }
  touch.current=null;skip.current=true;
  const next=p.i+(Math.abs(x)>Math.abs(y)?Math.sign(x):8*Math.sign(y));
  if(adjacent(p.i,next))void move(p.i,next);
 }
 function motion(i){
  if(stage?.pair?.includes(i)){
   const [a,b]=stage.pair,step=i===a?b-a:a-b;
   return {'--dx':step%8,'--dy':Math.trunc(step/8)};
  }
  if(stage?.falls?.[i])return {'--fall':stage.falls[i]};
 }
 return <main className="quest">
 {screen!=='guide'&&<QuestScene screen={screen} local rank={rank} score={screen==='play'&&burst?burst.score:game?.score} burst={burst} seconds={seconds} sound={sound} toggle={()=>mute(!sound)}
 rows={history.rows.map((score,i)=>({score,rank:i+1}))} onTop={()=>show('top')} onClose={()=>show('home')} onHelp={()=>show('guide')} onStart={start}
 note={!saved?'Điểm chỉ lưu trong phiên này':screen==='play'?worlds[world]+' · Cấp '+level:undefined}>
 {screen==='play'&&<div className="q-grid" onPointerCancel={()=>touch.current=null}>
 {(stage||game).board.map((v,i)=><button key={i} disabled={!active} aria-label={names[v]+' '+(i+1)} aria-pressed={selected===i}
 className={'q'+v+(stage?.returning?' qs-return':'')+(hint.includes(i)?' lit':'')+(stage?.removed?.has(i)&&!stage.falls?' pop':'')}
 onPointerDown={e=>{if(!e.isPrimary)return;skip.current=false;touch.current={id:e.pointerId,x:e.clientX,y:e.clientY,i};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={swipe} onPointerUp={swipe}
 onClick={e=>{if(!skip.current||!e.detail)void move(selected,i)}}>
 <span key={stage?.falls?.[i]||0} className={stage?.falls?.[i]?'qs-fall':stage?.pair?.includes(i)?'qs-swap':''} style={motion(i)}>
 <QuestTile value={v}/>
 </span></button>)}
 {seconds>90&&<strong key={seconds} role="status">{seconds-90}</strong>}

 <span className="qs-reader" aria-live="polite">{hint.length?'Thử đổi hai ô sáng nhé!':message}</span>
 </div>}
 </QuestScene>}
 {screen==='guide'&&<section className="qs-guide"><h1>Cách chơi</h1><p>Trong 90 giây, đổi hai ô cạnh nhau để ghép ít nhất 3 hình giống nhau theo hàng hoặc cột. Ghép 3 được 30 điểm.</p>
 <p>Đổi sách đặc biệt hoặc Reka với ô bên cạnh để kích hoạt:</p>
 <p><b>4 · Toán</b> — Xóa hàng ↔ hoặc cột ↕.<br/><b>5 · TA</b> — Xóa loại hình vừa đổi.<br/><b>6 hoặc T/L · TV</b> — Xóa vùng 3 × 3.<br/><b>7+ · Reka</b> — Xóa cụm ngẫu nhiên, thưởng 30 điểm.</p>
 <p>Mỗi lượt có điểm tăng một cấp. Khám phá miền mới ở cấp 11, 21 và 31.</p><button className="q-gold" onClick={start}>Bắt đầu</button><button onClick={()=>show('home')}>Trang chủ</button><a href="/admin?create=quest">Tạo chiến dịch Knowledge Quest</a></section>}
  </main>
}

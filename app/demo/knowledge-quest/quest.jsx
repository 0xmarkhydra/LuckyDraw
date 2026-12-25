'use client';
import {useEffect,useRef,useState} from 'react';
import QuestScene,{hammerTarget,QuestTile,QuestRules,useMission} from '../../quest-scene';
import {createBoard} from '../../../lib/match3';
import {questPair,realms,questNames as names,questHint,questMove} from '../../../lib/quest';
import {createMatchAudio} from '../../../lib/match-audio';



async function request(payload){
 const response=await fetch('/api/quest-demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(6000)});
 if(!response.ok)throw Error();
 return response.json();
}
const fmt=n=>n.toLocaleString('vi-VN');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export default function Quest(){
 const mission=useMission();
 const [screen,show]=useState('home'),[game,setGame]=useState(null),[stage,setStage]=useState(null);
 const [selected,select]=useState(null),[hint,setHint]=useState([]),[seconds,tick]=useState(93);
 const [message,say]=useState(''),[sound,mute]=useState(true),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 const [ranking,record]=useState({rows:[]}),session=useRef(null);
 const loading=useRef(false),queued=useRef(null),[burst,setBurst]=useState(null);
 const end=useRef(0),lock=useRef(false),touch=useRef(null),audio=useRef(),ctx=useRef(),skip=useRef(false);
 useEffect(()=>()=>{ctx.current?.close()},[]);
 async function leaderboard(offset=0){
  if(loading.current)return;loading.current=true;
  setStatus('Đang tải…');
  try{
   const data=await request(session.current?.pending?{...session.current,action:'finish',offset}:{action:'board',offset});
   if(session.current)session.current.pending=false;
   record(old=>({...data,rows:offset?[...old.rows,...data.rows]:data.rows}));
   setStatus('');
  }catch{setStatus('Chưa kết nối được bảng xếp hạng.')}finally{loading.current=false}
 }
 function play(name,n){if(sound)audio.current?.play(name,n)}
 async function start(){
  if(busy||loading.current)return;setBusy(true);
  try{ctx.current??=new AudioContext();audio.current??=createMatchAudio(ctx.current);void ctx.current.resume()}catch{}
  queued.current=null;setBurst(null);play('select');select(null);setStage(null);say('Vuốt hoặc chạm hai ô cạnh nhau để đổi chỗ');
  let seed;
  try{
   const data=await request({action:'start'});
   session.current={...data,moves:[]};seed=parseInt(data.token.slice(0,8),16);setStatus('');
  }catch{session.current=null;setStatus('Chơi ngoại tuyến · Không xếp hạng');seed=crypto.getRandomValues(new Uint32Array(1))[0]}
  setBusy(false);setGame({...createBoard(seed),score:0});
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
  if(session.current){session.current.pending=true;void leaderboard()}
  show('result');
 },[seconds,screen,game,stage]);
 const active=screen==='play'&&seconds<=90&&seconds>0;
 useEffect(()=>{
  setHint([]);
  if(!active||stage||!realms[mission.world].delay)return;
  const timer=setTimeout(()=>setHint(questHint(game.board,mission.world)),realms[mission.world].delay);
  return ()=>clearTimeout(timer);
 },[active,game,stage,selected,mission.world]);
 useEffect(()=>{
  if(stage||!queued.current)return;
  const pair=queued.current;queued.current=null;
  void move(...pair);
 },[stage,game]);
 async function move(a,b){
  if(!active||Date.now()>=end.current)return;
  if(lock.current){
   if(stage?.last&&questPair(stage.board,a,b))queued.current=[a,b];
   return;
  }
  if(a==null||!questPair(game.board,a,b)){select(a===b?null:b);play('select');return}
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
  mission.advance(result.stages[0].before,result.combo,result.score);
  session.current?.moves.push([a,b]);
  let score=game.score;
  for(const [i,s] of result.stages.entries()){
   score+=s.delta;
   play(s.blast||(i?'combo':'pop'),i+1);say((i?'Combo ×'+(i+1)+'   ':'')+'+'+fmt(s.delta)+' điểm');
   setBurst({score,blast:s.blast,power:s.hammer?11:[...s.removed].map(i=>s.before[i]).find(v=>v>=6),combo:i+1,points:s.delta,cell:[...s.removed][Math.floor(s.removed.size/2)]});
   if(!fast){
    setStage({board:s.before,removed:s.removed});
    await delay(s.blast?560:95);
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
  const hammer=(stage||game).board[p.i]===11;
  if(hammer&&e.type!=='pointerup')return;
  touch.current=null;skip.current=true;
  const next=hammer?hammerTarget(e):p.i+(Math.abs(x)>Math.abs(y)?Math.sign(x):8*Math.sign(y));
  if(questPair((stage||game).board,p.i,next))void move(p.i,next);
 }
 function motion(i){
  if(stage?.pair?.includes(i)){
   const [a,b]=stage.pair,other=i===a?b:a;
   return {'--dx':other%8-i%8,'--dy':(other>>3)-(i>>3)};
  }
  if(stage?.falls?.[i])return {'--fall':stage.falls[i]};
 }
 return <main className="quest">
 {screen!=='guide'&&<QuestScene mission={mission} screen={screen} local rank={ranking.rank} best={ranking.best} total={ranking.total} rows={ranking.rows}
 selected={selected} board={game?.board} disabled={busy||status==='Đang tải…'} status={status} more={()=>leaderboard(ranking.rows.length)}
 score={screen==='play'&&burst?burst.score:game?.score} burst={burst} seconds={seconds} sound={sound} toggle={()=>mute(!sound)}
 onTop={()=>{show('top');void leaderboard()}} onClose={()=>show('home')} onHelp={()=>show('guide')} onStart={start}
 note={screen==='result'?status||'Kỷ lục cá nhân: '+fmt(ranking.best??game.score):busy?'Đang chuẩn bị…':''}>
 {screen==='play'&&<div className="q-grid" onPointerCancel={()=>touch.current=null}>
 {(stage||game).board.map((v,i)=><button key={i} data-cell={i} disabled={!active} aria-label={names[v]+' '+(i+1)} aria-pressed={selected===i}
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
 {screen==='guide'&&<section className="qs-guide"><h1>Hướng dẫn chơi & thể lệ</h1><p>Chọn một miền đất, sau đó vuốt hoặc chạm hai ô liền kề để đổi chỗ. Mỗi lượt kéo dài 90 giây.</p>
 <QuestRules demo/>
 <p>Bảng chung ẩn danh, giữ điểm cao nhất theo trình duyệt. Nếu bằng điểm, người đạt trước xếp trên.</p><button onClick={()=>show('home')}>Trang chủ</button><a href="/admin?create=quest">Tạo chiến dịch Knowledge Quest</a></section>}
  </main>
}

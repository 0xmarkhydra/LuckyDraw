'use client';
import {memo,useEffect,useRef,useState} from 'react';
import {Candy,Cherry,Diamond,Star,Heart,Hexagon,Trophy,Clock3,Phone,ArrowRight,RotateCw,Gamepad2,Gift,ShieldCheck,ChevronDown,Volume2,VolumeX,X,Zap,LoaderCircle,Medal,Sparkles} from 'lucide-react';
import {clockSample,animationStages} from '../lib/match-timing';
import {createMatchAudio} from '../lib/match-audio';
import QuestScene,{hammerTarget,useMission,QuestRules,QuestTile,ScoreCounter} from './quest-scene';
import {realms,questPair,questMove,questHint,questNames} from "../lib/quest";
import {swap,matches,createBoard,move,adjacent,prepareSwap,possible} from '../lib/match3';
import {matchAvailability,matchPlayerLabels} from '../lib/match-lifecycle';
import {normalizePhone,maskQuestPhone} from '../lib/phone';
import './match-game.css';
const symbols=[Candy,Cherry,Diamond,Star,Heart,Hexagon];
const fmt=n=>Number(n).toLocaleString('vi-VN');
const call=async body=>{const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),body.action==='move'?6500:10000),started=performance.now();try{const res=await fetch('/api/match',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal});const d=await res.json();if(!res.ok&&!d.conflict){const e=Error(d.error||'Lỗi kết nối');e.status=res.status;throw e}return {...d,rtt:performance.now()-started}}finally{clearTimeout(timeout)}};

const CandyArt=memo(function CandyArt({type}){const Icon=symbols[type];return <span className="candy-art" aria-hidden="true"><span className="candy-body"><span className="candy-shine"/><Icon size="47%" strokeWidth={2.5}/></span></span>});
const names=['Kẹo hồng','Anh đào','Kim cương xanh','Sao vàng','Trái tim tím','Kẹo bạc hà'];
const demoBoard=[0,1,2,3,4,5,1,3,4,0,5,2,3,4,0,2,2,3,1,5,0,1,3,5,5,4,2,1,4,2,5,0,1,2,4,0,5,3,2,4,3,5,0,4,2,1,0,3,4,1,3,2,0,5,4,1,0,2,5,3,1,4,2,5];
const CandyCell=memo(function CandyCell({quest,v,i,playing,disabled,selected,hint,pop,fall,swapX,swapY,effect}){return <button type="button" data-cell={i} tabIndex={playing?0:-1} aria-label={'Ô '+(i+1)+' · '+(quest?questNames:names)[v]} aria-pressed={selected} className={'match-cell'+(selected?' selected':'')+(hint?' hint':'')+(pop?' popping':'')} disabled={disabled}><span key={effect} className={'match-piece type-'+v+(fall?' tile-fall':'')+(pop?' tile-pop':'')+(swapX||swapY?' tile-swap':'')} style={{'--swap-x':swapX,'--swap-y':swapY,'--fall':fall}}>{quest?<QuestTile value={v}/>:<CandyArt type={v}/>}</span>{pop&&<span key={'spark-'+effect} className="match-sparks" aria-hidden="true"><i/><i/><i/></span>}</button>});
export default function MatchGame({slug,initial,preview:previewProp=false,embedded=false,widgetToken=null,parentOrigin=null}){
 const rankingOpen=useRef(false);
 const [total,setTotal]=useState(0);
 const [practice,setPractice]=useState(false),preview=previewProp||practice;
 const [cfg,setCfg]=useState(initial),[phone,setPhone]=useState(''),[consent,setConsent]=useState(false),[state,setState]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[selected,setSelected]=useState(null),[time,setTime]=useState(0),[rows,setRows]=useState([]),[rank,setRank]=useState(null),[combo,setCombo]=useState(0),[recovering,setRecovering]=useState(!preview),[recoveryError,setRecoveryError]=useState(false),[lastDelta,setLastDelta]=useState(0),[entryOpen,setEntryOpen]=useState(false),[rulesOpen,setRulesOpen]=useState(false),[rankOpen,setRankOpen]=useState(false),[rewardsOpen,setRewardsOpen]=useState(false),[sound,setSound]=useState(true),[swapPair,setSwapPair]=useState(null),[visual,setVisual]=useState(null),[phase,setPhase]=useState('idle'),[popping,setPopping]=useState([]),[falls,setFalls]=useState([]),[hint,setHint]=useState([]),[effectId,setEffectId]=useState(0),[scoreTarget,setScoreTarget]=useState(0),[syncing,setSyncing]=useState(false),[celebration,setCelebration]=useState(null);
 const resultDay=useRef(null),pendingId=useRef(null),id=useRef(null),rng=useRef(1),locked=useRef(false),delta=useRef(0),root=useRef(null),finished=useRef(false),entryRef=useRef(null),rulesRef=useRef(null),audio=useRef(null),audioBank=useRef(null),soundEnabled=useRef(true),lastTick=useRef(null),playingRef=useRef(false),queued=useRef(null),bufferSeq=useRef(null),bufferTap=useRef(null),resultTimer=useRef(null),boardRef=useRef(null),pointer=useRef(null),skipClick=useRef(false),alive=useRef(true),hintTimer=useRef(null),deadline=useRef(null),celebrationTimer=useRef(null),syncTimer=useRef(null);
 const quest=initial?.match_variant==='quest';
 const [home,setHome]=useState(false);
 const key='luckydraw:match:'+slug;
 const mission=useMission(quest&&!preview?key+':mission':null);
 const playing=!!state&&time>0,complete=!!state&&time===0&&(!busy||finished.current);
 playingRef.current=playing;rankingOpen.current=quest&&rankOpen;
 useEffect(()=>{try{const enabled=localStorage.getItem('luckydraw:match-sound')!=='off';soundEnabled.current=enabled;setSound(enabled)}catch{}},[]);
 useEffect(()=>{const d=entryRef.current;if(!d)return;if(entryOpen&&!d.open)d.showModal();else if(!entryOpen&&d.open)d.close()},[entryOpen]);
 useEffect(()=>{const d=rulesRef.current;if(!d)return;if(rulesOpen&&!d.open)d.showModal();else if(!rulesOpen&&d.open)d.close()},[rulesOpen]);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;clearTimeout(hintTimer.current);clearTimeout(celebrationTimer.current);clearTimeout(syncTimer.current);clearTimeout(resultTimer.current);audioBank.current?.dispose();audio.current?.close?.().catch(()=>{});audio.current=null;audioBank.current=null}},[]);
 const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const delay=ms=>new Promise(resolve=>setTimeout(resolve, reduced()?0:ms));
 function haptic(ms=10){try{navigator.vibrate?.(ms)}catch{}}
 function unlockSound(){if(!soundEnabled.current)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=audio.current||(audio.current=new C());if(!audioBank.current)audioBank.current=createMatchAudio(ctx);audioBank.current.mute(false);if(ctx.state==='suspended')void ctx.resume().catch(()=>{})}catch{}}
 function cue(name,level=1){if(!soundEnabled.current||document.hidden)return;try{audioBank.current?.play(name,level)}catch{}}
 function toggleSound(){const enabled=!soundEnabled.current;soundEnabled.current=enabled;setSound(enabled);try{localStorage.setItem('luckydraw:match-sound',enabled?'on':'off')}catch{}if(enabled){unlockSound();cue('select')}else audioBank.current?.mute(true)}
 useEffect(()=>{if(playing&&time<=10&&time>0&&lastTick.current!==time){lastTick.current=time;cue(time<=3?'urgent':'tick')}},[playing,time]);
 function celebrate(level,points,cell,power,blast){clearTimeout(celebrationTimer.current);setCelebration({level,points,cell,power,blast,key:performance.now()});celebrationTimer.current=setTimeout(()=>setCelebration(null),blast?640:level>1?850:480)}
 function resetVisual(){bufferSeq.current=null;bufferTap.current=null;setVisual(null);setPhase('idle');setPopping([]);setFalls([]);setSwapPair(null)}
 function armHint(board){clearTimeout(hintTimer.current);setHint([]);if(!board||(quest&&!realms[mission.world].delay))return;hintTimer.current=setTimeout(()=>{if(!locked.current&&alive.current){const pair=quest?questHint(board,mission.world):possible(board);if(pair)setHint(pair)}},quest?realms[mission.world].delay:4500)}
 useEffect(()=>{if(playing&&!busy)armHint(state.board);else {clearTimeout(hintTimer.current);setHint([])}return()=>clearTimeout(hintTimer.current)},[playing,busy,state?.seq,mission.world]);
 const [signedIn,setSignedIn]=useState(false);
 const loginOnly=entryOpen==='login';
 function login(e){
  e.preventDefault();
  if(!normalizePhone(phone)||!consent){setError('Nhập SĐT hợp lệ và đồng ý thể lệ.');return}
  setSignedIn(true);setError('');setEntryOpen(false);
 }
 function closeEntry(){if(!locked.current)setEntryOpen(false)}
 function requestStart(){if(locked.current||recovering||recoveryError)return;unlockSound();cue('select');if(preview||remaining>0||signedIn&&availability==='open')void start();else if(availability==='open'){setError('');setEntryOpen(true)}else if(['ended','finalized'].includes(availability)){setPractice(true)}}
 useEffect(()=>{if(practice&&!state&&!locked.current)void start()},[practice]);
 function remember(saved){if(quest&&!preview)try{localStorage.setItem(key,saved)}catch{}}
 function storedId(){try{return sessionStorage.getItem(key)||(quest&&localStorage.getItem(key))}catch{return null}}
 function clearId(){id.current=null;pendingId.current=null;if(quest)try{localStorage.removeItem(key)}catch{}try{sessionStorage.removeItem(key)}catch{}}
 async function recover(){setError('');setRecovering(true);setRecoveryError(false);try{const saved=id.current||storedId();if(saved){id.current=saved;const d=await call({slug,id:saved,action:'status'});
 if(id.current!==saved)return;
 remember(saved);
 if(quest&&!state&&d.used!=null){finished.current=true;setHome(true)}
 apply(d)}}catch(e){if(e.status===404){clearId();deadline.current=null;setState(null);setTime(0);setScoreTarget(0);setRank(null);finished.current=false}else{setRecoveryError(true);setError('Chưa kết nối được phiên chơi. Hãy thử khôi phục lại.')}}finally{setRecovering(false)}}
 const apply=(d,showScore=true)=>{if(!alive.current)return;const expiry=Date.parse(d.expiresAt);deadline.current=clockSample(deadline.current,{expiry,serverNow:d.serverNow||Date.now(),rtt:d.rtt||0,serverElapsed:d.serverElapsedMs||0,now:performance.now()});setState(old=>!preview&&old&&old.seq>d.seq?old:d);if(showScore)setScoreTarget(d.score);setTime(finished.current?0:Math.max(0,Math.ceil((deadline.current.at-performance.now())/1000)));if(d.rank!=null){resultDay.current=Math.floor((d.serverNow+25200000)/86400000);setRank(d.rank)}};
 async function leaderboard(page=0){if(preview)return;try{const res=await fetch('/api/match?campaign='+encodeURIComponent(slug)+'&page='+page,{cache:'no-store'});if(!res.ok)throw Error();const d=await res.json();setCfg(d.settings);if(page===0&&d.settings.play_period==='daily'&&finished.current&&id.current&&resultDay.current!=null&&resultDay.current!==Math.floor((Date.now()+25200000)/86400000))void recover();setTotal(d.total);setRows(old=>page?[...old,...d.rows]:d.rows)}catch{}}
 useEffect(()=>{if(preview)return;void leaderboard();void recover();const refresh=()=>{if(document.visibilityState==='visible'&&!playingRef.current&&!rankingOpen.current)void leaderboard()};const timer=setInterval(refresh,15000);document.addEventListener('visibilitychange',refresh);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}},[slug,preview]);
 useEffect(()=>{if(!state)return;const tick=()=>setTime(finished.current?0:Math.max(0,Math.ceil(((deadline.current?.at??performance.now())-performance.now())/1000)));tick();const t=setInterval(tick,200);return()=>clearInterval(t)},[state?.expiresAt]);
 useEffect(()=>{if(!state||time>0||finished.current||locked.current)return;finished.current=true;cue('finish');haptic(35);if(!quest)setRankOpen(true);if(!preview&&id.current){const session=id.current;let attempts=0;const confirmResult=async()=>{try{const d=await call({slug,id:session,action:'status'});if(!alive.current||id.current!==session)return;apply(d);if(d.rank==null&&attempts++<3)resultTimer.current=setTimeout(confirmResult,450);else void leaderboard()}catch(e){if(alive.current)setError(e.message)}};void confirmResult()}},[time,state,preview,busy]);
 useEffect(()=>{if(!embedded||!parentOrigin||!root.current)return;const send=()=>window.parent.postMessage({type:'luckydraw:resize',height:Math.ceil(root.current.getBoundingClientRect().height)},parentOrigin);const obs=new ResizeObserver(send);obs.observe(root.current);send();return()=>obs.disconnect()},[embedded,parentOrigin]);
 async function start(e){e?.preventDefault();if(locked.current||recovering||recoveryError)return;unlockSound();clearTimeout(resultTimer.current);lastTick.current=null;setError('');locked.current=true;setBusy(true);
 function resetRound(){setHome(false);resultDay.current=null;finished.current=false;setRank(null);setRankOpen(false);setState(null);queued.current=null;setCombo(0);setLastDelta(0);setScoreTarget(0);setCelebration(null);deadline.current=null;setSelected(null);resetVisual();setHint([])}
 try{if(preview){resetRound();const s=createBoard(crypto.getRandomValues(new Uint32Array(1))[0]);rng.current=s.rng;apply({board:s.board,score:0,seq:0,expiresAt:new Date(Date.now()+(cfg?.match_seconds||90)*1000).toISOString(),serverNow:Date.now()});cue('start');return}
 const previousId=remaining>0?id.current:null;
 if(!previousId&&(!normalizePhone(phone)||!consent))throw Error('Nhập SĐT hợp lệ và đồng ý thể lệ.');const next=pendingId.current??=crypto.randomUUID();try{sessionStorage.setItem(key,next)}catch{}
 let deviceId;try{deviceId=localStorage.getItem('luckydraw:match-device')||crypto.randomUUID();localStorage.setItem('luckydraw:match-device',deviceId)}catch{}
 const d=await call({slug,id:next,action:'start',...(previousId?{previousId}:{phone:normalizePhone(phone),consent}),widgetToken,deviceId});remember(next);id.current=next;pendingId.current=null;resetRound();setSignedIn(false);setPhone('');setConsent(false);apply(d);setEntryOpen(false);cue('start');requestAnimationFrame(()=>boardRef.current?.scrollIntoView({block:'nearest',behavior:'instant'}))
 }catch(e){if(e.status>=400&&e.status<500){pendingId.current=null;try{if(id.current)sessionStorage.setItem(key,id.current);else sessionStorage.removeItem(key)}catch{}}setError(e.message)}finally{locked.current=false;setBusy(false)}}
 async function select(i,j){
 if(!state||time<=0||(deadline.current?.at??0)<=performance.now()||locked.current||recovering||recoveryError)return;
 let a=selected,b=i;if(j!==undefined){a=i;b=j}
 if(a===null||!(quest?questPair(state.board,a,b):adjacent(a,b))){setSelected(i===selected?null:i);armHint(state.board);cue('select');haptic(6);return}
 unlockSound();cue('swap');setSelected(null);setHint([]);clearTimeout(hintTimer.current);locked.current=true;setBusy(true);setError('');setSwapPair([a,b]);setPhase('swap');setLastDelta(0);setCombo(0);setCelebration(null);
 const swapped=quest?swap(state.board,a,b):null;
 const prepared=quest?(swapped[a]>=6||swapped[b]>=6||matches(swapped).size?{board:swapped,cleared:[]}:null):prepareSwap(state.board,a,b);
 try{
  // Invalid swaps never need a network round trip. Animate the move and return.
  if(!prepared){haptic(8);await delay(75);if(!alive.current)return;setSwapPair(null);setPhase('invalid');cue('invalid');await delay(75);return}
  haptic(12);
  // Start the authoritative request immediately; the first match can be shown
  // locally without knowing the server's private refill randomness.
  queued.current=null;
  const request=preview?Promise.resolve().then(()=>{const m=(quest?questMove:move)(state.board,rng.current,a,b);rng.current=m.rng;return {...state,board:m.board,score:state.score+m.score,seq:state.seq+1,combo:m.combo,delta:m.score,stages:m.stages}}):call({slug,id:id.current,action:'move',seq:state.seq,a,b});
  const settled=request.then(data=>({data}),error=>({error}));if(!preview)syncTimer.current=setTimeout(()=>{if(alive.current)setSyncing(true)},380);
  await delay(75);if(!alive.current)return;
  setVisual(prepared.board);setSwapPair(null);if(!quest){setPhase('pop');setPopping(prepared.cleared);setEffectId(v=>v+1);cue('pop');}const popStarted=performance.now();
  const result=await settled;clearTimeout(syncTimer.current);if(!alive.current)return;setSyncing(false);if(result.error)throw result.error;
  const d=result.data;const readyAt=performance.now()+(preview?0:Math.max(0,Math.min(200,d.cooldownMs??200)));
  if(d.invalid||d.conflict){if(!preview)apply(d);return}
  if(quest)mission.advance(prepared.board,d.combo,d.delta);
  // The authoritative board and score are committed immediately, but the
  // visual overlay plays the verified cascade separately.
  if(preview)setState(d);else apply(d,false);
  const stages=animationStages(d.stages,d.combo);
  let sum=0;
  for(let n=0;n<stages.length;n++){
   if(!alive.current)return;
   if((deadline.current?.at??0)<=performance.now())break;
   const stage=stages[n];
   if(quest){
    const cells=[...stage.removed],before=n?stages[n-1].board:prepared.board;
    celebrate(n+1,stage.delta,cells[Math.floor(cells.length/2)],stage.hammer?11:cells.map(i=>before[i]).find(v=>v>=6),stage.blast);
   }
   if(n>0||quest){setPopping([...stage.removed]);setPhase('pop');setEffectId(v=>v+1);cue(stage.blast||(n?'combo':'pop'),n+1);haptic(stage.blast?32:8)}
   await delay(stage.blast?560:quest?95:n===0?Math.max(0,75-(performance.now()-popStarted)):60);if(!alive.current)return;
   sum+=stage.delta;setPopping([]);setVisual(stage.board);setFalls(stage.falls);setPhase('fall');setCombo(n+1);setLastDelta(sum);setScoreTarget(state.score+sum);setEffectId(v=>v+1);if(n>0&&!quest)celebrate(n+1,stage.delta);cue('fall');if(n===stages.length-1&&stage.board.every((v,i)=>v===d.board[i]))bufferSeq.current=d.seq;
   await delay(quest?135:n===0?90:65);if(!alive.current)return;
  }
  setLastDelta(d.delta||0);setCombo(d.combo||0);setScoreTarget(d.score);if(!quest&&d.combo>stages.length)celebrate(d.combo,d.delta);
  // Preserve the server's 200 ms minimum between verified moves, including reduced-motion mode.
  if(!preview&&performance.now()<readyAt)await new Promise(resolve=>setTimeout(resolve,Math.max(0,readyAt-performance.now())));
 }catch(e){queued.current=null;if(!alive.current)return;cue('invalid');setError(e.message);if(!preview){try{apply(await call({slug,id:id.current,action:'status'}))}catch{setRecoveryError(true);setError('Kết nối gián đoạn. Khôi phục phiên để tiếp tục.')}}}
 finally{clearTimeout(syncTimer.current);if(alive.current){setSyncing(false);resetVisual();locked.current=false;setBusy(false);}}
 }
 const availability=preview?'open':matchAvailability({...cfg,active:cfg?.published??cfg?.active});
 const duration=state?.duration||cfg?.match_seconds||90,limit=cfg?.max_plays_per_phone??1;
 const daily=cfg?.play_period==='daily';
 const remaining=!preview&&availability==='open'&&state?.used!=null?Math.max(0,limit-state.used):0;
 const canPractice=!preview&&['ended','finalized'].includes(availability);
 const exhausted=complete&&home&&!preview&&availability==='open'&&state.used!=null&&!remaining;
 function forget(){clearId();setSignedIn(false);setPhone('');setConsent(false);setState(null);setRank(null);setScoreTarget(0);setError('');finished.current=false;deadline.current=null;resultDay.current=null}
 const entryDisabled=busy||recovering||recoveryError||(!preview&&availability!=='open'&&!canPractice);
 const entryLabel=recovering?'Đang kiểm tra…':busy?'Đang bắt đầu…':preview||canPractice?'Chơi thử ngay':matchPlayerLabels[availability];
 const board=visual||state?.board||demoBoard;
 function pointerDown(e){const cell=e.target.closest?.('[data-cell]');if(!cell||!playing||(locked.current&&bufferSeq.current===null)||recovering||recoveryError||e.button!==0)return;skipClick.current=false;unlockSound();pointer.current={i:Number(cell.dataset.cell),x:e.clientX,y:e.clientY,id:e.pointerId};try{cell.setPointerCapture(e.pointerId)}catch{}}
 function swipe(e){const p=pointer.current;if(!p||p.id!==e.pointerId)return false;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.max(Math.abs(dx),Math.abs(dy))<9)return false;const hammer=quest&&board[p.i]===11;
 if(hammer&&e.type!=='pointerup')return true;
 pointer.current=null;skipClick.current=true;const next=hammer?hammerTarget(e):p.i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):8*Math.sign(dy));if(hammer?questPair(board,p.i,next):adjacent(p.i,next)){if(locked.current&&bufferSeq.current!==null)queued.current={a:p.i,b:next,seq:bufferSeq.current};else void select(p.i,next)}return true}
 useEffect(()=>{if(busy||!playing||locked.current)return;const q=queued.current;queued.current=null;if(q&&q.seq===state?.seq)void select(q.a,q.b)},[busy,playing,state?.seq]);
 function pointerUp(e){if(!swipe(e))pointer.current=null}
 function boardClick(e){const cell=e.target.closest?.('[data-cell]');if(!cell)return;const i=Number(cell.dataset.cell);if(!skipClick.current||e.detail===0){if(locked.current&&bufferSeq.current!==null){const a=bufferTap.current;if(a!==null&&(quest?questPair(board,a,i):adjacent(a,i))){queued.current={a,b:i,seq:bufferSeq.current};bufferTap.current=null}else bufferTap.current=i}else void select(i)}skipClick.current=false}
 const timerText=String(Math.floor(time/60)).padStart(2,'0')+':'+String(time%60).padStart(2,'0');
 return <main ref={root} className={'campaign match-game'+(quest?' match-quest':'')+(embedded?' campaign-embedded match-embedded':'')+(playing?' is-playing':!state?' is-entry':'' )}>
 {quest?<div className="qs-wrap" ref={boardRef}>
 <QuestScene canReplay={preview||remaining>0} best={state?.best} mission={mission} total={total} more={()=>leaderboard(rows.length/50)} selected={selected} board={board} burst={celebration} screen={rankOpen?'top':complete&&home?'home':complete?'result':state?'play':'home'} rank={rank} rows={rows} score={complete?state.score:state?scoreTarget:null} seconds={time} duration={duration}
 onHome={()=>{setRankOpen(false);setHome(true)}}
 onLogout={(complete||signedIn)&&!preview&&!recovering&&!busy?forget:null}
 onLogin={!preview&&!state&&!recovering&&availability==='open'?()=>{setError('');setEntryOpen('login')}:null}
 sound={sound} toggle={toggleSound} onTop={()=>{setRankOpen(true);if(complete&&!preview)void recover();void leaderboard()}} onClose={()=>setRankOpen(false)} onHelp={()=>setRulesOpen(true)}
 disabled={complete&&!home?recovering||busy:entryDisabled||exhausted||complete&&state.used==null&&!preview} label={exhausted?'Hết lượt':complete&&!home?preview||remaining?'Chơi lại':'Cập nhật':entryDisabled?entryLabel:canPractice?'Chơi thử':'Bắt đầu'}
 onStart={complete&&!home?preview?()=>{void start()}:remaining?requestStart:()=>{void recover();void leaderboard()}:requestStart}
 note={rankOpen?undefined:signedIn?maskQuestPhone(phone):complete&&home&&!preview?[state.maskedPhone,'Còn '+remaining+' lượt'+(daily?' hôm nay':'')].filter(Boolean).join(' · '):complete?state.reward?state.reward+(state.delivered?' · Đã trao':' · Chờ xác minh'):preview?'Lượt chơi thử':state.finalized?'Kết quả chính thức':remaining?'Còn '+remaining+' lượt'+(daily?' hôm nay':''):'Thứ hạng tạm thời':playing?hint.length?'Thử đổi hai ô sáng nhé!':syncing?'Đang đồng bộ…':'':preview?'Chơi thử · '+duration+' giây':undefined}>
  <div className={'match-board'+(!state?' is-demo':'')+(complete?' is-complete':'')+(busy?' is-busy':'')+' phase-'+phase} aria-label="Bàn chơi 8 × 8" onPointerDown={pointerDown} onPointerMove={swipe} onPointerUp={pointerUp} onPointerCancel={()=>{pointer.current=null}} onClick={boardClick}>{board.map((v,i)=>{const swapped=swapPair?.includes(i),other=swapped?swapPair[0]===i?swapPair[1]:swapPair[0]:i;const pop=popping.includes(i),fall=phase==='fall'?falls[i]||0:0;return <CandyCell quest={quest} key={i} v={v} i={i} playing={playing} disabled={!playing||recovering||recoveryError} selected={selected===i} hint={hint.includes(i)} pop={pop} fall={fall} swapX={other%8-i%8} swapY={Math.floor(other/8)-Math.floor(i/8)} effect={fall||pop?effectId:0}/>})}</div>
 </QuestScene>
 {!entryOpen&&error&&<p role="alert">{error}</p>}
 {recoveryError&&<button onClick={recover}>Khôi phục phiên chơi</button>}
 {practice&&complete&&<button onClick={()=>{setPractice(false);setState(null);setRankOpen(false);setScoreTarget(0);setRecovering(true)}}>Về chiến dịch</button>}
 {!playing&&!rankOpen&&cfg.rewardTiers?.length>0&&<details><summary>Cơ cấu giải thưởng</summary>{cfg.rewardTiers.map(t=><p key={t.from}>#{t.from}–{t.to} · {t.name}</p>)}</details>}
 </div>:<>
  <header className="campaign-header"><a className="brand" href={embedded?undefined:previewProp?'/':'/c/'+slug}><span className="brand-mark"><Gift size={22} strokeWidth={1.8}/></span><span>LUCKY<span className="brand-accent">DRAW</span><small>QUÀ VUI MỖI NGÀY</small></span></a><div className="play-header-actions"><button className="play-sound" type="button" aria-label={sound?'Tắt âm thanh':'Bật âm thanh'} aria-pressed={sound} onClick={toggleSound}>{sound?<Volume2 size={19}/>:<VolumeX size={19}/>}</button><button className="rules-link" onClick={()=>setRulesOpen(true)}><ShieldCheck size={18}/> Thể lệ</button></div></header>
 <div className="campaign-main play-main"><section className="game-stage play-stage match-stage"><div className="stage-heading"><span className="match-kicker"><Gamepad2 size={15}/> CANDY MATCH</span><h1>{cfg?.title||'Xếp kẹo'}</h1>{!playing&&<p>{cfg?.description||'Ghép kẹo, tích điểm và chinh phục bảng xếp hạng.'}</p>}</div>
 {!complete&&<div className="match-game-frame" ref={boardRef}>
 <div className="match-stats"><div><span className="match-stat-icon"><Trophy size={19}/></span><div><small>Điểm số</small><ScoreCounter value={scoreTarget}/></div></div><div><span className="match-stat-icon"><Clock3 size={19}/></span><div><small>{state?'Còn lại':'Thời gian'}</small><strong className={playing&&time<=10?'urgent':''}>{state?timerText:duration+'s'}</strong></div></div></div>
 <div className="match-time-track" role="progressbar" aria-label="Thời gian còn lại" aria-valuemin={0} aria-valuemax={duration} aria-valuenow={state?time:duration}><span className={playing&&time<=10?'urgent':''} style={{width:(state?Math.min(100,time/duration*100):100)+'%'}}/></div>
 <div className={'match-board'+(!state?' is-demo':'')+(complete?' is-complete':'')+(busy?' is-busy':'')+' phase-'+phase} aria-label="Bàn chơi 8 × 8" onPointerDown={pointerDown} onPointerMove={swipe} onPointerUp={pointerUp} onPointerCancel={()=>{pointer.current=null}} onClick={boardClick}>{board.map((v,i)=>{const swapped=swapPair?.includes(i),other=swapped?swapPair[0]===i?swapPair[1]:swapPair[0]:i;const pop=popping.includes(i),fall=phase==='fall'?falls[i]||0:0;return <CandyCell quest={quest} key={i} v={v} i={i} playing={playing} disabled={!playing||recovering||recoveryError} selected={selected===i} hint={hint.includes(i)} pop={pop} fall={fall} swapX={other%8-i%8} swapY={Math.floor(other/8)-Math.floor(i/8)} effect={fall||pop?effectId:0}/>})}{!state&&<div className="match-entry-overlay"><div className="match-entry-card"><button className="play-primary match-entry-cta" type="button" disabled={entryDisabled} onClick={requestStart}>{recovering||busy?<LoaderCircle size={21} className="spin-loader"/>:<Gamepad2 size={23}/>}<span>{entryLabel}</span>{!entryDisabled&&<ArrowRight size={19}/>}</button><span className="match-entry-note">{preview||canPractice?'Không lưu điểm thật':availability==='open'?'Nhập SĐT để bắt đầu':availability==='scheduled'&&cfg?.starts_at?'Mở lúc '+new Date(cfg.starts_at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'Chưa nhận lượt chơi mới'}</span></div></div>}{celebration&&playing&&<div key={celebration.key} className={'match-celebration'+(celebration.level>1?' combo':'')} aria-hidden="true"><span>{celebration.level>1?'COMBO ×'+celebration.level:'NGỌT NGÀO!'}</span><strong>+{fmt(celebration.points)}</strong></div>}</div>
 <div className="match-feedback" aria-live="polite">{syncing?<span className="match-sync"><LoaderCircle size={14} className="spin-loader"/> Đang đồng bộ lượt ghép</span>:playing&&lastDelta>0?<span key={effectId} className="match-score-pop"><Zap size={16}/> +{fmt(lastDelta)} điểm{combo>1?' · Combo x'+combo:''}</span>:<span>{playing?phase==='invalid'?'Chưa ghép được · thử lại':phase==='pop'?'Tuyệt!':hint.length?'Gợi ý: thử hai ô đang sáng':'Vuốt hoặc chạm hai ô liền nhau':'Ghép từ 3 viên kẹo cùng loại'}</span>}</div>
 </div>}
 {!state&&<div className="play-action match-entry-meta"><span className="play-rule"><ShieldCheck size={15}/> {preview?'Chơi thử không lưu điểm':limit+' lượt/SĐT'} · {duration} giây</span><div className="match-how"><span><Gamepad2 size={16}/> Vuốt kẹo</span><i/><span><Sparkles size={16}/> Ghép 3</span><i/><span><Trophy size={16}/> Tích điểm</span></div>{recoveryError&&<button className="play-primary" onClick={recover}><RotateCw size={17}/> Khôi phục phiên chơi</button>}</div>}
 {complete&&<section className="match-result match-result-enter"><div className="match-result-icon"><Trophy size={34}/></div><span className="match-result-label">HOÀN THÀNH LƯỢT CHƠI</span><strong>{fmt(state.score)} <small>điểm</small></strong>{rank!=null&&<span className="match-rank-pill">Kỷ lục {fmt(state.best)} · Hạng #{rank} · {state.finalized?'Chính thức':'Tạm thời'}</span>}<p>{preview?'Kết quả chơi thử, không lưu điểm.':state.finalized?(state.reward?'Phần thưởng: '+state.reward+(state.delivered?' · Đã trao':' · Chờ xác minh và trao thưởng'):'Đã chốt kết quả.'):rank==null?'Đang xác nhận kết quả. Bạn có thể cập nhật lại.':'Thứ hạng còn thay đổi đến khi chiến dịch được chốt.'}</p><button className="spin-button" type="button" disabled={recovering||busy} onClick={preview?start:remaining?requestStart:()=>{void recover();void leaderboard()}}><RotateCw size={17}/> {preview?'Chơi thử lại':remaining?'Chơi lại · Còn '+remaining+' lượt':'Cập nhật kết quả'}</button>{practice&&<button className="secondary" type="button" onClick={()=>{setPractice(false);setState(null);setTime(0);setScoreTarget(0);setRank(null);deadline.current=null;finished.current=false;setRecovering(true)}}>Về chiến dịch</button>}</section>}
 {!entryOpen&&error&&<p className="play-error" role="alert">{error}</p>}{playing&&recoveryError&&<button className="play-primary" disabled={recovering} onClick={recover}><RotateCw size={17}/> Khôi phục phiên chơi</button>}{preview&&<span className="play-demo-note">Chế độ demo · Không lưu điểm thật</span>}
 {!preview&&!playing&&<div className="match-extras">{cfg?.rewardTiers?.length>0&&<section className="prize-legend match-disclosure"><button type="button" className="prize-legend-heading" aria-expanded={rewardsOpen} onClick={()=>setRewardsOpen(v=>!v)}><span><Gift size={17}/> Cơ cấu giải thưởng</span><small>{cfg.rewardTiers.length} nhóm giải <ChevronDown size={16} className={rewardsOpen?'is-expanded':''}/></small></button>{rewardsOpen&&<div className="match-list">{cfg.rewardTiers.map(t=><div key={t.from}><span className="match-place">#{t.from}{t.to!==t.from?'–'+t.to:''}</span><span>{t.name}</span></div>)}<p>Điểm phải lớn hơn 0 để đủ điều kiện nhận thưởng.</p></div>}</section>}
 <section className="prize-legend match-disclosure"><button type="button" className="prize-legend-heading" aria-expanded={rankOpen} onClick={()=>setRankOpen(v=>!v)}><span><Trophy size={17}/> Bảng xếp hạng</span><small>{cfg?.match_finalized_at?'Chính thức':'Tạm thời'} <ChevronDown size={16} className={rankOpen?'is-expanded':''}/></small></button>{rankOpen&&<div className="match-list">{!rows.length?<p>Chưa có lượt chơi hoàn thành.</p>:rows.map(r=><div key={r.rank}><span className={'match-place rank-'+r.rank}>{r.rank<=3?<Medal size={16}/>:null} #{r.rank}</span><span>{r.phone}{r.reward&&<small>{r.reward}</small>}</span><strong>{fmt(r.score)}</strong></div>)}</div>}</section></div>}</section></div>
 </>}
  <dialog ref={entryRef} className="play-entry-dialog" aria-labelledby="match-entry-title" onCancel={e=>{e.preventDefault();closeEntry()}} onClick={e=>{if(e.target===entryRef.current){const rect=entryRef.current.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closeEntry()}}}><div className="play-sheet-handle"/><div className="play-sheet-heading"><span className="form-icon"><Gamepad2 size={25}/></span><div><h2 id="match-entry-title">{loginOnly?'Đăng nhập':'Sẵn sàng ghi điểm?'}</h2><p>{loginOnly?'Nhập SĐT để đăng nhập. Chưa trừ lượt chơi.':'Nhập SĐT để bắt đầu lượt chơi.'}{quest&&' Trình duyệt sẽ ghi nhớ phiên chơi. Chọn Đăng xuất để xóa phiên đã nhớ trên trình duyệt này.'}</p></div><button type="button" className="close-button" aria-label="Đóng nhập thông tin" disabled={busy} onClick={closeEntry}><X size={21}/></button></div><form className="entry" onSubmit={loginOnly?login:start}><label htmlFor="match-player-phone">Số điện thoại *</label><div className="input-wrap"><Phone size={19}/><input id="match-player-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="09xx xxx xxx" required value={phone} disabled={busy} onChange={e=>setPhone(e.target.value)}/></div><label className="check"><input type="checkbox" required checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/><span>Tôi đồng ý với thể lệ và việc xử lý thông tin để ghi nhận điểm, xếp hạng và trao thưởng.</span></label><p className="match-sheet-note"><Clock3 size={17}/> Đồng hồ vẫn chạy khi mất mạng hoặc rời tab. {cfg?.match_seconds||90} giây/lượt · {remaining||limit} lượt{remaining?' còn lại':'/SĐT'}{daily?' trong ngày':''}.</p>{error&&<p role="alert" className="error">{error}</p>}<button type="submit" className="spin-button" disabled={busy}><span>{busy?'Đang xác nhận…':loginOnly?'Đăng nhập':'Xác nhận và chơi'}</span>{busy?<LoaderCircle size={19} className="spin-loader"/>:<ArrowRight size={19}/>}</button></form><div className="secure-note"><ShieldCheck size={17}/> SĐT được che trên bảng xếp hạng công khai.</div></dialog>
 <dialog ref={rulesRef} className="play-entry-dialog match-rules-dialog" aria-labelledby="match-rules-title" onCancel={e=>{e.preventDefault();setRulesOpen(false)}}><div className="play-sheet-heading"><span className="form-icon"><ShieldCheck size={24}/></span><div><h2 id="match-rules-title">{quest?'Hướng dẫn chơi & thể lệ':'Thể lệ chương trình'}</h2><p>{duration} giây · {limit} lượt / SĐT{daily?' / ngày':''}</p></div><button className="close-button" aria-label="Đóng thể lệ" onClick={()=>setRulesOpen(false)}><X size={21}/></button></div><div className="match-rules-copy">{quest?<QuestRules duration={duration} endsAt={cfg.ends_at} resultsDate={cfg.results_date} limit={limit} daily={daily} demo={preview}/>:<p>Vuốt hoặc chạm hai ô liền kề để ghép từ 3 viên cùng loại. Mỗi viên được 10 điểm nhân hệ số combo.</p>}<p>{!quest&&cfg.results_date&&<>Công bố kết quả ngày {cfg.results_date.split('-').reverse().join('/')}. </>}Mỗi SĐT lấy điểm cao nhất; đồng điểm ưu tiên người đạt sớm.</p><p>Đồng hồ không dừng khi rời tab hoặc mất mạng. Chỉ lượt đã hết giờ được xếp hạng.{!quest&&' Kết quả và phần thưởng chính thức sau khi quản trị viên chốt chiến dịch.'}</p>{!quest&&<p>SĐT và mã phiên được lưu để quản lý lượt chơi và phát thưởng. Hệ thống lưu giá trị băm IP, SĐT và mã thiết bị để hạn chế spam. SĐT công khai được che, chưa xác thực quyền sở hữu bằng OTP.</p>}</div><button className="spin-button" onClick={()=>setRulesOpen(false)}>Đã hiểu</button></dialog>
 {!quest&&<footer className="campaign-footer"><span>© LuckyDraw · Chương trình minigame</span><button onClick={()=>setRulesOpen(true)}>Thể lệ & thông tin dữ liệu</button></footer>}</main>
}
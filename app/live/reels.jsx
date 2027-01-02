import {useEffect,useState,useRef} from 'react';
import confetti from 'canvas-confetti';
export default function Reels({target,open,brake,spotlight}){
 const [tick,setTick]=useState(0);
 const start=useRef(0),reels=useRef(null),previous=useRef(open);
 useEffect(()=>{
  const stopped=previous.current===open+1;
  previous.current=open;
  if(!spotlight||!stopped||target.includes('?'))return;
  const rect=reels.current.children[open]?.getBoundingClientRect();
  if(!rect)return;
  confetti({origin:{x:(rect.left+rect.width/2)/innerWidth,y:rect.top/innerHeight},
   particleCount:open?16:38,spread:115,startVelocity:open?18:27,ticks:58,gravity:.85,
   shapes:['star'],colors:['#fff8cb','#ffda64','#ffab23'],disableForReducedMotion:true});
 },[open,spotlight,target]);
 useEffect(()=>{
  if(!open||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const timer=setInterval(()=>setTick(t=>t+1),spotlight?125:85);
  return ()=>clearInterval(timer);
 },[open,spotlight]);
 useEffect(()=>{if(!brake)start.current=tick},[brake,tick]);
 return <div ref={reels} className={'reels'+(spotlight&&open?' spotlight':'')+(brake?' braking':'')} style={{'--count':[...target].length}} aria-label={open?'Đang quay':target}>
  {[...target].map((c,i)=>{
   const chars=/\d/.test(c)?'0123456789':'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
   const frame=brake&&i===open-1?start.current+brake:tick;
   const value=i<open?chars[(frame*3+i*7)%chars.length]:c;
   return <b aria-hidden="true" key={i} className={i<open?'running':''}>{spotlight&&i<open?<span key={frame}>{value}</span>:value}</b>
  })}
 </div>
}

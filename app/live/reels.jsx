import {useEffect,useState,useRef} from 'react';
export default function Reels({target,open,brake,spotlight}){
 const [tick,setTick]=useState(0);
 const start=useRef(0);
 useEffect(()=>{
  if(!open||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const timer=setInterval(()=>setTick(t=>t+1),85);
  return ()=>clearInterval(timer);
 },[open]);
 useEffect(()=>{if(!brake)start.current=tick},[brake,tick]);
 return <div className={'reels'+(spotlight&&open?' spotlight':'')+(brake?' braking':'')} style={{'--count':[...target].length}} aria-label={open?'Đang quay':target}>
  {[...target].map((c,i)=>{
   const chars=/\d/.test(c)?'0123456789':'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
   const frame=brake&&i===open-1?start.current+brake:tick;
   return <b aria-hidden="true" key={i} className={i<open?'running':''}>{i<open?chars[(frame*3+i*7)%chars.length]:c}</b>
  })}
 </div>
}

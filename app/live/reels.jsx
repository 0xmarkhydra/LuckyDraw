import {useEffect,useState} from 'react';
export default function Reels({target,open}){
 const [tick,setTick]=useState(0);
 useEffect(()=>{
  if(!open||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const timer=setInterval(()=>setTick(t=>t+1),85);
  return ()=>clearInterval(timer);
 },[open]);
 return <div className="reels" style={{'--count':[...target].length}} aria-label={open?'Đang quay':target}>
  {[...target].map((c,i)=>{
   const chars=/\d/.test(c)?'0123456789':'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
   return <b aria-hidden="true" key={i} className={i<open?'running':''}>{i<open?chars[(tick*3+i*7)%chars.length]:c}</b>
  })}
 </div>
}

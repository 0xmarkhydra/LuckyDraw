import {NextResponse} from 'next/server';
import {randomUUID,createHmac} from 'node:crypto';
import {db} from '../../../lib/db';
import {devicePattern} from '../../../lib/draw-quota';
import {replayQuest} from '../../../lib/quest';

const json=(body,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const cookie='quest-player';
export async function POST(req){
 try{
  if(req.headers.get('content-type')!=='application/json'||Number(req.headers.get('content-length'))>8192)return json({},400);
  const {action,round,token,moves,offset=0}=await req.json();
  if(!Number.isSafeInteger(offset)||offset<0||offset>1000000)return json({},400);
  const client=db();
  const saved=req.cookies.get(cookie)?.value;
  const player=devicePattern.test(saved)?saved:randomUUID();
  const sign=t=>createHmac('sha256',process.env.SUPABASE_SECRET_KEY).update('quest-demo:'+player+':'+t).digest('hex');
  if(action==='start'){
   const now=Date.now(),res=json({round:now,token:sign(now)});
   res.cookies.set(cookie,player,{httpOnly:true,sameSite:'strict',secure:req.nextUrl.protocol==='https:'||!!process.env.RAILWAY_ENVIRONMENT,maxAge:31536000,path:'/api/quest-demo'});
   return res;
  }
  let score=null;
  if(action==='finish'){
   const elapsed=Date.now()-round;
   if(!Number.isSafeInteger(round)||elapsed<93000||elapsed>600000||token!==sign(round))return json({},400);
   score=replayQuest(parseInt(token.slice(0,8),16),moves);
   if(score==null)return json({},400);
  }else if(action!=='board')return json({},400);
  const {data,error}=await client.rpc('quest_demo_board',{p_player:player,p_round:score==null?null:round,p_score:score,p_offset:offset});
  return error?json({},503):json(data);
 }catch{return json({},503)}
}

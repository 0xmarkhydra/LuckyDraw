import {matchAvailability} from '../../../lib/match-lifecycle';
import {NextResponse} from 'next/server';
import {randomBytes} from 'node:crypto';
import {db,account,normalizePhone} from '../../../lib/db';
import {drawQuotaHashes,devicePattern} from '../../../lib/draw-quota';
import {maskQuestPhone} from '../../../lib/phone';
import {questMove} from '../../../lib/quest';
import {createBoard,move} from '../../../lib/match3';
import {validSlug,verifyWidgetToken} from '../../../lib/widget';
export const dynamic='force-dynamic';
const json=(body,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const fail=(error,status=400)=>json({error},status);
const messages={GAME_CLOSED:'Chiến dịch chưa mở hoặc đã kết thúc.',PLAY_LIMIT:'SĐT đã hết lượt chơi.',MATCH_IN_PROGRESS:'SĐT đang có một lượt chưa hết giờ.',CAMPAIGN_LIMIT:'Chiến dịch đã hết lượt.',WIDGET_DISABLED:'Widget không còn khả dụng.',MATCH_ENDED:'Đã hết thời gian.',STALE_MOVE:'Trạng thái đã thay đổi.',MOVE_RATE:'Thao tác quá nhanh.',INVALID_REQUEST:'Phiên chơi không hợp lệ.'};
const publicSession=s=>({board:s.board,score:s.score,seq:s.seq,duration:Math.round((Date.parse(s.expires_at)-Date.parse(s.started_at))/1000),expiresAt:s.expires_at,serverNow:Date.now()});
const config=(c,slug)=>c.from('settings').select('id,slug,title,description,game_type,match_variant,active,starts_at,ends_at,results_date,match_seconds,play_period,max_plays_per_phone,match_finalized_at,match_rewards,max_total_plays').eq('slug',slug).eq('game_type','match3').maybeSingle();
const mask=p=>p.slice(0,3)+'******'+p.slice(-3);
export async function GET(req){
 try{
 const u=new URL(req.url),slug=u.searchParams.get('campaign');if(!validSlug(slug))return fail('Không tìm thấy game.',404);
 const c=db(),{data:cfg,error}=await config(c,slug);if(error)throw Error();if(!cfg)return fail('Không tìm thấy game.',404);
 const admin=u.searchParams.get('admin')==='1',quest=cfg.match_variant==='quest';let page=quest?Math.max(0,Math.min(20000,parseInt(u.searchParams.get('page'),10)||0)):0;
 if(admin){const user=await account(req);if(!user)return fail('Vui lòng đăng nhập.',401);const owned=await c.from('settings').select('id').eq('id',cfg.id).eq('owner_id',user.id).maybeSingle();if(owned.error)throw Error();if(!owned.data)return fail('Không tìm thấy chiến dịch.',404);page=Math.max(0,Math.min(100000,Math.floor(Number(u.searchParams.get('page'))||0)));}
 const cutoff=new Date().toISOString();const {data:rows,error:rankError}=await c.rpc('match_report',{p_campaign:cfg.id,p_cutoff:cutoff,p_limit:admin||quest?50:20,p_offset:page*50});if(rankError)throw Error();
 const {count,error:countError}=await c.rpc('match_best',{p_campaign:cfg.id,p_cutoff:cutoff},{head:true,count:'exact'}).select('id');if(countError)throw Error();
 const {id,match_rewards,max_total_plays,...settings}=cfg;settings.published=cfg.active;settings.availability=matchAvailability(cfg);settings.active=settings.availability==='open';settings.rewardTiers=match_rewards.map(({from,to,name})=>({from,to,name}));
 return json({settings,total:count,rows:rows.map(r=>quest&&!admin?{rank:r.rank,score:r.score,phone:maskQuestPhone(r.phone)}:({rank:r.rank,phone:admin?r.phone:mask(r.phone),score:r.score,scoreAt:r.score_at,reward:r.reward,...(admin?{code:r.code,deliveredAt:r.delivered_at,origin:r.origin}: {})}))});
 }catch{return fail('Không tải được bảng xếp hạng.',503)}
}
export async function POST(req){
 const receivedAt=performance.now();const session=s=>({...publicSession(s),serverElapsedMs:performance.now()-receivedAt});
 try{
 if(Number(req.headers.get('content-length')||0)>4096)return fail('Yêu cầu quá lớn.');const raw=await req.text();if(raw.length>4096)return fail('Yêu cầu quá lớn.');let b;try{b=JSON.parse(raw)}catch{return fail('Yêu cầu không hợp lệ.')}
 if(!b||!validSlug(b.slug)||typeof b.id!=='string'||!devicePattern.test(b.id))return fail('Phiên không hợp lệ.');
 const c=db();
 if(b.action==='move'){
  if(!Number.isInteger(b.seq)||!Number.isInteger(b.a)||!Number.isInteger(b.b))return fail('Yêu cầu không hợp lệ.');
  const {data:s,error}=await c.from('match_sessions').select('id,campaign_id,board,score,seq,started_at,expires_at,settings!match_sessions_campaign_id_fkey!inner(slug,game_type,match_variant)').eq('id',b.id).eq('settings.slug',b.slug).eq('settings.game_type','match3').maybeSingle();if(error)throw Error();if(!s)return fail('Không tìm thấy phiên chơi.',404);
  if(Date.parse(s.expires_at)<=Date.now())return fail(messages.MATCH_ENDED,409);
  if(s.seq!==b.seq)return json({...session(s),conflict:true},409);
  const result=(s.settings.match_variant==='quest'?questMove:move)(s.board,randomBytes(4).readUInt32LE(),b.a,b.b);if(!result)return json({...session(s),invalid:true});
  const {data,error:moveError}=await c.rpc('match_move',{p_id:s.id,p_campaign:s.campaign_id,p_seq:s.seq,p_board:result.board,p_rng:result.rng,p_delta:result.score});
  if(moveError)return fail(messages[moveError.message]||'Không lưu được lượt ghép.',409);
  return json({...session(data),combo:result.combo,delta:result.score,stages:result.stages.slice(0,3).map(({removed,board,falls,delta,hammer,blast})=>({removed:[...removed],hammer,blast,board,falls,delta})),cooldownMs:Math.max(0,200-(Date.now()-Date.parse(data.score_at)))});
 }
 const {data:cfg,error}=await config(c,b.slug);if(error)throw Error();if(!cfg)return fail('Không tìm thấy game.',404);
 if(b.action==='start'){
  let phone=normalizePhone(b.phone);
  if(b.previousId!==undefined){
   if(typeof b.previousId!=='string'||!devicePattern.test(b.previousId)||b.previousId===b.id)return fail('Phiên chơi lại không hợp lệ.');
   const {data:previous,error}=await c.from('match_sessions').select('phone').eq('campaign_id',cfg.id).eq('id',b.previousId).lte('expires_at',new Date().toISOString()).maybeSingle();
   if(error)throw Error();
   if(!previous)return fail('Không tìm thấy lượt đã hoàn thành.',404);
   phone=previous.phone;
  }else if(!phone||b.consent!==true)return fail('Nhập số điện thoại hợp lệ và đồng ý thể lệ.');
  const widget=b.widgetToken?verifyWidgetToken(b.widgetToken,b.slug):null;if(b.widgetToken&&!widget)return fail('Phiên widget hết hạn.',403);
  const hashes=drawQuotaHashes(req,cfg.id,phone,b.deviceId);if(!hashes)return fail('Không xác minh được kết nối.',503);
  const quota=await c.rpc('consume_draw_quota',hashes);if(quota.error)throw Error();if(!quota.data)return fail('Quá nhiều yêu cầu. Vui lòng thử lại sau.',429);
  const state=createBoard(randomBytes(4).readUInt32LE());
  const {data,error}=await c.rpc('match_start',{p_campaign:cfg.id,p_id:b.id,p_phone:phone,p_board:state.board,p_rng:state.rng,p_origin:widget?.origin||null});
  if(error)return fail(messages[error.message]||'Không bắt đầu được trò chơi.',409);return json(session(data));
 }
 const {data:s,error:readError}=await c.from('match_sessions').select('*').eq('id',b.id).eq('campaign_id',cfg.id).maybeSingle();if(readError)throw Error();if(!s)return fail('Không tìm thấy phiên chơi.',404);
 if(b.action==='status'){
  let result=null;
  if(Date.parse(s.expires_at)<=Date.now()){
   const {data:position,error}=await c.rpc('match_result',{p_campaign:cfg.id,p_id:s.id});if(error)throw Error();result=position;
  }
  const {data:award,error:awardError}=await c.from('match_awards').select('reward,delivered_at').eq('campaign_id',cfg.id).eq('session_id',result?.id??s.id).maybeSingle();if(awardError)throw Error();return json({...session(s),maskedPhone:cfg.match_variant==='quest'?maskQuestPhone(s.phone):undefined,rank:result?.rank??null,best:result?.best,used:result?.used,finalized:!!cfg.match_finalized_at,reward:award?.reward||null,delivered:!!award?.delivered_at});
 }
 return fail('Yêu cầu không hợp lệ.');
 }catch{return fail('Hệ thống chưa sẵn sàng.',503)}
}
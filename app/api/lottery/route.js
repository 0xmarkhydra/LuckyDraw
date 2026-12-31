import {account,db} from '../../../lib/db';
import {defaults,transition,audience} from '../../live/draw';
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const slugOf=req=>new URL(req.url).searchParams.get('campaign');
const valid=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,78}[a-z0-9]$/.test(s);

export async function GET(req){
 try{
  const slug=slugOf(req);
  if(!valid(slug))return json({error:'Đường dẫn không hợp lệ.'},400);
  const {data,error}=await db().from('settings').select('title,active,lottery_public').eq('slug',slug).eq('game_type','lottery').maybeSingle();
  if(error)throw error;
  if(!data)return json({error:'Không tìm thấy chương trình.'},404);
  return json({title:data.title,active:data.active,...(data.active?data.lottery_public:{})});
 }catch{return json({error:'Đang kết nối lại…'},503)}
}

export async function POST(req){
 try{
  const user=await account(req);
  if(!user)return json({error:'Đăng nhập lại để tiếp tục.'},401);
  const slug=slugOf(req);
  if(!valid(slug)||Number(req.headers.get('content-length'))>16000000)return json({error:'Kiểm tra đường dẫn và dung lượng tệp.'},400);
  const b=await req.json().catch(()=>null);
  if(!Number.isSafeInteger(b?.revision))return json({error:'Thiếu phiên bản.'},400);
  const c=db();
  const owned=query=>query.eq('slug',slug).eq('game_type','lottery').eq('owner_id',user.id);
  const {data:s,error}=await owned(c.from('settings').select('title,revision,active,lottery_state')).maybeSingle();
  if(error)throw error;
  if(!s)return json({error:'Không có quyền điều khiển.'},403);
  const stale=()=>json({error:'Phiên vừa thay đổi. Mở lại chiến dịch để đồng bộ.'},409);
  if(s.revision!==b.revision)return stale();
  const state=s.lottery_state||{config:{...defaults,title:s.title},session:1,wins:[],open:0};
  let next;
  try{next=transition({...state,active:s.active},b.action,b.action==='select'?b.prize:b.config)}
  catch(e){return json({error:e.message},400)}
  const {data, error:updateError}=await owned(c.from('settings').update({
   lottery_state:next,lottery_public:audience(next),title:next.config.title,active:next.active
  })).eq('revision',s.revision).select('revision').maybeSingle();
  if(updateError)throw updateError;
  if(!data)return stale();
  return json({...next,revision:data.revision});
 }catch{return json({error:'Không lưu được. Mở lại chiến dịch để kiểm tra.'},503)}
}

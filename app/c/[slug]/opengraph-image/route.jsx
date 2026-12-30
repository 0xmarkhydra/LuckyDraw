import {siteOrigin,questImage} from '../../../../lib/campaign-seo';
import {db} from '../../../../lib/db';
import {shareImage} from '../../../../lib/share-image';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req,{params}){const {slug}=await params;if(!/^[a-z0-9][a-z0-9-]{0,78}[a-z0-9]$/.test(slug))return new Response(null,{status:404});const {data,error}=await db().from('settings').select('title,game_type,wheel_variant,match_variant').eq('slug',slug).maybeSingle();if(error)return new Response(null,{status:503});if(!data)return new Response(null,{status:404});if(data.game_type==='match3'&&data.match_variant==='quest')return Response.redirect(siteOrigin()+questImage);return shareImage(data.title.slice(0,95),data.game_type==='match3'?'CANDY MATCH · GHÉP KẸO':data.wheel_variant==='lottery'||data.game_type==='lottery'?'LUCKY DRAW · QUAY SỐ':'VÒNG QUAY MAY MẮN',data.game_type==='match3')}
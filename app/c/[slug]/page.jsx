import {cache} from 'react';
import {notFound} from 'next/navigation';
import MatchGame from '../../match-game';
import Home from '../../game-client';
import Live from '../../live/stage';
import {db} from '../../../lib/db';
import {siteOrigin,campaignSeo,gameMetadata,gameJsonLd} from '../../../lib/campaign-seo';
export const dynamic='force-dynamic';
const getCampaign=cache(async slug=>{
 if(!/^[a-z0-9][a-z0-9-]{0,78}[a-z0-9]$/.test(slug))return null;
 const c=db(),{data,error}=await c.from('settings').select('id,slug,title,description,active,starts_at,ends_at,results_date,max_plays_per_phone,play_period,max_wins_per_phone,max_total_plays,game_type,wheel_variant,match_variant,match_seconds,match_finalized_at').eq('slug',slug).maybeSingle();
 if(error)throw Error('Không tải được chiến dịch');
 if(!data)return null;
 return data;
});
export async function generateMetadata({params}){
 const {slug}=await params,cfg=await getCampaign(slug);
 if(!cfg)return {title:'Không tìm thấy chiến dịch | LuckyDraw',robots:{index:false,follow:false}};
 return gameMetadata(campaignSeo(cfg,siteOrigin()));
}
export default async function CampaignPage({params}){
 const {slug}=await params,cfg=await getCampaign(slug);if(!cfg)notFound();
 const schema=<script type="application/ld+json" dangerouslySetInnerHTML={{__html:gameJsonLd(campaignSeo(cfg,siteOrigin()))}}/>;
 if(cfg.game_type==='lottery'){const {id,max_total_plays,...settings}=cfg;return <>{schema}<Live key={slug} watch={slug} title={settings.title}/></>;}
 if(cfg.game_type==='match3'){const {id,max_total_plays,...settings}=cfg;return <>{schema}<MatchGame key={slug} slug={slug} initial={settings}/></>;}
 const {data:prizes,error}=await db().from('prizes').select('id,name').eq('campaign_id',cfg.id).order('id');if(error)throw Error('Không tải được phần thưởng');
 const {id,max_total_plays,...settings}=cfg;
 return <>{schema}<Home key={slug} campaignSlug={slug} initial={{settings,prizes}}/></>;
}

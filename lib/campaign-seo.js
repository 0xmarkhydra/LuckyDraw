// Canonical links must not be derived from untrusted request headers.
import {PUBLIC_ORIGIN} from './public-origin.js';
export function siteOrigin(env=process.env){
 for(const value of [env.APP_PUBLIC_URL,PUBLIC_ORIGIN]){
  if(!value)continue;
  try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash)return u.origin}catch{}
 }
 return PUBLIC_ORIGIN;
}
export function gameMetadata({title,description,url,image,game,icon,index=true}){
 return {title,description,applicationName:game,icons:{icon,apple:icon},
  alternates:{canonical:url},robots:{index,follow:index},
  openGraph:{type:'website',locale:'vi_VN',siteName:game,title,description,url,images:[{url:image,width:1200,height:630,alt:title}]},
  twitter:{card:'summary_large_image',title,description,images:[image]}};
}

export const questImage='/quest/tet/share.jpg?v=2';
export function questSeo(origin,seconds=90){
 return {game:'Ghép Lộc Đón Xuân',icon:'/quest/tet/icon.png?v=2',image:origin+questImage,
  description:'Đón Tết cùng cú Reka và Archimedes Books! Chọn một trong 4 miền tri thức, ghép hình và lập kỷ lục trong '+seconds+' giây.'};
}

export function campaignSeo(cfg,origin){
 const url=origin+'/c/'+encodeURIComponent(cfg.slug),name=cfg.title.trim();
 const match=cfg.game_type==='match3',quest=match&&cfg.match_variant==='quest';
 const tet=quest&&questSeo(origin,cfg.match_seconds||90);
 const game=quest?tet.game:match?'Candy Match':cfg.wheel_variant==='lottery'||cfg.game_type==='lottery'?'Lucky Draw':'Vòng quay may mắn';
 const same=name.toLowerCase()===game.toLowerCase();
 const title=game+(quest&&(same||name===cfg.slug||name==='Knowledge Quest')?' | Archimedes Books':same?'':' | '+name);
 const seconds=cfg.match_seconds||90;
 const intro=quest?tet.description:
  match?'Thử tài ghép kẹo trong '+seconds+' giây, tạo combo và chinh phục bảng xếp hạng Candy Match.':
  'Quay vòng quay may mắn, thử vận may và nhận quà cùng LuckyDraw.';
 const custom=(cfg.description||'').replace(/\s+/g,' ').trim();
 const defaults=['Thử vận may và nhận quà!','Cùng Reka ghép biểu tượng tri thức và chinh phục Top 20.'];
 const description=(intro+(custom&&!defaults.includes(custom)?' '+custom:'')).slice(0,160);
 const index=!!cfg.active&&!cfg.match_finalized_at&&(!cfg.ends_at||Date.parse(cfg.ends_at)>Date.now());
 const icon=quest?tet.icon:match?'/candy.png':'/wheel.png';
 const image=quest?tet.image:url+'/opengraph-image?game='+(match?'candy':'wheel');
 return {title,description,url,index,image,game,icon,genre:match?'Ghép hình':cfg.wheel_variant==='lottery'||cfg.game_type==='lottery'?'Lucky Draw':'Vòng quay may mắn'};
}
export function homeSeo(origin){const title='LuckyDraw – Nền tảng minigame marketing cho doanh nghiệp',description='Tạo vòng quay may mắn, Candy Match và Ghép Lộc Đón Xuân không cần code. Quản lý quà, voucher, bảng xếp hạng, dữ liệu người chơi và nhúng minigame vào website.',image=origin+'/opengraph-image';return {metadataBase:new URL(origin),title,description,alternates:{canonical:origin+'/'},robots:{index:true,follow:true},openGraph:{type:'website',locale:'vi_VN',siteName:'LuckyDraw',title,description,url:origin+'/',images:[{url:image,width:1200,height:630,alt:title}]},twitter:{card:'summary_large_image',title,description,images:[image]}}}

export function gameJsonLd({title,url,description,image,genre='Ghép hình'}){
 return JSON.stringify({'@context':'https://schema.org','@type':'VideoGame',name:title,url,description,image,inLanguage:'vi',genre,gamePlatform:'Web',isAccessibleForFree:true}).replaceAll('<','\\u003c');
}

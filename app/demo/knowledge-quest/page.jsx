import Quest from './quest';
import {siteOrigin,questMetadata} from '../../../lib/campaign-seo';

const origin=siteOrigin();
const url=origin+'/demo/knowledge-quest';
const title='Knowledge Quest – Ghép hình cùng Reka | Archimedes Books';
const description='Chọn một trong 4 miền tri thức, ghép 3 hình giống nhau và tạo combo trong 90 giây. Chơi miễn phí cùng cú tuyết Reka, lập kỷ lục và tranh hạng ẩn danh.';
export const metadata=questMetadata({title,description,url},origin);
const game={'@context':'https://schema.org','@type':'VideoGame',name:'Knowledge Quest',url,description,image:origin+'/quest/share.jpg',inLanguage:'vi',genre:'Ghép hình',gamePlatform:'Web',isAccessibleForFree:true};
export default function Page(){return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(game).replaceAll('<','\\u003c')}}/><Quest/></>}

import Quest from './quest';
import {siteOrigin,gameMetadata,gameJsonLd} from '../../../lib/campaign-seo';

const origin=siteOrigin();
const url=origin+'/demo/knowledge-quest';
const title='Knowledge Quest – Ghép hình cùng Reka | Archimedes Books';
const description='Chọn một trong 4 miền tri thức, ghép 3 hình giống nhau và tạo combo trong 90 giây. Chơi miễn phí cùng cú tuyết Reka, lập kỷ lục và tranh hạng ẩn danh.';
export const metadata=gameMetadata({title,description,url,game:'Knowledge Quest',icon:'/quest/reka.png',image:origin+'/quest/share.jpg'});
const game=gameJsonLd({title:'Knowledge Quest',url,description,image:origin+'/quest/share.jpg'});
export default function Page(){return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:game}}/><Quest/></>}

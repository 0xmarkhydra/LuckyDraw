import Quest from './quest';
import {siteOrigin,questSeo,gameMetadata,gameJsonLd} from '../../../lib/campaign-seo';

const origin=siteOrigin();
const url=origin+'/demo/knowledge-quest';
const info=questSeo(origin);
const seo={...info,url,title:info.game+' | Archimedes Books'};
export const metadata=gameMetadata(seo);
const game=gameJsonLd(seo);
export default function Page(){return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:game}}/><Quest/></>}

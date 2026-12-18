import test from 'node:test';import assert from 'node:assert/strict';import {clockSample,animationStages} from '../lib/match-timing.js';import {campaignSeo,homeSeo,siteOrigin} from '../lib/campaign-seo.js';
test('server processing is not charged as network transit',()=>{const v=clockSample(null,{expiry:60000,serverNow:1000,rtt:850,serverElapsed:800,now:900});assert.equal(v.at,59875);assert.equal(v.network,50)});
test('slower samples do not shorten an ongoing round',()=>{const prev=clockSample(null,{expiry:60000,serverNow:1000,rtt:100,serverElapsed:80,now:1000});assert.equal(clockSample(prev,{expiry:60000,serverNow:15000,rtt:900,serverElapsed:300,now:15000}),prev)});
test('better sample improves estimate; new round resets',()=>{const prev=clockSample(null,{expiry:60000,serverNow:1000,rtt:300,serverElapsed:100,now:1000});assert.equal(clockSample(prev,{expiry:60000,serverNow:10000,rtt:50,serverElapsed:40,now:10000}).at,59995);assert.equal(clockSample(prev,{expiry:120000,serverNow:60000,rtt:400,now:60000}).expiry,120000)});
test('limit visual cascades without modifying engine results',()=>{const stages=[{delta:30},{delta:60},{delta:90}];assert.equal(animationStages(stages,3).length,2);assert.equal(stages.length,3)});
test('SEO distinguishes game type and closed campaign',()=>{const cfg={slug:'test',title:'Test',game_type:'match3',active:true};const origin=siteOrigin({});assert.equal(origin,'https://lucky.codelocal.cloud');assert.match(campaignSeo(cfg,origin).description,/ghép kẹo/);assert.match(campaignSeo({...cfg,game_type:'wheel'},origin).description,/thử vận may/);assert.equal(campaignSeo({...cfg,match_finalized_at:'2026-01-01'},origin).index,false);assert.match(homeSeo(origin).description,/Candy Match/)});

test('same campaign name, different game previews',()=>{
 const base={title:'Tháng 12',slug:'thang-12',description:'Thử vận may và nhận quà!',active:true};
 const games=[{game_type:'wheel'},{game_type:'match3',match_seconds:120},{game_type:'match3',match_variant:'quest'}];
 const pages=games.map(g=>campaignSeo({...base,...g},siteOrigin({})));
 for(const key of ['image','icon','title','description'])assert.equal(new Set(pages.map(p=>p[key])).size,3);
 assert.match(pages[1].description,/120 giây/);
 assert.doesNotMatch(pages[1].description,/vận may/);
});

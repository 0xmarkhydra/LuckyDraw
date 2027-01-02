import test from 'node:test';
import assert from 'node:assert/strict';
import {entries,transition,available,defaults,samplePrizes,prizeTiers,audience} from '../app/live/draw.js';
test('range keeps zero padding and prefix',()=>assert.deepEqual(entries({mode:'range',start:'001',end:'003',prefix:'KV-'}).map(x=>x.code),['KV-001','KV-002','KV-003']));
test('rejects duplicate and invalid codes',()=>{assert.throws(()=>entries({mode:'list',list:'A A'}),/Trùng mã/);assert.throws(()=>entries({mode:'list',list:'A/1'}),/Mã cần/)});
test('person entries preserve metadata',()=>assert.deepEqual(entries({mode:'person',people:[{name:'A',unit:'U',dept:'D',code:'0001'}]}),[{name:'A',unit:'U',dept:'D',code:'0001'}]));
test('host transitions start, confirm and removes code',()=>{const config={mode:'range',start:'001',end:'001',prefix:'',title:'Tết',prize:'Lì xì',manual:false};let s={config,session:1,wins:[],active:true,pending:null,open:0};s=transition(s,'start');assert.equal(s.pending.code,'001');s=transition(s,'stop');assert.equal(s.open,0);s=transition(s,'confirm');assert.equal(s.wins[0].code,'001');assert.equal(available(s).length,0)});
test('manual mode stops one reel per click',()=>{const config={mode:'range',start:'001',end:'001',prefix:'',title:'Tết',prize:'Lì xì',manual:true};let s={config,session:1,wins:[],active:true,pending:null,open:0};s=transition(s,'start');assert.equal(s.open,3);s=transition(s,'stop');assert.equal(s.open,2);s=transition(s,'stop');assert.equal(s.open,1);s=transition(s,'stop');assert.equal(s.open,0)});

test('19 awards: cancel, switch, advance, finish and reset',()=>{
 const initial={config:defaults,session:1,wins:[],active:true,open:0};
 const config={...defaults,prizes:samplePrizes};
 assert.throws(()=>transition(initial,'save',{...config,end:'018'}),/vượt/);
 assert.throws(()=>transition(initial,'save',{...config,prizes:[samplePrizes[0],samplePrizes[0]]}),/Trùng/);
 let s=transition(initial,'save',config);
 s=transition(s,'select','Giải đặc biệt');
 s=transition(s,'start');
 assert.throws(()=>transition(s,'select','Giải ba'));
 s=transition(s,'cancel');
 assert.equal(prizeTiers(s)[3].left,1);
 for(let i=0;i<19;i++){
  const prize=s.config.prize;
  s=transition(s,'start');
  while(s.open)s=transition(s,'stop');
  s=transition(s,'confirm');
  assert.equal(audience(s).prize,prize);
  if(i===0){
   assert.equal(s.config.prize,'Giải ba');
   assert.throws(()=>transition(s,'select','Giải đặc biệt'));
  }
  if(i===10)assert.equal(s.config.prize,'Giải nhì');
 }
 assert.equal(new Set(s.wins.map(w=>w.code)).size,19);
 assert.deepEqual(prizeTiers(s).map(p=>p.left),[0,0,0,0]);
 assert.throws(()=>transition(s,'start'),/đủ/);
 s=transition(s,'reset');
 assert.deepEqual(prizeTiers(s).map(p=>p.left),[10,5,3,1]);
 assert.equal(s.wins.length,19);
});

test('event defaults: reveal one character from the right, publish only on confirmation',()=>{
 let s={config:{...defaults,mode:'list',list:'A002'},session:1,active:true,wins:[],open:0};
 s=transition(s,'start');
 for(const [open,suffix] of [[3,'2'],[2,'02'],[1,'002'],[0,'002']]){
  s=transition(s,'stop');
  const view=audience(s);
  assert.equal(view.open,open);
  assert.equal(view.suffix,suffix);
  assert.equal(view.waiting,open===0);
  assert.equal(view.result,'');
  if(open)assert.throws(()=>transition(s,'confirm'));
 }
 assert.equal(audience(transition(s,'confirm')).result,'A002');
});

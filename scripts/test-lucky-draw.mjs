import test from 'node:test';
import assert from 'node:assert/strict';
import {entries,transition,available} from '../app/live/draw.js';
test('range keeps zero padding and prefix',()=>assert.deepEqual(entries({mode:'range',start:'001',end:'003',prefix:'KV-'}).map(x=>x.code),['KV-001','KV-002','KV-003']));
test('rejects duplicate and invalid codes',()=>{assert.throws(()=>entries({mode:'list',list:'A A'}),/Trùng mã/);assert.throws(()=>entries({mode:'list',list:'A/1'}),/Mã cần/)});
test('person entries preserve metadata',()=>assert.deepEqual(entries({mode:'person',people:[{name:'A',unit:'U',dept:'D',code:'0001'}]}),[{name:'A',unit:'U',dept:'D',code:'0001'}]));
test('host transitions start, confirm and removes code',()=>{const config={mode:'range',start:'001',end:'001',prefix:'',title:'Tết',prize:'Lì xì',manual:false};let s={config,session:1,wins:[],active:true,pending:null,open:0};s=transition(s,'start');assert.equal(s.pending.code,'001');s=transition(s,'stop');assert.equal(s.open,0);s=transition(s,'confirm');assert.equal(s.wins[0].code,'001');assert.equal(available(s).length,0)});
test('manual mode stops one reel per click',()=>{const config={mode:'range',start:'001',end:'001',prefix:'',title:'Tết',prize:'Lì xì',manual:true};let s={config,session:1,wins:[],active:true,pending:null,open:0};s=transition(s,'start');assert.equal(s.open,3);s=transition(s,'stop');assert.equal(s.open,2);s=transition(s,'stop');assert.equal(s.open,1);s=transition(s,'stop');assert.equal(s.open,0)});

import assert from 'node:assert/strict';
import {createBoard,matches} from '../lib/match3.js';
import {questMove,questHint} from '../lib/quest.js';

import {campaignSeo} from '../lib/campaign-seo.js';
const seo=campaignSeo({title:'AB',slug:'ab',game_type:'match3',match_variant:'quest'},'https://example.com');
assert.equal(seo.title,'Ghép Lộc Đón Xuân | AB');
assert.doesNotMatch(seo.description,/kẹo/);

for(const [length,power,points] of [[3,null,30],[4,6,60],[5,8,100],[6,10,120],[7,10,120]]){
 const board=Array.from({length:64},(_,i)=>(i%8+2*(i>>3))%5);
 board.fill(5,0,length);board[2]=0;board[10]=5;
 const first=questMove(board,42,10,2).stages[0];
 assert.equal(first.delta,points);assert.equal(first.hammer,false);
 if(power)assert.equal(first.board[2],power);
}
for(const stem of [-1,1,-8,8]){
 const bar=Math.abs(stem)===1?8:1;
 const board=Array.from({length:64},(_,i)=>(i%8+2*(i>>3))%5);
 for(const offset of [-bar,bar,stem,2*stem,-stem])board[27+offset]=5;
 const first=questMove(board,42,27-stem,27).stages[0];
 assert.equal(first.removed.size,5);
 assert.deepEqual(first.board.filter(v=>v>=6),[10]);
}
// Seed 44: five in the left column plus a sixth touching the top.
const edge=createBoard(44);
for(const [a,b] of [[24,25],[25,24]]){
 const step=questMove(edge.board,edge.rng,a,b).stages[0];
 assert.deepEqual(step.removed,new Set([8,9,16,24,32,40]));
 assert.deepEqual(step.board.filter(v=>v>=6),[10]);
}
for(const [power,count] of [[6,8],[7,8],[9,9],[10,64]]){
 const {board}=createBoard(123);
 board[26]=power;
 const first=questMove(board,27,26,27).stages[0];
 assert.equal(first.removed.size,count);
}
for(const [a,b] of [[26,27],[27,26]]){
 const {board}=createBoard(123);
 board[26]=11;
 const hit=questMove(board,27,a,b).stages[0];
 assert.equal(hit.blast,'hammer');
 assert.deepEqual([...hit.removed].sort(),board.flatMap((v,i)=>v===board[27]||v===11?[i]:[]).sort());
 board[26]=10;
 const clear=questMove(board,27,a,b).stages[0];
 assert.equal(clear.blast,'reka');
 assert.equal(clear.removed.size,64);
 assert.equal(clear.delta,670);
 assert.ok(clear.board.every(v=>v>=0&&v<6));
}
const double=Array.from({length:64},(_,i)=>(i%8+2*(i>>3))%5);
double.splice(0,3,5,4,5);double.splice(8,3,4,5,4);
for(const length of [6,7,8]){
 const board=double.slice();
 if(length>=7)board[3]=5;
 if(length===8)board[11]=4;
 const result=questMove(board,42,1,9);
 assert.equal(result.stages[0].removed.size,length);
 assert.equal(missionGain(1,result.stages[0].before,1,0),0);
 assert.deepEqual(result.stages[0].board.filter(v=>v>=6),[11]);
 assert.equal(result.board.filter(v=>v===11).length,1);
 const hammer=result.board.indexOf(11);
 const hit=questMove(result.board,42,hammer,hammer^1);
 assert.ok(hit.stages[0].removed.has(hammer)&&hit.stages[0].removed.has(hammer^1));
}
const mixed=double.slice();
mixed[3]=mixed[4]=5;
assert.equal(questMove(mixed,42,1,9).stages[0].hammer,false);
let state=createBoard(968);
for(let i=0;i<250;i++){
 const pair=questHint(state.board);
 assert.ok(pair);
 state=questMove(state.board,state.rng,...pair);
 assert.equal(matches(state.board).size,0);
 assert.equal(state.score,state.stages.reduce((n,s)=>n+s.delta,0));
}

import {replayQuest} from '../lib/quest.js';
const initial=createBoard(19),pair=questHint(initial.board);
assert.equal(replayQuest(19,[pair]),questMove(initial.board,initial.rng,...pair).score);
assert.equal(replayQuest(19,[[0,63]]),null);
assert.equal(replayQuest(19,Array(601).fill(pair)),null);

import {missionGain} from '../lib/quest.js';
import {swap} from '../lib/match3.js';
for(const world of [1,2]){
 const board=Array.from({length:64},(_,i)=>(i%8+2*(i>>3))%5);
 for(const i of world===1?[16,17,19,26]:[17,19,26,34,10])board[i]=5;
 const hint=questHint(board,world);
 assert.equal(missionGain(world,swap(board,...hint),1,0),1);
 assert.ok(questMove(board,99,...hint));
 assert.equal(questHint(board,3),null);
}
assert.equal(missionGain(2,initial.board,2,100),0);
assert.equal(missionGain(2,initial.board,3,100),1);

import {gameJsonLd} from '../lib/campaign-seo.js';
const link=campaignSeo({title:'ssss',slug:'ssss',description:'</script>',match_seconds:60,game_type:'match3',match_variant:'quest'},'https://example.com');
assert.equal(link.title,'Ghép Lộc Đón Xuân | Archimedes Books');
assert.equal(link.image,'https://example.com/quest/tet/share.jpg?v=2');
assert.equal(link.icon,'/quest/tet/icon.png?v=2');
assert.match(link.description,/60 giây/);
assert.ok(!gameJsonLd(link).includes('<'));
assert.equal(JSON.parse(gameJsonLd(link)).url,'https://example.com/c/ssss');

import {maskQuestPhone} from '../lib/phone.js';
for(const phone of ['+84912345678','0912345678'])assert.equal(maskQuestPhone(phone),'09*****678');
assert.equal(maskQuestPhone('invalid'),'');
for(const [i,name] of ['row','column','color','area'].entries()){
 const {board}=createBoard(42);
 board[0]=6+i;
 assert.equal(questMove(board,42,0,1).stages[0].blast,name);
}

{
 const {board}=createBoard(42);
 assert.equal(questMove(board,42,0,63),null);
 board[0]=11;
 for(const target of [7,42,63]){
  const hit=questMove(board,42,0,target).stages[0];
  assert.equal(hit.blast,'hammer');
  assert.deepEqual(hit.removed,new Set(board.flatMap((v,i)=>i===0||v===board[target]?[i]:[])));
 }
 for(const target of [0,-1,64,1.5,'3'])assert.equal(questMove(board,42,0,target),null);
}

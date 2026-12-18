import assert from 'node:assert/strict';
import {createBoard,matches} from '../lib/match3.js';
import {questMove,questHint} from '../lib/quest.js';

import {campaignSeo} from '../lib/campaign-seo.js';
const seo=campaignSeo({title:'AB',slug:'ab',game_type:'match3',match_variant:'quest'},'https://example.com');
assert.match(seo.title,/Knowledge Quest/);
assert.doesNotMatch(seo.description,/kẹo/);

for(const [length,power,points] of [[3,null,30],[4,6,60],[5,8,100],[6,9,120],[7,10,120]]){
 const board=Array.from({length:64},(_,i)=>(i%8+2*(i>>3))%5);
 board.fill(5,0,length);board[2]=0;board[10]=5;
 const first=questMove(board,42,10,2).stages[0];
 assert.equal(first.delta,points);
 if(power)assert.equal(first.board[2],power);
}
for(const [power,count] of [[6,8],[7,8],[9,9],[10,5]]){
 const {board}=createBoard(123);
 board[26]=power;
 const first=questMove(board,27,26,27).stages[0];
 assert.equal(first.removed.size,count);
}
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

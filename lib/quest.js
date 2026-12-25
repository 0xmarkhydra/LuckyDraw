import {adjacent,createBoard,possible,refill,swap} from './match3.js';

export const questNames=['Sách','Bút chì','Bóng đèn','Máy tính','Địa cầu','Nguyên tử','Toán ngang','Toán dọc','Tiếng Anh','Tiếng Việt','Cú Tuyết Reka','Búa Archi'];
// 6/7: Toán ngang/dọc, 8: Anh, 9: Việt, 10: Reka, 11: Búa Archi.
export const realms=[
 {name:'Khám Phá',task:'Ghép 8 lượt',goal:8,delay:2500,guide:'Thực hiện 8 nước ghép hợp lệ. Hãy bắt đầu với 3 hình giống nhau trên một hàng hoặc cột.'},
 {name:'Tư Duy',task:'Ghép 4 tạo sách Toán',goal:1,delay:4500,guide:'Ghép 4 hình giống nhau theo hàng ngang hoặc dọc để tạo sách xanh.'},
 {name:'Sáng Tạo',task:'Ghép T/L hoặc combo ×3',goal:1,delay:6500,guide:'Ghép hình chữ T hoặc L, hoặc tạo 3 đợt ghép liên tiếp trong một nước đi (combo ×3).'},
 {name:'Chinh Phục',task:'Đạt 1.500 điểm',goal:1500,delay:0,guide:'Đạt 1.500 điểm trước khi hết giờ. Tự tìm nước đi và tận dụng vật phẩm để ghi điểm nhanh.'}
];

function target(board,world){
 const matches=groups(board);
 if(world===1){
  if(doubleMatch(matches))return false;
  expandClusters(board,matches);
 }
 return matches.some(g=>world===1?g.power===6||g.power===7:
  g.cells.size>=5&&new Set([...g.cells].map(i=>i%8)).size>1&&new Set([...g.cells].map(i=>i>>3)).size>1);
}

// Missions never change the board, RNG or ranked score.
export function missionGain(world,swapped,combo,points){
 if(world===0)return 1;
 if(world===3)return points;
 return Number((world===2&&combo>=3)||target(swapped,world));
}

export function questHint(board,world=0){
 if(world===3)return null;
 if(world===1||world===2){
  for(let a=0;a<64;a++)for(const b of [a+1,a+8]){
   if(adjacent(a,b)&&board[a]!==board[b]&&target(swap(board,a,b),world))return [a,b];
  }
 }
 const i=board.findIndex(v=>v>=6);
 return i<0?possible(board):[i,i^1];
}

const doubleMatch=matches=>matches.length===2&&matches.every(({cells})=>cells.size===3||cells.size===4);
function groups(board){
 const groups=[];
 for(const step of [1,8])for(let i=0;i<64;i++){
  const v=board[i],length=step===1?8-i%8:8-Math.floor(i/8);
  if(v>=6||length<3||(length<8&&board[i-step]===v))continue;
  const cells=[];
  while(cells.length<length&&board[i+step*cells.length]===v)cells.push(i+step*cells.length);
  if(cells.length<3)continue;
  const group={cells:new Set(cells),power:cells.length>=6?10:cells.length===5?8:cells.length===4?step===1?6:7:0};
  for(let j=groups.length-1;j>=0;j--){
   const cross=cells.find(c=>groups[j].cells.has(c));
   if(cross===undefined)continue;
   // A T meets the middle of exactly one line; L and + keep the gold book.
   const isT=(cells[1]===cross)!==(groups[j].cells.has(cross-1)&&groups[j].cells.has(cross+1));
   for(const c of groups[j].cells)group.cells.add(c);
   group.power=group.cells.size>=6||isT?10:9;
   groups.splice(j,1);
  }
  groups.push(group);
 }
 return groups;
}

function expandClusters(board,matches){
  // A sixth tile can touch the run without forming a second line of three.
  for(let k=0;k<matches.length;k++){
   const group=matches[k],connected=new Set(group.cells);
   for(const i of connected)for(const j of [i-1,i+1,i-8,i+8]){
    if(board[j]===board[i]&&adjacent(i,j))connected.add(j);
   }
   if(connected.size<6)continue;
   group.cells=connected;
   group.power=10;
   for(let j=matches.length-1;j>k;j--){
    if(connected.has(matches[j].cells.values().next().value))matches.splice(j,1);
   }
  }
}

export function questPair(board,a,b){
 return adjacent(a,b)||(Number.isInteger(a)&&a>=0&&a<64&&board[a]===11&&Number.isInteger(b)&&b>=0&&b<64&&a!==b);
}

export function questMove(input,seed,a,b){
 if(!questPair(input,a,b))return null;
 let board=swap(input,a,b);
 const rng={value:seed},stages=[];
 let score=0;
 for(let n=0;n<40;n++){
  const removed=new Set(),created=new Map();
  let delta=0;
  if(!n)for(const i of [a,b])if(board[i]>=6)removed.add(i);
  const matches=groups(board);
  const hammer=n===0&&doubleMatch(matches);
  let blast;
  if(!hammer)expandClusters(board,matches);
  for(const {cells,power} of matches){
   delta+=power>=9?120:power===8?100:power?60:30;
   for(const i of cells)removed.add(i);
   if(power&&!hammer){
    const mid=[...cells][Math.floor(cells.size/2)];
    created.set(!n&&cells.has(b)?b:!n&&cells.has(a)?a:mid,power);
   }
  }
  if(!removed.size)break;
  if(hammer)created.set(b,11);
  // Set iteration includes newly triggered books, each only once.
  for(const i of removed){
   const v=board[i];
   if(v<6)continue;
   const target=!n&&(i===a||i===b)?board[i===a?b:a]:-1;
   const color=target>=0&&target<6?target:board.find(x=>x<6);
   if(v===10){
    blast='reka';
    delta+=30;
    created.clear();
    for(let j=0;j<64;j++)removed.add(j);
    continue;
   }
   if(v===11){
    if(target>=0){
     if(blast!=='reka')blast='hammer';
     for(let j=0;j<64;j++)if(board[j]===target)removed.add(j);
    }
    continue;
   }
   blast??=['row','column','color','area'][v-6];
   for(let j=0;j<64;j++){
    const dx=Math.abs(j%8-i%8),dy=Math.abs((j>>3)-(i>>3));
    if(v===6?dy===0:v===7?dx===0:v===8?board[j]===color:Math.max(dx,dy)<=1)removed.add(j);
   }
  }
  if(!created.size&&!n&&(input[a]>=6||input[b]>=6))delta+=removed.size*10;
  delta+=Math.min(n,3)*20;
  score+=delta;
  const before=board.slice(),falls=Array(64).fill(0);
  for(const i of removed)board[i]=created.get(i)??-1;
  refill(board,rng,falls);
  stages.push({hammer,blast,before,removed,falls,board:board.slice(),delta});
 }
 if(!stages.length)return null;
 if(stages.length===40||!questHint(board)){
  const fresh=createBoard(rng.value);
  board=fresh.board;rng.value=fresh.rng;
 }
 return {board,rng:rng.value,score,stages,combo:stages.length};
}

// Demo rounds share a deterministic seed; never accept a browser score.
export function replayQuest(seed,moves){
 if(!Array.isArray(moves)||moves.length>600)return null;
 let game=createBoard(seed),score=0;
 for(const pair of moves){
  if(!Array.isArray(pair)||pair.length!==2)return null;
  game=questMove(game.board,game.rng,...pair);
  if(!game)return null;
  score+=game.score;
 }
 return score;
}

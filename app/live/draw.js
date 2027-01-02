export function entries(config){
 const {mode,start,end,prefix,list,people}=config;
 if(mode==='person') return people;
 let codes;
 if(mode==='range'){
  if(!/^\d{1,8}$/.test(start)||!/^\d{1,8}$/.test(end)||+end<+start||end-start>=50000) throw Error('Nhập khoảng số hợp lệ, tối đa 50.000 mã.');
  codes=Array.from({length:end-start+1},(_,i)=>prefix.trim()+String(+start+i).padStart(Math.max(start.length,end.length),'0'));
 }else codes=list.trim().split(/[\s,;]+/);
 return validate(codes.map(code=>({code})));
}
export function validate(rows){
 if(!rows.length||rows.length>50000) throw Error('Cần từ 1 đến 50.000 mã.');
 const seen=new Set();
 for(const row of rows){
  const {code}=row;
  if(!/^[\p{L}0-9-]{1,16}$/u.test(code)) throw Error('Mã cần 1–16 chữ, số hoặc dấu gạch ngang: '+code);
  if(seen.has(code)) throw Error('Trùng mã '+code);
  seen.add(code);
 }
 return rows;
}
export async function readPeople(file){
 if(file.size>10000000) throw Error('Tệp vượt 10 MB.');
 let rows=[];
 if(/\.xlsx$/i.test(file.name)){
  const {Workbook}=await import('exceljs');
  const book=new Workbook();
  await book.xlsx.load(await file.arrayBuffer());
  book.worksheets[0].eachRow(row=>{
   const values=[1,2,3,4].map(i=>row.getCell(i).text.trim());
   const cell=row.getCell(4);
   if(typeof cell.value==='number'&&Number.isInteger(cell.value))
    values[3]=values[3].padStart(/^0{2,16}$/.test(cell.numFmt)?cell.numFmt.length:4,'0');
   rows.push(values);
  });
 }else{
  const content=(await file.text()).trim();
  const separator=content.split(/\r?\n/)[0].match(/[;,\t]/)?.[0]||',';
  let field='',row=[],quoted=false;
  for(let i=0;i<=content.length;i++){
   const c=content[i]??'\n';
   if(c==='"'){
    if(quoted&&content[i+1]==='"'){field+='"';i++}
    else quoted=!quoted;
   }else if(!quoted&&(c===separator||c==='\n')){
    row.push(field.trim());field='';
    if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
   }else field+=c;
  }
  if(quoted) throw Error('Thiếu dấu nháy đóng trong CSV.');
 }
 const header=/^(mã|ma\b|code)/i.test(rows[0]?.[3]);
 if(header)rows.shift();
 return validate(rows.map((values,i)=>{
  if(values.length!==4||values.some(x=>!x))throw Error('Kiểm tra 4 cột ở dòng '+(i+(header?2:1)));
  const [name,unit,dept,code]=values;
  return {name,unit,dept,code};
 }));
}
export function pick(pool){
 const limit=2**32-2**32%pool.length;
 let n;
 do {n=crypto.getRandomValues(new Uint32Array(1))[0]}while(n>=limit);
 return pool[n%pool.length];
}

export const defaults={mode:'range',start:'001',end:'099',prefix:'',list:'A B C',people:[],title:'Hái Lộc Đầu Xuân',prize:'Giải nhất',manual:true};
export const samplePrizes=[{name:'Giải ba',count:10},{name:'Giải nhì',count:5},{name:'Giải nhất',count:3},{name:'Giải đặc biệt',count:1}];
export function prizeTiers({config,wins,session}){
 const counts=new Map();
 for(const win of wins)if(win.session===session)counts.set(win.prize,(counts.get(win.prize)||0)+1);
 return (config.prizes||[]).map(p=>({...p,left:p.count-(counts.get(p.name)||0)}));
}
export function available({config,wins,session}){
 const used=new Set(wins.filter(w=>w.session===session).map(w=>w.code));
 return entries(config).filter(r=>!used.has(r.code));
}
export function configure(input){
 const c={...defaults};
 for(const k of ['title','prize','mode','start','end','prefix','list']){
  if(typeof input?.[k]!=='string'||input[k].length>(k==='list'?900000:120))throw Error('Kiểm tra thông tin chương trình.');
  c[k]=input[k].trim();
 }
 if(!c.title||!c.prize||!['range','list','person'].includes(c.mode))throw Error('Điền tên chương trình và giải.');
 c.manual=input.manual!==false;
 if(input.prizes!==undefined){
  if(!Array.isArray(input.prizes)||!input.prizes.length||input.prizes.length>100)throw Error('Cần từ 1 đến 100 hạng giải.');
  const names=new Set();
  c.prizes=input.prizes.map(p=>{
   const name=typeof p?.name==='string'?p.name.trim():'';
   if(!name||name.length>120||!Number.isSafeInteger(p.count)||p.count<1||p.count>50000)throw Error('Kiểm tra tên và số người trúng từng giải.');
   if(names.has(name.toLowerCase()))throw Error('Trùng tên giải: '+name);
   names.add(name.toLowerCase());
   return {name,count:p.count};
  });
  c.prize=c.prizes[0].name;
 }
 if(c.mode==='person'){
  if(!Array.isArray(input.people)||input.people.length>50000)throw Error('Kiểm tra danh sách cá nhân.');
  c.people=validate(input.people.map(row=>{
   const person={};
   for(const k of ['name','unit','dept','code']){
    if(typeof row?.[k]!=='string'||!row[k].trim()||row[k].length>160)throw Error('Kiểm tra 4 cột trong danh sách.');
    person[k]=row[k].trim();
   }
   return person;
  }));
 }
 entries(c);
 return c;
}
export function transition(state,action,input){
 const {config,session,wins,pending,open}=state;
 const tiers=prizeTiers(state);
 const current=tiers.find(p=>p.name===config.prize);
 if(!pending){
  if(action==='save'){
   const next=configure(input);
   if(config.prizes&&!next.prizes)throw Error('Thiếu cơ cấu giải thưởng.');
   if(next.prizes){
    const rows=prizeTiers({...state,config:next});
    if(rows.some(p=>p.left<0)||tiers.some(p=>p.left<p.count&&!rows.some(r=>r.name===p.name)))throw Error('Không thể xóa, đổi tên hoặc giảm số suất dưới số đã trao.');
    if(rows.reduce((sum,p)=>sum+p.left,0)>available({...state,config:next}).length)throw Error('Số suất chưa trao vượt số mã còn lại.');
    next.prize=rows.find(p=>p.left>0)?.name||next.prize;
   }
   return {...state,config:next,result:null};
  }
  if(action==='select'){
   if(!tiers.some(p=>p.name===input&&p.left>0))throw Error('Giải không còn suất.');
   return {...state,config:{...config,prize:input},result:null};
  }
  if(action==='reset')return {...state,session:session+1,result:null,config:{...config,prize:tiers[0]?.name||config.prize}};
  if(action==='publish'||action==='pause')return {...state,active:action==='publish'};
  if(action==='start'&&state.active){
   if(config.prizes&&!current?.left)throw Error('Giải đã đủ người trúng.');
   const pool=available(state);
   if(!pool.length)throw Error('Đã quay hết mã.');
   const next=pick(pool);
   return {...state,pending:next,open:[...next.code].length,result:null};
  }
 }else if(action==='stop'&&open){
  return {...state,open:config.manual?open-1:0};
 }else if(action==='cancel')return {...state,open:0,pending:null};
 else if(action==='confirm'&&!open){
  const result={...pending,session,prize:config.prize,title:config.title,at:new Date().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})};
  const index=tiers.indexOf(current);
  const next=current?.left===1?[...tiers.slice(index+1),...tiers.slice(0,index)].find(p=>p.left>0):null;
  return {...state,config:next?{...config,prize:next.name}:config,pending:null,result,wins:[result,...wins]};
 }
 throw Error('Lượt quay đã thay đổi. Kiểm tra lại.');
}
export function audience(state){
 const {config,session,open,pending,result,wins}=state;
 return {prize:result?.prize||config.prize,session,count:available(state).length,mode:config.mode,
  width:[...(pending?.code||result?.code||entries(config)[0].code)].length,
  open,waiting:!!pending&&!open,suffix:pending&&config.manual?[...pending.code].slice(open||1).join(''):'',
  result:result?.code||'',history:wins.filter(w=>w.session===session).map(({code,prize})=>({code,prize}))};
}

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

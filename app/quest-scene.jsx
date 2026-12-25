import {useState,useEffect,useRef} from 'react';
import {questNames,realms,missionGain} from '../lib/quest';
import {Play,RotateCw,VolumeX,Volume2,House,Trophy,X,CircleHelp} from 'lucide-react';
import './quest-scene.css';

const fmt=n=>n==null?'—':n.toLocaleString('vi-VN');
export function ScoreCounter({value,from=value}){const [shown,setShown]=useState(from),previous=useRef(from);useEffect(()=>{const start=previous.current;if(start===value)return;if(value<start||window.matchMedia('(prefers-reduced-motion: reduce)').matches){previous.current=value;setShown(value);return}let raf;const begin=performance.now();function tick(now){const p=Math.min(1,(now-begin)/220),n=Math.round(start+(value-start)*(1-Math.pow(1-p,3)));previous.current=n;setShown(n);if(p<1)raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[value]);return <strong aria-label={fmt(value)+' điểm'}>{fmt(shown)}</strong>}
export function useMission(key){
 const [world,setWorld]=useState(0),[count,setCount]=useState(0);
 useEffect(()=>{
  if(!key)return;
  try{
   const saved=JSON.parse(sessionStorage.getItem(key));
   if(saved&&realms[saved.world]&&Number.isInteger(saved.count)){
    setWorld(saved.world);setCount(saved.count);
   }
  }catch{}
 },[key]);
 function update(index,value){
  setWorld(index);setCount(value);
  if(key)try{sessionStorage.setItem(key,JSON.stringify({world:index,count:value}))}catch{}
 }
 return {world,count,choose:index=>update(index,0),reset:()=>update(world,0),
  advance:(board,combo,points)=>update(world,Math.min(realms[world].goal,count+missionGain(world,board,combo,points)))};
}
const items=[6,8,9,11,10];
const effects=['book-blue','book-blue','book-red','book-gold','snow','hammer'];
const blasts={row:[6,'Quét ngang'],column:[7,'Quét dọc'],color:[8,'Xóa cùng loại'],area:[9,'Nổ vùng 3 × 3'],hammer:[11,'Búa Archi · Phá cùng loại'],reka:[10,'Reka · Nổ toàn bàn']};
const titles=['Sách xanh','Sách xanh','Sách đỏ','Sách vàng','Cú tuyết Reka','Búa Archi'];
const tips=['Ghép 4 ô thẳng hàng. Sách ↔ xóa một hàng, ↕ xóa một cột.','Ghép 4 ô dọc. Đổi sách ↕ để xóa cả cột.','Ghép 5 ô thẳng hàng. Đổi sách với hình muốn xóa trên toàn bàn.','Ghép 5 ô hình L hoặc dấu +. Đổi sách để xóa vùng 3 × 3.','Ghép 5 ô chữ T hoặc từ 6 ô cùng loại nối cạnh có một hàng 3. Đổi cú để nổ toàn bàn và cộng thêm 30 điểm.','Một lần đổi tạo hai nhóm 3 + 3, 3 + 4 hoặc 4 + 4 sẽ nhận búa. Kéo búa đến ô bất kỳ hoặc chạm búa rồi chạm ô đích để xóa tất cả hình cùng loại.'];
export function QuestRules({limit=5,daily=true,demo=false,endsAt,resultsDate,duration=90}){
 const end=Date.parse(endsAt);
 const vnTime=(ms,seconds=false)=>new Date(ms).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',second:seconds?'2-digit':undefined,day:'2-digit',month:'2-digit',year:'numeric',hourCycle:'h23'});
 return <div className="qs-terms">
 {demo&&<p><strong>Bản chơi thử:</strong> Không cần SĐT, không trừ lượt thật. Thể lệ dưới đây áp dụng cho chiến dịch chính thức.</p>}
 <h3>Hướng dẫn chơi</h3>
 <p>Vuốt hoặc chạm lần lượt hai ô cạnh nhau để đổi chỗ. Ghép ít nhất 3 hình giống nhau theo hàng ngang hoặc dọc để ghi điểm.</p>
 <h3>Tạo và dùng vật phẩm</h3>
 <p>Đổi sách hoặc cú với ô bên cạnh để kích hoạt. Riêng búa có thể chọn bất kỳ ô nào. Chạm biểu tượng dưới bàn chơi để xem lại cách dùng.</p>
 {items.map(v=><div className="qs-recipe" key={v}><img src={'/quest/'+effects[v-6]+'.webp'} alt=""/><p><strong>{titles[v-6]}</strong> · {tips[v-6]}</p></div>)}
 <h3>1. Đối tượng tham gia</h3>
 <p>Tất cả người chơi yêu thích các trò chơi trí tuệ và muốn thử sức cùng Archimedes Books đều có thể tham gia.</p>
 <h3>2. Lượt chơi</h3>
 <p>Mỗi số điện thoại được nhận {limit} lượt chơi {daily?'mỗi ngày. Lượt chơi được làm mới lúc 0 giờ hằng ngày (giờ Việt Nam).':'trong chiến dịch.'}</p>
 {Number.isFinite(end)&&<p>Chơi đến hết <strong>{vnTime(end-1)}</strong> (giờ Việt Nam). Lượt cuối bắt đầu chậm nhất lúc {vnTime(end-duration*1000,true)}.</p>}
 {resultsDate&&<p>Công bố kết quả ngày <strong>{resultsDate.split('-').reverse().join('/')}</strong>.</p>}
 <h3>3. Cách tính điểm và xếp hạng</h3>
 <p>Hệ thống tự động ghi nhận điểm số sau mỗi lượt chơi. Với mỗi số điện thoại, hệ thống sẽ lưu lại mức điểm cao nhất trong các lượt chơi, làm căn cứ xét thứ hạng.</p>
 {limit>1&&<p>Người chơi có thể tham gia nhiều lượt trong ngày để cải thiện thành tích và nâng cao thứ hạng trên bảng xếp hạng.</p>}
 <h3>4. Bảo mật thông tin</h3>
 <p>Số điện thoại được cung cấp khi tham gia trò chơi được bảo mật và chỉ sử dụng cho mục đích quản lý lượt chơi, ghi nhận kết quả và xếp hạng.</p>
 <p>Archimedes Books cam kết bảo vệ thông tin cá nhân của người chơi theo quy định hiện hành.</p>
 <h3>5. Quy định chung</h3>
 <p>Mỗi số điện thoại tương ứng với một tài khoản tham gia trò chơi. Người chơi cần cung cấp số điện thoại chính xác để hệ thống ghi nhận kết quả. Mọi kết quả được ghi nhận trên hệ thống là căn cứ xác định thành tích và thứ hạng của người chơi.</p>
 <p>Chúc bạn có những phút giây vui chơi thú vị và chinh phục được những thành tích ấn tượng cùng Archimedes Books!</p>
 </div>
}
export function hammerTarget(e){
 const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]');
 return cell&&e.currentTarget.closest('.qs')?.contains(cell)?Number(cell.dataset.cell):-1;
}
export function QuestTile({value}){
 const item=value>7?value-1:value===7?6:value;
 return <><img className={'qs-item item'+item} draggable="false" alt="" src={'/quest/'+(item<6?'item'+item:effects[value-6])+'.webp'}/>{(value===6||value===7)&&<em>{value===6?'↔':'↕'}</em>}</>
}

export default function QuestScene({mission,selected,board,best,total,more,status,burst,screen,score,rank,rows,seconds,duration=90,sound,toggle,onStart,onTop,onClose,onHome=onClose,onLogout,onLogin,onHelp,disabled,label,children,note,canReplay=true}){
 const [tip,setTip]=useState(null),[choosing,choose]=useState(false);
 const {world,count}=mission,realm=realms[world];
 const progress=world===3?score:count;
 const done=progress>=realm.goal;
 useEffect(()=>{if(screen==='play')choose(false)},[screen]);
 useEffect(()=>{if(screen==='play')setTip(selected==null?null:board?.[selected])},[selected,screen]);
 const pick=choosing&&(screen==='home'||screen==='result'&&canReplay);
 useEffect(()=>{setTip(null)},[screen]);
 useEffect(()=>{
  if(tip==null)return;
  const timer=setTimeout(()=>setTip(null),4500);
  return ()=>clearTimeout(timer);
 },[tip]);
 const [reaction,react]=useState(false);
 useEffect(()=>{
  if(!burst){react(false);return}
  react(true);
  const timer=setTimeout(()=>react(false),700);
  return ()=>clearTimeout(timer);
 },[burst]);
 const homeButton=<button className="qs-back" aria-label="Về trang chủ" onClick={()=>{choose(false);onHome()}}><House/></button>;
 const blast=blasts[burst?.blast];
 const cell=burst?.cell??27;
 const combo=burst?.combo??burst?.level;
 const time=Math.min(duration,seconds);
 const clock=[Math.floor(time/60),time%60].map(n=>String(n).padStart(2,'0')).join(':');
 return <section key={pick?'pick':screen} className={'qs qs-'+(pick?'pick':screen)+' realm'+world} aria-label={screen==='top'?'Bảng xếp hạng Ghép Lộc Đón Xuân':screen==='result'?'Kết quả Ghép Lộc Đón Xuân':'Archimedes Books · Ghép Lộc Đón Xuân'}>
 {pick&&<>
 {homeButton}
 <h1>Chọn miền</h1>
 <div className="qs-cards">{realms.map(({name,guide,delay},i)=><div key={name}><button className="qs-land" disabled={disabled} onClick={()=>{mission.choose(i);onStart()}}>
 <img src={'/quest/tet/card'+i+'.webp'} alt=""/><span>Miền {name}</span><b>(Cấp độ {i+1})</b></button>
 <button className="qs-info" aria-label={'Thông tin miền '+name} aria-haspopup="dialog" onClick={e=>e.currentTarget.nextElementSibling.showModal()}>i</button>
 <dialog className="qs-detail" aria-label={'Miền '+name} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
 <article>
 <small>Cấp độ {i+1}</small>
 <h2>Miền {name}</h2>
 <div>{guide}</div>
 <footer>{delay?'Gợi ý sau '+(delay/1000).toLocaleString('vi-VN')+' giây nếu chưa đi.':'Không có gợi ý nước đi.'}</footer>
 <form method="dialog"><button>Quay lại chọn miền</button></form>
 </article>
 </dialog></div>)}</div>
 <p>{duration} giây · Cùng cách tính điểm, chung bảng xếp hạng</p>
 <button className="qs-rules" onClick={onHelp}>Hướng dẫn chơi</button>
 </>}
 {screen==='home'&&!pick&&<>
 {(onLogout||onLogin)&&<button className="qs-account" disabled={disabled&&!onLogout} onClick={onLogout||onLogin}>{onLogout?'Đăng xuất':'Đăng nhập'}</button>}
 <img className="qs-brand" src="/quest/brand.webp" alt="Archimedes Books"/>
 <img className="qs-title" src="/quest/tet/title.webp" alt="Ghép Lộc Đón Xuân"/>
 <img className="qs-hero" src="/quest/tet/reka.webp?v=2" alt="Reka"/>
 <button className="qs-help" onClick={onHelp}><CircleHelp/>Hướng dẫn chơi</button>
 <button className="qs-start" disabled={disabled} onClick={()=>choose(true)}><Play fill="currentColor"/>{label||'Bắt đầu'}</button>
 <button className="qs-ranks" onClick={onTop}><Trophy/>Bảng xếp hạng</button>
 </>}
 {screen==='play'&&<>
 <img className="qs-reader-owl" src={'/quest/tet/'+(reaction?'star':'reka')+'.webp?v=2'} alt="Reka"/>
 <button className="qs-audio" aria-pressed={sound} aria-label={sound?'Tắt âm':'Bật âm'} onClick={toggle}>{sound?<Volume2/>:<VolumeX/>}</button>
 <div className="qs-points"><ScoreCounter value={score}/></div>
 <strong className={time<=10?"qs-clock qs-urgent":"qs-clock"}  aria-label={'Thời gian '+clock}>{clock}</strong>
 <div className="qs-time"><i style={{width:100*time/duration+'%'}}/><span>★　★　★</span></div>
 {children}
 {blast&&<div key={'fx'+(burst.score??burst.key)} className={'qs-blast '+burst.blast} aria-hidden="true">
  {Array.from({length:24},(_,i)=><i key={i} style={{'--turn':i*137.5+'deg','--reach':(29+i%5*6)+'cqw'}}>{i%2?'✦':'✿'}</i>)}
  <img src={'/quest/'+effects[blast[0]-6]+'.webp'} alt=""/>
  <strong>{blast[1]}</strong>
 </div>}
 {burst&&<b className="qs-burst" aria-hidden="true" key={burst.score??burst.key} style={burst.blast?{left:"50%",top:"72%"}:{left:Math.min(79,Math.max(21,8+12*(cell%8)))+'%',top:(32+7*Math.floor(cell/8))+'%'}}>
 {!burst.blast&&burst.power!=null&&<img src={'/quest/'+effects[burst.power-6]+'.webp'} alt=""/>}
 {combo>1&&<small>Combo ×{combo}</small>}+{fmt(burst.points)}
 </b>}
 <div className="qs-tools">{items.map(v=><button key={v} aria-label={'Cách dùng '+titles[v-6]} aria-pressed={tip===v} onClick={()=>setTip(tip===v?null:v)}><img draggable="false" src={'/quest/'+effects[v-6]+'.webp'} alt=""/></button>)}</div>
 {tip!=null&&<button className="qs-tip" aria-live="polite" onClick={()=>setTip(null)}><strong>{titles[tip-6]||questNames[tip]}</strong> {tip<6?'Đổi hai ô liền kề để ghép ít nhất 3 hình giống nhau.':tips[tip-6]}</button>}
 </>}
 {!pick&&screen==='result'&&<>
 <img className="qs-winner" src="/quest/tet/star.webp?v=2" alt="Reka"/>
 <div className="qs-panel"><strong>Tuyệt vời!</strong><span>Điểm ván này</span><span>{best!=null?'Hạng theo kỷ lục '+fmt(best)+' điểm':'Hạng theo kỷ lục'}</span></div>
 <div className="qs-final"><ScoreCounter value={score} from={0}/></div><strong aria-label={rank?'Hạng '+rank:'Chưa xếp hạng'} className="qs-position">{rank?'#'+fmt(rank):'—'}</strong>
 <button className="qs-replay" onClick={canReplay?()=>choose(true):onStart} disabled={disabled}><RotateCw/>{label||'Chơi lại'}</button>
 <button className="qs-view" onClick={onTop}><Trophy/>Bảng xếp hạng</button>
 </>}
 {screen==='top'&&<>
 {homeButton}
 <button className="qs-close" onClick={onClose} aria-label="Đóng bảng xếp hạng"><X/></button>
 <h1><Trophy/> Bảng xếp hạng</h1>
 <div className="qs-record">
 <svg viewBox="0 0 100 96" aria-hidden="true"><defs><linearGradient id="medal" x2="0" y2="1"><stop stopColor="#fffbc2"/><stop offset=".55" stopColor="#ffda55"/><stop offset="1" stopColor="#ffa421"/></linearGradient></defs>
 <path d="M50 4 L65 32 96 37 74 59 79 91 50 76 21 91 26 59 4 37 35 32Z" stroke="#fff5b3" strokeWidth="5" strokeLinejoin="round" fill="url(#medal)"/></svg>
 <strong><small>Điểm cao nhất</small>{fmt(best??score)}</strong>
 <b>{rank?'Hạng '+fmt(rank):'Chưa xếp hạng'}</b>
 </div>
 <div className="qs-list" aria-label="Bảng xếp hạng chung" tabIndex={0}>
 <small>{status||"Bảng xếp hạng chung"}</small>
 {!status&&!rows.length&&<p>Chưa có lượt chơi hoàn thành.</p>}
 {rows.map(r=><div key={r.rank} className={rank===r.rank?'qs-me':''}><b>{r.rank}</b><span>{r.phone||(r.rank===rank?'Bạn':'Người chơi '+String(r.rank).padStart(2,'0'))}</span><b>{fmt(r.score)}</b></div>)}
 {rows.length<total&&<button className="qs-more" onClick={more}>Xem thêm</button>}
 </div>

 </>}
  {screen==='play'&&<small className="qs-realm">{status||'Miền '+realm.name}</small>}
 {screen==='play'&&<div className="qs-task" aria-live="polite">{done?'✓ Hoàn thành':realm.task} · {fmt(Math.min(progress,realm.goal))}/{fmt(realm.goal)}</div>}
 {!pick&&screen==='result'&&<div className="qs-task">{realm.name} · {done?'✓ Hoàn thành':fmt(progress)+' / '+fmt(realm.goal)}</div>}
 {!pick&&screen!=='play'&&note&&<small className="qs-note" title={note}>{note}</small>}
 </section>
}

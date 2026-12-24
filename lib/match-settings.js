// Field-scoped optimistic concurrency for the Match-3 wizard.
export const MATCH_FIELDS={info:['title','description','starts_at','ends_at'],rules:['match_seconds','max_plays_per_phone','play_period','results_date'],publish:['active']};
const same=(a,b)=>a===b;
export function matchPatch(current,scope,base,changes){
 let keys=MATCH_FIELDS[scope];
 // Older admin tabs only submitted duration and optionally the limit.
 if(scope==='rules'&&base&&changes&&!Object.hasOwn(base,'play_period')&&!Object.hasOwn(base,'results_date'))keys=keys.slice(0,Object.hasOwn(base,'max_plays_per_phone')?2:1);
 if(!Array.isArray(keys)||!base||!changes||typeof base!=='object'||typeof changes!=='object'||Array.isArray(base)||Array.isArray(changes))return {error:'INVALID_SETTINGS'};
 if(Object.keys(changes).some(k=>!keys.includes(k))||keys.some(k=>!Object.hasOwn(base,k)||!Object.hasOwn(changes,k)))return {error:'INVALID_SETTINGS'};
 if(scope==='rules'){
  const limit=changes.max_plays_per_phone;
  if(keys.includes('play_period')){
   if(!['daily','campaign'].includes(changes.play_period))return {error:'INVALID_SETTINGS'};
   const date=changes.results_date;
   if(date!==null&&(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))return {error:'INVALID_RESULTS_DATE'};
  }
  if(![60,90,120].includes(changes.match_seconds)||(keys.length>=2&&(!Number.isInteger(limit)||limit<1||limit>10000)))return {error:'INVALID_SETTINGS'};
 }
 const dirty=keys.filter(k=>!same(base[k],changes[k]));
 if(dirty.some(k=>!same(current[k],base[k])&&!same(current[k],changes[k])))return {error:'STALE_CONFIG'};
 const values={...current,...Object.fromEntries(dirty.map(k=>[k,changes[k]]))};
 if(values.results_date&&values.ends_at&&values.results_date<new Date(Date.parse(values.ends_at)+7*3600000).toISOString().slice(0,10))return {error:'INVALID_RESULTS_DATE'};
 return {values,changed:dirty.some(k=>!same(current[k],changes[k]))};
}
export function matchEdit(scope,base,draft){
 const keys=MATCH_FIELDS[scope];return {action:'match_patch',scope,base:Object.fromEntries(keys.map(k=>[k,base[k]])),changes:Object.fromEntries(keys.map(k=>[k,draft[k]]))};
}
export function rebaseMatchDraft(previous,draft,next){
 const keys=[...MATCH_FIELDS.info,...MATCH_FIELDS.rules];
 return {...next,...Object.fromEntries(keys.filter(k=>!same(previous[k],draft[k])).map(k=>[k,draft[k]]))};
}

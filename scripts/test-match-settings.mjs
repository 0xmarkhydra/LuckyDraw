import test from 'node:test';
import assert from 'node:assert/strict';
import {matchPatch,matchEdit,rebaseMatchDraft} from '../lib/match-settings.js';
const cfg={title:'Old',description:'',starts_at:null,ends_at:null,match_seconds:90,active:false,revision:1};
test('stale info changes and rule edits merge independently',()=>{const p=matchPatch({...cfg,title:'New',revision:2},'rules',{match_seconds:90},{match_seconds:120});assert.equal(p.values.title,'New');assert.equal(p.values.match_seconds,120);assert.equal(p.changed,true)});
test('concurrent edit of same field conflicts',()=>assert.equal(matchPatch({...cfg,match_seconds:60},'rules',{match_seconds:90},{match_seconds:120}).error,'STALE_CONFIG'));
test('retry of already applied choice is idempotent',()=>assert.equal(matchPatch({...cfg,match_seconds:120},'rules',{match_seconds:90},{match_seconds:120}).changed,false));
test('unchanged fields never overwrite concurrent updates',()=>{const e=matchEdit('info',cfg,{...cfg,title:'New'});const p=matchPatch({...cfg,description:'Other edit'},e.scope,e.base,e.changes);assert.equal(p.values.description,'Other edit');assert.equal(p.values.title,'New')});
test('publish does not overwrite game duration',()=>{const p=matchPatch({...cfg,match_seconds:120},'publish',{active:false},{active:true});assert.equal(p.values.match_seconds,120);assert.equal(p.values.active,true)});
test('reject fields outside scope',()=>assert.equal(matchPatch(cfg,'rules',{match_seconds:90},{match_seconds:120,active:true}).error,'INVALID_SETTINGS'));
test('rebase keeps unsaved duration while taking new metadata',()=>assert.deepEqual(rebaseMatchDraft(cfg,{...cfg,match_seconds:120},{...cfg,title:'New',revision:2}),{...cfg,title:'New',revision:2,match_seconds:120}));

test('daily policy and results date follow Vietnam time and preserve concurrent edits',()=>{
 const base={...cfg,ends_at:'2027-02-10T17:00:00Z',max_plays_per_phone:5,play_period:'campaign',results_date:null};
 function save(changes,current=base){
  const e=matchEdit('rules',base,{...base,...changes});
  return matchPatch(current,e.scope,e.base,e.changes);
 }
 assert.equal(save({results_date:'2027-02-10'}).error,'INVALID_RESULTS_DATE');
 assert.equal(save({results_date:'2027-02-29'}).error,'INVALID_RESULTS_DATE');
 assert.equal(save({play_period:'weekly'}).error,'INVALID_SETTINGS');
 const saved=save({play_period:'daily',results_date:'2027-02-11'},{...base,max_plays_per_phone:3}).values;
 assert.equal(saved.max_plays_per_phone,3);
 assert.equal(saved.play_period,'daily');
 assert.equal(save({results_date:'2027-02-12'},saved).error,'STALE_CONFIG');
 const clear=matchEdit('rules',saved,{...saved,results_date:null});
 assert.equal(matchPatch(saved,clear.scope,clear.base,clear.changes).values.results_date,null);
});

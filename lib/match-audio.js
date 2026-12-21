// Original short sound effects. Pre-render PCM once, no asset downloads.
export function createMatchAudio(ctx){
 const rate=ctx.sampleRate,buffers=new Map(),master=ctx.createGain();master.gain.value=.7;master.connect(ctx.destination);
 const cues={
  reka:[[350,0,.16,.36,55],[1100,.06,.15,.13,260],[240,.19,.37,.46,42],[784,.29,.18,.12],[1175,.35,.2,.1]],
  book:[[660,0,.18,.14],[988,.055,.17,.12],[1318,.11,.21,.1],[1976,.18,.22,.07]],
  hammer:[[700,0,.1,.18,140],[320,.08,.23,.37,52],[1046,.14,.15,.13],[1318,.2,.15,.12],[1568,.26,.17,.1]],
  select:[[660,0,.045,.12,540]],swap:[[480,0,.075,.15,780]],invalid:[[225,0,.09,.15,125]],start:[[523,0,.13,.18],[659,.09,.13,.16],[784,.18,.2,.15]],pop:[[880,0,.065,.20,420],[1320,.025,.10,.12,700]],fall:[[290,0,.055,.10,190]],tick:[[660,0,.07,.14]],urgent:[[880,0,.075,.18],[1046,.085,.07,.12]],finish:[[784,0,.17,.15],[659,.13,.18,.16],[523,.26,.32,.16]],combo:[[659,0,.12,.17],[880,.045,.15,.14],[1175,.10,.2,.12]]};
 function buffer(name,level=1){const pitch=name==='combo'?Math.pow(2,Math.min(4,level-2)/6):1,key=name+':'+pitch;if(buffers.has(key))return buffers.get(key);const notes=cues[name];if(!notes)return null;const len=Math.ceil((Math.max(...notes.map(n=>n[1]+n[2]))+.02)*rate),out=ctx.createBuffer(1,len,rate),pcm=out.getChannelData(0);for(const [hz,offset,length,amp,end] of notes){let phase=0;const start=Math.round(offset*rate),samples=Math.floor(length*rate);for(let i=0;i<samples&&start+i<len;i++){const t=i/rate,progress=t/length,frequency=(hz+((end??hz)-hz)*progress)*pitch;phase+=2*Math.PI*frequency/rate;const env=Math.min(1,t/.004)*Math.pow(Math.max(0,1-progress),2);pcm[start+i]+=amp*env*(Math.sin(phase)+.15*Math.sin(phase*2))}}buffers.set(key,out);return out}
 for(const name of Object.keys(cues))buffer(name,name==='combo'?2:1);
 return {play(name,level){if(ctx.state!=='running')return;const b=buffer(['row','column','color','area'].includes(name)?'book':name,level);if(!b)return;const source=ctx.createBufferSource();source.buffer=b;source.connect(master);source.onended=()=>source.disconnect();source.start()},mute(muted){master.gain.setTargetAtTime(muted?0:.7,ctx.currentTime,.012)},dispose(){master.disconnect()}};
}

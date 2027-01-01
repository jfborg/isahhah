import {CAP} from './program.js';
// One tick never crosses a phase boundary, counts hidden time, or exceeds the cap.
export function consumeTime(state,kind,elapsed){
 if(!Number.isFinite(elapsed)||elapsed<0||elapsed>2)return {...state,suspended:true};
 const active=Math.max(0,Math.min(CAP,state.active));
 const used=Math.max(0,Math.min(elapsed,state.remaining,kind==='rest'?Infinity:CAP-active));
 return {active:active+(kind==='rest'?0:used),rest:state.rest+(kind==='rest'?used:0),remaining:Math.max(0,state.remaining-used),suspended:false};
}

// One tone each second for the last five of every movement and every break.
export const beepDue=(second,last)=>second>0&&second<=5&&second!==last;

// Advance one occurrence only. Skipping never credits unperformed time.
export function advanceInterval(state,{skip=false}={}){
 const current=state.timeline[state.index];
 if(!current)return state;
 const index=state.index+1;
 const skipped=skip?[...(state.skipped??[]),{index:state.index,id:current.id??null,kind:current.kind,remaining:state.remaining}]:state.skipped??[];
 return {...state,index,remaining:state.timeline[index]?.seconds??0,skipped,lastBeep:null,prepare:false};
}
export function skippedSummary(skipped=[]){
 const breaks=skipped.filter(x=>x.kind==='rest').length,exercises=skipped.length-breaks;
 return [exercises?`${exercises} exercise${exercises===1?'':'s'}`:'',breaks?`${breaks} break${breaks===1?'':'s'}`:''].filter(Boolean).join(' and ')+(skipped.length?' skipped':'');
}
export function hasSkippedMovement(record){return (record.skipped??[]).some(x=>x.kind!=='rest');}

// Samples a movement, lets the upper body follow through, and solves the poses.
import {MOVES} from './moves.js';
import {follow,round} from './timing.js';
export const FPS=30;
const ARM=['fl','ab','ha','ro','el','pr','wf','sh','pt'];
export const cyclesOf=m=>m.cycles??Math.max(1,Math.round((m.T<2.2?4.4:m.T<3?m.T*2:m.T)/m.T));
export const durationOf=id=>MOVES[id].T*cyclesOf(MOVES[id]);
export function controls(id,rig,fps=FPS){
 const m=MOVES[id],n=cyclesOf(m),T=m.T*n,count=Math.round(T*fps),rows=[];
 for(let i=0;i<count;i++){const t=i/count*T,k=Math.min(n-1,Math.floor(t/m.T+1e-9));rows.push(m.f(Math.max(0,t-k*m.T),k,rig));}
 const rate=count/T,smooth=(get,set,hz,z)=>{const v=rows.map(get);if(v.some(x=>typeof x!=='number'))return;follow(v,rate,hz,z).forEach((x,i)=>set(rows[i],x));};
 const hz=m.quick?7:3.6;
 for(const s of ['l','r'])if(rows.every(r=>r[s].fl!==undefined))for(const key of ARM){for(const r of rows)r[s][key]??=0;smooth(r=>r[s][key],(r,x)=>{r[s]={...r[s],[key]:x};},key==='el'||key==='pr'?hz*.92:hz,m.quick?.8:.7);}
 for(const key of ['twist','side'])smooth(r=>r[key]??0,(r,x)=>{r[key]=x;},m.quick?8:4.5,.85);
 if(rows.every(r=>r.gaze))for(const j of [0,1])smooth(r=>r.gaze[j],(r,x)=>{r.gaze=j?[r.gaze[0],x]:[x,r.gaze[1]];},2.6,.95);
 if(m.spring){ // travelling steps: hips glide, then settle at the height both legs can reach
  for(const j of [0,2])smooth(r=>r.p[j],(r,x)=>{const p=[...r.p];p[j]=x;r.p=p;},2.6,.9);
  const soft=.007,y=rows.map(r=>-soft*Math.log(Math.exp(-rig.fit(r,13,['L'])/soft)+Math.exp(-rig.fit(r,13,['R'])/soft)));
  round(y,rate,.07).forEach((v,i)=>{rows[i].p=[rows[i].p[0],v-.004,rows[i].p[2]];});
 }
 return {rows,duration:T,fps:rate,cycles:n};
}
export function perform(id,rig){
 const {rows,duration,cycles}=controls(id,rig),frames=[];let over=0;
 for(const c of rows){rig.solve(c);over=Math.max(over,rig.over);frames.push({...rig.locals(),P:Object.fromEntries(Object.entries(rig.P).map(([k,v])=>[k,v.clone()])),D:{...rig.D}});}
 return {frames,duration,cycles,over};
}

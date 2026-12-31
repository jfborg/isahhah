// Guards the way the instructor moves: real-life tempo, seamless loops, no jumps.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {MOVES} from '../animation/motion/moves.js';
const root=new URL('../public/',import.meta.url),read=p=>readFileSync(new URL(p,root));
const library=JSON.parse(read('media/3d/library.json')),data=read('media/3d/instructor.glb'),size=data.readUInt32LE(12);
const gltf=JSON.parse(data.subarray(20,20+size).toString()),bin=data.subarray(28+size);
const width={SCALAR:1,VEC3:3,VEC4:4};
function values(i){const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView],n=width[a.type],short=a.componentType===5122,out=[];for(let k=0;k<a.count;k++)out.push(Array.from({length:n},(_,j)=>short?bin.readInt16LE((v.byteOffset??0)+(k*n+j)*2)/32767:bin.readFloatLE((v.byteOffset??0)+(k*n+j)*4)));return out;}
const clips=gltf.animations.map(a=>({id:a.name,channels:a.channels.map(c=>({bone:gltf.nodes[c.target.node].name,path:c.target.path,times:values(a.samplers[c.sampler].input).flat(),keys:values(a.samplers[c.sampler].output)}))}));
// Chord length keeps small angles accurate; stored rotations are rounded, so scale them back to unit length.
const unit=q=>{const n=Math.hypot(...q);return q.map(x=>x/n);};
const degrees=(p,q)=>{const a=unit(p),b=unit(q),s=a.reduce((s,x,i)=>s+x*b[i],0)<0?-1:1;return 4*Math.asin(Math.min(1,Math.hypot(...a.map((x,i)=>x-s*b[i]))/2))*180/Math.PI;};
const perRep=id=>library.clips[id].duration/library.clips[id].reps;

test('exercises run at a real person\'s tempo',()=>{
 const range={march:[.4,.7],driveMarch:[.4,.7],easyMarch:[.5,.8],crossMarch:[.5,.9],jack:[.9,1.5],punch:[.6,1.1],uppercut:[.7,1.3],heelDig:[.8,1.3],toeTap:[.7,1.2],curl:[.8,1.3],squat:[2.2,3.2],fullPush:[1.8,2.8],push:[1.8,2.8],bridge:[2.3,3.5],hinge:[2.4,3.5],reverse:[2.2,3.2],calf:[1.6,2.6]};
 for(const [id,[a,b]] of Object.entries(range)){const s=perRep(id);assert.ok(s>=a&&s<=b,`${id}: ${s.toFixed(2)} s per repetition`);}
 assert.ok(perRep('slowSquat')>perRep('squat')+1.2);assert.ok(perRep('slowCalf')>perRep('calf')+1.2);
 assert.doesNotMatch(read('app.js').toString(),/playbackRate/,'Demonstrations play at the speed they were authored');
});
test('the baked model matches the written movements',()=>{
 assert.deepEqual(clips.map(c=>c.id).sort(),Object.keys(MOVES).sort());
 for(const {id,channels} of clips){const c=library.clips[id],end=Math.max(...channels.map(x=>x.times.at(-1)));
  assert.ok(Math.abs(end-c.duration)<.01,`${id}: ${end} and ${c.duration}`);assert.ok(Math.abs(c.duration/MOVES[id].T%1)<.01||Math.abs(c.duration/MOVES[id].T%1-1)<.01,`${id}: run npm run motion`);
  for(const t of Object.values(c.marks))assert.ok(t>=0&&t<c.duration);}
});
test('every movement loops without a jump and never snaps between frames',()=>{
 for(const {id,channels} of clips)for(const c of channels){
  assert.ok(c.keys.flat().every(Number.isFinite),`${id} ${c.bone}`);if(c.keys.length<2)continue;
  if(c.path==='translation'){const d=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));assert.ok(d(c.keys[0],c.keys.at(-1))<1e-4,`${id}: hips jump at the loop`);for(let i=1;i<c.keys.length;i++)assert.ok(d(c.keys[i],c.keys[i-1])<.09,`${id}: hips jump`);continue;}
  assert.ok(degrees(c.keys[0],c.keys.at(-1))<.5,`${id}: ${c.bone} jumps at the loop`);
  for(let i=1;i<c.keys.length;i++){const turn=degrees(c.keys[i],c.keys[i-1]);assert.ok(turn<48,`${id}: ${c.bone} snaps ${turn.toFixed(0)}° at ${c.times[i].toFixed(2)} s`);}
 }
});
test('the body moves as separate parts, not one rigid block',()=>{
 const moving=(id,bone)=>{const c=clips.find(c=>c.id===id).channels.find(c=>c.bone===bone&&c.path==='rotation');return Math.max(...c.keys.map(k=>degrees(k,c.keys[0])));};
 for(const id of ['march','squat','punch','reverse','jack'])for(const bone of ['spine_02','head','clavicle_l','foot_l'])assert.ok(moving(id,bone)>.8,`${id}: ${bone} is frozen`);
});

// Bakes every movement in moves.js into the instructor model and its index.
// Run from the repository root: npm run motion   (needs only Node)
import {readFileSync,writeFileSync} from 'node:fs';
import {Rig,skeleton} from './rig.js';
import {MOVES} from './moves.js';
import {perform} from './perform.js';
const at=p=>new URL('../../public/media/3d/'+p,import.meta.url);
const file=readFileSync(at('instructor.glb')),jsonLength=file.readUInt32LE(12);
const doc=JSON.parse(file.subarray(20,20+jsonLength).toString()),bin=file.subarray(28+jsonLength,28+jsonLength+file.readUInt32LE(20+jsonLength));
const rig=new Rig(skeleton(doc)),node=Object.fromEntries(doc.nodes.map((n,i)=>[n.name,i]));

// Keep the character exactly as it is; drop only the previous animation data.
const accessors=[],views=[],chunks=[];let offset=0;
const push=(buffer,extra={})=>{const pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad;}views.push({buffer:0,byteOffset:offset,byteLength:buffer.length,...extra});chunks.push(buffer);offset+=buffer.length;return views.length-1;};
const viewMap=new Map(),keepView=i=>{if(!viewMap.has(i)){const {byteOffset=0,byteLength,buffer,...rest}=doc.bufferViews[i];viewMap.set(i,push(bin.subarray(byteOffset,byteOffset+byteLength),rest));}return viewMap.get(i);};
const accessorMap=new Map(),keep=i=>{if(!accessorMap.has(i)){const a=structuredClone(doc.accessors[i]);if(a.sparse)throw Error('Sparse accessors are not supported');if(a.bufferView!==undefined)a.bufferView=keepView(a.bufferView);accessors.push(a);accessorMap.set(i,accessors.length-1);}return accessorMap.get(i);};
for(const mesh of doc.meshes)for(const p of mesh.primitives){for(const k in p.attributes)p.attributes[k]=keep(p.attributes[k]);if(p.indices!==undefined)p.indices=keep(p.indices);for(const t of p.targets??[])for(const k in t)t[k]=keep(t[k]);}
for(const skin of doc.skins??[])if(skin.inverseBindMatrices!==undefined)skin.inverseBindMatrices=keep(skin.inverseBindMatrices);
for(const image of doc.images??[])if(image.bufferView!==undefined)image.bufferView=keepView(image.bufferView);
const floats=(values,type)=>{const size=type==='VEC3'?3:1,a={bufferView:push(Buffer.from(new Float32Array(values).buffer)),componentType:5126,count:values.length/size,type};if(size===1){a.min=[values[0]];a.max=[values.at(-1)];}accessors.push(a);return accessors.length-1;};
const quats=list=>{const out=new Int16Array(list.length*4);let last=null;list.forEach((q,i)=>{const s=last&&last.dot(q)<0?-1:1;last=q.clone();if(s<0)last.set(-q.x,-q.y,-q.z,-q.w);[last.x,last.y,last.z,last.w].forEach((v,j)=>out[i*4+j]=Math.round(v*32767));});accessors.push({bufferView:push(Buffer.from(out.buffer)),componentType:5122,normalized:true,count:list.length,type:'VEC4'});return accessors.length-1;};

/** Picks the moments that explain a movement best, for the still pictures. */
const JOINTS=['head','hand_l','hand_r','foot_l','foot_r','calf_l','calf_r','lowerarm_l','lowerarm_r','upperarm_l','upperarm_r','pelvis','spine_03','ball_l','ball_r'];
function marks(id,frames,duration,cycles){
 const n=Math.round(frames.length/cycles),gap=(a,b)=>JOINTS.reduce((s,j)=>s+frames[a%frames.length].P[j].distanceTo(frames[b%frames.length].P[j]),0),sec=i=>+(i/frames.length*duration).toFixed(3);
 let work=0,best=0;const half=Math.round(n/2),alt=MOVES[id].alt;
 for(let i=0;i<(alt?half:n);i++){const d=alt?gap(i,i+half):gap(0,i);if(d>best+1e-4){best=d;work=i;}}
 let mid=0;while(mid<work&&gap(0,mid)<gap(0,work)*.5)mid++;
 return {start:0,mid:sec(mid),work:sec(work),...(alt?{other:sec(work+half)}:{})};
}
const library=JSON.parse(readFileSync(at('library.json'))),clips={};doc.animations=[];
const still=floats([0],'SCALAR');
for(const id of Object.keys(library.clips)){
 const move=MOVES[id];if(!move)throw Error('No movement written for '+id);
 const {frames,duration,cycles,over}=perform(id,rig);if(over>.012)throw Error(`${id}: a hand or foot is ${(over*1000).toFixed(0)} mm out of reach`);
 const loop=[...frames,frames[0]],time=floats(loop.map((_,i)=>i/frames.length*duration),'SCALAR'),animation={name:id,samplers:[],channels:[]};
 const add=(input,output,bone,path)=>{animation.samplers.push({input,output,interpolation:'LINEAR'});animation.channels.push({sampler:animation.samplers.length-1,target:{node:node[bone],path}});};
 for(const bone in frames[0].q){const list=loop.map(f=>f.q[bone]),fixed=list.every(q=>Math.abs(q.dot(list[0]))>1-1e-7);add(fixed?still:time,quats(fixed?[list[0]]:list),bone,'rotation');}
 add(time,floats(loop.flatMap(f=>f.pelvis.toArray()),'VEC3'),'pelvis','translation');
 doc.animations.push(animation);
 const {view,prop,wallY,mirrorView}=move;
 clips[id]={duration:+duration.toFixed(3),view,...(prop&&{prop}),...(wallY!==undefined&&{wallY}),...(mirrorView&&{mirrorView}),reps:cycles*(move.alt?2:1),marks:marks(id,frames,duration,cycles)};
}
doc.accessors=accessors;doc.bufferViews=views;doc.buffers=[{byteLength:offset}];
const pad=(b,c)=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,c)]),json=pad(Buffer.from(JSON.stringify(doc)),32),data=pad(Buffer.concat(chunks),0);
const head=(length,type)=>{const b=Buffer.alloc(8);b.writeUInt32LE(length,0);b.writeUInt32LE(type,4);return b;},top=Buffer.alloc(12);
top.write('glTF');top.writeUInt32LE(2,4);top.writeUInt32LE(28+json.length+data.length,8);
writeFileSync(at('instructor.glb'),Buffer.concat([top,head(json.length,0x4e4f534a),json,head(data.length,0x004e4942),data]));
writeFileSync(at('library.json'),JSON.stringify({...library,clips},null,2)+'\n');
console.log(`${doc.animations.length} movements, ${((28+json.length+data.length)/1e6).toFixed(1)} MB`);

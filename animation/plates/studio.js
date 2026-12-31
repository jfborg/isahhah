// Motion plates: multiple exposures of the real authored movement, printed in
// flat tones. Every image comes from public/media/3d/instructor.glb, so a plate
// always shows the same positions as the animated guide.
import * as THREE from '/public/vendor/three.module.js';
import {GLTFLoader} from '/public/vendor/GLTFLoader.js';
import {PLATES,HERO,PUSH,FIELD} from './config.js';

const hex=h=>new THREE.Color().setStyle(h,THREE.LinearSRGBColorSpace);
export const INKS={
 // material index → [shadow, mid, light]
 print:{skin:['#a06f4c','#d5a57c','#edcda9'],top:['#4c5a2b','#76883f','#98a85a'],shorts:['#161d18','#2b352e','#46534a'],hair:['#1f1511','#3a271e','#5b4031'],shoes:['#aaa48e','#dcd7c3','#f6f3e6'],brow:['#3a271e','#3a271e','#3a271e'],prop:['#a9a78f','#c5c3ac','#d6d4c0'],mat:['#5d6b3a','#6f7e47','#7c8b53'],chair:['#6a5531','#8d7446','#a98f5e']},
 ghost:{skin:['#b9bb9f','#c9cab1','#d3d4be'],top:['#a9ad8b','#b9bc9c','#c4c7aa'],shorts:['#93997a','#a3a98a','#afb498'],hair:['#93997a','#9da383','#a9ae90'],shoes:['#c0c1a8','#d0d1ba','#dadbc6'],brow:['#b9bb9f','#b9bb9f','#b9bb9f'],prop:['#c5c3ac','#c5c3ac','#c5c3ac'],mat:['#6f7e47','#6f7e47','#6f7e47'],chair:['#a98f5e','#a98f5e','#a98f5e']},
 // For the dark olive field used by the hero and the next session card.
 field:{skin:['#4d5a35','#59683d','#657546'],top:['#46532f','#515f37','#5b6a3f'],shorts:['#303b20','#38442a','#404d2f'],hair:['#303b20','#38442a','#3f4b2d'],shoes:['#5b6a3f','#69794a','#758654'],brow:['#4d5a35','#4d5a35','#4d5a35'],prop:['#46532f','#46532f','#46532f'],mat:['#2b351c','#333e22','#3a4628'],chair:['#46532f','#46532f','#46532f']}
};
const PART=['shorts','skin','brow','hide','eye','hide','top','hair','shoes'];

const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.toneMapping=THREE.NoToneMapping;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(12,1,.5,60);
const key=new THREE.DirectionalLight(0xffffff,Math.PI);key.castShadow=true;key.shadow.mapSize.set(4096,4096);
Object.assign(key.shadow.camera,{left:-1.8,right:1.8,top:1.8,bottom:-1.8,near:.1,far:14});key.shadow.normalBias=.012;key.shadow.bias=-.0004;scene.add(key,key.target);

function inkMaterial(part,{map=null}={}){
 const m=new THREE.MeshLambertMaterial({color:0xffffff,side:part==='hair'?THREE.DoubleSide:THREE.FrontSide,alphaMap:null});
 if(map){m.map=map;m.alphaTest=.42;}
 m.userData.part=part;m.userData.u={s:{value:new THREE.Color()},m:{value:new THREE.Color()},l:{value:new THREE.Color()}};
 m.onBeforeCompile=s=>{
  s.uniforms.inkS=m.userData.u.s;s.uniforms.inkM=m.userData.u.m;s.uniforms.inkL=m.userData.u.l;
  s.fragmentShader=s.fragmentShader.replace('void main() {','uniform vec3 inkS,inkM,inkL;\nvoid main() {')
   .replace('#include <map_fragment>',map?'#ifdef USE_MAP\n diffuseColor.a*=texture2D(map,vMapUv).a;\n#endif':'')
   .replace('#include <opaque_fragment>',`float tone=outgoingLight.r;float w=max(fwidth(tone)*1.1,.012);
    vec3 ink=mix(inkS,inkM,smoothstep(.16-w,.16+w,tone));ink=mix(ink,inkL,smoothstep(.74-w,.74+w,tone));gl_FragColor=vec4(ink,1.);`)
   .replace('#include <colorspace_fragment>','');
 };
 return m;
}
function hullMaterial(map){
 const m=new THREE.MeshBasicMaterial({color:0x000000,side:THREE.DoubleSide});if(map){m.map=map;m.alphaTest=.42;}
 m.userData.w={value:.01};
 m.onBeforeCompile=s=>{s.uniforms.hullW=m.userData.w;s.vertexShader=s.vertexShader.replace('void main() {','uniform float hullW;\nvoid main() {').replace('#include <begin_vertex>','vec3 transformed=position+normalize(normal)*hullW;');
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',map?'#ifdef USE_MAP\n diffuseColor.a*=texture2D(map,vMapUv).a;\n#endif':'');};
 return m;
}
const [gltf,library]=await Promise.all([new GLTFLoader().loadAsync('/public/media/3d/instructor.glb'),fetch('/public/media/3d/library.json').then(r=>r.json())]);
export const clips=library.clips;
const model=gltf.scene;scene.add(model);
const inks=[],hulls=[],body=[];
model.traverse(o=>{
 if(!o.isMesh)return;o.frustumCulled=false;
 const src=o.material,i=gltf.parser.associations.get(src)?.materials??0,part=PART[i];
 if(part==='hide'){o.visible=false;return;}
 const map=['hair','brow'].includes(part)?src.map:null;
 o.userData.ink=part==='eye'?new THREE.MeshBasicMaterial({map:src.map,transparent:false}):inkMaterial(part,{map});
 o.userData.hull=hullMaterial(map);hulls.push(o.userData.hull);
 if(part!=='eye')inks.push(o.userData.ink);o.castShadow=part!=='brow';o.receiveShadow=true;o.userData.part=part;body.push(o);
});
const mixer=new THREE.AnimationMixer(model),actions=Object.fromEntries(gltf.animations.map(a=>[a.name,a]));
let playing=null;
/** t is seconds, or one of the moments recorded for the clip: start, mid, work, other. */
export function pose(id,t){
 if(typeof t==='string')t=clips[id].marks[t];
 if(playing?.id!==id){mixer.stopAllAction();const a=mixer.clipAction(actions[id]);a.reset().play();playing={id,a};}
 playing.a.time=Math.min(t,actions[id].duration-.001);mixer.update(0);model.updateMatrixWorld(true);
}
const bones=[];model.traverse(o=>{if(o.isBone&&/^(head|hand_[lr]|foot_[lr]|calf_[lr]|lowerarm_[lr]|upperarm_[lr]|pelvis|spine_03|ball_[lr])$/.test(o.name))bones.push(o);});
const joints=()=>bones.map(b=>b.getWorldPosition(new THREE.Vector3()));
/** The clip's key moments and how far the body moves between start and work. */
export function phases(id){
 pose(id,'start');const from=joints();pose(id,'work');
 return {...clips[id].marks,travel:joints().reduce((s,p,k)=>s+p.distanceTo(from[k]),0)};
}
const props=new THREE.Group();scene.add(props);
const shadowPlane=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.ShadowMaterial({opacity:.2,color:0x2c3718}));shadowPlane.rotation.x=-Math.PI/2;shadowPlane.position.y=-.004;shadowPlane.receiveShadow=true;scene.add(shadowPlane);
function box(x,y,z,w,h,d,part='prop'){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),inkMaterial(part));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;m.userData.part=part;props.add(m);inks.push(m.material);}
function setProps(spec,{mat=true}={}){
 for(const p of [...props.children]){props.remove(p);inks.splice(inks.indexOf(p.material),1);p.geometry.dispose();p.material.dispose();}
 if(spec.view==='floor'&&mat)box(0,-.016,0,.72,.022,1.95,'mat');
 if(spec.view==='wall')box(0,1,-(spec.wallY??-.53)+.02,.9,2,.05);
 if(spec.prop==='backWall')box(0,1,-.35,.9,2,.05);
 if(spec.prop==='chair'){box(0,.44,-.30,.46,.05,.43,'chair');box(0,.72,-.50,.46,.52,.04,'chair');for(const x of [-.2,.2])for(const z of [-.48,-.11])box(x,.21,z,.035,.42,.035,'chair');}
 if(spec.prop==='support')box(.48,1,.04,.05,2,.7);
}
const layer=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
function setInk(ink){const [from,to,k]=Array.isArray(ink)?ink:[ink,ink,0],name=k===0?from:to;
 for(const m of inks){const part=m.userData.part,c=INKS[from][part].map((h,i)=>'#'+hex(h).lerp(hex(INKS[to][part][i]),k).getHexString(THREE.LinearSRGBColorSpace));m.userData.u.s.value.copy(hex(c[0]));m.userData.u.m.value.copy(hex(c[1]));m.userData.u.l.value.copy(hex(c[2]));}
 for(const o of body)if(o.userData.part==='eye')o.visible=name==='print'&&(from===to||k>.6);}
function shoot(w,h,{hull=0,propsOn=false,shadow=false}={}){
 for(const o of body)o.material=hull?o.userData.hull:o.userData.ink;for(const m of hulls)m.userData.w.value=hull;
 props.visible=propsOn;shadowPlane.visible=shadow;
 renderer.setSize(w,h,false);renderer.clear();renderer.render(scene,camera);
 const c=layer(w,h);c.getContext('2d').drawImage(renderer.domElement,0,0);return c;
}
function aim({az,el,x=0,y=.85,z=0,span,aspect}){
 const d=span/2/Math.tan(THREE.MathUtils.degToRad(6)),a=THREE.MathUtils.degToRad(az),e=THREE.MathUtils.degToRad(el);
 camera.aspect=aspect;camera.updateProjectionMatrix();
 camera.position.set(x+d*Math.sin(a)*Math.cos(e),y+d*Math.sin(e),z+d*Math.cos(a)*Math.cos(e));camera.lookAt(x,y,z);camera.updateMatrixWorld();
 // Key light stays upper-left of the lens, so every plate is lit alike.
 const la=a-THREE.MathUtils.degToRad(48);key.position.set(x+4*Math.sin(la),6.6,z+4*Math.cos(la));key.target.position.set(x,.5,z);key.target.updateMatrixWorld();
}
function bounds(c){const g=c.getContext('2d',{willReadFrequently:true}),{width:w,height:h}=c,d=g.getImageData(0,0,w,h).data;let l=w,r=0,t=h,b=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>40){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;}return {l:l/w,r:(r+1)/w,t:t/h,b:(b+1)/h};}

/**
 * Draws one plate. shots: [{t, ink, alpha, dx}] back to front; dx shifts an
 * exposure sideways in fractions of the frame width.
 */
export function plate(id,{w=640,h=480,ss=2,az=PLATES[id]?.az,el=PLATES[id]?.el,shots,times=PLATES[id]?.times,spread=.2,inks=['ghost','ghost','print'],minSpan=1.9,pad=.05,mat=true,shadow=true,propInk,only=null,frame=null,keyline=.011,keyColor=null}={}){
 const spec=clips[id],floor=spec.view==='floor',aspect=w/h;
 az??=floor?74:38;el??=floor?12:7;if(floor)pad=.035;
 setProps(spec,{mat});
 const p=phases(id);
 if(!shots){
  const still=p.travel<.12&&!times,ts=times??(still?[p.work]:floor||p.travel<.5?[p.start,p.work]:[p.start,p.mid,p.work]),n=ts.length,step=floor||p.travel<.5&&!times?0:spread;
  shots=ts.map((t,i)=>({t,ink:i===n-1?inks[2]:i===0?inks[0]:inks[1],dx:step*(i-(n-1)/2)}));
 }
 const W=w*ss,H=h*ss;let f=frame;
 if(!f){ // Measure every exposure, then fit them all in the same frame.
  const probe={az,el,y:floor?.4:.9,span:3.4,aspect};aim(probe);setInk('print');
  const q=360,k=Math.round(q*aspect);let u={l:1,r:0,t:1,b:0};
  for(const s of shots){pose(s.id??id,s.t);const b=bounds(shoot(k,q,{propsOn:floor&&mat}));u={l:Math.min(u.l,b.l+(s.dx??0)),r:Math.max(u.r,b.r+(s.dx??0)),t:Math.min(u.t,b.t),b:Math.max(u.b,b.b)};}
  const need=Math.max(u.b-u.t,u.r-u.l)*3.4;
  const span=Math.max(floor?0:minSpan,need/(1-pad*2));
  const cx=((u.l+u.r)/2-.5)*3.4*aspect,bottom=probe.y-(u.b-.5)*3.4/Math.cos(THREE.MathUtils.degToRad(el));
  const a=THREE.MathUtils.degToRad(az);
  const cy=floor?probe.y-((u.t+u.b)/2-.5)*3.4+span*.07:bottom+span*(.5-pad);
  f={az,el,x:cx*Math.cos(a),z:-cx*Math.sin(a),y:cy,span,aspect};
 }
 aim(f);
 const out=layer(W,H),g=out.getContext('2d');
 shots.forEach((s,i)=>{
  if(only!==null&&only!==i)return;
  const last=i===shots.length-1,dx=(s.dx??0)*W;pose(s.id??id,s.t);
  if(spec.prop==='chair'?last:(i===0||only!==null)&&!(only>0)){ // The wall and mat sit behind every exposure; the chair belongs to the last.
   setInk(propInk??(spec.prop==='chair'?'print':shots[0].ink));for(const o of body)o.visible=false;const c=shoot(W,H,{propsOn:true});for(const o of body)o.visible=true;if(only===null||only===0)g.drawImage(c,(shots.at(-1).dx??0)*W,0);
  }
  setInk(s.ink);
  if(keyline){const c=shoot(W,H,{hull:keyline*f.span/2});if(keyColor){const cg=c.getContext('2d');cg.globalCompositeOperation='source-in';cg.fillStyle=keyColor;cg.fillRect(0,0,W,H);}
   g.globalCompositeOperation=keyColor?'source-over':'destination-out';g.globalAlpha=1;g.drawImage(c,dx,0);g.globalCompositeOperation='source-over';}
  if(shadow&&last){const c=shoot(W,H,{shadow:true});g.globalCompositeOperation='source-over';g.drawImage(c,dx,0);}
  else{g.globalAlpha=s.alpha??1;g.drawImage(shoot(W,H),dx,0);g.globalAlpha=1;}
 });
 const small=layer(w,h),sg=small.getContext('2d');sg.imageSmoothingQuality='high';sg.drawImage(out,0,0,w,h);
 small.frame=f;return small;
}
export async function save(canvas,path,quality=.86){const type={png:'image/png',jpg:'image/jpeg',webp:'image/webp'}[path.split('.').pop()];const blob=await new Promise(r=>canvas.toBlob(r,type,quality));if(blob.type!==type)throw Error('Unsupported '+type);const res=await fetch('/public/'+path,{method:'POST',body:blob});if(!res.ok)throw Error(path+' '+res.status);return blob.size;}
export function sheet(items,cols=6,dark=false){const el=document.querySelector('#sheet');el.style.setProperty('--cols',cols);el.innerHTML='';for(const [label,c] of items){const f=document.createElement('figure');if(dark)f.className='dark';const cap=document.createElement('figcaption');cap.textContent=label;f.append(c,cap);el.append(f);}}
/** The picture shown when the site is shared in a message or post. */
export async function share(){
 const font=new FontFace('Inter','url(/public/fonts/inter-latin-800-normal.woff2)',{weight:'800'});document.fonts.add(await font.load());
 const c=layer(1200,630),g=c.getContext('2d');g.fillStyle=FIELD;g.fillRect(0,0,1200,630);
 g.drawImage(plate(HERO.shots[0].id,{...HERO,ss:2}),330,-52,930,675);
 const chevron=(x,y,k,color,width)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y+k*.62);g.lineTo(x+k,y);g.lineTo(x+k*2,y+k*.62);g.stroke();};
 chevron(66,76,24,'#dba63c',8);chevron(66,94,24,'#dba63c',8);
 g.fillStyle='#f1efe2';g.letterSpacing='-3px';g.font='800 50px Inter';g.fillText('isahhah',130,110);
 g.letterSpacing='-3.6px';g.font='800 80px Inter';g.fillText('Build',62,436);g.fillText('your',62,512);g.fillText('strength.',62,588);
 return c;
}
/** Renders every published image. Run studio.publish() from the console. */
export async function publish(ids=Object.keys(clips)){
 let bytes=0;const index={};
 for(const id of ids){const c=plate(id,{ss:3});bytes+=await save(c,`media/plates/${id}.webp`,.84);index[id]=1;}
 const hero=plate(HERO.shots[0].id,{...HERO,ss:2});
 for(let i=0;i<HERO.shots.length;i++){const c=plate(HERO.shots[0].id,{...HERO,ss:2,frame:hero.frame,only:i,keyColor:FIELD});bytes+=await save(c,`media/plates/hero-${i+1}.webp`,.84);}
 bytes+=await save(plate('fullPush',{...PUSH,ss:2}),'media/plates/push-fan.webp',.84);
 bytes+=await save(await share(),'icons/share.jpg',.88);
 return {plates:Object.keys(index).length,bytes};
}
window.studio={publish,share,PLATES,HERO,PUSH,FIELD,plate,phases,pose,clips,save,sheet,INKS,layer};
document.querySelector('#sheet').textContent='Ready';

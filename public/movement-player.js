import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {OrbitControls} from './vendor/OrbitControls.js';

// The live guide is printed in the same flat inks as the motion plates
// (animation/plates/studio.js): [shadow, mid, light] for each material.
const INKS={shorts:['#161d18','#2b352e','#46534a'],skin:['#a06f4c','#d5a57c','#edcda9'],top:['#4c5a2b','#76883f','#98a85a'],hair:['#1f1511','#3a271e','#5b4031'],shoes:['#aaa48e','#dcd7c3','#f6f3e6'],mat:['#5d6b3a','#6f7e47','#7c8b53'],prop:['#a3a189','#c1bfa8','#d3d1bc'],chair:['#6a5531','#8d7446','#a98f5e']};
const PARTS=['shorts','skin','hair','hidden','eye','hidden','top','hair','shoes'];
const STAGE='#e4e2d4';
const srgb=c=>new THREE.Color().setStyle(c,THREE.LinearSRGBColorSpace);
function inkMaterial(part,map=null,opacity=1){
 const m=new THREE.MeshLambertMaterial({color:0xffffff,side:map?THREE.DoubleSide:THREE.FrontSide,transparent:opacity<1,opacity,depthWrite:opacity===1});
 if(map){m.map=map;m.alphaTest=.42;}
 const [a,b,c]=INKS[part].map(srgb);
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{inkA:{value:a},inkB:{value:b},inkC:{value:c}});
  s.fragmentShader=s.fragmentShader.replace('void main() {','uniform vec3 inkA,inkB,inkC;\nvoid main() {')
   .replace('#include <map_fragment>',map?'#ifdef USE_MAP\n diffuseColor.a*=texture2D(map,vMapUv).a;\n#endif':'')
   .replace('#include <opaque_fragment>',`float tone=outgoingLight.r;float w=max(fwidth(tone)*1.1,.012);
    vec3 ink=mix(inkA,inkB,smoothstep(.16-w,.16+w,tone));ink=mix(ink,inkC,smoothstep(.74-w,.74+w,tone));gl_FragColor=vec4(ink,diffuseColor.a);`)
   .replace('#include <colorspace_fragment>','');
 };
 return m;
}
// The flat inks need no skin, tooth or eyelash photographs, which saves about
// 6 MB on the first demonstration.
const manager=new THREE.LoadingManager();
manager.setURLModifier(url=>/(female_diffuse|teeth|eyelashes01)\.png$/.test(url)?'/media/3d/textures/unused.png':url);
let shared;
const load=()=>shared??=Promise.all([new GLTFLoader(manager).loadAsync('/media/3d/instructor.glb'),fetch('/media/3d/library.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Animation library unavailable');return r.json();})]).catch(error=>{shared=null;throw error;});
/** Fetches the model ahead of time so a running timer never waits for it. */
export function preloadMovement(){load().catch(()=>{/* showMovement reports the failure */});}
let current=null;
export function stopMovement(){current?.dispose();current=null;}
export function pauseMovement(paused){current?.setPaused(paused);}
export function hasMovement(id,media){return Boolean(media.animations?.[id]);}
export async function showMovement(container,id,{paused=false,controls=true,onError=()=>{}}={}){
 stopMovement();if(!container)return;
 const token={disposed:false};current=token;
 token.dispose=()=>{token.disposed=true;};token.setPaused=p=>{paused=p;};
 container.innerHTML=`<div class="movement-loading"><img src="/media/plates/${id}.webp" alt="" width="640" height="480"><span role="status">Loading the moving guide…</span></div>`;
 try{
  const [gltf,library]=await load();if(token.disposed||!container.isConnected)return;
  const spec=library.clips[id],clip=gltf.animations.find(a=>a.name===id);if(!spec||!clip)throw Error('This movement is not available');
  const scene=new THREE.Scene();scene.background=srgb(STAGE);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.domElement.setAttribute('role','img');renderer.domElement.setAttribute('aria-label','Animated exercise demonstration. Use the camera controls to change the view.');
  container.innerHTML='';container.append(renderer.domElement);
  const camera=new THREE.PerspectiveCamera(33,1,.01,30);
  const floorView=spec.view==='floor';const target=new THREE.Vector3(0,floorView?.38:.82,0);
  const face=spec.mirrorView?-1:1; // keep the instructor facing the camera on either side
  const home=floorView?[3.3*face,1.35,1.25]:spec.prop==='support'||spec.view==='wall'?[-2.6,1.3,1.75]:[-1.9,1.3,2.55];camera.position.set(...home);camera.lookAt(target);
  const orbit=new OrbitControls(camera,renderer.domElement);orbit.target.copy(target);orbit.enablePan=false;orbit.enableDamping=true;orbit.minDistance=1.7;orbit.maxDistance=5;orbit.maxPolarAngle=Math.PI/2-.05;orbit.enabled=controls;
  const key=new THREE.DirectionalLight(0xffffff,Math.PI);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-1.7,right:1.7,top:1.7,bottom:-1.7});key.shadow.normalBias=.014;key.shadow.bias=-.0004;scene.add(key,key.target);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.ShadowMaterial({color:0x2c3718,opacity:.2}));ground.rotation.x=-Math.PI/2;ground.position.y=-.004;ground.receiveShadow=true;scene.add(ground);
  if(floorView){const mat=new THREE.Mesh(new THREE.BoxGeometry(.72,.022,1.95),inkMaterial('mat'));mat.position.y=-.016;mat.receiveShadow=true;scene.add(mat);}
  const model=gltf.scene;scene.add(model);model.traverse(o=>{
   if(!o.isMesh)return;o.frustumCulled=false;
   if(!o.userData.source){o.userData.source=o.material;o.userData.part=PARTS[gltf.parser.associations.get(o.material)?.materials??0];}
   const {source,part}=o.userData;if(part==='hidden'){o.visible=false;return;}
   o.material=part==='eye'?new THREE.MeshBasicMaterial({map:source.map}):inkMaterial(part,part==='hair'?source.map:null);o.castShadow=true;o.receiveShadow=true;
  });
  const props=new THREE.Group();scene.add(props);
  const cube=(x,y,z,w,h,d,opacity=1)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),inkMaterial(opacity<1?'prop':'chair',null,opacity));o.position.set(x,y,z);o.castShadow=opacity===1;o.receiveShadow=true;props.add(o);};
  if(spec.view==='wall'||spec.prop==='backWall')cube(0,1,spec.prop==='backWall'?-.35:-(spec.wallY??-.53)+.02,.9,2,.05,.55);
  if(spec.prop==='chair'){cube(0,.44,-.30,.46,.05,.43);cube(0,.72,-.50,.46,.52,.04);for(const x of [-.2,.2])for(const z of [-.48,-.11])cube(x,.21,z,.035,.42,.035);}
  if(spec.prop==='support')cube(.48,1,.04,.05,2,.7,.55);
  const mixer=new THREE.AnimationMixer(model);const action=mixer.clipAction(clip);action.play();mixer.setTime(0);
  let last=performance.now(),raf,playing=!paused;
  token.setPaused=p=>{paused=p;playing=!p;button?.setAttribute('aria-pressed',String(playing));if(button)button.textContent=playing?'Pause demo':'Play demo';};
  let button;
  if(controls){
   const bar=document.createElement('div');bar.className='movement-toolbar';
   button=document.createElement('button');button.type='button';button.textContent=playing?'Pause demo':'Play demo';button.setAttribute('aria-pressed',String(playing));button.addEventListener('click',()=>token.setPaused(!paused));bar.append(button);
   for(const [label,pos]of [['Front',[0,floorView?1.4:1.2,3.7]],['Side',[floorView?3.7*face:-3.7,floorView?1.4:1.2,0]],['Reset',home]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>{camera.position.set(...pos);orbit.target.copy(target);orbit.update();});bar.append(b);}
   container.append(bar);
  }
  const resize=()=>{const w=container.clientWidth,h=Math.max(240,Math.min(w*.67,560));renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(container);resize();
  const draw=now=>{if(token.disposed)return;const dt=Math.min((now-last)/1000,.5);last=now; // real time, even when a slower phone draws fewer frames
   if(!paused&&!document.hidden)mixer.update(dt);orbit.update();const a=Math.atan2(camera.position.x,camera.position.z)-.84;key.position.set(4*Math.sin(a),6.6,4*Math.cos(a));key.target.position.set(0,.5,0);renderer.render(scene,camera);raf=requestAnimationFrame(draw);};raf=requestAnimationFrame(draw);
  token.dispose=()=>{if(token.disposed)return;token.disposed=true;cancelAnimationFrame(raf);observer.disconnect();orbit.dispose();mixer.stopAllAction();mixer.uncacheRoot(model);scene.remove(model);scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});renderer.dispose();};
  container.dataset.ready='true';container.dataset.clip=id;
 }catch(error){if(token.disposed)return;container.innerHTML='<p class="media-note">The 3D demonstration could not load. The written movement cues are available below. Try reopening the guide.</p>';onError(error);}
}

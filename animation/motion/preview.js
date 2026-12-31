// Filmstrips of the movements straight from moves.js, before anything is baked.
// In the console: strip(['squat','march'],{frames:10,view:'side'}) or play('squat').
import * as THREE from '../../public/vendor/three.module.js';
import {GLTFLoader} from '../../public/vendor/GLTFLoader.js';
import {Rig,skeleton} from './rig.js';
import {MOVES} from './moves.js';
import {perform} from './perform.js';
const COLORS=['#2b352e','#d5a57c','#3a271e',null,'#ffffff',null,'#76883f','#3a271e','#f2efe2'];
const manager=new THREE.LoadingManager();manager.setURLModifier(u=>/(female_diffuse|teeth|eyelashes01)\.png$/.test(u)?'/public/media/3d/textures/unused.png':u);
const gltf=await new GLTFLoader(manager).loadAsync('/public/media/3d/instructor.glb');
const rig=new Rig(skeleton(gltf.parser.json));
const scene=new THREE.Scene();scene.background=new THREE.Color('#e4e2d4');scene.add(gltf.scene,new THREE.HemisphereLight(0xffffff,0x8a8468,1.6));
const key=new THREE.DirectionalLight(0xffffff,2.4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-1.6,right:1.6,top:1.6,bottom:-1.6});key.shadow.normalBias=.015;scene.add(key);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.ShadowMaterial({opacity:.25}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const bones={};gltf.scene.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isMesh){const c=COLORS[gltf.parser.associations.get(o.material)?.materials??0];if(!c){o.visible=false;return;}const map=c==='#3a271e'||c==='#ffffff'?o.material.map:null;o.material=new THREE.MeshLambertMaterial({color:c,map:c==='#ffffff'?map:null,alphaMap:null});if(map&&c!=='#ffffff'){o.material.map=map;o.material.alphaTest=.4;o.material.side=2;}o.frustumCulled=false;o.castShadow=true;}});
const props=new THREE.Group();scene.add(props);
function setProps(m){props.clear();const cube=(x,y,z,w,h,d,o=1)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:o<1?'#c1bfa8':'#8d7446',transparent:o<1,opacity:o}));b.position.set(x,y,z);props.add(b);};
 if(m.view==='floor'){const b=new THREE.Mesh(new THREE.BoxGeometry(.72,.022,1.95),new THREE.MeshLambertMaterial({color:'#6f7e47'}));b.position.y=-.012;b.receiveShadow=true;props.add(b);}
 if(m.view==='wall'||m.prop==='backWall')cube(0,1,m.prop==='backWall'?-.35:-(m.wallY??-.53)+.02,.9,2,.05,.45);
 if(m.prop==='chair'){cube(0,.44,-.3,.46,.05,.43);cube(0,.72,-.5,.46,.52,.04);for(const x of [-.2,.2])for(const z of [-.48,-.11])cube(x,.21,z,.035,.42,.035);}
 if(m.prop==='support')cube(.48,1,.04,.05,2,.7,.45);}
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.shadowMap.enabled=true;
const camera=new THREE.PerspectiveCamera(24,1,.1,30);
const cache={};const take=id=>cache[id]??=perform(id,rig);
function show(f){for(const n in f.q)bones[n]?.quaternion.copy(f.q[n]);bones.pelvis.position.copy(f.pelvis);}
const VIEWS={home:f=>f?[3.5,1.6,1.7]:[-2.5,1.45,3.1],side:()=>[-4.2,1.1,.001],left:()=>[4.2,1.1,.001],front:()=>[0,1.1,4.3],back:()=>[0,1.2,-4.3],top:()=>[.01,4.6,.2],wall:()=>[-3.6,1.4,1.6]};
function look(m,view){const f=m.view==='floor',p=(VIEWS[view]??VIEWS[(m.view==='wall'||m.prop)&&view==='home'?'wall':'home'])(f),y=f?.3:.8;camera.position.set(p[0],p[1]-(f&&view!=='top'?.3:0),p[2]);camera.lookAt(0,y,0);const a=Math.atan2(p[0],p[2])-.8;key.position.set(4*Math.sin(a),6,4*Math.cos(a));}
window.strip=(ids,{frames=10,view='home',w=118,h=null,from=0,to=1,fov=24}={})=>{const out=document.querySelector('#out');out.innerHTML='';const report=[];camera.fov=fov;
 for(const id of ids){const m=MOVES[id],r=take(id),H=h??(m.view==='floor'?w*.62:w*1.12);renderer.setSize(w,H);camera.aspect=w/H;camera.fov=m.view==='floor'&&view!=='front'?17:fov;camera.updateProjectionMatrix();setProps(m);
  const c=document.createElement('canvas');c.width=w*frames;c.height=H;const g=c.getContext('2d');const len=r.frames.length/r.cycles;
  for(let i=0;i<frames;i++){show(r.frames[Math.min(r.frames.length-1,Math.floor((from+(to-from)*i/frames)*len))]);look(m,view);renderer.render(scene,camera);g.drawImage(renderer.domElement,i*w,0);}
  const d=document.createElement('div'),s=document.createElement('span');s.textContent=`${id} ${m.T.toFixed(2)}s`;d.append(c,s);out.append(d);report.push(id);}
 return report.length;};
window.play=(id,view='home')=>{const m=MOVES[id],r=take(id);document.querySelector('#out').replaceChildren(renderer.domElement);renderer.setSize(700,520);camera.aspect=700/520;camera.updateProjectionMatrix();setProps(m);const t0=performance.now();const go=()=>{show(r.frames[Math.floor(((performance.now()-t0)/1000%r.duration)/r.duration*r.frames.length)]);look(m,view);renderer.render(scene,camera);window.raf=requestAnimationFrame(go);};cancelAnimationFrame(window.raf);go();};
window.MOVES=MOVES;document.querySelector('#out').textContent='Ready';

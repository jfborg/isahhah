// Whole-body pose solver for the shared instructor. A movement describes what a
// person does (hips, spine, feet on the floor, joint angles); this file turns it
// into bone rotations. World axes: +X the instructor's left, +Y up, +Z forward.
import * as THREE from '../../public/vendor/three.module.js';
const {Vector3,Quaternion,Matrix4}=THREE;
export const V=(x=0,y=0,z=0)=>Array.isArray(x)?new Vector3(...x):new Vector3(x,y,z);
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI;
export const about=(axis,d)=>new Quaternion().setFromAxisAngle(axis,rad(d));
export const rx=d=>about(X,d),ry=d=>about(Y,d),rz=d=>about(Z,d);
export const mul=(...q)=>q.reduce((a,b)=>a.clone().multiply(b));
const to=(q,v)=>v.clone().applyQuaternion(q);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
/** Rotation whose X axis is `a` and whose Z axis is `h` made square to it. */
function basis(a,h){const x=a.clone().normalize(),z=h.clone().addScaledVector(x,-h.dot(x)).normalize();return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,z.clone().cross(x),z));}
const frame=(a,h,a0,h0)=>basis(a,h).multiply(basis(a0,h0).invert());
/** Angle of rotation q about a unit axis, in degrees within ±180. */
function twistAbout(q,axis){let a=2*Math.atan2(V(q.x,q.y,q.z).dot(axis),q.w);if(a>Math.PI)a-=2*Math.PI;if(a<-Math.PI)a+=2*Math.PI;return deg(a);}
const FINGERS=['index','middle','ring','pinky'];
const SPINE=['spine_01','spine_02','spine_03'];
export const sideOf={L:1,R:-1,l:1,r:-1};

export class Rig{
 /** nodes: [{name,parent,t:[3],q:[4]}] in rest pose, parents first. */
 constructor(nodes){
  this.nodes=nodes;this.q0={};this.p0={};this.parent={};this.t0={};
  for(const n of nodes){
   const pq=n.parent?this.q0[n.parent]:new Quaternion(),pp=n.parent?this.p0[n.parent]:V();
   this.parent[n.name]=n.parent;this.t0[n.name]=V(...n.t);
   this.q0[n.name]=mul(pq,new Quaternion(...n.q).normalize());this.p0[n.name]=to(pq,V(...n.t)).add(pp);
  }
  const p=this.p0,dir=(a,b)=>p[b].clone().sub(p[a]).normalize();this.len=(a,b)=>p[a].distanceTo(p[b]);this.limb={};
  for(const s of ['l','r']){
   const u=dir('upperarm_'+s,'lowerarm_'+s),f=dir('lowerarm_'+s,'hand_'+s),t=dir('thigh_'+s,'calf_'+s),c=dir('calf_'+s,'foot_'+s);
   const long=dir('hand_'+s,'middle_01_'+s),across=p['pinky_01_'+s].clone().sub(p['index_01_'+s]);
   const back=across.addScaledVector(long,-across.dot(long)).normalize();const dorsal=V().crossVectors(long,back).normalize().multiplyScalar(s==='l'?1:-1);
   this.limb[s]={u,f,h:V().crossVectors(u,f).normalize(),t,c,k:V().crossVectors(t,c).normalize(),long,dorsal,flex:V().crossVectors(long,dorsal.clone().negate()).normalize()};
  }
  this.thigh=this.len('thigh_l','calf_l');this.shank=this.len('calf_l','foot_l');this.upper=this.len('upperarm_l','lowerarm_l');this.fore=this.len('lowerarm_l','hand_l');
  this.hipMid=p.thigh_l.clone().add(p.thigh_r).multiplyScalar(.5);
 }
 at(name){return this.P[name];}
 /** Position of a joint from its parent's already solved rotation. */
 fk(name){const q=this.parent[name];return this.P[name]=to(this.D[q],this.p0[name].clone().sub(this.p0[q])).add(this.P[q]);}
 torso(c){
  const D=this.D={},P=this.P={};D.Root=new Quaternion();P.Root=this.p0.Root.clone();
  D.pelvis=mul(ry(c.yaw??0),c.base??new Quaternion(),rx(c.pitch??0),rz(c.roll??0));
  P.pelvis=c.at?V(...c.at):this.p0.pelvis.clone().add(V(...(c.p??[0,0,0])));
  const w=[.36,.34,.3],tw=[.22,.36,.42],b=c.breath??0;let last='pelvis';
  SPINE.forEach((n,i)=>{this.fk(n);D[n]=mul(D[last],ry((c.twist??0)*tw[i]),rx((c.flex??0)*w[i]-(i===2?1.6*b:0)),rz((c.side??0)*w[i]));last=n;});
  for(const s of ['l','r']){this.fk('thigh_'+s);this.fk('clavicle_'+s);}
  return this;
 }
 /** Leaves the pelvis where the given joint lands on a world position. */
 anchor(c,name,target){
  this.torso(c);if(name==='hips')this.P.hips=this.P.thigh_l.clone().add(this.P.thigh_r).multiplyScalar(.5);else if(!this.P[name])this.fk(name);
  const d=V(...target).sub(this.P[name]);c.at=this.P.pelvis.clone().add(d).toArray();return c;
 }
 foot(leg,s){ // ankle position and foot rotations for a foot described from the floor up
  const q=ry(leg.yaw??0),a0=this.p0['foot_'+s],b0=this.p0['ball_'+s];
  const origin=V(leg.x,0,a0.z+(leg.z??0)),off=V(0,a0.y,0);let foot=q.clone(),ball=q.clone();
  if(leg.heel>0){const r=mul(q,rx(leg.heel)),rel=b0.clone().sub(a0);off.copy(to(q,rel)).add(V(0,a0.y,0)).sub(to(r,rel));foot=r;}
  else if(leg.toe>0){const r=mul(q,rx(-leg.toe)),rel=V(0,-a0.y,-.05);off.copy(to(q,rel)).add(V(0,a0.y,0)).sub(to(r,rel));foot=r;ball=r;}
  if(leg.fp){foot=mul(foot,rx(leg.fp));ball=mul(ball,rx(leg.fp*(leg.toes??1)));}
  return {ankle:origin.add(off).add(V(leg.dx??0,leg.dy??0,leg.dz??0)),foot,ball};
 }
 /** Pelvis height that leaves the given legs with this much knee bend (degrees). */
 fit(c,k,legs=['L','R']){
  this.torso({...c,at:undefined,p:[c.p[0],0,c.p[2]]});let y=Infinity;
  for(const L of legs){const s=L.toLowerCase(),{ankle}=this.foot(c[L],s),hip=this.P['thigh_'+s],reach=(this.thigh+this.shank)*Math.cos(rad(k/2)),flat=(hip.x-ankle.x)**2+(hip.z-ankle.z)**2;y=Math.min(y,ankle.y+Math.sqrt(Math.max(.01,reach*reach-flat))-hip.y);}
  return y;
 }
 /** As fit, shifting smoothly from the right leg's height (0) to the left's (1). */
 fitOn(c,k,left){return this.fit(c,k,['R'])*(1-left)+this.fit(c,k,['L'])*left;}
 bend(a,b,l1,l2,pole){ // two-segment reach; returns directions and the hinge axis
  const axis=b.clone().sub(a);let d=axis.length();axis.normalize();if(d>l1+l2+.0015)this.over=Math.max(this.over,d-l1-l2);
  d=clamp(d,Math.abs(l1-l2)+.001,(l1+l2)*.99995);const along=(l1*l1-l2*l2+d*d)/(2*d),out=pole.clone().addScaledVector(axis,-pole.dot(axis));if(out.lengthSq()<1e-6)out.set(0,0,1).addScaledVector(axis,-axis.z);out.normalize();
  const mid=a.clone().addScaledVector(axis,along).addScaledVector(out,Math.sqrt(Math.max(0,l1*l1-along*along))),end=a.clone().addScaledVector(axis,d);
  return {u:mid.clone().sub(a).normalize(),l:end.sub(mid).normalize(),h:V().crossVectors(out,axis).normalize()};
 }
 leg(c,L){
  const s=L.toLowerCase(),leg=c[L],k=this.limb[s],D=this.D,hip=this.P['thigh_'+s];let u,l,h,foot,ball;
  if(leg.u){u=V(...leg.u).normalize();l=V(...leg.l).normalize();h=V().crossVectors(u,l);const side=to(D.pelvis,X);if(h.lengthSq()<.0025)h=side;else if(h.normalize().dot(side)<-.2&&!leg.free)h.negate();
   if(leg.h)h=V(...leg.h);foot=leg.foot??rx(leg.fp??0);ball=mul(foot,rx(-(leg.toeBend??0)));}
  else{
   const f=this.foot(leg,s);foot=f.foot;ball=f.ball;if(leg.ankle){f.ankle=V(...leg.ankle);foot=leg.foot??mul(ry(leg.yaw??0),rx(leg.fp??0));ball=mul(foot,rx(-(leg.toeBend??0)));}
   const pole=leg.pole?V(...leg.pole):to(ry((leg.yaw??0)+(c.yaw??0)*.4+(leg.out??0)*sideOf[s]),Z);
   ({u,l,h}=this.bend(hip,f.ankle,this.thigh,this.shank,pole));
  }
  D['thigh_'+s]=frame(u,h,k.t,k.k);this.fk('calf_'+s);D['calf_'+s]=frame(l,h,k.c,k.k);this.fk('foot_'+s);D['foot_'+s]=foot;this.fk('ball_'+s);D['ball_'+s]=ball;
 }
 arm(c,s){
  const a=c[s],k=this.limb[s],D=this.D,P=this.P,S=sideOf[s],cl='clavicle_'+s,up='upperarm_'+s,lo='lowerarm_'+s,ha='hand_'+s;
  const chest=D.spine_03,f=to(chest,Z),yaw=ry(deg(Math.atan2(f.x,f.z))),space=c.floor?chest:chest.clone().slerp(yaw,a.sp??.9);
  // Where the arm is heading decides how far the shoulder blade follows.
  let aim,u,l,h;
  D[cl]=chest.clone();this.fk(up);
  if(a.ik){aim=V(...a.ik).sub(P[up]);}
  else if(a.u)aim=V(...a.u);
  else{const R=mul(space,ry(-S*(a.ha??0)),rx(-(a.fl??0)),rz(S*(a.ab??0)));u=to(R,V(0,-1,0));h=to(mul(R,ry(-S*(a.ro??0))),V(-1,0,0));l=to(new Quaternion().setFromAxisAngle(h,rad(a.el??0)),u);aim=u;}
  const rel=to(chest.clone().invert(),aim).normalize(),lift=deg(Math.acos(clamp(-rel.y,-1,1)));
  D[cl]=mul(chest,rz(S*(clamp((lift-32)*.24,0,27)+(a.sh??0)+1.6*(c.breath??0))),ry(-S*(rel.z*9+(a.pt??0))));this.fk(up);
  if(a.ik)({u,l,h}=this.bend(P[up],V(...a.ik),this.upper,this.fore,V(...(a.pole??[S*.4,-.5,-.8]))));
  else if(a.u){u=V(...a.u).normalize();l=V(...a.l).normalize();h=V().crossVectors(u,l);if(h.lengthSq()<.003||a.h)h=V(...(a.h??[-1,0,0]));}
  D[up]=frame(u,h,k.u,k.h);this.fk(lo);
  const fore=frame(l,h,k.f,k.h);let hand=mul(new Quaternion().setFromAxisAngle(l,rad(S*(a.pr??0))),fore,new Quaternion().setFromAxisAngle(k.flex,rad(a.wf??0)),new Quaternion().setFromAxisAngle(k.dorsal,rad(S*(a.wd??0))));
  if(a.palm){const touch=frame(V(...a.palm.f),V(...a.palm.n),k.long,k.dorsal);if(a.palm.f2)touch.slerp(frame(V(...a.palm.f2),V(...a.palm.n2),k.long,k.dorsal),a.palm.turn);hand=hand.slerp(touch,a.palm.w??1);}
  const roll=twistAbout(mul(hand,fore.clone().invert()),l);
  D[lo]=mul(new Quaternion().setFromAxisAngle(l,rad(clamp(roll,-150,150)*.5)),fore);this.fk(ha);D[ha]=hand;
  const curl=a.curl??.18;
  FINGERS.forEach((n,i)=>[62,78,46].forEach((max,j)=>{const b=`${n}_0${j+1}_${s}`;this.fk(b);const more=curl>0&&curl<.6?1+(i-1)*.22:1;D[b]=mul(D[this.parent[b]],this.q0[b],rx(clamp(curl*max*more,-16,95)),this.q0[b].clone().invert());}));
  [18,30,22].forEach((max,j)=>{const b=`thumb_0${j+1}_${s}`;this.fk(b);const spread=j===0?new Quaternion().setFromAxisAngle(k.long,rad(S*(a.thumb??0))):new Quaternion();D[b]=mul(D[this.parent[b]],spread,this.q0[b],rx(Math.max(0,curl)*max),this.q0[b].clone().invert());});
 }
 head(c){
  const D=this.D,chest=D.spine_03,[gp,gy]=c.gaze??[0,0],want=mul(c.base&&c.floor?D.pelvis.clone():new Quaternion(),ry(gy),rx(gp));
  // Eyes stay on the horizon more than the chest does, within a comfortable neck range.
  let rel=mul(chest.clone().invert(),want);const full=2*Math.acos(clamp(Math.abs(rel.w),-1,1));const w=(c.gw??.8)*Math.min(1,rad(48)/Math.max(full,.001));
  rel=new Quaternion().slerp(rel,w);if(c.nod)rel.multiply(rx(c.nod));
  const half=new Quaternion().slerp(rel,.45);this.fk('neck_01');D.neck_01=mul(chest,half);this.fk('head');D.head=mul(chest,rel);
 }
 solve(c){
  this.over=0;this.torso(c);
  if(!c.floor){ // A planted leg never stretches: the hips come down to meet it.
   let drop=0;const max=(this.thigh+this.shank)*Math.cos(rad(2.5));
   for(const L of ['L','R']){if(c[L].u||c[L].loose)continue;const s=L.toLowerCase(),{ankle}=this.foot(c[L],s),hip=this.P['thigh_'+s],flat=(hip.x-ankle.x)**2+(hip.z-ankle.z)**2;drop=Math.max(drop,hip.y-ankle.y-Math.sqrt(Math.max(.0001,max*max-flat)));}
   if(drop>0){c={...c,at:this.P.pelvis.clone().add(V(0,-drop,0)).toArray()};this.torso(c);}
  }
  this.leg(c,'L');this.leg(c,'R');this.arm(c,'l');this.arm(c,'r');this.head(c);
  return this;
 }
 /** Local rotations for every bone plus the pelvis translation. */
 locals(){
  const out={};for(const n of this.nodes){const D=this.D[n.name]??this.D[this.nearest(n.name)];this.D[n.name]=D;const w=mul(D,this.q0[n.name]);out[n.name]=n.parent?mul(mul(this.D[n.parent],this.q0[n.parent]).invert(),w):w;}
  const root=mul(this.D.Root,this.q0.Root);return {q:out,pelvis:this.P.pelvis.clone().sub(this.p0.Root).applyQuaternion(root.invert())};
 }
 nearest(n){let p=this.parent[n];while(p&&!this.D[p])p=this.parent[p];return p??'Root';}
}
/** Reads the rest skeleton from a parsed glTF document. */
export function skeleton(doc){
 const out=[],walk=(i,parent)=>{const n=doc.nodes[i];if(n.mesh!=null)return;const joint=doc.skins[0].joints.includes(i);if(joint)out.push({name:n.name,index:i,parent,t:n.translation??[0,0,0],q:n.rotation??[0,0,0,1]});for(const c of n.children??[])walk(c,joint?n.name:parent);};
 for(const r of doc.scenes[doc.scene??0].nodes)walk(r,null);return out;
}

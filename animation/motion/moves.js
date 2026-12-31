// How each exercise is performed. Every entry returns the body's controls at a
// time t (seconds) inside one cycle; see rig.js for what each control means.
// Angles are degrees, distances metres. Arms: fl forward raise, ab sideways
// raise, ha across the body, ro inward turn, el elbow bend, pr palm down,
// sh shrug, pt shoulder blade forward. Legs: x/z floor position, heel/toe raise.
import {V,rx,ry,rz,mul,sideOf} from './rig.js';
import {ease,span,bell,rep,repTime,curve,mix,clamp01} from './timing.js';
const {sin,cos,PI}=Math,TAU=2*PI,rad=d=>d*PI/180;

const leg=(L,x=.11,z=0,o={})=>({x:sideOf[L]*x,z,yaw:sideOf[L]*8,heel:0,toe:0,dx:0,dy:0,dz:0,fp:0,...o});
const hang=(o={})=>({fl:3,ab:9,ha:0,ro:10,el:15,pr:22,wf:4,curl:.2,sh:0,pt:0,...o});
const stand=(o={})=>({p:[0,0,0],pitch:1,yaw:0,roll:0,flex:0,side:0,twist:0,breath:0,gaze:[0,0],L:leg('L'),R:leg('R'),l:hang(),r:hang(),...o});
const flip=v=>v&&[-v[0],v[1],v[2]];
/** The same moment performed on the other side. */
export function mirror(c){
 const limb=a=>{const o={...a};for(const k of ['x','dx','yaw'])if(o[k]!==undefined)o[k]=-o[k];for(const k of ['ik','u','l','h','pole','ankle'])if(o[k])o[k]=flip(o[k]);if(o.h)o.h=o.h.map(x=>-x);if(o.palm)o.palm={...o.palm,f:flip(o.palm.f),n:flip(o.palm.n),f2:flip(o.palm.f2),n2:flip(o.palm.n2)};if(o.foot){const q=o.foot.clone();q.y*=-1;q.z*=-1;o.foot=q;}return o;};
 const o={...c,p:c.p&&flip(c.p),at:c.at&&flip(c.at),yaw:-(c.yaw??0),roll:-(c.roll??0),side:-(c.side??0),twist:-(c.twist??0),L:limb(c.R),R:limb(c.L),l:limb(c.r),r:limb(c.l)};
 if(c.gaze)o.gaze=[c.gaze[0],-c.gaze[1]];if(c.base){o.base=c.base.clone();o.base.y*=-1;o.base.z*=-1;}return o;
}
/** Left side in the first half of the cycle, right side in the second. */
const bothSides=(T,half)=>t=>t<T/2?half(t):mirror(half(t-T/2));
const breathe=(t,T,peak=.42)=>{const u=(t/T)%1;return u<peak?ease(u/peak):1-ease((u-peak)/(1-peak));};
const FLOOR_PALM={n:[0,1,0]};

// ---------------------------------------------------------------- squats
function squat({shin=30,thigh=76,lean=31,x=.165,turn=12,tempo={},reach=72,out=0}={}){
 const T=repTime(tempo);
 return {T,f(t,k,rig){
  const a=rep(t,tempo)*(1-.03*(k%2)),hips=ease(clamp01(a*1.08)),sh=3+(shin-3)*a,th=4+(thigh-4)*hips;
  const c=stand({pitch:1+lean*hips-1.5*sin(PI*a)*0,flex:-5*a,breath:.9*bell(t/T,.45),gaze:[4*a,0]});
  c.L=leg('L',x,0,{yaw:turn,out});c.R=leg('R',x,0,{yaw:-turn,out});
  // Hips travel on the arc set by ankles and knees folding together.
  const hz=rig.p0.foot_l.z+rig.shank*sin(rad(sh))-rig.thigh*sin(rad(th))*cos(rad(turn+out)*.6),hy=.066+(rig.shank*cos(rad(sh))+rig.thigh*cos(rad(th)))*(x>.2?.985:.995);
  rig.anchor(c,'hips',[0,hy,hz]);
  const arms=ease(clamp01(a*1.15));for(const s of ['l','r'])c[s]=hang({fl:3+reach*arms+lean*.1*a,ab:9-2*arms,el:15+6*arms,ro:10+8*arms,pr:22+40*arms,sp:.8});
  return c;}};
}
const chairTempo={T:4.1};
function chair(t,k,rig){
 // Hinge, reach back for the seat, settle upright; then nose over toes and up.
 const down=curve([[0,0],[.35,0],[1.6,1],[2.55,1],[3.45,0],[3.9,0]],4.1)(t),lean=curve([[0,1],[.35,1],[1.05,34],[1.6,33],[2.1,9],[2.3,10],[2.68,37],[3.05,31],[3.5,1],[3.9,1]],4.1)(t),arm=curve([[0,3],[.4,6],[1.4,66],[2.05,34],[2.3,38],[2.75,72],[3.3,24],[3.65,2]],4.1)(t);
 const c=stand({pitch:lean,flex:-3*down+2*bell(span(t,1.5,2.5)),gaze:[5*down,0],breath:bell(span(t,1.7,2.6))});
 for(const L of ['L','R'])c[L]=leg(L,.145,0,{yaw:sideOf[L]*9});
 const sh=3+11*down+7*sin(PI*down),th=4+66*down;rig.anchor(c,'hips',[0,.066+(rig.shank*cos(rad(sh))+rig.thigh*cos(rad(th)))*.995,rig.p0.foot_l.z+rig.shank*sin(rad(sh))-rig.thigh*sin(rad(th))]);
 for(const s of ['l','r'])c[s]=hang({fl:arm,ab:9,el:17+6*down,pr:22+35*down,sp:.8});return c;
}
function wallSit(t,k,rig){
 const b=breathe(t,4.2),c=stand({pitch:-3,flex:3,breath:b*1.3,gaze:[2,0],p:[0,0,0]});
 for(const L of ['L','R'])c[L]=leg(L,.13,.165,{yaw:sideOf[L]*7});
 rig.anchor(c,'hips',[0,.632-.003*b,-.185]);
 rig.solve({...c,l:hang(),r:hang()});for(const s of ['l','r']){const S=sideOf[s],h=rig.at('thigh_'+s).clone(),n=rig.at('calf_'+s).clone(),d=n.clone().sub(h).normalize(),up=V(0,1,0).addScaledVector(d,-d.y).normalize(),m=h.lerp(n,.27).addScaledVector(up,.086);
  c[s]={ik:[m.x+S*.012,m.y,m.z],pole:[S*.75,-.2,-.65],palm:{f:[d.x-S*.12,d.y-.05,d.z],n:up.toArray(),w:.95},curl:.12};}return c;
}
// ---------------------------------------------------------------- hinges and lunges
function hingeAt(a,rig,c){
 c.pitch=1+58*a;c.flex=-7*a;c.gaze=[22*a,0];c.gw=.72;
 const sh=3+3*a,th=4+21*a;rig.anchor(c,'hips',[0,.066+(rig.shank*cos(rad(sh))+rig.thigh*cos(rad(th)))*.995,rig.p0.foot_l.z+rig.shank*sin(rad(sh))-rig.thigh*sin(rad(th))]);
 for(const s of ['l','r'])c[s]=hang({fl:4+7*a,ab:9-4*a,el:15-6*a,ro:10+14*a,pr:22+34*a,sp:.97,pt:3*a});return c;
}
const hingeTempo={down:1.35,hold:.12,up:.95,top:.5};
function stagger(t,k,rig){ // left foot steps back, one hinge, feet together again
 const step=curve([[0,0],[.12,0],[.6,1],[2.95,1],[3.4,0],[3.6,0]],3.6)(t),up=bell(span(t,.1,.62))+bell(span(t,2.93,3.42)),a=t>.55&&t<3?rep(t-.55,{down:1.2,hold:.1,up:.9,top:.2}):0;
 const c=hingeAt(a*.93,rig,stand({breath:bell(span(t,.6,2.6),.4)}));c.L=leg('L',.115,-.15*step,{heel:16*step+10*up,dy:.03*up});c.R=leg('R',.115,.03*step);
 c.at[0]=-.018*up;return c;
}
function splitPose(a,rig,{step=1,lift=0,breath=0}){ // left foot forward
 const c=stand({pitch:1+6*a,flex:-2*a,breath,gaze:[3*a,0]});
 c.L=leg('L',.1,.23*step,{yaw:4});c.R=leg('R',.1,-.3*step,{yaw:-3,heel:40*step+15*a,dy:lift});
 c.p=[.012*step*0,0,-.035*step+.01*a];const top=rig.fit(c,14,['L','R']);c.p[1]=top-.205*a;return c;
}
const supportHand={ik:[.426,1.03,.09],pole:[-.1,-.9,-.5],palm:{f:[0,.93,.36],n:[-1,0,0]},curl:-.12,thumb:-30};
const splitTempo={down:1.2,hold:.12,up:.85,top:.45};
function splitRight(rig,c){c.r=hang({fl:6,ab:16,el:24,ro:18,pr:30});return c;}
function reverse(t,k,rig){ // right foot steps back
 const T=2.65,step=curve([[0,0],[.14,0],[.72,1],[1.72,1],[2.36,0],[2.5,0]],T)(t),a=curve([[0,0],[.45,.06],[1.2,1],[1.32,1],[2.0,.12],[2.36,0]],T)(t),fly=bell(span(t,.12,.74),.45)+bell(span(t,1.7,2.38),.5);
 const c=stand({pitch:1+9*a+2*step,flex:-3*a,breath:bell(span(t,.1,1.3)),gaze:[4*a,0],yaw:-3*step,twist:6*step});
 c.L=leg('L',.1,.02,{yaw:4});c.R=leg('R',.1,-.52*step,{yaw:-3,heel:34*step+14*a+12*fly,dy:.045*fly});
 c.p=[.03*bell(span(t,.02,2.45),.35,.3),0,-.2*step+.015*a];const top=rig.fit(c,12,step>.5?['L','R']:['L']);c.p[1]=mix(0,top,1)-.2*a;
 c.l=hang({fl:3-20*step,el:18+34*step,ab:10,ro:14});c.r=hang({fl:3+34*step,el:18+48*step,ab:10,ro:20});return c;
}
function sideways({x,sink,back,lean,centre,T}){return (t,k,rig)=>{ // left foot steps out
 const step=curve([[0,0],[.1,0],[.55,1],[T-.72,1],[T-.2,0]],T)(t),a=curve([[0,0],[.35,.05],[1.02,1],[1.14,1],[T-.62,.14],[T-.2,0]],T)(t),fly=bell(span(t,.08,.57),.45)+bell(span(t,T-.74,T-.18),.5);
 const c=stand({pitch:1+lean*a,flex:-4*a,breath:bell(span(t,.1,1.2)),gaze:[5*a,0]});
 c.L=leg('L',.11+x*step,0,{yaw:8+6*step,heel:9*fly,dy:.042*fly});c.R=leg('R',.11,0,{yaw:-8,heel:0});
 c.p=[-.03*bell(span(t,0,.5),.5)+x*centre*mix(step*.55,1,a)*step-.012*bell(span(t,T-.8,T)),0,-back*a];c.p[1]=rig.fit(c,13)-sink*a;c.roll=2*a*(centre-.5);
 c.side=-c.roll;for(const s of ['l','r'])c[s]=hang({fl:3+50*a,ab:9,el:16+52*a,ro:10+38*a,pr:22+20*a,curl:.62});return c;};}
// ---------------------------------------------------------------- calves and ankles
const slowRise={down:.75,hold:.28,up:2.5,top:.45};
function calves(tempo){return (t,k,rig)=>{const a=rep(t,tempo),c=stand({breath:a*.7,p:[0,0,.012+.034*a],flex:-1});for(const L of ['L','R'])c[L]=leg(L,.115,0,{heel:33*a});c.p[1]=rig.fit(c,8-3*a);c.l={...supportHand,ik:[.426,1.03,.09]};return c;};}
function calfOne(t,k,rig){ // right foot lifts, left side works
 const T=2.9,lift=curve([[0,0],[.08,0],[.5,1],[2.4,1],[2.8,0]],T)(t),a=t>.4&&t<2.5?rep(t-.4,{down:.7,hold:.18,up:1.05,top:.17}):0;
 const c=stand({p:[.05*lift,0,.012+.03*a],roll:-2*lift,side:2.4*lift,breath:a*.6});c.L=leg('L',.1,0,{heel:31*a});c.R=leg('R',.1,0,{heel:16*lift,dy:.1*lift,dz:-.09*lift,fp:22*lift,loose:lift>.02});c.p[1]=rig.fit(c,8,['L']);
 c.l={...supportHand};return c;
}
function ankles(t,k,rig){const s=sin(TAU*t/2.6),h=Math.max(0,s),d=Math.max(0,-s),c=stand({p:[0,0,.012+.028*s],pitch:1+1.5*d*2,flex:-1.5*s});for(const L of ['L','R'])c[L]=leg(L,.11,0,{heel:17*h**1.3,toe:15*d**1.3});c.p[1]=rig.fit(c,11+7*d);for(const a of ['l','r'])c[a]=hang({fl:4+9*d-3*h,ab:12+3*d,el:20});return c;}

// ---------------------------------------------------------------- marching and kicks
/** Rhythmic knee lifts: hips glide over the standing foot, heel peels away first. */
function march({T,thigh,shank=16,swing=.45,plateau=0,arm=26,elbow=62,pump=16,sway=.024,turn=8,lean=2,dress}){return {T,f(t,k,rig){
 const u=t/T,wave=cos(TAU*(u-swing/2+.015)),load=Math.sign(wave)*Math.abs(wave)**.75,amp=1+.035*sin(2.4*k+1);
 const c=stand({pitch:lean-1.5*Math.abs(wave)*thigh/70,roll:2.2*load,side:-2*load,yaw:-3.5*wave,twist:(3.5+turn)*wave,breath:.5+.5*sin(TAU*t/(2*T))});
 c.p=[-sway*load,0,.004];const lift={};
 for(const L of ['L','R']){const ph=(u+(L==='R'?.5:0))%1,s=ph/swing,b=bell(s,.47,plateau)*amp;lift[L]=b;
  const heel=curve([[0,25],[swing*.35,17],[swing,13],[swing+.09,0],[.9,0]],1)(ph),q=shank*(s<1?sin(PI*s)**1.5*(1.3-.6*s):0),th=thigh*b;
  c[L]=leg(L,.092,0,{heel,loose:b>.01,dz:rig.thigh*sin(rad(th))-rig.shank*sin(rad(q)),dy:rig.thigh*(1-cos(rad(th)))+rig.shank*(1-cos(rad(q))),dx:sideOf[L]*.012*b,fp:q*.6-heel*.4*b});}
 c.p[1]=rig.fitOn(c,9+10*(.5+.5*cos(2*TAU*(u-swing/2+.25))),ease(.5-.85*wave));
 for(const s of ['l','r']){const w=(s==='l'?-1:1)*cos(TAU*(u-swing/2-.012));c[s]=hang({fl:4+arm*w+(w>0?4*w:0),ab:9,el:elbow+pump*w,ro:14,pr:12,curl:.62,sp:.9});}
 dress?.(c,lift,rig,u);return c;}};}
const crossDress=(c,b)=>{for(const [L,s,o] of [['L','l','r'],['R','r','l']]){const a=b[L],S=sideOf[L];if(a<.001)continue;c.twist+=S*7*a;c.flex+=6*a;c[o]=hang({fl:mix(c[o].fl,40,a),ab:mix(c[o].ab,3,a),ha:26*a,ro:mix(14,26,a),el:mix(c[o].el,34,a),pr:mix(12,62,a),curl:.16});}};
const crunchDress=(c,b)=>{for(const s of ['l','r'])c[s]=hang({fl:8,ab:92,ha:34,ro:-88,el:143,pr:20,wf:10,curl:.32,sh:-4,sp:.05});for(const [L,o] of [['L','r'],['R','l']]){const a=b[L],S=sideOf[L];c.twist+=S*27*a;c.flex+=30*a;c.side-=S*-7*a;c.pitch+=3*a;c[o].ha=34+42*a;c[o].ab=92-34*a;c[o].ro=-88+16*a;}c.gw=.25;};
function kick(t,k,rig){ // right foot stays, left knee chambers, foot flicks, folds, lands
 const T=1.45,th=curve([[0,0],[.1,0],[.5,50],[.74,47],[.95,43],[1.3,0]],T)(t),sh=curve([[0,0],[.1,4],[.44,52],[.72,-29],[.95,40],[1.22,10],[1.34,0]],T)(t),on=bell(span(t,0,T),.4,.2);
 const c=stand({p:[-.045*on,0,-.012*on],roll:2*on,side:-1.5*on,yaw:-5*on,twist:9*on,pitch:1-3.5*on,flex:3*on,breath:bell(t/T)});
 c.R=leg('R',.095);c.L=leg('L',.095,0,{heel:curve([[0,0],[.1,16],[.4,16],[1.2,12],[1.34,0]],T)(t),loose:on>.02,dz:rig.thigh*sin(rad(th))-rig.shank*sin(rad(sh)),dy:rig.thigh*(1-cos(rad(th)))+rig.shank*(1-cos(rad(sh))),fp:sh*.75});
 c.p[1]=rig.fit(c,13,['R']);c.l=hang({fl:12-24*on,el:62,ab:15,ro:18,curl:.62});c.r=hang({fl:12+24*on,el:80,ab:13,ro:26,curl:.62});return c;
}
function curl(t,k,rig){
 const T=1.0,b=bell(span(t,.04,.96),.46),c=stand({p:[-.034*sin(PI*t/T),0,.004],roll:1.6*b,side:-1.6*b,pitch:2+2*b,breath:b*.5}),q=96*b,th=-5*b;
 c.R=leg('R',.09);c.L=leg('L',.09,0,{heel:0,loose:b>.01,dz:rig.thigh*sin(rad(th))-rig.shank*sin(rad(q)),dy:rig.shank*(1-cos(rad(q))),fp:q*.98+12*b});c.p[1]=rig.fit(c,12,['R']);
 const e=sin(PI*t/T);for(const s of ['l','r'])c[s]=hang({fl:10-26*e,ab:10,el:58+34*e,ro:16,pr:10,curl:.62});return c;
}
// ---------------------------------------------------------------- steps and taps
function jack(t,k,rig){
 const T=1.2,step=curve([[0,0],[.06,0],[.46,1],[.66,1],[1.1,0]],T)(t),fly=bell(span(t,.05,.48),.45)+bell(span(t,.66,1.12),.5);
 const c=stand({p:[.105*step-.026*bell(span(t,0,.4)),0,0],breath:step,flex:-3*step});c.L=leg('L',.09+.3*step,0,{yaw:8+6*step,heel:14*fly,dy:.036*fly});c.R=leg('R',.09,0,{yaw:-8,heel:9*step*(1-step)*4*.6});c.p[1]=rig.fit(c,12+10*fly);
 const a=curve([[0,0],[.04,0],[.52,1],[.62,1],[1.12,0]],T)(t);for(const s of ['l','r'])c[s]=hang({fl:3+8*a,ab:10+132*a,el:15+9*a,ro:10-42*a,pr:22-10*a,curl:.12,sp:.6});return c;
}
function stepReach(t,k,rig){ // left foot steps diagonally, right arm reaches
 const T=1.75,step=curve([[0,0],[.08,0],[.52,1],[.95,1],[1.5,0]],T)(t),fly=bell(span(t,.06,.54),.45)+bell(span(t,.95,1.52),.5),a=curve([[0,0],[.15,.02],[.72,1],[.86,1],[1.48,0]],T)(t);
 const c=stand({p:[.075*step,0,.13*step],pitch:1+5*a,yaw:9*step,twist:15*a,side:4*a,breath:a,gaze:[-7*a,14*a]});c.L=leg('L',.1+.14*step,.27*step,{yaw:8+12*step,toe:14*bell(span(t,.25,.62),.55),dy:.035*fly});c.R=leg('R',.1,0,{heel:20*ease(step)});c.p[1]=rig.fit(c,13)-.02*a;
 c.r=hang({fl:3+112*a,ab:9+4*a,ha:16*a,el:15+2*a,ro:10-6*a,pr:22+20*a,curl:.1,sh:3*a});c.l=hang({fl:3-16*a,ab:9+10*a,el:18+8*a});return c;
}
function toeTap(t,k,rig){
 const T=.92,b=curve([[0,0],[.05,0],[.38,1],[.48,1],[.86,0]],T)(t),fly=bell(span(t,.04,.4),.45)+bell(span(t,.47,.88),.5);
 const c=stand({p:[-.036*sin(PI*t/T),0,0],roll:-1.2*b,side:2*b,yaw:4*b,twist:-8*b,breath:b*.5});c.R=leg('R',.09);c.L=leg('L',.09+.215*b,.02*b,{yaw:8+7*b,heel:26*b+8*fly*(1-b),dy:.028*fly,loose:true});c.p[1]=rig.fit(c,13+9*b,['R']);
 c.l=hang({fl:4-18*b,ab:11+5*b,el:52,curl:.62});c.r=hang({fl:4+30*b,ab:10,el:64,ro:24,curl:.62});return c;
}
function heelDig(reach){return (t,k,rig)=>{
 const T=reach?1.25:1.0,m=T/2,b=curve([[0,0],[.05,0],[m-.08,1],[m+.04,1],[T-.06,0]],T)(t),fly=bell(span(t,.04,m-.06),.42)+bell(span(t,m+.04,T-.04),.55);
 const c=stand({p:[-.03*sin(PI*t/T),0,-.035*b],pitch:1+5*b,flex:-3*b,yaw:-4*b,twist:reach?4*b:9*b,breath:b*.6});c.R=leg('R',.09);c.L=leg('L',.09,.235*b,{toe:27*b,dy:.034*fly,loose:true});c.p[1]=rig.fit(c,12+19*b,['R']);
 if(reach)for(const s of ['l','r'])c[s]=hang({fl:3+128*b,ab:9+4*b,el:15+4*b,ro:10-14*b,pr:22+6*b,curl:.1,sp:.75});
 else{c.r=hang({fl:3+36*b,el:52+26*b,ro:20,curl:.62});c.l=hang({fl:3-26*b,el:52-14*b,ro:14,curl:.62});}return c;};}
/** Plays a list of footsteps; the hips are drawn towards whichever foot is loaded. */
function travel(T,steps,style){
 const start={L:[.09,0],R:[-.09,0]};
 return (t,k,rig)=>{const pos={L:[...start.L],R:[...start.R]},fly={L:0,R:0},heel={L:0,R:0};let bias=0;
  for(const s of steps){const q=span(t,s.t,s.t+s.d),e=ease(q),d=[s.to[0]-pos[s.foot][0],s.to[1]-pos[s.foot][1]];pos[s.foot][0]+=d[0]*e;pos[s.foot][1]+=d[1]*e;if(q>0&&q<1){fly[s.foot]=bell(q,.45);heel[s.foot]=bell(q,.32)*(s.touch?14:18);}const w=bell(span(t,s.t-.12,s.t+s.d+.02),.5);bias+=(s.foot==='L'?-1:1)*w;}
  const mid=[(pos.L[0]+pos.R[0])/2,(pos.L[1]+pos.R[1])/2],wide=Math.abs(pos.L[0]-pos.R[0])/2;
  const c=stand({p:[mid[0]+bias*wide*.42,0,mid[1]*.96+.004],roll:-1.6*bias,side:1.6*bias,soften:true,breath:.5+.5*sin(TAU*t/T*2)});
  for(const L of ['L','R'])c[L]={...leg(L,0,pos[L][1],{heel:heel[L],dy:.04*fly[L],}),x:pos[L][0]};style(c,t,bias,wide,pos);return c;};
}
const out=.4,sideTouch=travel(2.4,[{foot:'L',t:.05,d:.44,to:[.09+out,0]},{foot:'R',t:.6,d:.46,to:[-.09+out,0],touch:1},{foot:'R',t:1.25,d:.44,to:[-.09,0]},{foot:'L',t:1.8,d:.46,to:[.09,0],touch:1}],(c,t)=>{const a=curve([[0,0],[.08,0],[.62,1],[1.12,0],[1.28,0],[1.82,1],[2.32,0]],2.4)(t);c.p[0]-=out/2;c.L.x-=out/2;c.R.x-=out/2;for(const s of ['l','r'])c[s]=hang({fl:8+10*a,ab:12+66*a,el:24-6*a,ro:6-12*a,pr:26+30*a,curl:.14});});
const small=.27,doubleSteps=travel(4.4,[0,1,2,3].flatMap(i=>{const back=i>1,n=back?3-i:i+1,x=small*n;return back?[{foot:'R',t:2.25+(i-2)*1.08,d:.42,to:[-.09+x,0]},{foot:'L',t:2.77+(i-2)*1.08,d:.42,to:[.09+x,0],touch:1}]:[{foot:'L',t:.05+i*1.08,d:.42,to:[.09+x,0]},{foot:'R',t:.57+i*1.08,d:.42,to:[-.09+x,0],touch:1}];}),(c,t)=>{c.p[0]-=small;c.L.x-=small;c.R.x-=small;const w=sin(TAU*(t-.05)/1.08);for(const s of ['l','r']){const S=s==='l'?1:-1;c[s]=hang({fl:10+6*w*S,ab:20+13*(.5-.5*cos(TAU*(t-.05)/1.08)),el:62+12*w*S,ro:22,pr:20,curl:.62});}});
const walkStep=.2,walk=travel(4.4,[[ 'L',1],['R',2],['L',3],['R',3],['R',2],['L',1],['R',0],['L',0]].map(([foot,n],i)=>({foot,t:.04+i*.55,d:.42,to:[foot==='L'?.085:-.085,walkStep*n]})),(c,t,bias,wide,pos)=>{c.p[2]-=walkStep*1.5;c.L.z-=walkStep*1.5;c.R.z-=walkStep*1.5;c.yaw=2.5*bias;c.twist=-7*bias;for(const L of ['L','R'])c[L].dy*=2.1;for(const s of ['l','r']){const w=(s==='l'?1:-1)*bias;c[s]=hang({fl:5+20*w,el:58+12*w,ro:15,curl:.62});}});
// ---------------------------------------------------------------- leg raises
function raise(back){return (t,k,rig)=>{const T=2.15,a=curve([[0,0],[.12,0],[.82,1],[1.0,1],[1.92,0]],T)(t),on=curve([[0,0],[.02,0],[.45,1],[1.5,1],[2.08,0]],T)(t);
 const c=stand({p:[-.062*on,0,back?.012*a:0],roll:back?1.5*a:3*a,side:back?-1.5*a:-4.2*a,pitch:1+(back?9*a:0),flex:back?-4*a:0,breath:a*.6,gaze:[back?3*a:0,0]});c.R=leg('R',.09,0,{yaw:-5});
 const d=back?24*a:27*a,r=(rig.thigh+rig.shank)*.99;c.L=leg('L',.09,0,{yaw:4,loose:a>.005,heel:0,dx:back?0:r*sin(rad(d))-.075*a,dy:r*(1-cos(rad(d)))+.008*a,dz:back?-r*sin(rad(d)):0,fp:back?d+12*a:-3*a,foot:undefined});c.p[1]=rig.fit(c,8,['R']);
 for(const s of ['l','r'])c[s]=hang({fl:back?3+(s==='r'?16:-4)*a:4,ab:12+(back?5:s==='r'?17:11)*a,el:18+5*a,pr:30});return c;};}
// ---------------------------------------------------------------- boxing
const guard=(o={})=>hang({fl:24,ab:15,ha:0,ro:12,el:133,pr:10,wf:0,curl:.94,pt:5,sp:.35,...o});
const boxerFeet=c=>{c.L=leg('L',.12,.12,{yaw:-6});c.R=leg('R',.13,-.15,{yaw:-38,heel:13});};
function punches(t,k,rig){ // jab, small reset, cross
 const T=1.7,jab=curve([[0,0],[.12,0],[.3,1],[.345,1],[.64,0]],T)(t),cross=curve([[0,0],[.84,0],[1.06,1],[1.11,1],[1.46,0]],T)(t),bob=sin(TAU*t/T*2);
 const c=stand({p:[-.012+.012*jab-.01*cross,0,-.01+.026*jab+.05*cross],pitch:4+2*cross,flex:4,yaw:-22+7*jab+25*cross,twist:-6-8*jab+17*cross,gaze:[2,-4],gw:.95,breath:.4*(1-jab-cross)});boxerFeet(c);c.R.heel=13+17*cross;c.R.yaw=-38+22*cross;c.p[1]=rig.fit(c,24,['L','R'])-.007*bob-.006*cross;
 c.l=guard({fl:30+57*jab-4*cross,ab:14-6*jab,ro:12-4*jab,el:126-115*jab+6*cross,pr:10+72*jab,pt:5+12*jab});c.r=guard({fl:22+66*cross,ab:16-9*cross,ha:8*cross,ro:13-5*cross,el:134-123*cross,pr:10+72*cross,pt:2+15*cross});return c;
}
function uppercuts(t,k,rig){ // left then right, driven from the hip
 const T=1.0,a=curve([[0,0],[.06,0],[.27,-1],[.52,1],[.58,1],[.92,0]],T)(t),load=Math.max(0,-a),hit=Math.max(0,a);
 const c=stand({p:[.02*load-.012*hit,0,.012*hit],pitch:3+4*load,flex:4,yaw:12*load-19*hit,twist:7*load-13*hit,side:3*load,gaze:[2,0],gw:.95});c.L=leg('L',.15,.02,{yaw:6-8*hit,heel:15*hit});c.R=leg('R',.15,-.02,{yaw:-10});c.p[1]=rig.fit(c,24)-.032*load+.004*hit;
 c.l=guard({fl:24-34*load+38*hit,ab:15+3*load-6*hit,ro:12+6*hit,el:133-48*load-20*hit,pr:10-95*Math.max(load*.8,hit),sp:.2});c.r=guard();return c;
}
function boxer(t,k,rig){ // weight rocks onto the left foot as the right hand goes
 const T=.95,w=sin(PI*t/T),a=curve([[0,0],[.2,0],[.44,1],[.49,1],[.84,0]],T)(t),c=stand({p:[.062*w,0,.012*a],pitch:4,flex:4,yaw:13*a,twist:15*a,roll:-1.5*w,side:2.5*w,gaze:[2,0],gw:.95});c.L=leg('L',.18,0,{yaw:10});c.R=leg('R',.18,0,{yaw:-10+8*a,heel:9*a});c.p[1]=rig.fit(c,21)-.012*w;
 c.l=guard();c.r=guard({fl:24+62*a,ab:15-8*a,ha:9*a,ro:12-4*a,el:133-118*a,pr:10+70*a,pt:5+11*a});return c;
}
// ---------------------------------------------------------------- mobility
function shoulderCircles(t,k,rig){ // two slow rolls, then two easy swings
 const T=6.4,roll=clamp01(Math.min(t/.35,(3.25-t)/.4)),ph=TAU*t/1.55,swing=clamp01(Math.min((t-3.1)/.45,(T-t)/.45)),w=sin(TAU*(t-3.2)/1.55);
 const c=stand({flex:-2*roll*sin(ph)-3*swing*Math.max(0,-w),pitch:1+1.5*swing*w,breath:.5-.5*cos(ph)});c.p[1]=rig.fit(c,11+9*swing*Math.abs(w));
 for(const s of ['l','r'])c[s]=hang({sh:10*roll*sin(ph),pt:12*roll*cos(ph),fl:3+swing*(18+40*w)+3*roll*cos(ph),ab:9+3*roll*sin(ph)+swing*3,el:15+8*swing*Math.max(0,w)});return c;
}
function reach(t,k,rig){
 const T=2.2,a=curve([[0,0],[.1,0],[.95,1],[1.15,1],[2.05,0]],T)(t),c=stand({p:[.016*a,0,0],side:-5*a,twist:-5*a,breath:a,gaze:[-13*a,5*a]});c.R=leg('R',.11,0,{heel:0});c.p[1]=rig.fit(c,10);
 c.l=hang({fl:3+148*a,ab:9+3*a,el:15+34*sin(PI*a)*.6,ro:10-8*a,pr:22,curl:.1,sh:5*a,sp:.55});c.r=hang({fl:3-5*a});return c;
}
function breathing(t,k,rig){const T=4.8,b=breathe(t,T,.44),c=stand({breath:1.5*b,flex:1.5-3*b,gaze:[2-3*b,0]});c.p[1]=rig.fit(c,10-2*b);for(const s of ['l','r'])c[s]=hang({fl:3-3*b,ab:9+7*b,ro:12-26*b,el:15+4*b,pr:22-24*b,sh:3.5*b-1.5,pt:3-6*b,curl:.2-.05*b});return c;}
function chestOpen(t,k,rig){const T=4.8,b=curve([[0,.35],[1.9,1],[2.7,1],[4.5,.35]],T)(t),c=stand({breath:1.4*b,flex:-5*b,gaze:[-3*b,0]});c.p[1]=rig.fit(c,9);for(const s of ['l','r'])c[s]=hang({fl:-19*b,ab:13+17*b,ro:8-52*b,el:14,pr:22-44*b,pt:-13*b,sh:-3*b,curl:.1});return c;}
// ---------------------------------------------------------------- standing stretches
const wallPalm=(S,x,y,z)=>({ik:[S*x,y,z],pole:[S*.55,-.8,-.2],palm:{f:[S*.1,1,0],n:[0,0,-1]},curl:-.14,thumb:-34});
function calfStretch(t,k,rig){const b=1-breathe(t,5,.4),c=stand({pitch:13+1.6*b,flex:-4,breath:1-b,p:[0,0,.05+.012*b],gaze:[4,0]});c.L=leg('L',.1,-.36,{yaw:2});c.R=leg('R',.1,.06,{yaw:-3});c.p[1]=rig.fit(c,5,['L']);for(const s of ['l','r'])c[s]=wallPalm(sideOf[s],.16,1.1,.457);return c;}
function hipStretch(t,k,rig){const b=1-breathe(t,5,.4),c=stand({pitch:-4-1.5*b,flex:3,breath:1-b,p:[0,0,.02+.014*b],gaze:[1,0]});c.L=leg('L',.09,-.36,{yaw:2,heel:36});c.R=leg('R',.09,.14,{yaw:-3});c.p[1]=rig.fit(c,9,['L'])-.012*b;for(const s of ['l','r'])c[s]=wallPalm(sideOf[s],.155,1.12,.457);return c;}
function quadStretch(t,k,rig){const b=1-breathe(t,5,.4),c=stand({p:[-.06,0,.01],roll:1,side:-1.5,pitch:1-1.2*b,breath:1-b});c.R=leg('R',.085);c.p[1]=rig.fit(c,8,['R']);const th=1-4*b,q=158+3*b;c.L={u:[.03,-cos(rad(th)),sin(rad(th))],l:[.02,-cos(rad(q)),-sin(rad(q))],foot:rx(q+34)};
 rig.solve({...c,L:c.L,l:hang(),r:hang()});const a=rig.at('foot_l');c.l={ik:[a.x+.028,a.y+.035,a.z-.028],pole:[.5,.1,-1],palm:{f:[-.25,-.75,.6],n:[.75,-.2,-.62],w:.85},curl:.5};c.r=wallPalm(-1,.17,1.12,.417);return c;}
function hamstring(t,k,rig){const b=1-breathe(t,5,.4),c=stand({pitch:42+3*b,flex:3+2*b,breath:1-b,gaze:[20,0],gw:.6,p:[-.02,0,-.085]});c.L=leg('L',.1,.27,{yaw:2,toe:22});c.R=leg('R',.115,-.03,{yaw:-10});c.p[1]=rig.fit(c,34,['R']);c.p[1]=Math.min(c.p[1],rig.fit(c,9,['L']));
 rig.solve(c);const h=rig.at('thigh_l').clone(),n=rig.at('calf_l').clone(),m=h.lerp(n,.39);for(const s of ['l','r'])c[s]={ik:[m.x+sideOf[s]*.05,m.y+.088,m.z+.008],pole:[sideOf[s]*.9,-.1,-.5],palm:{f:[-sideOf[s]*.55,-.35,.75],n:[0,.88,.42]},curl:.08};return c;}
function upperBack(t,k,rig){const b=1-breathe(t,5,.4),c=stand({pitch:0,flex:9+6*b,breath:1-b,gaze:[12+6*b,0],gw:.8,p:[0,0,-.02*b]});c.p[1]=rig.fit(c,16);for(const s of ['l','r']){const S=sideOf[s];c[s]={ik:[S*.035,1.12,.4+.018*b],pole:[S*1,-.35,0],palm:{f:[-S*.5,.05,.86],n:[S*.35,.1,.9],w:.8},curl:.3,pt:10+7*b};}return c;}

// ---------------------------------------------------------------- floor: pressing
const tuck=(L,x,z,heel)=>({...leg(L,x,z,{yaw:0,heel}),pole:[0,-1,.1]});
const ELBOW=S=>[S*.7,.1,-.8];
const handDown=(S,x,z,o={})=>({ik:[S*x,.03,z],pole:[...ELBOW(S)],palm:{...FLOOR_PALM,f:[S*.06,0,1]},curl:-.2,thumb:-38,...o});
/** Finds the body angle that puts the shoulders at a given height. */
function tilt(rig,make,height){let a=50,b=100;for(let i=0;i<24;i++){const m=(a+b)/2,c=make(m);rig.torso(c);rig.fk('clavicle_l');rig.D.clavicle_l=rig.D.spine_03;if(rig.fk('upperarm_l').y>height)a=m;else b=m;}return make((a+b)/2);}
const TOES=-.72;
function pressUp(t,rig,tempo,range=1){
 const a=rep(t,tempo)*range;
 const c=tilt(rig,m=>{const c={floor:true,pitch:m,flex:-2,roll:0,breath:bell(t/repTime(tempo),.4),nod:-6-5*a,gw:0,L:tuck('L',.095,TOES,m-4),R:tuck('R',.095,TOES,m-4)};rig.torso({...c,at:[0,0,0]});const f=rig.foot(c.L,'l').ankle,r=(rig.thigh+rig.shank)*.9985;return rig.anchor(c,'hips',[0,f.y+r*cos(rad(m-1)),f.z+r*sin(rad(m-1))]);},mix(.452,.178,a));
 for(const s of ['l','r'])c[s]=handDown(sideOf[s],.225,.47,{pt:9-20*a});return c;
}
const kneel=(L,x,z,thighAngle)=>{const S=sideOf[L];return {u:[S*.0,-cos(rad(thighAngle)),-sin(rad(thighAngle))],l:[0,.135,-.99],foot:rx(80),toeBend:66};};
const KNEE=-.36;
function kneePress(t,rig,tempo){
 const a=rep(t,tempo);
 const c=tilt(rig,m=>{const c={floor:true,pitch:m,flex:-2,breath:bell(t/repTime(tempo),.4),nod:-7-5*a,gw:0};for(const L of ['L','R'])c[L]=kneel(L,.09,0,m-1);const r=rig.thigh;return rig.anchor(c,'hips',[0,.062+r*cos(rad(m-1)),KNEE+r*sin(rad(m-1))]);},mix(.45,.182,a));
 for(const s of ['l','r'])c[s]=handDown(sideOf[s],.22,.37,{pt:9-20*a});return c;
}
const pushTempo={down:1.1,hold:.08,up:.78,top:.34},pausePushTempo={down:1.15,hold:.95,up:.8,top:.4};
function wallPress(t,k,rig){ // the whole body tips from the ankles
 const a=rep(t,{down:1.05,hold:.1,up:.8,top:.35}),lean=9+12.5*a,c=stand({pitch:lean,flex:-1.5,breath:bell(t/2.3,.4),gaze:[lean*.7,0],nod:-2});for(const L of ['L','R'])c[L]=leg(L,.1,-.1,{yaw:sideOf[L]*5,heel:9*a});
 const f=rig.foot(c.L,'l').ankle,r=(rig.thigh+rig.shank)*.9975;rig.anchor(c,'hips',[0,f.y+r*cos(rad(lean)),f.z+r*sin(rad(lean))]);
 for(const s of ['l','r'])c[s]={...wallPalm(sideOf[s],.2,1.135,.497),pole:[sideOf[s]*.75,-.75,-.3],pt:7-17*a};return c;
}
// ---------------------------------------------------------------- floor: on the back
const FLAT={yaw:0,heel:0,toe:0};
const lyingArm=(S,o={})=>({u:[S*.42,-.32,.86],l:[S*.1,-.04,1],h:[-.9,-S*.45,0],palm:{n:[0,1,0],f:[S*.1,-.04,1]},curl:-.02,thumb:-20,...o});
const supine=(o={})=>({floor:true,pitch:-90,flex:0,gw:0,nod:3,breath:0,l:lyingArm(1),r:lyingArm(-1),...o});
const planted=(L,z=.33,o={})=>({...leg(L,.12,0,{yaw:0,...o}),z:z-.022,pole:[sideOf[L]*.06,1,.2]});
const SHOULDER=[0,.118,-.4];
function bridgeAt(a,rig,o={}){const c=supine({pitch:-90-23*a,flex:17*a,nod:3+6*a,...o});c.L??=planted('L');c.R??=planted('R');rig.torso({...c,at:[0,0,0]});rig.anchor(c,'neck_01',[0,.125,-.47]);return c;}
const bridgeHoldCurve=curve([[0,0],[.2,0],[1.15,1],[3.75,1],[4.9,0],[5.2,0]],5.4);
function bridgeMarch(t,k,rig){const T=1.7,b=bell(span(t,.12,1.55),.44,.08),c=bridgeAt(.86+.02*b,rig,{roll:.8*b,breath:.4*b});c.L=planted('L',.33,{dy:.115*b,dz:-.035*b,fp:12*b});return c;}
/** Leg above a lying body: hip bend and knee bend in degrees. */
const legUp=(S,hip,knee,o={})=>{const h=rad(hip),n=rad(hip-knee);return {u:[S*.05,sin(h),cos(h)],l:[S*.02,sin(n),cos(n)],h:[1,0,0],foot:rx(-90+(-(hip-knee))+90-90+(o.point??18)),...o};};
function deadBug(t,k,rig){ // left leg and right arm travel away
 const T=3.1,a=curve([[0,0],[.15,0],[1.45,1],[1.62,1],[2.9,0]],T)(t),b=1-breathe(t,T,.35),c=supine({breath:1-b,flex:4});c.at=[0,.128,.02];
 c.L=legUp(1,90-63*a,90-74*a,{point:14+10*a});c.R=legUp(-1,90+2*a,90);const arm=(S,q)=>({u:[S*(.06+.1*sin(rad(q))),cos(rad(q)),-sin(rad(q))],l:[S*.03,cos(rad(q+5)),-sin(rad(q+5))],h:[-1,0,0],pr:20,curl:.12,pt:5});c.l=arm(1,-2);c.r=arm(-1,-2+77*a);return c;
}
function heelSlide(t,k,rig){const T=2.7,a=curve([[0,0],[.12,0],[1.2,1],[1.34,1],[2.5,0]],T)(t),c=supine({breath:bell(t/T),flex:3});c.at=[0,.126,.0];c.L=planted('L',.36+.29*a,{toe:26*a});c.L.pole=[.06,1,.25];c.R=planted('R',.36);return c;}
function heelTap(t,k,rig){const T=2.1,a=curve([[0,0],[.1,0],[.92,1],[1.02,1],[1.95,0]],T)(t),c=supine({breath:bell(t/T),flex:4});c.at=[0,.128,.02];c.L=legUp(1,90-48*a,90+3*a,{point:18-26*a});c.R=legUp(-1,90,90);return c;}
function gluteStretch(t,k,rig){const b=1-breathe(t,5,.4),c=supine({breath:1-b,flex:4,pitch:-91});c.at=[0,.126,-.05];c.R=planted('R',.3);c.L=legUp(1,125+6*b,124+4*b,{point:20});rig.solve(c);const h=rig.at('thigh_l').clone(),n=rig.at('calf_l').clone(),m=h.lerp(n,.78);for(const s of ['l','r'])c[s]={ik:[m.x+sideOf[s]*.062,m.y-.03,m.z+.082],pole:[sideOf[s]*1,-.25,.1],palm:{f:[-sideOf[s]*.75,.45,.35],n:[sideOf[s]*.25,-.2,.95],w:.9},curl:.62};return c;}
// ---------------------------------------------------------------- floor: face down
const prone=(o={})=>{const c={floor:true,pitch:90,gw:0,nod:-2,flex:0,breath:0,at:[0,.132,0],...o};for(const L of ['L','R']){const S=sideOf[L];c[L]={u:[S*.06,-.1,-1],l:[S*.03,-.045,-1],h:[1,0,0],foot:rx(158)};}return c;};
const wArm=(S,lift)=>({u:[S*.93,-.4+.62*lift,-.24-.05*lift],l:[-S*.05,-.02+.13*lift,1],h:[0,-S,0],palm:{n:[S*.1,1,0],f:[-S*.05,.1*lift,1],w:1},curl:0,thumb:-25,pt:-15*lift,sh:-5*lift});
function wRaise(amount){return (t,k,rig)=>{const a=amount(t),c=prone({flex:-5*a,breath:.4*(1-a)});c.l=wArm(1,a);c.r=wArm(-1,a);return c;};}
function squeeze(t,k,rig){const a=rep(t,{down:.9,hold:.6,up:.9,top:.5}),c=prone({flex:-2*a});for(const s of ['l','r']){const S=sideOf[s];c[s]={...wArm(S,.03*a),u:[S*.93,-.4,-.24-.16*a],pt:-19*a,sh:-6*a};}return c;}
function snowAngel(t,k,rig){const T=4.6,a=curve([[0,0],[.25,0],[2.1,1],[2.35,1],[4.3,0]],T)(t),c=prone({flex:-4,breath:.5-.5*cos(TAU*t/T)});for(const s of ['l','r']){const S=sideOf[s],q=rad(-66+128*a),d=[S*cos(q),-.12+.12*sin(PI*a),sin(q)],e=[S*cos(q+.1+.16*sin(PI*a)),.02,sin(q+.1+.16*sin(PI*a))];c[s]={u:d,l:e,h:[0,-S,0],palm:{n:[0,1,0],f:e},curl:.02,thumb:-20,pt:-12+8*a,sh:-4+10*a};}return c;}
// ---------------------------------------------------------------- floor: hands and knees
const HK={hipY:.432,hipZ:-.2,hand:.21};
function allFours(rig,o={}){const c={floor:true,pitch:87,flex:0,gw:0,nod:-4,breath:0,...o};c.L??=kneel('L',.09,0,0);c.R??=kneel('R',.09,0,0);rig.anchor(c,'hips',[o.shift??0,HK.hipY-(o.sink??0),HK.hipZ+(o.fwd??0)]);for(const s of ['l','r'])c[s]??=handDown(sideOf[s],.165,HK.hand,{pt:7});return c;}
const legBack=(S,a)=>{const q=rad(87*a);return {u:[S*.02,-cos(q),-sin(q)],l:[0,mix(.135,.045,a),-.99],foot:rx(80+38*a),toeBend:66*(1-ease(clamp01(a*2.2)))};};
/** Hand leaves the mat, travels in a shallow arc and opens thumb-up. */
const armForward=(S,a)=>{const lift=ease(clamp01(a*1.5));return {ik:[S*mix(.165,.15,a),mix(.03,.468,a)+.03*sin(PI*a),HK.hand+.405*a**1.25-.03*sin(PI*a)],pole:ELBOW(S),palm:{f:[S*mix(.06,.03,a),mix(0,.03,a),1],n:[S*lift,1-lift,0]},curl:-.2*(1-lift)+.06*lift,thumb:-38*(1-lift),pt:7+3*a};};
function birdDog(tempo){const T=tempo.T;return (t,k,rig)=>{const a=curve(tempo.keys,T)(t),c=allFours(rig,{shift:.0,roll:1.2*sin(PI*a)*.6,flex:-2*a,nod:-4,breath:bell(t/T,.35),R:legBack(-1,a),l:armForward(1,a)});return c;};}
function birdSingle(t,k,rig){ // left arm, then right leg
 const T=4.2,a=curve([[0,0],[.1,0],[.95,1],[1.15,1],[2.0,0]],T)(t),b=curve([[0,0],[2.15,0],[3.0,1],[3.2,1],[4.08,0]],T)(t);return allFours(rig,{shift:-.012*a+.016*b,flex:-1.5*(a+b),breath:.4*(a+b),l:armForward(1,a),R:legBack(-1,b)});
}
function shoulderTap(t,k,rig){const T=1.45,a=curve([[0,0],[.12,0],[.6,1],[.72,1],[1.28,0]],T)(t),on=curve([[0,0],[.02,0],[.32,1],[.95,1],[1.4,0]],T)(t),c=allFours(rig,{shift:-.026*on,roll:.8*on,flex:-1});
 rig.torso(c);rig.D.clavicle_r=rig.D.spine_03;const o=rig.fk('upperarm_r'),p=[mix(.165,o.x+.045,a),mix(.03,o.y-.055,a)-.035*sin(PI*a),mix(HK.hand,o.z+.055,a)+.05*sin(PI*a)],w=ease(clamp01(a*1.3));
 c.l={ik:p,pole:[mix(.7,.85,a),mix(.1,-.35,a),mix(-.8,-.3,a)],palm:{f:[.06,0,1],n:[0,1,0],f2:[-.82,.52,.2],n2:[.25,-.02,.97],turn:w},curl:mix(-.2,.12,w),thumb:-38*(1-w),pt:7+6*a};return c;
}
function shiftHands(t,k,rig){const w=sin(TAU*t/3.2),c=allFours(rig,{shift:.05*w,roll:0,flex:-1+Math.abs(w),yaw:0});return c;}
// ---------------------------------------------------------------- floor: planks
const foreArm=(S,z)=>({u:[S*.05,-1,.02],l:[-S*.22,-.005,1],h:[-1,0,0],palm:{n:[S*.75,.66,0],f:[-S*.2,0,1],w:.9},curl:.55,pt:9});
function plank(full){return (t,k,rig)=>{ // settle, lift into the line, hold and breathe, lower
 const T=7.2,a=curve([[0,0],[.25,0],[1.15,1],[5.85,1],[6.9,0]],T)(t),b=breathe(t,2.4,.42)*a,sway=.6*sin(TAU*t/1.8)*a;
 const c=tilt(rig,m=>{const p=m+7*(1-a),c={floor:true,pitch:p,flex:-2-13*(1-a)-.6*b,nod:-4-4*(1-a),gw:0,breath:b*1.1,roll:.25*sway};
  if(full){for(const L of ['L','R'])c[L]=tuck(L,.095,-.86,p-3+3*(1-a));const f=rig.foot(c.L,'l').ankle,r=(rig.thigh+rig.shank)*.9985,h=m-1+3*(1-a);return rig.anchor(c,'hips',[0,Math.max(.128,f.y+r*cos(rad(h))),f.z+r*sin(rad(h))]);}
  for(const L of ['L','R'])c[L]=kneel(L,.09,0,m-1);return rig.anchor(c,'hips',[0,.062+rig.thigh*cos(rad(m-1)),-.45+rig.thigh*sin(rad(m-1))]);},.262-.004*(1-a));
 for(const s of ['l','r'])c[s]=foreArm(sideOf[s]);return c;};}
const PROP=V(.02,.257,.4); // supporting shoulder, straight above the elbow
function sidePlank(full){
 const base=mul(rx(-10),rz(-90),rx(90));
 /** Finds the body tilt that puts the hips at a height while the shoulder stays put. */
 const settle=(rig,c,hipY)=>{let lo=-45,hi=45;for(let i=0;i<26;i++){c.roll=(lo+hi)/2;c.at=[0,0,0];rig.torso(c);rig.D.clavicle_l=rig.D.spine_03;const sh=rig.fk('upperarm_l').clone();c.at=PROP.clone().sub(sh).toArray();rig.torso(c);const y=(rig.P.thigh_l.y+rig.P.thigh_r.y)/2;if(y>hipY)lo=c.roll;else hi=c.roll;}return c;};
 return (t,k,rig)=>{ // left elbow down: hips rest, lift, hold, lower
  const T=7,a=curve([[0,0],[.3,0],[1.35,1],[5.5,1],[6.6,0]],T)(t),b=breathe(t,2.35,.42);
  const c={floor:true,base,pitch:0,side:mix(-20,-1,a),flex:0,twist:0,breath:b*.9,gw:0,nod:0};c.L={u:[0,-1,0],l:[0,-1,0]};c.R=c.L;
  settle(rig,c,mix(.15,(full?.305:.262)+.0035*sin(TAU*t/2.35)*a,a));
  // Knees or feet stay planted, so the shoulder travels over the fixed elbow instead.
  const reach=full?rig.thigh+rig.shank:rig.thigh,ground=full?.058:.062,foot=rig.P.thigh_l.z-Math.sqrt((reach*.998)**2-(rig.P.thigh_l.y-ground)**2),dz=(full?-.685:-.318)-foot,drop=.227-Math.sqrt(.227**2-dz*dz);
  c.at=V(...c.at).add(V(0,-drop,dz)).toArray();rig.torso(c);
  for(const L of ['L','R']){const s=L.toLowerCase(),low=L==='L',hip=rig.P['thigh_'+s];
   if(full){const y=low?.058:.142,r=(rig.thigh+rig.shank)*.998,far=-Math.sqrt(r*r-(hip.y-y)**2);c[L]={ankle:[hip.x+(low?-.01:.015),y,hip.z+far],pole:[-1,.1,0],foot:mul(rz(-90),rx(98))};}
   else{const y=low?.062:.155,dz=-Math.sqrt(Math.max(.01,rig.thigh**2-(hip.y-y)**2));c[L]={u:[.0,y-hip.y,dz],l:[.95,(low?.055:.13)-y,-.3],free:true,foot:mul(rz(-90),rx(172))};}}
  c.l={u:[0,drop-.227,-dz],l:[-1,-.02,.16],palm:{n:[0,1,0],f:[-1,0,.16]},curl:-.05,thumb:-25,pt:3};
  const w=rig.P.pelvis.clone().add(V(.03,.122,.045));c.r={ik:w.toArray(),pole:[.45,1,-.1],palm:{f:[-.55,-.35,-.75],n:[.1,.95,-.2],w:.8},curl:.12};return c;};
}
const flipped=f=>(t,k,rig)=>mirror(f(t,k,rig));

// ---------------------------------------------------------------- the library
const S=(T,f,o={})=>({T,f,view:'standing',...o}),fl=(T,f,o={})=>({T,f,view:'floor',...o});
const both=(half,f,o={})=>S(half*2,(t,k,rig)=>t<half?f(t,k,rig):mirror(f(t-half,k,rig)),{alt:true,...o});
const bothFl=(half,f,o={})=>both(half,f,{view:'floor',...o});
const from=(m,o={})=>S(m.T,m.f,o);
const support={prop:'support'},wall=y=>({view:'wall',wallY:y});
const splitHalf=(t,k,rig)=>{const T=3.7,step=curve([[0,0],[.1,0],[.6,1],[3.1,1],[3.55,0]],T)(t),fly=bell(span(t,.08,.62),.45)+bell(span(t,3.08,3.57),.5),a=t>.55&&t<3.15?rep(t-.55,{down:1.15,hold:.12,up:.85,top:.48}):0;const c=splitRight(rig,splitPose(a,rig,{step,lift:.035*fly,breath:bell(span(t,.6,2.4))}));return c;};
export const MOVES={
 squat:from(squat({tempo:{down:1.2,hold:.12,up:.9,top:.42}})),
 shallowSquat:from(squat({shin:19,thigh:46,lean:17,reach:34,tempo:{down:.9,hold:.1,up:.75,top:.4}})),
 pauseSquat:from(squat({tempo:{down:1.2,hold:1.05,up:.9,top:.45}})),
 slowSquat:from(squat({tempo:{down:3,hold:.12,up:.95,top:.45}})),
 narrowSquat:from(squat({shin:31,thigh:66,lean:32,x:.095,turn:6,tempo:{down:1.15,hold:.1,up:.9,top:.42}})),
 sumoSquat:from(squat({shin:18,thigh:68,lean:16,x:.27,turn:32,out:8,reach:52,tempo:{down:1.2,hold:.14,up:.9,top:.42}})),
 chairSquat:S(chairTempo.T,chair,{prop:'chair'}),wallSit:S(4.2,wallSit,{prop:'backWall'}),
 hinge:S(repTime(hingeTempo),(t,k,rig)=>{const c=hingeAt(rep(t,hingeTempo),rig,stand({breath:bell(t/repTime(hingeTempo),.4)}));for(const L of ['L','R'])c[L]=leg(L,.125);return c;}),
 staggerHinge:both(3.6,stagger),
 splitL:S(repTime(splitTempo),(t,k,rig)=>{const c=splitRight(rig,splitPose(rep(t,splitTempo),rig,{breath:bell(t/2.6,.4)}));c.l={...supportHand};return c;},support),
 splitR:S(repTime(splitTempo),(t,k,rig)=>{const c=mirror(splitRight(rig,splitPose(rep(t,splitTempo),rig,{breath:bell(t/2.6,.4)})));c.l={...supportHand};return c;},support),
 splitSwitch:{...S(7.4,(t,k,rig)=>{const c=t<3.7?splitHalf(t,k,rig):mirror(splitHalf(t-3.7,k,rig));c.r=hang({fl:6,ab:15,el:22,ro:16,pr:28});c.l={...supportHand};return c;},support),alt:true},
 reverse:both(2.65,reverse),lateral:both(2.6,sideways({x:.36,sink:.16,back:.115,lean:27,centre:.76,T:2.6})),sideSquat:both(2.4,sideways({x:.24,sink:.125,back:.085,lean:19,centre:.5,T:2.4})),
 calf:S(repTime({down:.7,hold:.22,up:1.0,top:.38}),calves({down:.7,hold:.22,up:1.0,top:.38}),support),slowCalf:S(repTime(slowRise),calves(slowRise),support),
 calfSingle:{...S(5.8,(t,k,rig)=>{const c=t<2.9?calfOne(t,k,rig):mirror(calfOne(t-2.9,k,rig));c.r=hang({ab:14,el:20});c.l={...supportHand};return c;},support),alt:true},
 march:from(march({T:1.08,thigh:54}),{alt:true}),easyMarch:from(march({T:1.28,thigh:36,shank:22,arm:17,elbow:26,pump:8,turn:5}),{alt:true}),
 driveMarch:from(march({T:1.0,thigh:62,arm:38,elbow:82,pump:14,turn:10,lean:4}),{alt:true}),crossMarch:from(march({T:1.36,thigh:72,shank:9,elbow:44,arm:16,swing:.46,dress:crossDress}),{alt:true}),
 knee:from(march({T:1.9,thigh:84,shank:7,swing:.47,plateau:.06,arm:28,elbow:74,sway:.036}),{alt:true}),standingCrunch:from(march({T:2.2,thigh:80,shank:9,swing:.47,plateau:.05,sway:.036,arm:0,turn:0,dress:crunchDress}),{alt:true}),
 frontKick:both(1.45,kick),curl:both(1.0,curl),
 jack:both(1.2,jack),stepReach:both(1.75,stepReach),toeTap:both(.92,toeTap),heelDig:both(1.0,heelDig(false)),heelReach:both(1.25,heelDig(true)),
 sideStep:S(2.4,sideTouch,{alt:true,spring:true}),doubleStep:S(4.4,doubleSteps,{alt:true,spring:true}),forwardMarch:S(4.4,walk,{spring:true}),
 sideLegRaise:both(2.15,raise(false)),backLegRaise:both(2.15,raise(true)),
 punch:S(1.7,punches,{alt:true,quick:true}),uppercut:both(1.0,uppercuts,{quick:true}),boxerStep:both(.95,boxer,{quick:true}),
 circles:S(6.4,shoulderCircles),ankle:S(2.6,ankles),reach:both(2.2,reach),breathe:S(4.8,breathing),chest:S(4.8,chestOpen),
 stretchL:S(5,calfStretch,wall(-.49)),stretchR:S(5,flipped(calfStretch),wall(-.49)),hipFlexorStretchL:S(5,hipStretch,wall(-.49)),hipFlexorStretchR:S(5,flipped(hipStretch),wall(-.49)),
 quadStretchL:S(5,quadStretch,wall(-.45)),quadStretchR:S(5,flipped(quadStretch),wall(-.45)),hamstringStretchL:S(5,hamstring),hamstringStretchR:S(5,flipped(hamstring)),upperBackStretch:S(5,upperBack),
 gluteStretchL:fl(5,gluteStretch),gluteStretchR:fl(5,flipped(gluteStretch)),
 push:fl(repTime(pushTempo),(t,k,rig)=>kneePress(t,rig,pushTempo)),pausePush:fl(repTime(pausePushTempo),(t,k,rig)=>kneePress(t,rig,pausePushTempo)),fullPush:fl(repTime(pushTempo),(t,k,rig)=>pressUp(t,rig,pushTempo)),
 wallPush:S(2.3,wallPress,wall(-.53)),
 bridge:fl(2.9,(t,k,rig)=>bridgeAt(rep(t,{down:.95,hold:.4,up:1.05,top:.5}),rig,{breath:.5-.5*cos(TAU*t/2.9)})),bridgeHold:fl(5.4,(t,k,rig)=>bridgeAt(bridgeHoldCurve(t),rig,{breath:breathe(t,2.7)})),bridgeMarch:bothFl(1.7,bridgeMarch),
 deadbug:bothFl(3.1,deadBug),heelSlide:bothFl(2.7,heelSlide),heelTap:bothFl(2.1,heelTap),
 wRaise:fl(2.5,wRaise(t=>rep(t,{down:.75,hold:.25,up:1.0,top:.5}))),wHold:fl(4.6,wRaise(t=>rep(t,{down:.85,hold:2.1,up:1.1,top:.55}))),wSupported:fl(2.9,squeeze),angel:fl(4.6,snowAngel),
 bird:bothFl(3.2,birdDog({T:3.2,keys:[[0,0],[.12,0],[1.2,1],[1.55,1],[2.85,0]]})),birdHold:bothFl(4.9,birdDog({T:4.9,keys:[[0,0],[.12,0],[1.2,1],[3.3,1],[4.6,0]]})),birdEasy:bothFl(4.2,birdSingle),
 taps:bothFl(1.45,shoulderTap),weightShift:fl(3.2,shiftHands,{alt:true}),
 plank:fl(7.2,plank(false)),fullPlank:fl(7.2,plank(true)),
 sideL:fl(7,sidePlank(false),{mirrorView:true}),sideR:fl(7,flipped(sidePlank(false))),sideFullL:fl(7,sidePlank(true),{mirrorView:true}),sideFullR:fl(7,flipped(sidePlank(true)))
};

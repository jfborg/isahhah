// Timing tools. People speed up and slow down along smooth curves, lower more
// slowly than they push, and let arms and head trail the hips a little.
export const clamp01=x=>Math.min(1,Math.max(0,x));
export const mix=(a,b,k)=>a+(b-a)*k;
/** Minimum-jerk ease: the speed profile of an unhurried human reach. */
export const ease=x=>{x=clamp01(x);return x*x*x*(10+x*(-15+6*x));};
export const span=(t,a,b)=>clamp01((t-a)/(b-a));
/** Rise and fall inside 0..1, peaking at `peak` and holding for `hold`. */
export const bell=(s,peak=.48,hold=0)=>s<=0||s>=1?0:s<peak?ease(s/peak):s<peak+hold?1:ease((1-s)/(1-peak-hold));
/** One repetition: effort 0 (start) → 1 (working position) → 0. Times in seconds. */
export function rep(t,{down=1.15,hold=.12,up=.85,top=.4}={}){
 const a=top*.4;if(t<a)return 0;t-=a;
 if(t<down)return ease((t/down)**.94);t-=down;if(t<hold)return 1;t-=hold;
 return t<up?1-ease((t/up)**.88):0; // the drive back up starts briskly
}
export const repTime=({down=1.15,hold=.12,up=.85,top=.4}={})=>down+hold+up+top;
/** Smooth curve through [time,value] keys (monotone cubic, so never overshoots). */
export function curve(keys,period){
 const n=keys.length,x=keys.map(k=>k[0]),y=keys.map(k=>k[1]);
 const X=i=>x[((i%n)+n)%n]+Math.floor(i/n)*period,Yv=i=>y[((i%n)+n)%n];
 const slope=i=>(Yv(i+1)-Yv(i))/(X(i+1)-X(i)||1e-6);
 const m=i=>{const a=slope(i-1),b=slope(i);if(a*b<=0)return 0;const h0=X(i)-X(i-1),h1=X(i+1)-X(i),w1=2*h1+h0,w2=h1+2*h0;return (w1+w2)/(w1/a+w2/b);};
 return t=>{t=((t-x[0])%period+period)%period+x[0];let i=n-1;for(let k=0;k<n;k++)if(t>=X(k)&&t<X(k+1)){i=k;break;}const h=X(i+1)-X(i),s=(t-X(i))/h,s2=s*s,s3=s2*s;return (2*s3-3*s2+1)*Yv(i)+(s3-2*s2+s)*h*m(i)+(-2*s3+3*s2)*Yv(i+1)+(s3-s2)*h*m(i+1);};
}
/** Lets a looping signal be followed by a damped spring: lag plus a soft settle. */
export function follow(values,fps,hz,damping){
 const n=values.length;if(Math.max(...values)-Math.min(...values)<1e-6)return values;
 const w=2*Math.PI*hz,sub=6,dt=1/fps/sub;let x=values[0],v=0;const out=new Array(n);
 for(let loop=0;loop<4;loop++)for(let i=0;i<n;i++){out[i]=x;for(let k=0;k<sub;k++){const u=mix(values[i],values[(i+1)%n],k/sub);v+=(w*w*(u-x)-2*damping*w*v)*dt;x+=v*dt;}}
 return out;
}
/** Rounds off a looping signal without delaying it. */
export function round(values,fps,seconds){
 const n=values.length,w=Math.ceil(seconds*fps*2.5),k=[];for(let i=-w;i<=w;i++)k.push(Math.exp(-.5*(i/(seconds*fps))**2));const total=k.reduce((a,b)=>a+b);
 return values.map((_,i)=>k.reduce((a,g,j)=>a+g*values[((i+j-w)%n+n)%n],0)/total);
}

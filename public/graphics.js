// Drawn elements shared by every view: icons, rank chevrons, motion plates and
// the session timeline. SVG attributes only, so the site needs no inline CSS.
const PATHS={
 training:'<path d="M4 13l8-7 8 7M4 19.5l8-7 8 7"/>',
 play:'<path class="solid" d="M8 5.2v13.6L19 12z"/>',
 pause:'<path d="M8.5 5.5v13M15.5 5.5v13"/>',
 arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
 check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 close:'<path d="M6 6l12 12M18 6L6 18"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
 clock:'<circle cx="12" cy="13" r="8"/><path d="M12 8.5V13l3 2M9.5 2.5h5"/>',
 weeks:'<path d="M3 9l5-4 5 4M3 14l5-4 5 4M3 19l5-4 5 4M17 6h4M17 12h4M17 18h4"/>',
 mat:'<path d="M2.5 18l5-9.5h14l-5 9.5z"/><path d="M6 11.5h14"/>',
 chair:'<path d="M7 3v18M7 13h10.5V21M7 6.5h2"/>',
 band:'<path d="M5 8.5C5 4.5 19 4.5 19 8.5S5 12 5 15.5s14 4 14 0"/>',
 bar:'<path d="M2.5 6h19M5 3v6M19 3v6M9 6v3.5M15 6v3.5M9 12.5c0 5 6 5 6 0"/>',
 sound:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.5 4.5 0 010 6M18 6.5a8 8 0 010 11"/>'
};
export const icon=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${PATHS[name]??''}</svg>`;

/** Rank chevrons, stacked upwards; `on` of `total` are earned. */
export function rank(on,total=on,label=''){
 const step=10,h=(total-1)*step+18;
 return `<svg class="rank" viewBox="0 0 40 ${h}" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true"'} focusable="false">${Array.from({length:total},(_,i)=>{const y=h-14-i*step;return `<path class="${i<on?'on':''}" d="M3 ${y+11}L20 ${y}L37 ${y+11}"/>`;}).join('')}</svg>`;
}

const FLOOR=new Set(['push','fullPush','pausePush','bridge','bridgeHold','bridgeMarch','wRaise','wHold','wSupported','angel','deadbug','heelSlide','heelTap','sideL','sideR','sideFullL','sideFullR','bird','birdEasy','birdHold','plank','fullPlank','taps','weightShift','gluteStretchL','gluteStretchR']);
const alias={sideRound:'sideR'};
/** A motion plate: the start, middle and working position of one movement. */
export function plate(id,{cls='',eager=false}={}){
 const key=alias[id]??id;
 return `<img class="plate ${FLOOR.has(key)?'plate-floor':'plate-standing'} ${cls}" src="/media/plates/${key}.webp" width="640" height="480" alt="" decoding="async" ${eager?'':'loading="lazy"'}>`;
}
/** One bar per interval, drawn to scale. `index` marks the current interval. */
export function timelineBar(timeline,index=-1){
 const total=timeline.reduce((n,x)=>n+x.seconds,0);let x=0;
 return `<svg class="timeline" viewBox="0 0 ${total} 10" preserveAspectRatio="none" aria-hidden="true" focusable="false">${timeline.map((item,i)=>{const w=Math.max(item.seconds-4,2),r=`<rect class="t-${item.kind} ${i<index?'done':i===index?'now':''}" x="${x}" y="${item.kind==='rest'?4:0}" width="${w}" height="${item.kind==='rest'?2:10}"/>`;x+=item.seconds;return r;}).join('')}</svg>`;
}
/** Seven marks for a week, with the training days filled. */
export const weekDots=days=>`<svg class="week-dots" viewBox="0 0 104 12" aria-hidden="true" focusable="false">${[1,2,3,4,5,6,7].map((d,i)=>`<rect class="${[1,3,5].includes(d)||d===2&&days>=4||d===6&&days>=5?'on':''}" x="${i*15}" y="0" width="12" height="12" rx="2"/>`).join('')}</svg>`;

// Keeps the screen on while someone is using the app: throughout a running
// session, and for ten minutes after the last touch, key press or scroll.
// A forgotten tab lets the device sleep as usual.
export const IDLE=10*60*1000;
export function createStayAwake({nav=navigator,doc=document,now=Date.now,training=()=>false}={}){
 let lock=null,pending=false,lastUse=now();
 const wanted=()=>{if(training())lastUse=now();return doc.visibilityState==='visible'&&now()-lastUse<IDLE;};
 async function sync(){
  if(!nav.wakeLock||pending)return;
  if(!wanted()){const held=lock;lock=null;try{await held?.release();}catch{/* Already released by the browser. */}return;}
  if(lock&&!lock.released)return;
  pending=true;
  // Browsers may refuse, for example in low-power mode. The next use tries again.
  try{lock=await nav.wakeLock.request('screen');}catch{lock=null;}finally{pending=false;}
  if(lock&&!wanted())await sync();
 }
 return {sync,used(){lastUse=now();return sync();},get held(){return Boolean(lock&&!lock.released);}};
}

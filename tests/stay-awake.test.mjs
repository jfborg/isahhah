import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createStayAwake,IDLE} from '../public/stay-awake.js';
function setup({refuse=false}={}){
 const s={time:0,training:false,locks:[],refuse,doc:{visibilityState:'visible'}};
 const nav={wakeLock:{async request(type){assert.equal(type,'screen');if(s.refuse)throw new Error('NotAllowedError');const lock={released:false,async release(){this.released=true;}};s.locks.push(lock);return lock;}}};
 s.awake=createStayAwake({nav,doc:s.doc,now:()=>s.time,training:()=>s.training});return s;
}
test('the screen stays on through a long session without touches',async()=>{
 const s=setup();s.training=true;await s.awake.used();
 for(let i=0;i<90;i++){s.time+=20000;await s.awake.sync();assert.ok(s.awake.held);}
 assert.equal(s.locks.length,1);
 s.training=false;s.time+=IDLE-1;await s.awake.sync();assert.ok(s.awake.held);
 s.time+=1;await s.awake.sync();assert.equal(s.awake.held,false);assert.ok(s.locks[0].released);
});
test('a forgotten tab sleeps, and the next touch wakes it again',async()=>{
 const s=setup();await s.awake.used();s.time=IDLE;await s.awake.sync();assert.equal(s.awake.held,false);
 await s.awake.used();assert.ok(s.awake.held);
});
test('returning to the app takes the lock again after the browser drops it',async()=>{
 const s=setup();await s.awake.used();s.locks[0].released=true;s.doc.visibilityState='hidden';await s.awake.sync();assert.equal(s.awake.held,false);
 s.doc.visibilityState='visible';await s.awake.used();assert.ok(s.awake.held);assert.equal(s.locks.length,2);
});
test('a refusal is retried and an unsupported browser is left alone',async()=>{
 const s=setup({refuse:true});await s.awake.used();assert.equal(s.awake.held,false);
 s.refuse=false;await s.awake.sync();assert.ok(s.awake.held);
 const none=createStayAwake({nav:{},doc:{visibilityState:'visible'}});await none.used();assert.equal(none.held,false);
});

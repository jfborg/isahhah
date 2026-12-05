import assert from 'node:assert/strict';
import {test} from 'node:test';
import {advanceInterval,consumeTime,skippedSummary,hasSkippedMovement} from '../public/clock.js';

const timeline=[{id:'march',kind:'warmup',seconds:30},{id:'squat',kind:'work',seconds:40},{kind:'rest',seconds:30},{id:'squat',kind:'work',seconds:40},{id:'chest',kind:'cooldown',seconds:30},{id:'chest',kind:'practice',seconds:20}];
function session(index=0,paused=true){return {timeline,index,remaining:timeline[index].seconds,active:10,rest:5,paused,prepare:true,lastBeep:2};}

test('each phase skips one occurrence without crediting time, removing later repeats or changing pause state',()=>{
 for(let index=0;index<timeline.length;index++)for(const paused of [true,false]){
  const original=session(index,paused),next=advanceInterval(original,{skip:true});
  assert.equal(next.index,index+1);
  assert.equal(next.remaining,timeline[index+1]?.seconds??0);
  assert.equal(next.active,10);assert.equal(next.rest,5);assert.equal(next.paused,paused);
  assert.equal(next.prepare,false);assert.equal(next.lastBeep,null);
  assert.deepEqual(next.skipped,[{index,id:timeline[index].id??null,kind:timeline[index].kind,remaining:original.remaining}]);
  assert.deepEqual(next.timeline,timeline);assert.equal(original.index,index);assert.equal(original.skipped,undefined);
 }
});
test('skipping a partially elapsed or extended interval records only actual time',()=>{
 for(const index of [1,2]){
  const state={...session(index,false),remaining:70};
  const timed={...state,...consumeTime(state,timeline[index].kind,.75)};
  const next=advanceInterval(timed,{skip:true});
  assert.equal(next.active,index===1?10.75:10);
  assert.equal(next.rest,index===2?5.75:5);
  assert.equal(next.skipped[0].remaining,69.25);
 }
});
test('sequential skips survive save/resume, end safely and do not mark natural transitions as skipped',()=>{
 let state={...session(),active:0,rest:0};
 for(let i=0;i<timeline.length;i++)state=advanceInterval(JSON.parse(JSON.stringify(state)),{skip:true});
 assert.equal(state.index,timeline.length);assert.equal(state.remaining,0);
 assert.equal(state.active,0);assert.equal(state.rest,0);assert.equal(state.skipped.length,timeline.length);
 assert.deepEqual(advanceInterval(state,{skip:true}),state);
 const natural=advanceInterval({...session(),remaining:0});
 assert.equal(natural.index,1);assert.deepEqual(natural.skipped,[]);
});
test('journal counts skips and excludes shortened movements from foundation comparisons',()=>{
 assert.equal(skippedSummary(),'');assert.equal(hasSkippedMovement({}),false);
 assert.equal(skippedSummary([{kind:'rest'}]),'1 break skipped');
 assert.equal(hasSkippedMovement({skipped:[{kind:'rest'}]}),false);
 assert.equal(skippedSummary([{kind:'work'},{kind:'warmup'},{kind:'rest'},{kind:'rest'}]),'2 exercises and 2 breaks skipped');
 assert.equal(hasSkippedMovement({skipped:[{kind:'cooldown'}]}),true);
});

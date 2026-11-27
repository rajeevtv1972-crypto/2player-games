const assert=require('node:assert/strict');
const data=new Map();
global.window={localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)}};
require('../pulse-runner.js');
const stub={createLinearGradient(){return {addColorStop(){}};}};
const ctx=new Proxy(stub,{get(t,k){return Reflect.get(t,k)||(()=>{});}});
const create=()=>window.PulseRunner.create(ctx);
const step=(run,n,control)=>{for(let i=0;i<n;i++)run.update(1,k=>k===control);run.draw();};
let run=create();
step(run,300);
assert.equal(run.state.distance,0);
assert.equal(run.state.started,false);
step(run,60,' ');
assert.ok(run.state.started);
assert.equal(run.state.grounded,true,'holding jump never repeats it');
step(run,90);
assert.equal(run.state.over,true);
assert.equal(run.state.score,run.state.best);
assert.equal(create().state.best,run.state.score);
assert.equal(data.size,1);

run=create();
step(run,1,'arrowup');
let press=0;
for(let i=0;i<7800;i++){
 const obstacle=run.state.obstacles.find(o=>o.x>=170);
 const jump=obstacle&&obstacle.x-174<=run.state.speed*10;
 if(jump&&run.state.grounded){step(run,1,'w');press++;}
 else step(run,1);
 assert.equal(run.state.over,false,`obstacle ${run.state.patternIndex} dist ${run.state.distance} spr ${run.state.speed}`);
}
assert.ok(press>70);
assert.ok(run.state.sparks>20);
assert.equal(run.state.speed,10.5);
step(run,130);
assert.ok(run.state.over);
assert.ok(create().state.best>1000);
assert.equal(create().state.score,0);
console.log('PASS: waits to begin, supported jump keys, never repeats on hold, crash and restart, numeric local best, obstacle patterns at top speed, spark collection.');

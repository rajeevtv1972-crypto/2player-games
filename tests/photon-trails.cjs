const assert=require('node:assert/strict');
global.window={};
require('../photon-trails.js');
const stub={createLinearGradient(){return {addColorStop(){}};}};
const ctx=new Proxy(stub,{get(t,k){return Reflect.get(t,k)||(()=>{});}});
const game=()=>window.PhotonTrails.create(ctx);
function frames(g,n,held=[]){const keys=new Set(held);for(let i=0;i<n;i++)g.update(1,k=>keys.has(k));g.draw();}
let g=game();
frames(g,185);
assert.equal(g.state.result,'DOUBLE CRASH');
assert.deepEqual(g.state.score,[0,0]);
frames(g,105);
assert.equal(g.state.round,2);
assert.equal(g.state.phase,'ready');

g=game();
frames(g,94,['a','arrowright']);
assert.deepEqual(g.state.cycles.map(c=>c.dir),[3,1],'cannot turn straight into own trail');
frames(g,4,['w','arrowdown']);
frames(g,4,[]);
frames(g,12,['a','arrowright']);
assert.deepEqual(g.state.cycles.map(c=>[c.x,c.y,c.dir]),[[4,7,1],[26,9,3]],'simultaneous independent launch and turns');

g=game();
for(let target=1;target<=3;target++){
 frames(g,95,['w']); // Early queued turn works as soon as the round starts.
 for(let keep=0,i=0;i<350;i++){
  if(g.state.phase==="done"||g.state.score[0]>=target)break;
  const p=g.state.cycles[0];
  if(p.y<=1&&p.dir===0&&keep===0){frames(g,1,['d']);keep++;}
  else if(p.x>=29&&p.dir===3&&keep===1){frames(g,1,['s']);keep++;}
  else frames(g,1);
 }
 assert.deepEqual(g.state.score,[target,0]);
 if(target<3)frames(g,105);
}
assert.equal(g.state.win,1);
assert.match(g.status(),/wins 3–0/);
frames(g,180,['a','d','w']);
assert.deepEqual(g.state.score,[3,0]);
assert.deepEqual(game().state.score,[0,0]);
console.log('PASS: head-on tie preserves scores, next round, reverse rejection, simultaneous turns, countdown input, trail crash, three-point match and restart.');

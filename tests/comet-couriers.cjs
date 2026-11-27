const {readFileSync}=require("node:fs");
const assert=require("node:assert/strict");
const {runInNewContext}=require("node:vm");
const window={};
runInNewContext(readFileSync(require.resolve("../comet-couriers.js"),"utf8"),{window});
const pen=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{
 get:(obj,key)=>obj[key]??(()=>{})
});
const start=()=>window.CometCouriers.create(pen);
const paths=[[[325,140],[273,417],[510,195],[385,370],[255,255]],[[595,401],[627,143],[417,249],[583,306],[655,343]]];
const docks=[[105,270],[795,270]],dirs=[["a","d","w","s"],["arrowleft","arrowright","arrowup","arrowdown"]];
const coop=start();
for(let frame=0;frame<3600&&!coop.state.result;frame++){
 const input=new Set();
 coop.state.people.forEach((p,i)=>{
  const [x,y]=p.carry?docks[i]:paths[i][coop.state.score[i]%paths[i].length];
  const [left,right,up,down]=dirs[i];
  if(x<p.x-4)input.add(left);if(x>p.x+4)input.add(right);
  if(y<p.y-4)input.add(up);if(y>p.y+4)input.add(down);
 });
 coop.update(1,k=>input.has(k));
 if(frame%60===0)coop.draw();
}
assert.equal(coop.state.result,"Mission complete!");
assert.equal(coop.state.score[0]+coop.state.score[1],8);
assert.ok(coop.state.score.every(n=>n>=3));
assert.match(coop.status(),/8 \/ 8 delivered/);
coop.draw();
const fail=start();
for(let i=0;i<3600;i++)fail.update(1,()=>false);
assert.equal(fail.state.result,"Time’s up");
const crash=start();
crash.state.lives=1;
crash.state.people[0].x=320;crash.state.people[0].y=140;
crash.state.meteors=[{x:320,y:140,lead:1,speed:5}];
crash.update(1,()=>false);
assert.equal(crash.state.lives,0);
assert.equal(crash.state.people[0].x,105);
assert.equal(crash.state.result,"Shields depleted");
assert.equal(start().state.lives,4);
console.log("Comet Couriers: two-player delivery win, timer, meteor failure, and restart passed");

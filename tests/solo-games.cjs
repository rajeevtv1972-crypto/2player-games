const {readFileSync}=require("node:fs");
const assert=require("node:assert/strict");
const {runInNewContext}=require("node:vm");
const window={},saved=new Map();
runInNewContext(readFileSync(require.resolve("../solo-games.js"),"utf8"),{
 window,localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}
});
const pen=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{
 get:(obj,key)=>obj[key]??(()=>{})
});
const start=id=>window.SoloGames.create(id,pen);
const none=()=>false,space=k=>k==="space";
const stack=start("stack");
stack.update(1,space);
assert.equal(stack.state.ready,false);
for(let i=0;i<20;i++){
 for(let j=0;j<300&&Math.abs(stack.state.levels.at(-1).x-stack.state.moving.x)>8;j++)stack.update(1,none);
 stack.update(1,space);
 assert.equal(stack.state.score,i+1);
 assert.equal(stack.state.moving.w,280);
 stack.draw();
}
stack.update(1,none);
stack.update(1,space);
stack.update(1,none);
stack.update(1,space);
assert.equal(stack.state.over,true);
assert.equal(start("stack").state.ready,true);
assert.equal(saved.get("playtogether.best.skyline-stack"),"21");
assert.match(stack.status(),/21 floors/);
const prism=start("prism");
for(let i=0;i<5000&&!prism.state.over;i++)prism.update(1,space);
assert.equal(prism.state.over,true);
assert.equal(prism.state.lives,0);
assert.ok(prism.state.score>0);
const clearing=start("prism");
const reflect=x=>{const width=834,period=2*width;const v=((x-33)%period+period)%period;return 33+(v>width?period-v:v)};
for(let i=0;i<115000&&!clearing.state.over;i++){
 const s=clearing.state,b=s.ball;
 const land=b.vy>0?reflect(b.x+(439-b.y)*b.vx/b.vy):b.x;
 // Modulate bounce angle so the paddle spreads shots across the level.
 const target=Math.max(93,Math.min(807,land+26*Math.sin(i/167)));
 const input=s.staged?"space":target>s.p+5?"d":target<s.p-5?"a":"";
 clearing.update(1,k=>k===input);
 if(i%240===0)clearing.draw();
}
assert.equal(clearing.state.win,true);
assert.equal(clearing.state.level,3);
assert.match(clearing.status(),/All three levels cleared!/);
console.log("Skyline Stack: precise drops, 20-floor score, miss and saved best. Prism Breaker: changed levels, clear, score, life loss and game over.");

/* Original PlayTogether solo game: Pulse Runner. */
((root)=>{
 "use strict";
 const W=900,H=506,GROUND=400,SX=153,SW=27,SH=37,KEY="playtogether-pulse-runner-best-v1";
 const JUMP_KEYS=["w","arrowup"," ","space"];
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
 const safeNumber=(x)=>Math.floor(clamp(Number(x)||0,0,999999999));
 let sessionBest=0;
 function best(){
  try{sessionBest=Math.max(sessionBest,safeNumber(root.localStorage?.getItem(KEY)));}catch{}
  return sessionBest;
 }
 function store(score){
  sessionBest=Math.max(score,best());
  try{root.localStorage?.setItem(KEY,String(sessionBest));}catch{}
  return sessionBest;
 }
 function path(ctx,coords,color,width=1){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
  ctx.moveTo(...coords[0]);for(let i=1;i<coords.length;i++)ctx.lineTo(...coords[i]);ctx.stroke();
 }
 function box(ctx,x,y,w,h,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
 }
 function dot(ctx,x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 }
 function text(ctx,str,x,y,size,color="#fff",align="left"){
  ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillStyle=color;
  ctx.font="900 "+size+"px system-ui,sans-serif";ctx.fillText(str,x,y);
 }
 const pattern=[
  {w:32,h:34,beats:54},{w:42,h:50,beats:58},{w:54,h:32,beats:50},
  {w:35,h:42,beats:53},{w:45,h:37,beats:55},{w:33,h:53,beats:59},
  {w:42,h:36,beats:51},{w:51,h:45,beats:60}
 ];
 function create(ctx){
  const bg=ctx.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,"#0b1338");bg.addColorStop(.58,"#462369");bg.addColorStop(1,"#692e73");
  const track=ctx.createLinearGradient(0,GROUND,0,H);
  track.addColorStop(0,"#202047");track.addColorStop(1,"#0c102a");
  const state={started:false,over:false,score:0,best:best(),sparks:0,distance:0,speed:5.35,
   time:0,y:GROUND-SH,vy:0,grounded:true,obstacles:[],nextObstacle:420,patternIndex:0,
   particles:[],shake:0,x:SX};
  let pressed=false;
  function jump(){
   if(!state.grounded)return;
   state.vy=-12.2;
   state.grounded=false;
   for(let i=0;i<5;i++)state.particles.push({x:SX+7+i*4,y:GROUND-4,vx:-1.6-i*.65,vy:-1.7+(i%3)*.45,age:0,color:"#53ddff"});
  }
  function crash(){
   state.over=true;state.best=store(state.score);state.shake=12;
   for(let i=0;i<14;i++){
    const a=i*2*Math.PI/14,speed=1.2+(i%3)*1.3;
    state.particles.push({x:SX+SW/2,y:state.y+SH/2,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,age:0,color:i%2?"#ff95d9":"#fff19b"});
   }
  }
  function physics(d){
   state.distance+=state.speed*d;
   state.speed=Math.min(10.5,5.35+state.distance/1350);
   const score=Math.floor(state.distance/12)+state.sparks*12;
   state.score=Math.max(state.score,score);
   if(state.nextObstacle<=state.distance+W){
    const spec=pattern[state.patternIndex%pattern.length];
    state.obstacles.push({world:state.nextObstacle,x:state.nextObstacle-state.distance,w:spec.w,h:spec.h,charged:state.patternIndex%3!==1,collected:false});
    // Each set piece is at least 50 frames apart at the current pace, longer than a complete jump.
    const futureSpeed=Math.min(10.5,5.35+(state.nextObstacle+550)/1350);
    state.nextObstacle+=spec.beats*futureSpeed;
    state.patternIndex++;
   }
   state.vy=Math.min(16,state.vy+.64*d);state.y+=state.vy*d;
   if(state.y>=GROUND-SH){state.y=GROUND-SH;state.vy=0;state.grounded=true;}
   for(const o of state.obstacles){
    o.x=o.world-state.distance;
    if(o.charged&&!o.collected){
     const ox=o.x+o.w/2,oy=GROUND-Math.max(95,o.h+53);
     if(Math.hypot(SX+SW/2-ox,state.y+SH/2-oy)<22){
      o.collected=true;state.sparks++;state.score+=12;
      for(let i=0;i<6;i++)state.particles.push({x:ox,y:oy,vx:(i-2.5)*1.5,vy:-2.3+i%2,age:0,color:"#ffeb93"});
     }
    }
    if(SX+SW-4>o.x+2&&SX+3<o.x+o.w-2&&state.y+SH-3>GROUND-o.h+1){
     crash();break;
    }
   }
   if(state.obstacles.length&&state.obstacles[0].x+state.obstacles[0].w< -10)state.obstacles.shift();
  }
  function update(dt,held){
   const d=clamp(Number(dt)||0,0,3);
   if(!d)return;
   state.time+=d;state.shake=Math.max(0,state.shake-d);
   const down=JUMP_KEYS.some(k=>held(k));
   const edge=down&&!pressed;
   pressed=down;
   if(edge&&!state.over){state.started=true;jump();}
   if(state.started&&!state.over){
    for(let remaining=d;remaining>0&&!state.over;){
     const sub=Math.min(1,remaining);
     physics(sub);remaining-=sub;
    }
   }
   for(const p of state.particles){
    p.x+=p.vx*d;p.y+=p.vy*d;p.vy+=.045*d;p.age+=d;
   }
   state.particles=state.particles.filter(p=>p.age<23);
  }
  function status(){
   if(state.over)return "Run complete · Score "+state.score+" · Best "+state.best;
   if(!state.started)return "Tap Jump, or press Space, W or ↑ to begin";
   return "Score "+state.score+" · Best "+Math.max(state.best,state.score);
  }
  const skyline=[128,90,162,142,95,175,115,134,96,162,118,147,104,120,156,93,112,149,133,141,102];
  function draw(){
   const {distance,time}=state;
   ctx.save();ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
   for(let i=0;i<49;i++){
    const x=(i*173+31)%W,y=78+(i*91)%194;
    ctx.globalAlpha=.4+Math.sin(time*.023+i)*.14;
    dot(ctx,x,y,1.5+(i%7===0),i%5===0?"#ffd8ee":"#b4c3ff");
   }
   ctx.globalAlpha=1;
   dot(ctx,656,179,76,"#ff879733");dot(ctx,656,179,64,"#ffadab");
   for(let i=0;i<8;i++){
    const y=188+i*6,r=Math.sqrt(64*64-(y-179)**2);
    path(ctx,[[656-r,y],[656+r,y]],"#ef7fa5",2.4);
   }
   const shift=distance*.22%65;
   for(let i=-1;i<15;i++){
    const n=skyline[(i+1+Math.floor(distance*.22/65))%skyline.length],x=i*65-shift,y=GROUND-n-23;
    ctx.fillStyle=i%2?"#242651":"#292852";ctx.fillRect(x,y,56,GROUND-y);
    ctx.fillStyle="#cf92f243";ctx.fillRect(x+6,y,44,3);
    for(let j=0;j<3;j++)for(let fy=y+13;fy<GROUND-14;fy+=18){
     ctx.fillStyle=(Math.floor(fy)+i+j)%5===0?"#ffd7a48f":"#9ba0ed44";
     ctx.fillRect(x+8+j*15,fy,6,6);
    }
   }
   ctx.fillStyle=track;ctx.fillRect(0,GROUND,W,H-GROUND);
   path(ctx,[[0,GROUND],[W,GROUND]],"#7fdaff",4);
   const marks=distance%85;
   for(let x=-marks;x<W+85;x+=85){
    path(ctx,[[x,GROUND+4],[x-23,GROUND+63]],"#447dd169",2);
    box(ctx,x,GROUND+12,32,4,2,"#fb87ea8c");
   }
   for(let i=0;i<13;i++){
    const pulse=(1+Math.sin(time*.05+i*.72))/2,h=9+22*pulse;
    box(ctx,23+i*19,H-19-h,11,h,2,i%3===0?"#fd89dc9e":"#5f8ef499");
   }
   text(ctx,"NEON CITY",W-28,H-32,16,"#a4b5e1","right");
   for(const o of state.obstacles){
    const y=GROUND-o.h;
    box(ctx,o.x-4,y-3,o.w+8,o.h+6,5,"#f86b8d44");
    box(ctx,o.x,y,o.w,o.h+1,4,"#7f2258");
    box(ctx,o.x,y,o.w,6,3,"#ffb7a8");
    for(let x=o.x+7;x<o.x+o.w-3;x+=8){
     path(ctx,[[x,y+12],[x-5,GROUND-5]],"#ff738e",2.5);
    }
    if(o.charged&&!o.collected){
     const ox=o.x+o.w/2,oy=GROUND-Math.max(95,o.h+53)+Math.sin(time*.12+o.world)*3;
     dot(ctx,ox,oy,13,"#ffe47e40");
     ctx.save();ctx.translate(ox,oy);ctx.rotate(Math.PI*.25);
     box(ctx,-5,-5,10,10,2,"#fff1a0");ctx.restore();
    }
   }
   const ry=state.y,leg=state.grounded&&state.started&&!state.over?Math.sin(distance*.12)*6:3;
   ctx.save();
   ctx.translate(SX+SW/2,ry+SH/2);
   if(state.over)ctx.rotate(.17+state.shake*.019);
   path(ctx,[[-7,8],[-8+leg,16]],"#62dcff",5);
   path(ctx,[[6,8],[7-leg,16]],"#62dcff",5);
   box(ctx,-12,-9,24,23,5,"#1cb8e3");
   box(ctx,-9,-16,21,16,6,"#d2fbff");
   box(ctx,-5,-13,16,7,3,"#223359");
   dot(ctx,7,-9,2.1,"#91fbff");
   box(ctx,-9,0,19,6,2,"#85e9ff");
   ctx.restore();
   for(const p of state.particles){
    ctx.globalAlpha=1-p.age/23;dot(ctx,p.x,p.y,2.4,p.color);
   }
   ctx.globalAlpha=1;
   box(ctx,20,16,292,65,12,"#141e3deb");
   text(ctx,"PULSE RUNNER",38,41,29);
   text(ctx,"SOLO ARCADE",39,64,15,"#a5c8fb");
   box(ctx,W-326,16,306,65,12,"#141e3deb");
   text(ctx,"SCORE",W-308,36,16,"#8bd8f8");
   text(ctx,String(state.score),W-308,61,25,"#f6fbff");
   text(ctx,"BEST",W-180,36,16,"#ffc5e5");
   text(ctx,String(Math.max(state.best,state.score)),W-180,61,25,"#f8e7fa");
   if(!state.started||state.over){
    box(ctx,211,196,478,108,14,"#111a34f2");
    box(ctx,232,197,436,3,1.5,state.over?"#ff8fba":"#5ae4ff");
    text(ctx,state.over?"RUN COMPLETE":"JUMP THE BEAT",450,233,38,"#f2faff","center");
    text(ctx,state.over?"Restart to try again":"Tap Jump or press Space · W · ↑",450,274,22,"#c6dcff","center");
   }
   ctx.restore();
  }
  return {update,draw,status,state};
 }
 root.PulseRunner={create};
})(window);

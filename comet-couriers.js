"use strict";
window.CometCouriers=(()=>{
 const W=900,H=506,TARGET=8,TIME=60*60;
 const colors=["#35f2e2","#ff86cc"], names=["Cyan","Pink"];
 const keys=[["a","d","w","s"],["arrowleft","arrowright","arrowup","arrowdown"]];
 const pads=[{x:105,y:270},{x:795,y:270}];
 const pickupPoints=[[[325,140],[273,417],[510,195],[385,370],[255,255]],[[595,401],[627,143],[417,249],[583,306],[655,343]]];
 const laneOrder=[450,687,213,557,336,763,158,497,385,633,264,731];
 const rockPalette=["#ffe499","#ffb472","#fa8057","#af536f"];
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
 function create(ctx){
  const state={score:[0,0],people:pads.map(({x,y})=>({x,y,carry:false,inv:0})),lives:4,time:TIME,meteors:[],fx:[],clock:0,warning:42,wave:0,result:null,notice:"Pick up your matching capsule and return to your dock.",noticeFor:150};
  const cargo=pickupPoints.map(p=>({x:p[0][0],y:p[0][1],next:0}));
  const backplate=ctx.createLinearGradient(0,0,W,H);
  backplate.addColorStop(0,"#0c234b");backplate.addColorStop(.48,"#211b56");backplate.addColorStop(1,"#431947");
  const stars=Array.from({length:96},(_,i)=>({x:(i*223.47+11)%W,y:70+(i*137.31)%415,r:i%7===0?2.1:.8,t:i%4}));
  function box(x,y,w,h,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
  function disc(x,y,r,c,outline=0){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(outline){ctx.strokeStyle=c;ctx.lineWidth=outline;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}}
  function label(t,x,y,size,c,align="center"){ctx.fillStyle=c;ctx.font="850 "+size+"px system-ui";ctx.textBaseline="middle";ctx.textAlign=align;ctx.fillText(t,x,y)}
  function burst(p,color){for(let i=0;i<9;i++){const a=i/9*2*Math.PI;state.fx.push({x:p.x,y:p.y,vx:Math.cos(a)*(2+i%3),vy:Math.sin(a)*(2+i%3),life:23,color})}}
  function notice(t){state.notice=t;state.noticeFor=105}
  function update(dt,held){
   if(state.result)return;
   state.clock+=dt;state.time=Math.max(0,state.time-dt);state.noticeFor-=dt;
   state.warning-=dt;
   if(state.warning<=0){
    const idx=state.wave++;
    state.warning=idx>=13?47:idx>=6?61:82;
    const lane=laneOrder[idx%laneOrder.length];
    state.meteors.push({x:lane,y:68,lead:40,speed:5.9+Math.min(2,idx*.11)});
    if(idx===8||idx>=14&&idx%3===0)state.meteors.push({x:W-lane,y:68,lead:55,speed:6.2});
   }
   for(const m of state.meteors){if(m.lead>0)m.lead-=dt;else m.y+=m.speed*dt}
   for(let i=0;i<2;i++){
    const p=state.people[i],[left,right,up,down]=keys[i],x=Number(held(right))-Number(held(left)),y=Number(held(down))-Number(held(up)),speed=(p.carry?4.3:5.6)*dt/Math.max(1,Math.hypot(x,y));
    p.x=clamp(p.x+x*speed,42,858);p.y=clamp(p.y+y*speed,111,466);p.inv=Math.max(0,p.inv-dt);
    const gem=cargo[i];
    if(!p.inv&&state.meteors.some(m=>m.lead<=0&&near(m,p,29))){
     state.lives=Math.max(0,state.lives-1);p.inv=101;burst(p,"#ff965d");
     if(p.carry){p.carry=false;gem.x=clamp(p.x,180,720);gem.y=clamp(p.y+36,126,450)}
     p.x=pads[i].x;p.y=pads[i].y;notice("Meteor hit! "+state.lives+" shields left.");
    }
    if(!p.carry&&near(gem,p,32)){p.carry=true;burst(p,colors[i]);notice(names[i]+" courier has cargo!")}
    if(p.carry&&near(pads[i],p,48)){
     p.carry=false;state.score[i]++;burst(p,colors[i]);notice("Cargo delivered! Keep going.");
     const path=pickupPoints[i];gem.next=(gem.next+1)%path.length;[gem.x,gem.y]=path[gem.next];
    }
   }
   state.meteors=state.meteors.filter(m=>m.y<561);
   for(const p of state.fx){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}
   state.fx=state.fx.filter(p=>p.life>0);
   if(state.score[0]+state.score[1]>=TARGET)state.result="Mission complete!";
   else if(state.lives<=0)state.result="Shields depleted";
   else if(!state.time)state.result="Time’s up";
  }
  function gem(x,y,c,scale=1){
   ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);disc(0,0,25,c+"25",2);disc(0,0,29,c+"18");
   ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(15,-3);ctx.lineTo(0,19);ctx.lineTo(-15,-3);ctx.closePath();ctx.fillStyle=c;ctx.fill();
   ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(4,-4);ctx.lineTo(-15,-3);ctx.closePath();ctx.fillStyle="#ffffffbb";ctx.fill();ctx.restore();
  }
  function draw(){
   ctx.fillStyle=backplate;ctx.fillRect(0,0,W,H);
   for(const s of stars)disc(s.x,s.y,s.r,["#86a5ef52","#9d83f058","#ca7eee6a","#f7bbff47"][s.t]);
   ctx.fillStyle="#0b102bba";ctx.fillRect(0,0,W,75);
   label("CARGO   "+(state.score[0]+state.score[1])+" / "+TARGET,31,37,27,"#e9ffae","left");
   label(Math.ceil(state.time/60)+" s",450,37,32,"#ffffff");
   label("SHIELDS "+state.lives,869,37,27,state.lives<2?"#ffa286":"#ffc4ed","right");
   pads.forEach((p,i)=>{
    const c=colors[i],active=state.people[i].carry;
    disc(p.x,p.y,58,c+(active?"39":"17"));disc(p.x,p.y,53,c+(active?"ff":"a3"),active?4:2);disc(p.x,p.y,42,c+"45",2);
    label(i===0?"P1 DOCK":"P2 DOCK",p.x,p.y+75,21,c);
   });
   state.meteors.forEach(m=>{
    if(m.lead>0){
     ctx.fillStyle="#ff835f25";ctx.fillRect(m.x-21,77,42,H-87);
     label("!",m.x,108,37,"#ffd196");return;
    }
    ctx.beginPath();ctx.moveTo(m.x-21,m.y);ctx.quadraticCurveTo(m.x-22,m.y-29,m.x+8,m.y-84);ctx.quadraticCurveTo(m.x+26,m.y-55,m.x+21,m.y);ctx.closePath();ctx.fillStyle="#fc6d624d";ctx.fill();
    disc(m.x,m.y,22,rockPalette[0]+"42");disc(m.x,m.y,17,rockPalette[1]);disc(m.x+3,m.y+5,14,rockPalette[2]);disc(m.x-7,m.y-5,5,rockPalette[3]);disc(m.x+7,m.y+7,4,rockPalette[3]);
   });
   state.people.forEach((p,i)=>{
    const c=colors[i],g=cargo[i];if(!p.carry)gem(g.x,g.y+Math.sin(state.clock/12+i)*5,c);
    ctx.save();ctx.translate(p.x,p.y);
    if(p.inv>0)disc(0,0,35,"#ffffffa0",2);
    disc(0,0,29,c+"28");
    ctx.beginPath();ctx.moveTo(0,-23);ctx.lineTo(21,17);ctx.lineTo(7,13);ctx.lineTo(0,22);ctx.lineTo(-7,13);ctx.lineTo(-21,17);ctx.closePath();ctx.fillStyle=c;ctx.fill();
    disc(0,-4,7,"#16294a");disc(-2,-6,2,"#fff");
    if(p.carry)gem(22,-19,c,.57);
    label(i===0?"1":"2",0,40,24,c);ctx.restore();
   });
   state.fx.forEach(p=>disc(p.x,p.y,2+p.life/9,p.color));
   if(state.result){
    ctx.fillStyle="#080a20cf";ctx.fillRect(0,0,W,H);box(138,165,624,176,25,"#20295b");
    label(state.result,450,224,46,state.result==="Mission complete!"?"#c7ff8f":"#ffcbd7");
    label((state.score[0]+state.score[1])+" / "+TARGET+" cargo delivered",450,285,30,"#e3e8ff");
   }
  }
  function status(){
   return state.result?state.result+" · "+(state.score[0]+state.score[1])+" / "+TARGET+" delivered":(state.noticeFor>0?state.notice:"Watch for orange warning lanes.")+" · "+(state.score[0]+state.score[1])+"/"+TARGET+" cargo · "+Math.ceil(state.time/60)+"s · "+state.lives+" shields";
  }
  return {state,update,draw,status};
 }
 return {create};
})();

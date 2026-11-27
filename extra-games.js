/* Original PlayTogether mini-games. All artwork is drawn in the canvas. */
((global)=>{
 'use strict';
 const W=900,H=506,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const cyan='#52e6ff',pink='#ff78c4';
 const keys=[{left:'a',right:'d',up:'w',down:'s'},{left:'arrowleft',right:'arrowright',up:'arrowup',down:'arrowdown'}];
 function gradient(ctx,x0,y0,x1,y1,stops){
  const g=ctx.createLinearGradient(x0,y0,x1,y1);
  stops.forEach(([stop,color])=>g.addColorStop(stop,color));
  return g;
 }
 function rect(ctx,x,y,w,h,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
 }
 function line(ctx,x1,y1,x2,y2,color,width=1){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
 }
 function circle(ctx,x,y,r,color,outline){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  if(outline){ctx.strokeStyle=outline;ctx.lineWidth=2;ctx.stroke();}
 }
 function label(ctx,t,x,y,size,color='#fff',weight=800,align='left'){
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;
  ctx.font=weight+' '+size+'px system-ui, sans-serif';ctx.fillText(t,x,y);
 }
 function ribbon(ctx,headline,sub){
  rect(ctx,184,192,532,107,14,'#0c1727ef');
  line(ctx,207,193,693,193,'#6e8cb8',2);
  label(ctx,headline,450,226,27,'#fff',900,'center');
  label(ctx,sub,450,266,17,'#cae2fb',650,'center');
 }
 function relay(ctx){
  const platforms=[
   {x:32,y:395,w:154},{x:219,y:338,w:123},{x:375,y:378,w:124},
   {x:530,y:310,w:106},{x:664,y:269,w:105},{x:788,y:342,w:94}
  ];
  const beacon=platforms[platforms.length-1],goalX=beacon.x+beacon.w/2;
  const people=[{x:69,y:platforms[0].y-32,c:cyan,h:'#142b48'},{x:111,y:platforms[0].y-32,c:pink,h:'#46223e'}];
  people.forEach(p=>Object.assign(p,{vy:0,ground:true,jumpHeld:false,coyote:5,face:1,atGoal:false,stride:0,moving:false}));
  const state={people,platforms,goalX,beacon,t:0,won:false};
  const playerW=19,playerH=32;
  function update(dt,held){
   dt=clamp(dt,0,3);
   state.t+=dt;
   if(!dt||state.won)return;
   people.forEach((p,i)=>{
    const k=keys[i],jump=Boolean(held(k.up)),dx=Number(Boolean(held(k.right)))-Number(Boolean(held(k.left)));
    if(dx)p.face=dx;
    p.moving=!!dx;p.stride+=Math.abs(dx)*dt*.29;
    if(p.ground)p.coyote=5;else p.coyote=Math.max(0,p.coyote-dt);
    if(jump&&!p.jumpHeld&&p.coyote>0){p.vy=-10.8;p.ground=false;p.coyote=0;}
    p.jumpHeld=jump;
    let remaining=dt;
    while(remaining>0){
     const step=Math.min(1,remaining),bottom=p.y+playerH;
     p.x=clamp(p.x+dx*4.15*step,0,W-playerW);
     p.vy=Math.min(13,p.vy+.52*step);p.y+=p.vy*step;p.ground=false;
     if(p.vy>=0){
      for(const roof of platforms){
       if(p.x+playerW-3>roof.x&&p.x+3<roof.x+roof.w&&bottom<=roof.y+.1&&p.y+playerH>=roof.y){
        p.y=roof.y-playerH;p.vy=0;p.ground=true;break;
       }
      }
     }
     remaining-=step;
    }
    if(p.y>H+60){p.x=i?111:69;p.y=platforms[0].y-playerH;p.vy=0;p.ground=true;p.coyote=5;}
    p.atGoal=p.ground&&p.y+playerH===beacon.y&&Math.abs(p.x+playerW/2-goalX)<beacon.w/2-5;
   });
   state.won=people.every(p=>p.atGoal);
  }
  const far=[33,68,42,110,90,52,95,63,105,48,80,115,44,78,93,62,98,67];
  const near=[105,75,128,108,65,136,115,77,143,112,86,133,107,72];
  const stars=Array.from({length:46},(_,i)=>[(i*193+47)%W,34+(i*67)%240,1+(i%4===0)]);
  function draw(){
   ctx.save();
   ctx.fillStyle=gradient(ctx,0,0,0,H,[[0,'#101b45'],[.53,'#503361'],[1,'#cc6368']]);ctx.fillRect(0,0,W,H);
   stars.forEach(([x,y,r],i)=>{ctx.globalAlpha=.25+.3*(1+Math.sin(i+state.t*.015));circle(ctx,x,y,r,'#ffeddd');});
   ctx.globalAlpha=1;
   circle(ctx,728,105,55,'#ffc8aa33');circle(ctx,728,105,42,'#ffd6a2');
   for(let i=0;i<7;i++){const y=104+i*5,hw=Math.sqrt(42*42-(y-105)**2);line(ctx,728-hw,y,728+hw,y,'#f39a88',2);}
   far.forEach((n,i)=>{ctx.fillStyle='#40284f';ctx.fillRect(i*53,H-n-53,48,n+53);});
   near.forEach((n,i)=>{
    const x=i*67+6,y=H-n;
    ctx.fillStyle='#262c4e';ctx.fillRect(x,y,59,n);
    for(let yy=y+11;yy<H;yy+=13)for(let xx=x+8;xx<x+53;xx+=11){
     ctx.fillStyle=(xx+yy+i)%5===0?'#ffc48b99':'#ffb98529';ctx.fillRect(xx,yy,4,5);
    }
   });
   platforms.forEach((p,i)=>{
    ctx.fillStyle=gradient(ctx,p.x,p.y,p.x,H,[[0,'#1b3a5a'],[1,'#0c1b31']]);
    ctx.fillRect(p.x,p.y,p.w,H-p.y);
    ctx.fillStyle='#233f5e';ctx.fillRect(p.x+p.w-9,p.y,9,H-p.y);
    for(let y=p.y+23;y<H-8;y+=20)for(let x=p.x+13;x<p.x+p.w-13;x+=19){
     ctx.fillStyle=(i+x+y)%7<3?'#ffc98a80':'#5f8ca55c';ctx.fillRect(x,y,8,9);
    }
    rect(ctx,p.x-4,p.y-4,p.w+8,11,4,i===5?'#ffe1a3':'#6db1cc');
    line(ctx,p.x+4,p.y+7,p.x+p.w-4,p.y+7,'#ffffff36');
   });
   const bob=Math.sin(state.t*.075)*4;
   ctx.fillStyle='#e8c09028';ctx.beginPath();ctx.moveTo(goalX-35,beacon.y-2);ctx.lineTo(goalX-18,beacon.y-87);ctx.lineTo(goalX+18,beacon.y-87);ctx.lineTo(goalX+35,beacon.y-2);ctx.fill();
   line(ctx,goalX,beacon.y-3,goalX,beacon.y-74,'#ffe3b0',3);
   ctx.fillStyle='#ffb352';ctx.beginPath();ctx.moveTo(goalX,beacon.y-71+bob);ctx.lineTo(goalX+31,beacon.y-64+bob);ctx.lineTo(goalX,beacon.y-53+bob);ctx.fill();
   label(ctx,'EXIT',goalX,beacon.y-100,15,'#ffe6b8',900,'center');
   people.forEach((p,i)=>{
    const x=p.x+playerW/2,y=p.y,alternate=p.moving&&p.ground?Math.sin(p.stride)*5:0;
    ctx.fillStyle=p.h;ctx.beginPath();ctx.moveTo(x-p.face*5,y+11);ctx.lineTo(x-p.face*(17+Math.abs(alternate)),y+23);ctx.lineTo(x+p.face*4,y+26);ctx.fill();
    line(ctx,x-4,y+23,x-5+alternate,y+31,p.c,4);line(ctx,x+4,y+23,x+5-alternate,y+31,p.c,4);
    rect(ctx,x-7,y+10,14,15,4,p.c);
    circle(ctx,x,y+7,8,'#eef9ff');rect(ctx,x-6+p.face*2,y+4,12,6,3,'#1c3050');
    circle(ctx,x+p.face*4,y+7,1.7,p.c);
    label(ctx,'P'+(i+1),x,y-14,12,p.c,900,'center');
   });
   rect(ctx,18,15,288,46,10,'#101933d9');
   label(ctx,'ROOFTOP RELAY',32,38,21,'#fff');
   rect(ctx,618,15,264,46,10,'#101933d9');
   label(ctx,'EXIT',633,38,14,'#a9bfd8');
   people.forEach((p,i)=>{
    const x=702+i*87;circle(ctx,x,38,8,p.atGoal?p.c:'#344d68',p.c);
    label(ctx,'P'+(i+1),x+16,38,15,p.c);
   });
   if(state.won)ribbon(ctx,'BOTH RUNNERS MADE IT!','Rooftop Relay complete · Restart to play again');
   ctx.restore();
  }
  return {update,draw,state};
 }
 function hockey(ctx){
  const rink={l:82,r:818,t:98,b:460,goalT:203,goalB:355};
  const paddles=[{x:240,y:279,vx:0,vy:0,c:cyan},{x:660,y:279,vx:0,vy:0,c:pink}];
  const paddleR=27,discR=13,midY=(rink.t+rink.b)/2,score=[0,0];
  const puck={x:450,y:midY,vx:0,vy:0};
  const state={rink,paddles,puck,score,serve:46,t:0,winner:0};
  let serveDir=1;
  function goal(i){
   if(++score[i]===5){state.winner=i+1;return;}
   serveDir=i===0?1:-1;
   state.serve=46;puck.x=450;puck.y=midY;puck.vx=0;puck.vy=0;
   paddles.forEach((p,i)=>Object.assign(p,{x:i?660:240,y:midY,vx:0,vy:0}));
  }
  function update(dt,held){
   dt=clamp(dt,0,3);state.t+=dt;
   for(let remaining=dt;remaining>0&&!state.winner;){
    const d=Math.min(.5,remaining);
    paddles.forEach((p,i)=>{
     const k=keys[i],dx=Number(Boolean(held(k.right)))-Number(Boolean(held(k.left))),dy=Number(Boolean(held(k.down)))-Number(Boolean(held(k.up)));
     const speed=5.7/(Math.hypot(dx,dy)||1),oldX=p.x,oldY=p.y;
     p.x=clamp(p.x+dx*speed*d,i?450+paddleR:rink.l+paddleR,i?rink.r-paddleR:450-paddleR);
     p.y=clamp(p.y+dy*speed*d,rink.t+paddleR,rink.b-paddleR);
     p.vx=(p.x-oldX)/d;p.vy=(p.y-oldY)/d;
    });
    if(state.serve>0){
     state.serve-=d;
     if(state.serve<=0){puck.vx=3.1*serveDir;puck.vy=score[0]+score[1]===0?.45:((score[0]+score[1])%2?.37:-.37);}
     remaining-=d;continue;
    }
    puck.x+=puck.vx*d;puck.y+=puck.vy*d;
    if(puck.y-discR<rink.t){puck.y=rink.t+discR;puck.vy=Math.abs(puck.vy);}
    if(puck.y+discR>rink.b){puck.y=rink.b-discR;puck.vy=-Math.abs(puck.vy);}
    let reset=false;
    if(puck.y>rink.goalT+discR&&puck.y<rink.goalB-discR){
     if(puck.x<rink.l-discR){goal(1);reset=true;}
     if(puck.x>rink.r+discR){goal(0);reset=true;}
    }else{
     if(puck.x-discR<rink.l){puck.x=rink.l+discR;puck.vx=Math.abs(puck.vx);}
     if(puck.x+discR>rink.r){puck.x=rink.r-discR;puck.vx=-Math.abs(puck.vx);}
    }
    if(!reset){
     for(const p of paddles){
      const dx=puck.x-p.x,dy=puck.y-p.y,len=Math.hypot(dx,dy),limit=paddleR+discR;
      if(len>=limit)continue;
      const nx=len?dx/len:(p.x<450?1:-1),ny=len?dy/len:0;
      puck.x=p.x+nx*(limit+.2);puck.y=p.y+ny*(limit+.2);
      const closing=(puck.vx-p.vx)*nx+(puck.vy-p.vy)*ny;
      if(closing<0){puck.vx-=1.68*closing*nx;puck.vy-=1.68*closing*ny;}
      const speed=Math.hypot(puck.vx,puck.vy);
      if(speed>13){puck.vx*=13/speed;puck.vy*=13/speed;}
      else if(speed<2.3){puck.vx=nx*2.3;puck.vy=ny*2.3;}
     }
     const speed=Math.hypot(puck.vx,puck.vy);
     if(speed>2.4){puck.vx*=1-.002*d;puck.vy*=1-.002*d;}
    }
    remaining-=d;
   }
  }
  function draw(){
   ctx.save();
   ctx.fillStyle=gradient(ctx,0,0,W,H,[[0,'#071321'],[.55,'#102039'],[1,'#251833']]);ctx.fillRect(0,0,W,H);
   for(let i=0;i<18;i++)line(ctx,i*75-200,0,i*75+110,H,'#8da5e316');
   const {l,r,t,b,goalT,goalB}=rink;
   rect(ctx,l-19,t-15,r-l+38,b-t+30,32,'#293b59');
   rect(ctx,l-9,t-7,r-l+18,b-t+14,23,'#090f20');
   rect(ctx,l,t,r-l,b-t,16,gradient(ctx,l,t,r,b,[[0,'#c5f0ff'],[.5,'#e8f7ff'],[1,'#f8d9f1']]));
   for(let x=l+30;x<r-12;x+=23)for(let y=t+24;y<b-12;y+=23)circle(ctx,x,y,1.1,'#65779d33');
   line(ctx,450,t,450,b,'#7789b0',2);
   circle(ctx,450,midY,63,'#e6f3ff77','#839ac0');
   circle(ctx,450,midY,6,'#8ba2c6');
   [[l,cyan],[r,pink]].forEach(([x,c],i)=>{
    ctx.strokeStyle=i?'#cc6b9e':'#4f9abb';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(x,midY,86,i?Math.PI*.5:-Math.PI*.5,i?Math.PI*1.5:Math.PI*.5);ctx.stroke();
    const gX=i?x-2:x-27;
    rect(ctx,gX,goalT,29,goalB-goalT,5,'#0f1d34');
    for(let y=goalT+8;y<goalB-3;y+=10)line(ctx,gX+3,y,gX+26,y,c+'40');
    for(let xx=gX+5;xx<gX+28;xx+=6)line(ctx,xx,goalT+6,xx,goalB-6,c+'40');
    line(ctx,x,goalT,x,goalB,c,2);
    circle(ctx,x,goalT,4,c);circle(ctx,x,goalB,4,c);
   });
   paddles.forEach((p,i)=>{
    circle(ctx,p.x+3,p.y+5,paddleR,'#081e3c4d');
    circle(ctx,p.x,p.y,paddleR,i?'#812559':'#13728c','#263851');
    circle(ctx,p.x,p.y-3,paddleR-5,p.c);
    circle(ctx,p.x,p.y-5,12,i?'#e03d94':'#1688a4');
    label(ctx,'P'+(i+1),p.x,p.y-5,11,'#fff',900,'center');
   });
   circle(ctx,puck.x+3,puck.y+4,discR,'#081e3c43');
   circle(ctx,puck.x,puck.y,discR,'#232c48','#151e36');
   circle(ctx,puck.x-3,puck.y-3,4,'#8bb5ed');
   rect(ctx,16,16,244,52,10,'#151f36');label(ctx,'NEON AIR HOCKEY',30,42,21);
   rect(ctx,305,13,290,60,12,'#151f36');
   label(ctx,'P1',323,43,15,cyan);label(ctx,String(score[0]),380,41,32,cyan,900,'center');
   label(ctx,'FIRST TO 5',450,43,15,'#a9bece',800,'center');
   label(ctx,String(score[1]),520,41,32,pink,900,'center');label(ctx,'P2',564,43,15,pink);
   if(state.serve>0&&!state.winner){
    rect(ctx,372,112,156,28,8,'#172c4dcc');label(ctx,'GET READY',450,126,14,'#e3f3ff',900,'center');
   }
   if(state.winner)ribbon(ctx,'PLAYER '+state.winner+' WINS!',score[0]+' – '+score[1]+' · Restart for a rematch');
   ctx.restore();
  }
  return {update,draw,state};
 }
 global.ExtraGames={create(id,ctx){if(id==='relay')return relay(ctx);if(id==='hockey')return hockey(ctx);return null;}};
})(window);

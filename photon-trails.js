/* PlayTogether • Photon Trails. Original canvas artwork and light-cycle rules. */
((root)=>{
 "use strict";
 const W=900,H=506,COLS=31,ROWS=17,CELL=22,X=109,Y=103,TO_WIN=3;
 const colors=["#40ecff","#ff78bf"],soft=["#b9fbff","#ffd1e8"];
 const dirs=[[0,-1],[-1,0],[0,1],[1,0]];
 const inputs=[["w","a","s","d"],["arrowup","arrowleft","arrowdown","arrowright"]];
 const opposing=(a,b)=>(a+2)%4===b;
 const cell=(x,y)=>y*COLS+x;
 const within=(x,y)=>x>=0&&y>=0&&x<COLS&&y<ROWS;
 const pixelX=x=>X+(x+.5)*CELL,pixelY=y=>Y+(y+.5)*CELL;
 const withAlpha=(c,a)=>c+a;
 function box(ctx,x,y,w,h,r,fill){
  ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
 }
 function text(ctx,value,x,y,size,color="#fff",weight=850,align="left"){
  ctx.fillStyle=color;ctx.textBaseline="middle";ctx.textAlign=align;
  ctx.font=weight+" "+size+"px system-ui,sans-serif";ctx.fillText(value,x,y);
 }
 function showPath(ctx,path,color,thickness){
  if(path.length<2)return;
  ctx.beginPath();ctx.moveTo(pixelX(path[0].x),pixelY(path[0].y));
  for(let i=1;i<path.length;i++)ctx.lineTo(pixelX(path[i].x),pixelY(path[i].y));
  ctx.strokeStyle=color;ctx.lineWidth=thickness;ctx.stroke();
 }
 function create(ctx){
  const bg=ctx.createLinearGradient(0,0,W,H);
  bg.addColorStop(0,"#09162d");bg.addColorStop(.55,"#111330");bg.addColorStop(1,"#301639");
  const state={round:0,score:[0,0],win:0,phase:"ready",timer:0,cycles:[],trail:new Uint8Array(COLS*ROWS),crashes:[],t:0,acc:0,result:""};
  // Input is edge-triggered. Two turns may queue, but only one applies per grid step.
  const active=inputs.map(()=>[false,false,false,false]);
  function startRound(){
   state.round++;
   state.phase="ready";
   state.timer=90;
   state.acc=0;
   state.result="";
   state.crashes=[];
   state.trail.fill(0);
   state.cycles=[[5,8,3],[25,8,1]].map(([x,y,dir],i)=>{
    state.trail[cell(x,y)]=i+1;
    return {x,y,dir,next:[],path:[{x,y}],crashed:false};
   });
  }
  function sampleInput(held){
   inputs.forEach((buttons,i)=>{
    const cycle=state.cycles[i];
    let added=false;
    buttons.forEach((button,dir)=>{
     const down=Boolean(held(button));
     if(down&&!active[i][dir]&&!added&&(state.phase==="run"||state.phase==="ready")&&cycle.next.length<2){
      const prev=cycle.next[cycle.next.length-1]??cycle.dir;
      if(dir!==prev&&!opposing(dir,prev)){cycle.next.push(dir);added=true;}
     }
     active[i][dir]=down;
    });
   });
  }
  function finish(hit,targets){
   hit.forEach((crashed,i)=>{
    if(!crashed)return;
    state.cycles[i].crashed=true;
    const [x,y]=targets[i];
    state.crashes.push({x:pixelX(x),y:pixelY(y),player:i});
   });
   if(hit.every(Boolean)){state.result="DOUBLE CRASH";state.phase="result";}
   else{
    const winner=hit[0]?1:0;
    state.score[winner]++;
    if(state.score[winner]>=TO_WIN){
     state.win=winner+1;
     state.result="PLAYER "+state.win+" WINS";
     state.phase="done";
    }else{
     state.result="PLAYER "+(winner+1)+" TAKES THE ROUND";
     state.phase="result";
    }
   }
   state.timer=105;
   state.acc=0;
  }
  function step(){
   const targets=state.cycles.map(c=>{
    if(c.next.length)c.dir=c.next.shift();
    const [dx,dy]=dirs[c.dir];
    return [c.x+dx,c.y+dy];
   });
   const same=targets[0][0]===targets[1][0]&&targets[0][1]===targets[1][1];
   const hit=targets.map(([x,y])=>same||!within(x,y)||state.trail[cell(x,y)]!==0);
   state.cycles.forEach((c,i)=>{
    if(hit[i])return;
    const [x,y]=targets[i];
    c.x=x;c.y=y;c.path.push({x,y});
    state.trail[cell(x,y)]=i+1;
   });
   if(hit.some(Boolean))finish(hit,targets);
  }
  function update(dt,held){
   const d=Math.max(0,Math.min(3,Number(dt)||0));
   if(!d)return;
   state.t+=d;
   if(state.phase==="ready"){
    state.timer-=d;
    if(state.timer<=0)state.phase="run";
   }else if(state.phase==="result"){
    state.timer-=d;
    if(state.timer<=0)startRound();
   }else if(state.phase==="done")state.timer=Math.max(0,state.timer-d);
   sampleInput(held);
   if(state.phase!=="run")return;
   state.acc+=d;
   while(state.acc>=9&&state.phase==="run"){state.acc-=9;step();}
  }
  function subtitle(){
   if(state.phase==="ready")return "Get ready · Round "+state.round+" · "+state.score[0]+"–"+state.score[1];
   if(state.phase==="run")return "Round "+state.round+" · P1 "+state.score[0]+" · P2 "+state.score[1];
   if(state.phase==="done")return "Player "+state.win+" wins "+state.score[0]+"–"+state.score[1];
   return state.result==="DOUBLE CRASH"?"Double crash · No point":state.result+" · "+state.score[0]+"–"+state.score[1];
  }
  function draw(){
   ctx.save();
   ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
   for(let i=0;i<18;i++){
    ctx.strokeStyle=i%3===0?"#8454b536":"#744ab41c";
    ctx.lineWidth=i%3===0?2:1;ctx.beginPath();ctx.moveTo(i*90-490,0);ctx.lineTo(i*90-90,H);ctx.stroke();
   }
   box(ctx,24,20,294,64,13,"#12203be8");
   text(ctx,"PHOTON TRAILS",44,42,30);
   text(ctx,"LIGHT-CYCLE DUEL",45,66,16,"#9cd8e9",750);
   box(ctx,347,20,207,64,13,"#121f3de8");
   text(ctx,"ROUND "+state.round,450,42,24,"#edf4ff",900,"center");
   text(ctx,"FIRST TO 3",450,66,16,"#bcc6eb",750,"center");
   colors.forEach((color,i)=>{
    const x=582+i*153;
    box(ctx,x,20,141,64,13,"#17213ce8");
    text(ctx,"P"+(i+1),x+15,41,24,color);
    text(ctx,String(state.score[i]),x+115,41,28,color,900,"center");
    for(let j=0;j<TO_WIN;j++)box(ctx,x+16+j*38,62,30,7,3,j<state.score[i]?color:withAlpha(color,"32"));
   });
   box(ctx,X-8,Y-8,COLS*CELL+16,ROWS*CELL+16,16,"#6274a357");
   box(ctx,X-3,Y-3,COLS*CELL+6,ROWS*CELL+6,9,"#7ea1d5");
   ctx.fillStyle="#0a1126";ctx.fillRect(X,Y,COLS*CELL,ROWS*CELL);
   ctx.save();
   ctx.beginPath();ctx.rect(X,Y,COLS*CELL,ROWS*CELL);ctx.clip();
   ctx.beginPath();ctx.strokeStyle="#44598046";ctx.lineWidth=1;
   for(let x=1;x<COLS;x++){
    ctx.moveTo(X+x*CELL+.5,Y);ctx.lineTo(X+x*CELL+.5,Y+ROWS*CELL);
   }
   for(let y=1;y<ROWS;y++){
    ctx.moveTo(X,Y+y*CELL+.5);ctx.lineTo(X+COLS*CELL,Y+y*CELL+.5);
   }
   ctx.stroke();
   for(let y=2;y<ROWS;y+=4)for(let x=1;x<COLS;x+=4){
    ctx.fillStyle="#8ebce84f";ctx.fillRect(X+x*CELL-1,Y+y*CELL-1,3,3);
   }
   state.cycles.forEach((c,i)=>{
    const color=colors[i],x=pixelX(c.x),y=pixelY(c.y);
    ctx.lineCap="round";ctx.lineJoin="round";
    showPath(ctx,c.path,withAlpha(color,"48"),19);
    showPath(ctx,c.path,color,9);
    showPath(ctx,c.path,soft[i],3);
    if(c.crashed)return;
    const [dx,dy]=dirs[c.dir];
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
    box(ctx,-10,-9,18,18,5,color);
    box(ctx,-5,-5,16,10,3,"#f1fbff");
    box(ctx,-5,-3,9,6,2,"#263250");
    ctx.restore();
   });
   ctx.restore();
   state.crashes.forEach(p=>{
    const elapsed=Math.min(40,105-state.timer),color=colors[p.player];
    if(elapsed>=40)return;
    ctx.save();ctx.globalAlpha=1-elapsed/40;
    ctx.strokeStyle=color;ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(p.x,p.y,9+elapsed*.75,0,2*Math.PI);ctx.stroke();
    for(let i=0;i<10;i++){
     const a=i*.628+p.player*.33,r=10+elapsed*(.5+i%3*.17);
     box(ctx,p.x+Math.cos(a)*r-2,p.y+Math.sin(a)*r-2,5,5,1,color);
    }
    ctx.restore();
   });
   if(state.phase!=="run"){
    box(ctx,234,217,432,103,15,"#0b142bf2");
    box(ctx,248,218,404,3,1.5,state.win?colors[state.win-1]:"#89baf4");
    const title=state.phase==="ready"?"READY  "+Math.max(1,Math.ceil(state.timer/30)):state.result;
    const caption=state.phase==="ready"?"Use your directions to turn"
      :state.phase==="done"?"Restart for a rematch"
      :state.result==="DOUBLE CRASH"?"No point · Next round soon":"Next round soon";
    text(ctx,title,450,254,title.length>20?29:38,"#f0faff",900,"center");
    text(ctx,caption,450,292,22,"#c4d3ff",680,"center");
   }
   ctx.restore();
  }
  startRound();
  return {update,draw,status:subtitle,state};
 }
 root.PhotonTrails={create};
})(window);

"use strict";
const modal=$("game-modal"),canvas=$("game-canvas"),ctx=canvas.getContext("2d"),touch=$("touch-controls"),status=$("party-status");
const BLUE="#6ce4ff", PINK="#ff83b7", LIME="#c7fb99", GOLD="#ffd576", WHITE="#f4f6ff";
const controls={
 pong:[["up","down"],[["w","s"],["arrowup","arrowdown"]]],
 race:[["left","right"],[["a","d"],["arrowleft","arrowright"]]],
 relay:[["left","up","right"],[["a","w","d"],["arrowleft","arrowup","arrowright"]]],
 party:[["react"],[["a"],["l"]]],
 pulse:[["jump"],[["space"]]],
 stack:[["drop"],[["space"]]],
 prism:[["left","right"],[["a","d"]]],
 dpad:[["up","left","down","right"],[["w","a","s","d"],["arrowup","arrowleft","arrowdown","arrowright"]]]
};
const keyboard=new Set(),pointers=new Map(),tapKeys=new Set();
let mode="",running=false,raf=0,last=0,state={},extra=null,gem=null,opener=null,previousOverflow="";
const classicBoard={left:240,top:60,size:140};
const fourBoard={left:205,top:63,size:70};
const soloMode=()=>["pulse","stack","prism"].includes(mode);
const turnBased=()=>mode==="classic"||mode==="four"||mode==="gems";
function held(key){return keyboard.has(key)||tapKeys.has(key)||[...pointers.values()].some(p=>p.key===key)}
function resetInputs(){
 keyboard.clear();pointers.clear();tapKeys.clear();touch.querySelectorAll(".is-pressed").forEach(b=>b.classList.remove("is-pressed"));
}
function release(id){
 const p=pointers.get(id);
 if(!p)return;
 pointers.delete(id);
 if(![...pointers.values()].some(x=>x.button===p.button))p.button.classList.remove("is-pressed");
}
function renderControls(){
 touch.replaceChildren();touch.hidden=turnBased();touch.classList.toggle("touch-solo",soloMode());status.hidden=false;
 status.setAttribute("aria-live",turnBased()||mode==="party"?"polite":"off");
 if(turnBased())return;
 const [dirs,players]=controls[mode]||controls.dpad;
 players.forEach((keys,i)=>{
  const group=document.createElement("div"),name=document.createElement("strong"),pad=document.createElement("div");
  name.textContent=players.length===1?"Solo":"Player "+(i+1);group.className="touch-player";pad.className="touch-pad"+(dirs.length===4?"":" touch-row");
  keys.forEach((key,j)=>{
   const b=document.createElement("button"),dir=dirs[j],word=mode==="relay"&&dir==="up"?"jump":dir;
   b.type="button";b.dataset.direction=dir;
   if(["jump","react","drop"].includes(word))b.textContent=word.charAt(0).toUpperCase()+word.slice(1);else b.classList.add("direction-icon");
   b.setAttribute("aria-label",name.textContent+" "+word);
   b.addEventListener("pointerdown",e=>{
    if(e.button!==0||!running)return;
    e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}
    pointers.set(e.pointerId,{key,button:b});if(key==="space"||mode==="prism")tapKeys.add(key);b.classList.add("is-pressed");
    if(mode==="party")react(i+1);
   });
   for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,e=>release(e.pointerId));
   if(dir==="react")b.addEventListener("click",e=>{if(e.detail===0)react(i+1)});
   if(key==="space"||mode==="prism")b.addEventListener("click",e=>{if(e.detail===0)tapKeys.add(key)});
   pad.append(b);
  });
  group.append(name,pad);touch.append(group);
 });
}
function launchGame(g,origin){
 if(!g||modal.open)return;
 opener=origin||null;mode=g.id;
 canvas.hidden=mode==="gems";$("gem-board").hidden=mode!=="gems";
 $("game-name").textContent=g.name;
 $("game-subtitle").textContent=g.cat+" · "+g.label;
 $("game-instructions").textContent=g.help;
 canvas.setAttribute("aria-label",g.name+" game board");
 previousOverflow=document.body.style.overflow;document.body.style.overflow="hidden";
 modal.showModal();renderControls();resetGame();(soloMode()?canvas:$("close-game")).focus({preventScroll:true});
}
function closeGame(){if(modal.open)modal.close()}
modal.addEventListener("close",()=>{
 running=false;resetInputs();cancelAnimationFrame(raf);gem?.destroy();gem=null;document.body.style.overflow=previousOverflow;
 if(opener?.isConnected)opener.focus({preventScroll:true});else $("catalog").focus({preventScroll:true});
});
$("close-game").addEventListener("click",closeGame);
$("restart-game").addEventListener("click",()=>{if(!modal.open)return;resetGame();if(soloMode())canvas.focus({preventScroll:true})});
window.addEventListener("blur",resetInputs);
document.addEventListener("visibilitychange",()=>{if(document.hidden){resetInputs();last=0}});
document.addEventListener("keydown",e=>{
 if(!running||!modal.open)return;
 const k=e.key===" "?"space":e.key.toLowerCase();
 if(mode==="gems")return;
 // Space activates the focused button; otherwise it controls the solo game.
 if(k==="space"&&soloMode()&&e.target.closest?.("button"))return;
 if(k.startsWith("arrow")||k==="space"&&soloMode())e.preventDefault();
 if(!e.repeat&&["pulse","stack"].includes(mode)&&["space","w","arrowup"].includes(k))tapKeys.add(k);
 if(mode==="party"){if(!e.repeat&&(k==="a"||k==="l"))react(k==="a"?1:2);return}
 if(turnBased()){
  if(!e.repeat&&/^[1-9]$/.test(k)){if(mode==="classic")playSquare(+k-1);else if(+k<8)dropToken(+k-1)}
  return;
 }
 if(["space","w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k))keyboard.add(k);
});
document.addEventListener("keyup",e=>keyboard.delete(e.key===" "?"space":e.key.toLowerCase()));
canvas.addEventListener("click",e=>{
 if(!modal.open||!turnBased())return;
 const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*900/rect.width,y=(e.clientY-rect.top)*506/rect.height;
 if(mode==="classic"){
  const c=Math.floor((x-classicBoard.left)/classicBoard.size),r=Math.floor((y-classicBoard.top)/classicBoard.size);
  if(c>=0&&c<3&&r>=0&&r<3)playSquare(r*3+c);
 }else{
  const c=Math.floor((x-fourBoard.left)/fourBoard.size);
  if(c>=0&&c<7&&y>=fourBoard.top-25&&y<fourBoard.top+6*fourBoard.size)dropToken(c);
 }
});
function resetGame(){
 cancelAnimationFrame(raf);resetInputs();running=true;last=0;extra=null;gem?.destroy();gem=null;
 state={over:false,elapsed:0,score:[0,0],message:""};
 if(mode==="pong")Object.assign(state,{p:[253,253],ball:{x:450,y:253,vx:6,vy:3.5},pause:42});
 if(mode==="race")Object.assign(state,{p:[308,592],hits:[0,0],flash:[0,0],obstacles:[],spawn:61});
 if(mode==="arena"){state.p=[{x:337,y:255,vx:0,vy:0},{x:563,y:255,vx:0,vy:0}];state.pause=45}
 if(mode==="coop")Object.assign(state,{p:[{x:200,y:250},{x:700,y:250}],stars:0,coin:{x:450,y:250},remaining:45*60});
 if(mode==="party")Object.assign(state,{phase:"wait",wait:90+Math.random()*155});
 if(mode==="classic")Object.assign(state,{cells:Array(9).fill(0),turn:1,line:[]});
 if(mode==="four")Object.assign(state,{cells:Array.from({length:6},()=>Array(7).fill(0)),turn:1,line:[]});
 if(mode==="relay"||mode==="hockey")extra=window.ExtraGames.create(mode,ctx);
 if(mode==="photon")extra=window.PhotonTrails.create(ctx);
 if(mode==="comet")extra=window.CometCouriers.create(ctx);
 if(mode==="pulse")extra=window.PulseRunner.create(ctx);
 if(mode==="stack"||mode==="prism")extra=window.SoloGames.create(mode,ctx);
 if(mode==="gems")gem=window.GemMatch.create($("gem-board"),()=>{if(gem)announce()});
 announce();if(!gem)draw();
 if(!turnBased())raf=requestAnimationFrame(loop);
}
function announce(){
 let display="";
 if(gem)display=gem.status();
 else if(extra?.status)display=extra.status();
 else if(extra){
  const x=extra.state;
  if(mode==="relay")display=x.won?"Both players reached the flag!":x.people.filter(p=>p.atGoal).length+" / 2 players at the flag";
  else if(mode==="hockey")display=x.winner?"Player "+x.winner+" wins!":"P1 "+x.score[0]+" · P2 "+x.score[1]+" · First to 5";
 }else if(mode==="party")display=state.phase==="wait"?"Wait for green.":state.phase==="go"?"GO! React now.":state.message;
 else if(state.over)display=state.message;
 else if(turnBased())display="Player "+state.turn+" turn";
 else if(mode==="race")display="P1: "+Math.max(0,3-state.hits[0])+" lives · P2: "+Math.max(0,3-state.hits[1])+" lives";
 else if(mode==="coop")display=state.stars+" / 10 crystals · "+Math.max(0,Math.ceil(state.remaining/60))+" seconds left";
 else display="P1 "+state.score[0]+" · P2 "+state.score[1]+(mode==="arena"?" · First to 3":" · First to 5");
 if(status.textContent!==display)status.textContent=display;
}
function react(player){
 if(state.over||!running)return;
 const early=state.phase==="wait";if(!early&&state.phase!=="go")return;
 state.phase="result";state.over=true;
 state.message=early?"False start! Player "+(3-player)+" wins.":"Player "+player+" wins · "+((performance.now()-state.start)/1000).toFixed(2)+" s";
 announce();draw();
}
function loop(t){
 if(!running||!modal.open)return;
 const d=last?Math.min(Math.max((t-last)/16.6667,0),2):1;last=t;
 if(extra){extra.update(d,held);extra.draw()}else{update(d);draw()}
 tapKeys.clear();announce();if(!(state.over||extra?.state.won||extra?.state.winner||extra?.state.win||extra?.state.over||(mode==="comet"&&extra?.state.result)))raf=requestAnimationFrame(loop);
}
const cap=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const players=[["w","a","s","d"],["arrowup","arrowleft","arrowdown","arrowright"]];
function vector(i){
 const [up,left,down,right]=players[i],x=Number(held(right))-Number(held(left)),y=Number(held(down))-Number(held(up)),n=Math.max(1,Math.hypot(x,y));
 return [x/n,y/n];
}
function win(message){state.over=true;state.message=message}
function update(d){
 if(state.over)return;
 state.elapsed+=d;
 if(mode==="pong"){
  state.p=state.p.map((y,i)=>cap(y+vector(i)[1]*7.2*d,57,449));
  if(state.pause>0){state.pause-=d;return}
  const b=state.ball;const previous=b.x;b.x+=b.vx*d;b.y+=b.vy*d;
  if(b.y<22||b.y>484){b.y=cap(b.y,22,484);b.vy*=-1}
  for(let i=0;i<2;i++){
   const edge=i?833:67,offset=b.y-state.p[i];
   if((i?b.vx>0&&previous<=edge&&b.x>=edge:b.vx<0&&previous>=edge&&b.x<=edge)&&Math.abs(offset)<60){
    b.x=edge;b.vx=(i?-1:1)*Math.min(15,Math.abs(b.vx)*1.08);b.vy=cap(offset*.16,-9,9);
   }
  }
  if(b.x<-10||b.x>910){
   const goal=b.x<-10?1:0;state.score[goal]++;
   if(state.score[goal]>=5){win("Player "+(goal+1)+" wins!");return}
   Object.assign(b,{x:450,y:253,vx:(goal?-1:1)*6,vy:(Math.random()>.5?1:-1)*3.5});state.pause=42;
  }
 }
 if(mode==="race"){
  state.p=state.p.map((x,i)=>cap(x+vector(i)[0]*5.7*d,i?493:215,i?685:407));
  const speed=5+Math.min(5,state.elapsed/520);
  state.spawn-=d;
  if(state.spawn<=0){const lane=Math.floor(Math.random()*3);state.obstacles.push({x:[238,310,382][lane],y:-72,track:0},{x:[518,590,662][lane],y:-72,track:1});state.spawn=cap(57-state.elapsed/140,32,57)}
  for(let i=0;i<2;i++)state.flash[i]=Math.max(0,state.flash[i]-d);
  for(const o of state.obstacles){
   o.y+=speed*d;
   if(!o.hit&&o.y>394&&o.y<480&&Math.abs(o.x-state.p[o.track])<31){o.hit=true;state.hits[o.track]++;state.flash[o.track]=20}
  }
  state.obstacles=state.obstacles.filter(o=>o.y<570);
  const [a,b]=state.hits;if(a>=3||b>=3)win(a===b?"Photo finish · draw!":"Player "+(a>b?2:1)+" wins!");
 }
 if(mode==="arena"){
  if(state.pause>0){state.pause-=d;return}
  for(let i=0;i<2;i++){const p=state.p[i],[x,y]=vector(i);p.vx=(p.vx+x*.74*d)*Math.pow(.92,d);p.vy=(p.vy+y*.74*d)*Math.pow(.92,d);p.x+=p.vx*d;p.y+=p.vy*d}
  const [a,b]=state.p,dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  if(len<56){
   const nx=len?dx/len:1,ny=len?dy/len:0,overlap=(56-len)/2;
   a.x-=nx*overlap;a.y-=ny*overlap;b.x+=nx*overlap;b.y+=ny*overlap;
   const impulse=Math.max(1.5,((a.vx-b.vx)*nx+(a.vy-b.vy)*ny)*.95);
   a.vx-=nx*impulse;a.vy-=ny*impulse;b.vx+=nx*impulse;b.vy+=ny*impulse;
  }
  const out=state.p.map(p=>Math.hypot(p.x-450,p.y-255)>181);
  if(out.some(Boolean)){
   if(out[0]!==out[1])state.score[out[0]?1:0]++;
   if(state.score.includes(3)){win("Player "+(state.score.indexOf(3)+1)+" wins!");return}
   state.p=[{x:337,y:255,vx:0,vy:0},{x:563,y:255,vx:0,vy:0}];state.pause=42;
  }
 }
 if(mode==="coop"){
  state.remaining-=d;
  for(let i=0;i<2;i++){
   const p=state.p[i],[x,y]=vector(i);p.x=cap(p.x+x*4.7*d,29,871);p.y=cap(p.y+y*4.7*d,84,478);
   if(Math.hypot(p.x-state.coin.x,p.y-state.coin.y)<33){state.stars++;state.coin={x:65+Math.random()*770,y:102+Math.random()*350}}
  }
  if(state.stars>=10)win("Crystal crew wins!");
  else if(state.remaining<=0)win("Time’s up · "+state.stars+" / 10 crystals");
 }
 if(mode==="party"&&state.phase==="wait"){
  state.wait-=d;if(state.wait<=0){state.phase="go";state.start=performance.now();announce()}
 }
}
const triples=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function playSquare(i){
 if(state.over||state.cells[i])return;
 const n=state.turn;state.cells[i]=n;const line=triples.find(set=>set.every(x=>state.cells[x]===n));
 if(line){state.line=line;win("Player "+n+" wins!")}
 else if(state.cells.every(Boolean))win("Draw!");
 else state.turn=3-n;
 announce();draw();
}
function dropToken(col){
 if(state.over||state.cells[0][col])return;
 let r=5;while(state.cells[r][col])r--;
 const n=state.turn;state.cells[r][col]=n;
 for(const [dy,dx] of [[0,1],[1,0],[1,1],[1,-1]]){
  let line=[[r,col]];
  for(const sign of [-1,1])for(let i=1;i<7;i++){
   const y=r+sign*i*dy,x=col+sign*i*dx;if(state.cells[y]?.[x]!==n)break;
   line.push([y,x]);
  }
  if(line.length>=4){state.line=line;win("Player "+n+" wins!");break}
 }
 if(!state.over){if(state.cells[0].every(Boolean))win("Draw!");else state.turn=3-n}
 announce();draw();
}
function round(x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill()}
function disc(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill()}
function stroke(x,y,x2,y2,color,w=2){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap="round";ctx.stroke()}
function label(t,x,y,size=22,color=WHITE,align="center"){ctx.fillStyle=color;ctx.font="800 "+size+"px system-ui";ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillText(t,x,y)}
const backgrounds=new Map();
function background(a,b){
 const key=a+b;
 let layer=backgrounds.get(key);
 if(!layer){
  layer=document.createElement("canvas");layer.width=900;layer.height=506;
  const c=layer.getContext("2d"),g=c.createLinearGradient(0,0,900,506);
  g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,900,506);
  c.fillStyle="#ffffff13";
  for(let x=16;x<900;x+=29)for(let y=17;y<506;y+=29)c.fillRect(x,y,2,2);
  backgrounds.set(key,layer);
 }
 ctx.drawImage(layer,0,0);
}
function chip(t,x,y,color){round(x-74,y-18,148,36,10,"#0d1633dc");label(t,x,y,19,color)}
function banner(t){
 ctx.fillStyle="#070d2099";ctx.fillRect(0,0,900,506);
 round(115,187,670,132,22,"#172843");label(t,450,239,32,LIME);label("RESTART FOR A REMATCH",450,282,17,"#c6d3ef");
}
function draw(){
 if(extra){extra.draw();return}
 if(mode==="pong")drawPong();
 else if(mode==="race")drawRace();
 else if(mode==="arena")drawArena();
 else if(mode==="coop")drawCoop();
 else if(mode==="party")drawParty();
 else if(turnBased())drawBoard();
 if(state.over&&!turnBased()&&mode!=="party")banner(state.message);
}
function drawPong(){
 background("#133163","#662879");round(16,16,868,474,19,"#273a66");
 for(let y=26;y<480;y+=26)stroke(450,y,450,y+11,"#accdf66e",3);
 disc(450,253,73,"#2d4673");
 state.p.forEach((y,i)=>{const x=i?844:38,c=i?PINK:BLUE;round(x-4,y-52,29,104,13,c+"4a");round(x,y-49,20,98,9,c)});
 chip("P1    "+state.score[0],344,56,BLUE);chip(state.score[1]+"    P2",556,56,PINK);
 const b=state.ball;disc(b.x,b.y,21,"#bcffb846");disc(b.x,b.y,11,LIME);disc(b.x-3,b.y-3,3,WHITE);
 if(state.pause>0)label("GET READY",450,315,19,WHITE);
}
function car(x,y,color,damage=false){
 const shade=damage?"#fff":color;
 round(x-22,y-24,44,58,7,"#0a112c88");
 for(const a of [-1,1])for(const b of [-1,1])round(x+a*16-4,y+b*22-9,9,18,3,"#14192b");
 round(x-18,y-32,36,64,9,shade);round(x-13,y-13,26,22,5,"#263b61");
 round(x-12,y-24,24,6,2,"#e8f8ff");round(x-12,y+20,8,4,1,"#ed436c");round(x+4,y+20,8,4,1,"#ed436c");
}
function drawRace(){
 background("#151643","#632667");
 for(let side=0;side<2;side++){
  const x=side?481:201;
  round(x,8,219,490,14,"#2c3556");round(x,8,5,490,2,side?PINK:BLUE);round(x+214,8,5,490,2,side?PINK:BLUE);
  for(let lane=1;lane<3;lane++)for(let y=-30+(state.elapsed*5)%42;y<505;y+=42)stroke(x+lane*73,y,x+lane*73,y+21,"#afb7da72",2);
 }
 state.obstacles.forEach(o=>car(o.x,o.y,GOLD));
 state.p.forEach((x,i)=>car(x,441,i?PINK:BLUE,state.flash[i]>0));
 chip("P1  "+Math.max(0,3-state.hits[0])+" / 3",308,37,BLUE);chip("P2  "+Math.max(0,3-state.hits[1])+" / 3",592,37,PINK);
}
function drawArena(){
 background("#1f174e","#632765");
 disc(450,255,184,"#51396e");disc(450,255,172,"#2d365d");disc(450,255,124,"#384579");disc(450,255,79,"#41538c");
 ctx.beginPath();ctx.arc(450,255,181,0,2*Math.PI);ctx.setLineDash([9,7]);ctx.strokeStyle=LIME;ctx.lineWidth=3;ctx.stroke();ctx.setLineDash([]);
 state.p.forEach((p,i)=>{const c=i?PINK:BLUE;disc(p.x+3,p.y+7,30,"#101e40");disc(p.x,p.y,28,c);disc(p.x-6,p.y-7,11,"#f5f9ff9c");disc(p.x+6,p.y-2,10,i?"#60274e":"#275981")});
 chip("P1   "+state.score[0],127,42,BLUE);chip("P2   "+state.score[1],773,42,PINK);
 if(state.pause>0)label("GET READY",450,256,22,WHITE);
}
function jewel(x,y,color,s){
 ctx.beginPath();ctx.moveTo(x,y-s);ctx.lineTo(x+s*.8,y-s*.18);ctx.lineTo(x,y+s);ctx.lineTo(x-s*.8,y-s*.18);ctx.closePath();ctx.fillStyle=color;ctx.fill();
 ctx.beginPath();ctx.moveTo(x,y-s);ctx.lineTo(x+s*.22,y-s*.18);ctx.lineTo(x,y+s);ctx.lineTo(x-s*.8,y-s*.18);ctx.closePath();ctx.fillStyle="#ffffff45";ctx.fill();
}
function drawCoop(){
 background("#123e57","#364469");
 for(let i=0;i<14;i++){const x=(i*91)%900,y=(i*117)%506;jewel(x,y,i%2?"#72a7e822":"#dd8dcc25",32+i%4*6)}
 const g=state.coin;jewel(g.x,g.y,GOLD,20+Math.sin(state.elapsed/11)*3);
 state.p.forEach((p,i)=>{const c=i?PINK:BLUE;disc(p.x,p.y+5,22,"#092841");round(p.x-20,p.y-20,40,40,12,c);round(p.x-11,p.y-6,22,10,5,"#263e67");disc(p.x-4,p.y-2,2,WHITE);disc(p.x+4,p.y-2,2,WHITE)});
 chip(state.stars+" / 10 crystals",360,42,GOLD);chip(Math.max(0,Math.ceil(state.remaining/60))+" seconds",540,42,LIME);
}
function drawParty(){
 background("#192844","#394066");round(363,60,174,288,35,"#0d1931");round(373,70,154,268,27,"#253652");
 ["#ff7184",GOLD,LIME].forEach((c,i)=>{const active=state.phase==="wait"?i===0:state.phase==="go"?i===2:false;disc(450,120+83*i,33,active?c:"#536481");if(active)disc(440,109+83*i,8,"#ffffff90")});
 chip("P1  ·  A",143,433,BLUE);chip("P2  ·  L",757,433,PINK);
 label(state.phase==="wait"?"WAIT FOR GREEN":state.phase==="go"?"GO!":state.message,450,392,state.phase==="go"?41:31,state.phase==="go"?LIME:WHITE);
}
function drawBoard(){
 background("#232653","#4c467e");
 label(status.textContent,450,29,24,state.turn===1?BLUE:PINK);
 if(mode==="classic"){
  const {left,top,size}=classicBoard;
  state.cells.forEach((n,i)=>{
   const x=left+i%3*size,y=top+Math.floor(i/3)*size;
   round(x+4,y+4,size-8,size-8,14,state.line.includes(i)?"#536f79":"#2e3865");
   if(n===1){stroke(x+43,y+43,x+97,y+97,BLUE,10);stroke(x+97,y+43,x+43,y+97,BLUE,10)}
   else if(n===2){ctx.beginPath();ctx.arc(x+70,y+70,34,0,2*Math.PI);ctx.strokeStyle=PINK;ctx.lineWidth=11;ctx.stroke()}
   else label(String(i+1),x+14,y+20,14,"#b8bfdf","left");
  });
 }else{
  const {left,top,size}=fourBoard;
  round(left-10,top-5,size*7+20,size*6+6,15,"#5c72ce");
  state.cells.forEach((row,y)=>row.forEach((n,x)=>{
   const cx=left+(x+.5)*size,cy=top+(y+.5)*size,on=state.line.some(([r,c])=>r===y&&c===x);
   disc(cx,cy,29,on?WHITE:"#263666");disc(cx,cy-1,25,n===1?GOLD:n===2?PINK:"#283962");
   if(n)disc(cx-7,cy-8,6,"#ffffff69");
  }));
 }
}

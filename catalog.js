"use strict";
const games=[
 {id:"photon",name:"Photon Trails",cat:"Arcade",tags:["Versus","New"],label:"VERSUS",tone:"acid",desc:"Outlast your rival’s light cycle",help:"First to three rounds. Steer with P1 WASD and P2 arrow keys. Avoid walls and both trails. You can’t reverse."},
 {id:"comet",name:"Comet Couriers",cat:"Arcade",tags:["Co-op","New"],label:"CO-OP",tone:"mint",desc:"Dodge meteors. Deliver together.",help:"P1 WASD · P2 arrow keys. Pick up your coloured capsule and fly back to your dock. Deliver eight in 60 seconds."},
 {id:"gems",name:"Gem Match",cat:"Classics",tags:["Versus","Strategy","New"],label:"TURN-BASED",tone:"candy",desc:"Find hidden pairs and steal the lead",help:"Take turns flipping two cards. A match earns a point and another go. Tap a card, or use arrow keys to move and Enter to flip."},
 {id:"pulse",name:"Pulse Runner",cat:"Arcade",tags:["Solo","New"],label:"SOLO",tone:"acid",desc:"Jump hazards and beat your best run",help:"Jump with Space, W or ↑. On touch, tap Jump. Clear the obstacles and beat your best distance."},
 {id:"prism",name:"Prism Breaker",cat:"Arcade",tags:["Solo","New"],label:"SOLO",tone:"mint",desc:"Clear three walls of neon bricks",help:"Move with A / D, ← / →, or your touch buttons. Move to serve, then catch the ball with your paddle. Clear all three levels."},
 {id:"stack",name:"Skyline Stack",cat:"Puzzle",tags:["Solo","New"],label:"SOLO",tone:"sun",desc:"Line up blocks to build a tower",help:"Tap Drop or press Space, W or ↑. Line each floor up with the one below. Miss the whole tower and your run ends."},
 {id:"relay",name:"Rooftop Relay",cat:"Platform",tags:["Co-op"],label:"CO-OP",desc:"A skyline platform challenge",help:"Work together to reach the red flag. P1 A / D + W to jump · P2 ← / → + ↑ to jump."},
 {id:"hockey",name:"Neon Air Hockey",cat:"Sports",tags:["Versus"],label:"VERSUS",desc:"Bank the puck and score",help:"First to five goals. P1 WASD · P2 arrow keys. Each player stays on their side."},
 {id:"race",name:"Drift District",cat:"Racing",tags:["Versus"],label:"VERSUS",desc:"Dodge downtown traffic",help:"Dodge traffic; three crashes and you’re out. P1 A / D · P2 ← / →. Last driver standing wins."},
 {id:"arena",name:"Orbit Sumo",cat:"Action",tags:["Versus"],label:"VERSUS",desc:"Knock your rival out of orbit",help:"Bump your rival out of the ring. First to three wins. P1 WASD · P2 arrow keys."},
 {id:"coop",name:"Crystal Crew",cat:"Arcade",tags:["Co-op"],label:"CO-OP",desc:"Collect ten crystals together",help:"Collect 10 crystals as a team before the timer runs out. P1 WASD · P2 arrow keys."},
 {id:"pong",name:"Neon Paddle",cat:"Sports",tags:["Versus"],label:"VERSUS",desc:"A fast first-to-five rally",help:"Return the ball and be first to five. P1 W / S · P2 ↑ / ↓."},
 {id:"party",name:"Green Light Duel",cat:"Party",tags:["Versus"],label:"VERSUS",desc:"React first without jumping the gun",help:"Wait for GO, then tap React or press A (P1) or L (P2). An early press loses the round."},
 {id:"four",name:"Drop Four",cat:"Classics",tags:["Versus","Strategy"],label:"TURN-BASED",desc:"Connect four in any direction",help:"Take turns. Tap a column or press 1–7 to drop your token. Connect four in any direction."},
 {id:"classic",name:"Tic Tac Toe",cat:"Classics",tags:["Versus","Strategy"],label:"TURN-BASED",desc:"Win with three in a row",help:"Tap a square or press 1–9. Player 1 is X, Player 2 is O. Get three in a row."}
];
const filters=["All","Solo","Two players","New","Co-op","Sports","Racing","Platform","Action","Arcade","Party","Puzzle","Classics"];
const byId=new Map(games.map(g=>[g.id,g]));
const $=id=>document.getElementById(id);
let activeFilter="All";
function renderFilters(){
 for(const filter of filters){
  const b=document.createElement("button");
  b.type="button";b.className="filter-pill";b.dataset.filter=filter;b.textContent=filter==="All"?"All games":filter==="Solo"?"Solo games":filter;
  b.addEventListener("click",()=>{activeFilter=filter;renderCatalog();});$("filters").append(b);
 }
}
function makeCard(g,index){
 const b=document.createElement("button");
 b.type="button";b.className="game-card";b.dataset.game=g.id;b.setAttribute("aria-label","Play "+g.name);
 const art=document.createElement("span");art.className="game-art";
 const img=document.createElement("img");img.src="/assets/"+g.id+".svg";img.alt="";img.width=640;img.height=400;img.decoding="async";
 if(index>3)img.loading="lazy";
 const tag=document.createElement("span");tag.className="game-tag";tag.textContent=g.tags.includes("New")?"NEW · "+g.label:g.label;art.append(img,tag);
 b.dataset.tone=g.tone||({relay:"candy",hockey:"mint",race:"sun",arena:"lilac",coop:"mint",pong:"acid",party:"sun",four:"candy",classic:"lilac"})[g.id];
 const copy=document.createElement("span");copy.className="game-card-copy";
 const title=document.createElement("strong");title.className="game-name";title.textContent=g.name;
 const play=document.createElement("span");play.className="card-play";play.setAttribute("aria-hidden","true");
 const desc=document.createElement("span");desc.className="game-meta";desc.textContent=g.desc;
 copy.append(title,play,desc);b.append(art,copy);
 b.addEventListener("click",()=>launchGame(g,b));
 return b;
}
function renderCatalog(){
 const query=$("search").value.trim().toLowerCase();
 $("search-clear").hidden=!query;
 $("filters").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.filter===activeFilter));
 const results=games.filter(g=>(activeFilter==="All"||activeFilter==="Two players"&&!g.tags.includes("Solo")||[g.cat,...g.tags].includes(activeFilter))&&query.split(/\s+/).every(t=>[g.name,g.cat,g.desc,...g.tags].join(" ").toLowerCase().includes(t)));
 $("catalog-title").textContent=query?"Search results":activeFilter==="All"?"All games":activeFilter==="Two players"?"Two-player games":activeFilter+" games";
 $("count").textContent=results.length+" "+(results.length===1?"game":"games");
 $("game-grid").replaceChildren(...results.map(makeCard));
 $("empty").hidden=!!results.length;
}
$("search").addEventListener("input",()=>{activeFilter="All";renderCatalog()});
$("search-form").addEventListener("submit",e=>{e.preventDefault();$("catalog").focus({preventScroll:true});$("catalog").scrollIntoView()});
function clearSearch(){activeFilter="All";$("search").value="";renderCatalog();$("search").focus()}
$("search-clear").addEventListener("click",clearSearch);
$("show-all").addEventListener("click",clearSearch);
$("hero-game").addEventListener("click",e=>launchGame(byId.get("photon"),e.currentTarget));
$("random-game").addEventListener("click",e=>launchGame(games[Math.floor(Math.random()*games.length)],e.currentTarget));
renderFilters();renderCatalog();

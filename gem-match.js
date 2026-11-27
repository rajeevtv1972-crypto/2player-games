"use strict";
window.GemMatch=(()=>{
 const gems=[
  ["Ruby","#ff719a","M12 2 23 10 12 23 1 10Z"],["Jade","#67f7a5","M6 3H18L22 9 18 21H6L2 9Z"],
  ["Sapphire","#62bfff","M12 2 23 12 12 22 1 12Z"],["Amber","#ffc15e","M12 1 22 20H2Z"],
  ["Amethyst","#c994ff","M5 3H19L23 8V16L19 21H5L1 16V8Z"],["Topaz","#fff087","M12 1 14.8 7.9 22 8.9 16.7 14 18 22 12 18 6 22 7.3 14 2 8.9 9.2 7.9Z"],
  ["Opal","#f5fbff","M12 2A10 10 0 1 1 11.99 2Z"],["Copper","#ffa788","M2 2H10L12 5 14 2H22V12L12 23 2 12Z"]
 ];
 function create(board,notify){
  const deck=gems.flatMap((_,i)=>[i,i]);
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  const state={deck,turn:1,score:[0,0],open:[],matched:Array(16).fill(0),winner:null,notice:""};
  let timer=0,finished=false;
  const grid=document.createElement("div");grid.className="gem-grid";grid.setAttribute("role","group");grid.setAttribute("aria-label","Sixteen memory cards");
  board.replaceChildren(grid);
  const buttons=deck.map((_,i)=>{
   const card=document.createElement("button");card.type="button";card.className="gem-card";card.dataset.card=i;
   card.addEventListener("click",()=>flip(i));grid.append(card);return card;
  });
  grid.addEventListener("keydown",e=>{
   const pos=Number(e.target.dataset.card);
   if(!Number.isInteger(pos))return;
   const dx={ArrowUp:-4,ArrowDown:4,ArrowLeft:-1,ArrowRight:1}[e.key];
   if(dx!==undefined){e.preventDefault();buttons[(pos+dx+16)%16].focus()}
  });
  function status(){
   const score="P1 "+state.score[0]+" · P2 "+state.score[1];
   if(finished)return (state.winner===0?"Draw!":"Player "+state.winner+" wins!")+" · "+score;
   return "Player "+state.turn+" turn · "+score+(state.notice?" · "+state.notice:"");
  }
  function paint(){
   buttons.forEach((card,i)=>{
    const owner=state.matched[i],visible=owner||state.open.includes(i),[name,color,path]=gems[deck[i]];
    const face=owner?"matched":visible?"up":"down";
    if(card.dataset.face!==face){
     card.dataset.face=face;card.dataset.owner=owner||"";
     if(visible) card.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="'+color+'" d="'+path+'"/><path fill="none" stroke="#fff" stroke-opacity=".62" stroke-linecap="round" stroke-width="1.2" d="m8 10 4-4 4 4"/></svg>';
     else card.textContent="?";
    }
    card.setAttribute("aria-label","Card "+(i+1)+(visible?", "+name+(owner?", matched by Player "+owner:""):", face down"));
    card.setAttribute("aria-disabled",String(Boolean(owner||visible||timer||finished)));
   });
   notify();
  }
  function flip(i){
   if(timer||finished||state.matched[i]||state.open.includes(i))return;
   state.notice="";state.open.push(i);
   if(state.open.length===2){
    const [a,b]=state.open;
    if(deck[a]===deck[b]){
     state.matched[a]=state.matched[b]=state.turn;state.score[state.turn-1]++;
     state.open=[];state.notice="Pair found! Go again.";
     if(state.score[0]+state.score[1]===8){
      finished=true;
      state.winner=state.score[0]===state.score[1]?0:state.score[0]>state.score[1]?1:2;
     }
    }else{
     state.notice=gems[deck[a]][0]+" and "+gems[deck[b]][0]+" don’t match.";
     timer=setTimeout(()=>{timer=0;state.open=[];state.turn=3-state.turn;state.notice="";paint()},1100);
    }
   }
   paint();
  }
  paint();
  return {state, status, destroy(){clearTimeout(timer);board.replaceChildren()}};
 }
 return {create};
})();

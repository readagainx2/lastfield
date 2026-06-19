"use strict";

document.getElementById("endturn").onclick=endTurn;
document.getElementById("concedeBtn").onclick=()=>{
  if(!G||G.over) return;
  if(confirm("ยอมแพ้จริงๆ หรือ?")) showGameOver(1-G.turn); };
document.addEventListener("keydown",e=>{
  if(e.target.tagName==="INPUT") return;
  if(e.key==="Escape"&&G&&!G.over){ SEL=null;MOVING=null;PLACING=null;PENDING=null; render(); }
  if((e.key==="Enter"||e.key===" ")&&G&&!G.over&&!(MODE==="ai"&&G.turn===1)){ e.preventDefault(); endTurn(); } });
showStart();

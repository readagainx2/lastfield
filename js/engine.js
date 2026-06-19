"use strict";

/* =================== STATE =================== */
let G=null, uidCounter=1, SEL=null, PENDING=null, PLACING=null, DRAG=null, MOVING=null, MODE="ai", chosen=[];
let TIMER=null, timeLeft=90;
const TURN_SECONDS=90;
function newPlayer(cls,name){ const h=HEROES[cls];
  return { cls,name, hero:{isHero:true,owner:null,hp:30,maxHp:30,atk:0,canAttack:false,frenzy:0,frenzyNext:0},
    baht:0,maxBaht:0, deck:[],hand:[], front:new Array(FRONT_MAX).fill(null), back:new Array(BACK_MAX).fill(null),
    weapon:null, immune:false, power:h, powerUsed:false, fatigue:0, deadMinions:[] }; }

function rand(a){ return a[Math.floor(Math.random()*a.length)]; }
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function allUnits(p){ return p.front.concat(p.back).filter(Boolean); }
function effAtk(m){ return m.isHero ? m.atk : m.atk + (m.auraAtk||0) + (m.tempAtk||0); }
function fieldCount(p){ return allUnits(p).length; }
function canPlace(p,line){ return fieldCount(p)<FIELD_MAX && p[line].includes(null); }
// ตีใกล้ในทัพหลังโจมตีไม่ได้ · ตีไกล/ลอบสังหารในทัพหลังโจมตีได้
function canUnitAttack(m){ if(m.cannotAttack) return false; if(m.line==="back" && !(m.ranged||m.assassin)) return false; return m.canAttack && effAtk(m)>0; }
function viewer(){ return MODE==="ai"?0:G.turn; }
function log(msg){ const el=document.getElementById("log"); const d=document.createElement("div"); d.textContent=msg; el.prepend(d); while(el.children.length>24) el.removeChild(el.lastChild); }

function makeInstance(id,o){ const d=CARDS[id]; const has=k=>(d.kw||[]).includes(k);
  return { uid:uidCounter++, cardId:id, owner:o, name:d.name, art:d.art, atk:d.atk, hp:d.hp, maxHp:d.hp, auraAtk:0, tempAtk:0, terror:0,
    taunt:has("taunt"), charge:has("charge"), stealth:has("stealth"), shield:has("shield"), lifesteal:has("lifesteal"),
    ranged:has("ranged"), assassin:has("assassin"), cannotAttack:!!d.cannotAttack, canAttack:false, canMove:false, line:"front" }; }

/* =================== EFFECTS =================== */
function summon(o,id,count,line){ line=line||"front"; const p=G.p[o];
  for(let i=0;i<count;i++){ if(fieldCount(p)>=FIELD_MAX) break; let L=line; let idx=p[L].indexOf(null); if(idx<0){ L=(L==="front"?"back":"front"); idx=p[L].indexOf(null); } if(idx<0) break;
    const inst=makeInstance(id,o); inst.line=L; inst.canAttack=inst.charge; p[L][idx]=inst; } }
function buffMinion(m,a,h){ m.atk+=a; m.hp+=h; m.maxHp+=h; if(a||h) floatText(m.uid,"+"+a+"/+"+h,"#7CFC00"); }
function healHero(o,n){ const hero=G.p[o].hero; hero.hp=Math.min(hero.maxHp,hero.hp+n); floatText("hero"+o,"+"+n,"#7CFC00"); if(typeof SFX!=="undefined") SFX.lifesteal(); }
function dealDamage(target,n){
  if(target.isHero){ const o=target.owner; if(G.p[o].immune){ floatText("hero"+o,"อมตะ","#9fe8ff"); return; } target.hp-=n; floatText("hero"+o,"-"+n,"#ff5a5a"); if(typeof SFX!=="undefined") SFX.heroHit(); screenShake(); return; }
  if(target.shield){ target.shield=false; floatText(target.uid,"ยันต์!","#ffe066"); if(typeof SFX!=="undefined") SFX.shield(); return; }
  target.hp-=n; floatText(target.uid,"-"+n,"#ff5a5a"); if(n>=4) screenShake(); }
function addTerror(m,n){ m.terror=(m.terror||0)+n; floatText(m.uid,"😱+"+n,"#c39bff"); if(typeof SFX!=="undefined") SFX.terror(); }
function locate(unit){ for(const p of G.p) for(const line of ["front","back"]){ const i=p[line].indexOf(unit); if(i>=0) return {p,line,i}; } return null; }
function buffNeighbors(unit,a,h){ const L=locate(unit); if(!L) return; [L.p[L.line][L.i-1],L.p[L.line][L.i+1]].forEach(n=>{ if(n) buffMinion(n,a,h); }); }
// ขวัญกำลังใจจากการสังหาร = บัฟโจมตี "ชั่วคราว" (หมดเมื่อจบเทิร์น) กันบวกสะสมรัวๆ
function moraleNeighbors(unit){ const L=locate(unit); if(!L) return; [L.p[L.line][L.i-1],L.p[L.line][L.i+1]].forEach(n=>{ if(n){ n.tempAtk=(n.tempAtk||0)+1; floatText(n.uid,"+1 ขวัญ","#ffd24a"); } }); }
function clearTemp(o){ allUnits(G.p[o]).forEach(m=>m.tempAtk=0); }
function pullToFront(unit){ const L=locate(unit); if(!L) return; if(L.line==="front") return; const idx=L.p.front.indexOf(null); if(idx<0) return; L.p[L.line][L.i]=null; unit.line="front"; L.p.front[idx]=unit; }

function silenceMinion(m){ if(!m||m.isHero) return; const d=CARDS[m.cardId];
  m.atk=d.atk; m.hp=Math.min(m.hp,d.hp); m.maxHp=d.hp;
  m.taunt=false; m.shield=false; m.stealth=false; m.lifesteal=false;
  m.ranged=false; m.assassin=false; m.charge=false; m.cannotAttack=false;
  m.auraAtk=0; m.tempAtk=0; m.terror=0; m.silenced=true;
  floatText(m.uid,"เงียบ!","#c0c0c0"); }

function bounceToHand(target){ if(!target||target.isHero) return;
  const p=G.p[target.owner]; const L=locate(target); if(!L) return;
  L.p[L.line][L.i]=null;
  if(p.hand.length<10) p.hand.push({id:target.cardId, cost:CARDS[target.cardId].cost});
  else log(p.name+" มือเต็ม การ์ดหาย");
  floatText("hero"+target.owner,CARDS[target.cardId].name+" กลับมือ","#ffe066");
  log(CARDS[target.cardId].name+" กลับขึ้นมือ "+(target.owner===0?"เรา":"ศัตรู")); }

function summonInst(o,inst){ const p=G.p[o];
  for(const line of ["front","back"]){ if(fieldCount(p)>=FIELD_MAX) break;
    const idx=p[line].indexOf(null); if(idx<0) continue;
    inst.line=line; p[line][idx]=inst;
    if(line==="back"&&!inst.canAttack&&allUnits(p).some(m=>m!==inst&&CARDS[m.cardId].auraBackCharge&&!m.silenced)) inst.canAttack=true;
    return; } }

function drawCard(o,n){ const p=G.p[o];
  for(let i=0;i<n;i++){ if(p.deck.length===0){ p.fatigue++; if(!G.p[o].immune) p.hero.hp-=p.fatigue; const fatigueDisplay=G.p[o].immune?"อมตะ":"-"+p.fatigue; const fatigueColor=G.p[o].immune?"#9fe8ff":"#ff5a5a"; log(`${p.name} การ์ดหมดกอง ได้รับความเสียหายจากความเหนื่อยล้า ${p.fatigue}`); floatText("hero"+o,fatigueDisplay,fatigueColor); continue; }
    if(p.hand.length>=10){ p.deck.pop(); log(`${p.name} มือเต็ม การ์ดถูกเผา`); continue; }
    const id=p.deck.pop(); p.hand.push({id, cost:CARDS[id].cost}); } }

function recomputeAuras(){
  for(const p of G.p){ p.immune=false; p.machineForge=false; for(const m of allUnits(p)) m.auraAtk=0; }
  for(const p of G.p){ for(const line of ["front","back"]){ p[line].forEach((m,i)=>{ if(!m) return; const d=CARDS[m.cardId];
    if(d.formation && !m.silenced) d.formation(m,p,line,i);
    if(d.auraImmune && !m.silenced) p.immune=true;
    if(d.auraForge && !m.silenced) p.machineForge=true; }); } }
  for(const p of G.p){
    if(p.machineForge) allUnits(p).forEach(m=>{ if(CARDS[m.cardId].tag==="machine") m.auraAtk+=1; });
    p.hand.forEach(e=>{ if(CARDS[e.id]&&CARDS[e.id].tag==="machine") e.cost=CARDS[e.id].cost; });
    if(p.machineForge) p.hand.forEach(e=>{ if(CARDS[e.id]&&CARDS[e.id].tag==="machine") e.cost=Math.max(0,e.cost-1); });
  }
}

function triggerHeroAttack(o){ for(const m of allUnits(G.p[o]).slice()){ const d=CARDS[m.cardId]; if(d.onHeroAttack && !m.silenced) d.onHeroAttack(o,m); } }
function triggerEndTurn(o){ for(const m of allUnits(G.p[o]).slice()){ const d=CARDS[m.cardId]; if(d.endTurn && !m.silenced){ d.endTurn(o,m); recomputeAuras(); cleanupDeaths(); } } }
function triggerAnyDeath(dead){ for(const p of G.p) for(const m of allUnits(p).slice()){ const d=CARDS[m.cardId]; if(d.onAnyDeath && !m.silenced) d.onAnyDeath(m.owner,m,dead); } }

function cleanupDeaths(){ let again=false;
  for(const p of G.p) for(const m of allUnits(p)) if(m.hp>0 && m.terror>=3){ m.hp=-999; m._panic=true; }
  for(let o=0;o<2;o++){ for(const line of ["front","back"]){ const arr=G.p[o][line];
    for(let idx=0;idx<arr.length;idx++){ const m=arr[idx]; if(!m) continue;
      if(m.hp<=0){ G.deathsThisTurn=(G.deathsThisTurn||0)+1; const d=CARDS[m.cardId];
        log((m._panic?"😱 ":"💥 ")+m.name+(m._panic?" สติแตก!":" ถูกทำลาย"));
        if(typeof SFX!=="undefined") SFX.unitDeath();
        arr[idx]=null;
        if(!CARDS[m.cardId].token) G.p[o].deadMinions.push(m.cardId);
        const doubleRattle=allUnits(G.p[o]).some(u=>CARDS[u.cardId].auraDoubleRattle && !u.silenced);
        if(d.deathrattle && !m.silenced){ d.deathrattle(o,m); if(doubleRattle) d.deathrattle(o,m); again=true; }
        if(d.vengeance && !m.silenced){ d.vengeance(o,m,{killer:m._killer}); again=true; }
        triggerAnyDeath(m); again=true;
      } } } }
  if(again) cleanupDeaths(); }

function checkWin(){ if(G.over) return true; for(let o=0;o<2;o++){ if(G.p[o].hero.hp<=0){ G.over=true; showGameOver(1-o); return true; } } return false; }

/* =================== TARGETING =================== */
function frontWall(p){ return p.front.some(u=>u&&!u.stealth); }
function canTargetHero(attacker,o){ const def=G.p[o]; if(def.immune) return false; return !frontWall(def); }
function canTargetUnit(attacker,t){ const def=G.p[t.owner]; if(t.stealth) return false;
  if(attacker.assassin) return true; // ลอบสังหาร: ทะลุทัพหน้าไปเก็บทัพหลัง + ข้ามคุ้มกัน
  const front=def.front.filter(u=>u&&!u.stealth);
  if(front.length){ // ทัพหน้ายังอยู่ = ปกป้องทั้งทัพหลังและฮีโร่ ตีได้แค่ทัพหน้า
    if(t.line!=="front") return false; const tt=front.filter(u=>u.taunt); if(tt.length) return !!t.taunt; return true; }
  // ทัพหน้าโล่งแล้ว = เลือกตีทัพหลังได้ (หรือพุ่งใส่ฮีโร่)
  if(t.line!=="back") return false; const back=def.back.filter(u=>u&&!u.stealth); const tt=back.filter(u=>u.taunt); if(tt.length) return !!t.taunt; return true; }
function canAttackTarget(attacker,target){ if(target.isHero) return canTargetHero(attacker,target.owner); if(target.owner===attacker.owner) return false; return canTargetUnit(attacker,target); }

/* การ์ดในมือนี้เล่นได้ตอนนี้ไหม (จ่ายไหว + มีที่วาง/มีเป้าหมาย) */
function spellHasTarget(o,ttype){ const me=G.p[o],en=G.p[1-o];
  if(ttype==="friendlyUnit") return allUnits(me).length>0;
  if(ttype==="enemyUnit") return allUnits(en).some(u=>!u.stealth);
  if(ttype==="enemyChar") return allUnits(en).some(u=>!u.stealth) || (!en.immune && !frontWall(en));
  if(ttype==="anyUnit") return allUnits(me).length>0 || allUnits(en).some(u=>!u.stealth);
  return true; }
function canPlayCard(o,entry){ const d=CARDS[entry.id]; if(G.p[o].baht<entry.cost) return false;
  if(d.type==="minion") return fieldCount(G.p[o])<FIELD_MAX;
  if(d.type==="weapon") return true;
  if(d.target) return spellHasTarget(o,d.target);
  return true; }
function hasAttackTarget(a,o){ const en=G.p[1-o]; if(canTargetHero(a,1-o)) return true; return allUnits(en).some(u=>!u.stealth && canAttackTarget(a,u)); }
/* ไม่เหลือตาเดินแล้ว (ลงการ์ด/ใช้พลัง/โจมตีไม่ได้) */
function noMoreActions(o){ const p=G.p[o];
  if(p.hand.some(e=>canPlayCard(o,e))) return false;
  if(!p.powerUsed && p.baht>=2 && (!p.power.powerTarget || spellHasTarget(o,p.power.powerTarget))) return false;
  const atks=allUnits(p).filter(canUnitAttack); if(p.weapon && p.hero.canAttack && p.hero.atk>0) atks.push(p.hero);
  return !atks.some(a=>hasAttackTarget(a,o)); }

/* spell target validity (สเปลล์ข้ามทัพได้) */
function spellValid(type, target, ownerIdx){
  if(type==="friendlyUnit") return !target.isHero && target.owner===ownerIdx;
  if(type==="enemyUnit") return !target.isHero && target.owner!==ownerIdx && !target.stealth;
  if(type==="enemyChar"){ if(target.isHero) return target.owner!==ownerIdx && !G.p[target.owner].immune && !frontWall(G.p[target.owner]); return target.owner!==ownerIdx && !target.stealth; }
  if(type==="anyUnit") return !target.isHero && (target.owner===ownerIdx || !target.stealth);
  return false; }

/* =================== PLAY =================== */
function onCardClick(o,i){ if(o!==G.turn||G.over||(MODE==="ai"&&G.turn===1)) return;
  const entry=G.p[o].hand[i]; const def=CARDS[entry.id];
  if(G.p[o].baht<entry.cost){ log("เงินไม่พอ"); return; }
  SEL=null;
  if(def.type==="minion"){ if(fieldCount(G.p[o])>=FIELD_MAX){ log(`สนามเต็ม (สูงสุด ${FIELD_MAX} ตัว)`); return; }
    PLACING=(PLACING&&PLACING.handIndex===i)?null:{handIndex:i}; PENDING=null; render(); return; }
  if(def.type==="weapon"){ pay(o,entry); G.p[o].hand.splice(i,1); equipWeapon(o,entry.id); finishPlay(o); return; }
  // spell
  if(def.target){ PENDING={kind:"spell",handIndex:i,owner:o,ttype:def.target}; PLACING=null; render(); return; }
  pay(o,entry); G.p[o].hand.splice(i,1); log(`${G.p[o].name} ใช้ ${def.name}`); if(def.spell) def.spell(o,null); finishPlay(o); }

function pay(o,entry){ G.p[o].baht-=entry.cost; if(typeof SFX!=="undefined"){ if(entry.id==="coin") SFX.coin(); else SFX.cardPlay(); } }
function finishPlay(o){ PENDING=null; PLACING=null; SEL=null; MOVING=null; recomputeAuras(); cleanupDeaths(); if(!checkWin()) render(); }

function executeMove(targetLine,targetIndex){
  if(!MOVING||G.turn!==MOVING.owner) return;
  const p=G.p[MOVING.owner];
  const srcIdx=p[MOVING.srcLine].findIndex(m=>m&&m.uid===MOVING.uid);
  if(srcIdx<0||p[targetLine][targetIndex]!==null){ MOVING=null; render(); return; }
  const m=p[MOVING.srcLine][srcIdx];
  if(!m.canMove){ MOVING=null; render(); return; }
  p[MOVING.srcLine][srcIdx]=null; m.line=targetLine; p[targetLine][targetIndex]=m;
  m.canAttack=false; m.canMove=false;
  const dRepos=CARDS[m.cardId]; if(dRepos.onReposition&&!m.silenced) dRepos.onReposition(MOVING.owner,m);
  log(`${p.name} ย้าย ${m.name} ไป${targetLine==="front"?"ทัพหน้า":"ทัพหลัง"} (สูญเสียสิทธิการตี)`);
  MOVING=null; SEL=null; recomputeAuras(); cleanupDeaths(); if(!checkWin()) render(); }

function placeMinion(line,index){ if(!PLACING) return; const o=G.turn; const p=G.p[o]; const i=PLACING.handIndex; const entry=p.hand[i]; const def=CARDS[entry.id];
  if(p[line][index]){ log("พื้นที่นี้มียูนิตอยู่แล้ว"); return; }
  if(fieldCount(p)>=FIELD_MAX){ log(`สนามเต็ม (สูงสุด ${FIELD_MAX} ตัว)`); return; }
  if(p.baht<entry.cost){ log("เงินไม่พอ"); return; }
  pay(o,entry); p.hand.splice(i,1);
  const inst=makeInstance(entry.id,o); inst.line=line;
  inst.canAttack=inst.charge||(line==="back"&&allUnits(G.p[o]).some(m=>CARDS[m.cardId].auraBackCharge&&!m.silenced));
  p[line][index]=inst;
  log(`${p.name} วาง ${def.name} (${line==="front"?"ทัพหน้า":"ทัพหลัง"})`);
  if(def.general) buffNeighbors(inst,1,1);
  if(def.battlecry){
    if(def.battlecryTarget && spellHasTarget(o,def.battlecryTarget)){
      PENDING={kind:"battlecry",cardId:entry.id,inst,owner:o,ttype:def.battlecryTarget};
      PLACING=null; SEL=null; recomputeAuras(); render(); return;
    }
    def.battlecry(o,null);
  }
  finishPlay(o); }

function equipWeapon(o,id){ const d=CARDS[id]; G.p[o].weapon={name:d.name,art:d.art,atk:d.atk,dur:d.dur,lifesteal:(d.kw||[]).includes("lifesteal"),img:id};
  G.p[o].hero.atk=d.atk+(G.p[o].hero.frenzy||0); G.p[o].hero.canAttack=true; log(`${G.p[o].name} ถืออาวุธ ${d.name}`); }

function useHeroPower(o,target){ const p=G.p[o]; if(p.powerUsed){ log("ใช้พลังไปแล้ว"); return; } if(p.baht<2){ log("เงินไม่พอ"); return; }
  if(p.power.powerTarget && !target){ PENDING={kind:"power",owner:o,ttype:p.power.powerTarget}; render(); return; }
  p.baht-=2; p.powerUsed=true; log(`${p.name} ใช้พลัง: ${p.power.hpName}`);
  if(o!==viewer() && typeof announce==="function") announce(p.cls+"-hero-power","⚡ "+p.power.hpName,p.power.hpDesc,p.cls);
  p.power.power(o,target); finishPlay(o); }

/* =================== COMBAT =================== */
function doAttack(attacker,target){ const eatk=effAtk(attacker);
  const isHeroAtt=!!attacker.isHero;
  const okAtk = isHeroAtt ? (attacker.canAttack && eatk>0) : canUnitAttack(attacker);
  if(!okAtk){ log(isHeroAtt?"ฮีโร่โจมตีไม่ได้":(attacker.line==="back"?"ตัวตีใกล้ในทัพหลังโจมตีไม่ได้":"ยังโจมตีไม่ได้")); return; }
  if(!canAttackTarget(attacker,target)){
    let why="เลือกเป้าหมายนี้ไม่ได้";
    if(target.isHero){ if(G.p[target.owner].immune) why="ฮีโร่ศัตรูเป็นอมตะอยู่ (มีพี่มาก)"; else if(frontWall(G.p[target.owner])) why="ต้องเคลียร์ทัพหน้าศัตรูก่อนถึงตีฮีโร่ได้"; }
    else if(target.stealth) why="ยูนิตล่องหน เล็งไม่ได้";
    else if(target.line==="back" && frontWall(G.p[target.owner]) && !attacker.assassin) why="ต้องเคลียร์ทัพหน้าก่อนถึงตีทัพหลังได้";
    else why="ต้องจัดการตัว 'คุ้มกัน' ก่อน";
    log(why); return; }
  const aCls=G.p[isHeroAtt?(G.p[0].hero===attacker?0:1):attacker.owner].cls;
  lungeAnim(isHeroAtt?("hero"+attacker.owner):("m"+attacker.uid), target.isHero?("hero"+target.owner):("m"+target.uid), aCls);
  if(typeof SFX!=="undefined") SFX.attack(aCls);
  const wpn=isHeroAtt?G.p[attacker.owner].weapon:null;
  const lifesteal=isHeroAtt?!!(wpn&&wpn.lifesteal):attacker.lifesteal; const atkName=isHeroAtt?G.p[attacker.owner].name:attacker.name;
  const fromBack = !isHeroAtt && attacker.line==="back";   // ยิงจากทัพหลัง = ไม่โดนสวนกลับ
  if(!isHeroAtt) attacker.stealth=false;
  attacker.canAttack=false; if(!isHeroAtt) attacker.canMove=false;
  if(!isHeroAtt){ const _ao=attacker.owner; allUnits(G.p[_ao]).forEach(m=>{ const d=CARDS[m.cardId]; if(d.onAllyAttack&&!m.silenced) d.onAllyAttack(_ao,m,attacker); }); }
  if(target.isHero){ dealDamage(target,eatk); if(lifesteal) healHero(attacker.owner,eatk); log(`${atkName} ตีฮีโร่ ${eatk}`); }
  else { if(!isHeroAtt) target._killer=attacker; const back=effAtk(target); const hadShield=target.shield;
    const prevTargetHp=target.hp;
    dealDamage(target,eatk); if(lifesteal&&!hadShield) healHero(attacker.owner,eatk);
    if(fromBack){ floatText(attacker.uid,"Snipe!","#9fe8ff"); }
    else { dealDamage(attacker,back); if(target.lifesteal&&back>0) healHero(target.owner,back); }
    if(!isHeroAtt && target.hp<=0 && G.p[attacker.owner].cls==="human") moraleNeighbors(attacker);
    // Trample: excess to hero + one bonus attack (flag prevents chaining)
    if(!isHeroAtt && !hadShield && target.hp<=0 && CARDS[attacker.cardId].trample && target.line==="front" && !attacker._trampledThisTurn){
      const excess=eatk-prevTargetHp; if(excess>0){ log(`⚔️ ช้างศึกทะลุ! ความเสียหายส่วนเกิน ${excess}`); dealDamage(G.p[1-attacker.owner].hero,excess); }
      attacker._trampledThisTurn=true; attacker.canAttack=true; }
    // Overrun: chaining kills re-enable attack (canMove stays false)
    if(!isHeroAtt && target.hp<=0 && CARDS[attacker.cardId].overrun){ attacker.canAttack=true; floatText(attacker.uid,"Overrun!","#ff9944"); }
    log(`${atkName} ${fromBack?"ยิง":"ปะทะ"} ${target.name}`); }
  if(isHeroAtt){ triggerHeroAttack(attacker.owner);
    if(wpn){ wpn.dur--; if(wpn.dur<=0){ G.p[attacker.owner].weapon=null; G.p[attacker.owner].hero.atk=(G.p[attacker.owner].hero.frenzy||0); log(`${atkName} อาวุธพัง`); } } }
  SEL=null; recomputeAuras(); cleanupDeaths(); if(!checkWin()) render(); }

/* =================== TURNS =================== */
function startTurn(o){ const p=G.p[o]; if(o===0){ if(G.started) G.round++; G.started=true; }
  p.maxBaht=Math.min(10,p.maxBaht+1); p.baht=p.maxBaht; p.powerUsed=false;
  p.hero.frenzy=p.hero.frenzyNext||0; p.hero.frenzyNext=0; p.hero.atk=(p.weapon?p.weapon.atk:0)+p.hero.frenzy; p.hero.canAttack=p.hero.atk>0;
  allUnits(p).forEach(m=>{ m.canAttack=true; m.canMove=true; delete m._trampledThisTurn; }); G.deathsThisTurn=0;
  p._sangRevived=false; p._yoiUsed=false;
  drawCard(o,1); log(`— เทิร์น ${p.name} (${p.baht} บาท) —`); recomputeAuras(); if(checkWin()) return; render(); startTimer();
  if(MODE==="ai"&&o===1) setTimeout(aiTurn,700); }

function endTurn(){ if(G.over) return; if(MODE==="ai"&&G.turn===1) return;
  if(typeof SFX!=="undefined") SFX.endTurn();
  stopTimer();
  if(PENDING && PENDING.kind==="battlecry"){ const def=CARDS[PENDING.cardId]; if(def.battlecry) def.battlecry(PENDING.owner,null); }
  triggerEndTurn(G.turn); recomputeAuras(); if(checkWin()) return;
  clearTemp(G.turn);
  allUnits(G.p[G.turn]).forEach(m=>{ m.canAttack=true; m.canMove=true; });
  SEL=null;PENDING=null;PLACING=null;DRAG=null;MOVING=null; G.turn=1-G.turn;
  if(MODE==="hotseat") showPassScreen(); else startTurn(G.turn); }

/* =================== AI =================== */
function aiTurn(){ if(G.over) return; const o=1; let safety=0, acted=true;
  while(acted && safety++<40){ acted=false; const p=G.p[o]; let bi=-1,bc=-1;
    p.hand.forEach((e,i)=>{ const d=CARDS[e.id]; if(e.cost<=p.baht && e.cost>bc){
      if(d.type==="minion" && fieldCount(p)>=FIELD_MAX) return;
      if(d.type==="minion" && d.battlecryTarget && !aiSpellTarget(d.battlecryTarget)) return;
      if(d.target && !aiSpellTarget(d.target)) return; bi=i; bc=e.cost; } });
    if(bi>=0){ const e=p.hand[bi]; const d=CARDS[e.id];
      if(d.type==="minion"){ let line=(d.ranged||d.cannotAttack||d.assassin)?"back":"front"; if(!canPlace(p,line)) line=(line==="front"?"back":"front"); const idx=p[line].indexOf(null);
        pay(o,e); p.hand.splice(bi,1); const inst=makeInstance(e.id,o); inst.line=line;
        inst.canAttack=inst.charge||(line==="back"&&allUnits(G.p[o]).some(m=>CARDS[m.cardId].auraBackCharge&&!m.silenced));
        p[line][idx]=inst;
        log(`${p.name} วาง ${d.name}`);
        if(d.general) buffNeighbors(inst,1,1);
        if(d.battlecry){ const tg=d.battlecryTarget?aiSpellTarget(d.battlecryTarget):null; d.battlecry(o,tg); }
        recomputeAuras(); cleanupDeaths(); }
      else if(d.type==="weapon"){ pay(o,e); p.hand.splice(bi,1);
        if(typeof announce==="function") announce(e.id,"⚔️ "+d.name,d.desc||"",p.cls);
        equipWeapon(o,e.id); }
      else { const tg=d.target?aiSpellTarget(d.target):null; pay(o,e); p.hand.splice(bi,1); log(`${p.name} ใช้ ${d.name}`);
        if(typeof announce==="function") announce(e.id,"🔮 "+d.name,d.desc||"",p.cls);
        if(d.spell) d.spell(o,tg); recomputeAuras(); cleanupDeaths(); }
      acted=true; if(checkWin()) return; } }
  const p=G.p[o]; if(!p.powerUsed && p.baht>=2){ if(p.power.powerTarget){ const tg=aiSpellTarget(p.power.powerTarget); if(tg) useHeroPower(o,tg); } else useHeroPower(o); }
  if(G.over) return; render(); setTimeout(()=>aiAttacks(o),500); }

function aiSpellTarget(type){ const me=G.p[1], en=G.p[0];
  if(type==="friendlyUnit"){ const u=allUnits(me); return u.length?u.reduce((a,b)=>effAtk(b)>effAtk(a)?b:a):null; }
  if(type==="enemyUnit"){ const u=allUnits(en).filter(x=>!x.stealth); return u.length?u.reduce((a,b)=>b.hp<a.hp?b:a):null; }
  if(type==="enemyChar"){ const u=allUnits(en).filter(x=>!x.stealth); if(u.length) return u.reduce((a,b)=>b.hp<a.hp?b:a); return (!en.immune&&!frontWall(en))?en.hero:null; }
  if(type==="anyUnit"){ const u=allUnits(en).filter(x=>!x.stealth); return u.length?u.reduce((a,b)=>b.hp<a.hp?b:a):null; }
  return null; }

function aiScoreTarget(attacker, target){
  if(target.isHero) return effAtk(attacker); // face damage = ATK value
  let score = target.atk * 3; // remove threats
  if(target.hp <= effAtk(attacker)) score += 150; // kill bonus
  if(target.taunt) score += 5;
  if(CARDS[target.cardId].endTurn || CARDS[target.cardId].auraImmune) score += 20; // remove dangerous aura/endturn units
  return score; }

function aiAttacks(o){ if(G.over) return;
  const enemy=1-o;
  // back-row ranged/assassin first (snipe, no retaliation), then strongest attackers
  const list=allUnits(G.p[o]).filter(canUnitAttack);
  list.sort((a,b)=>{ const af=a.line==="back"&&(a.ranged||a.assassin), bf=b.line==="back"&&(b.ranged||b.assassin);
    if(af!==bf) return af?-1:1; return effAtk(b)-effAtk(a); });
  if(G.p[o].weapon && G.p[o].hero.canAttack && G.p[o].hero.atk>0) list.push(G.p[o].hero);
  for(const a of list){ if(G.over) return;
    const eatk=effAtk(a), enemyHero=G.p[enemy].hero;
    const enemyUnits=allUnits(G.p[enemy]).filter(u=>!u.stealth && canAttackTarget(a,u));
    // always check lethal first
    if(canTargetHero(a,enemy) && enemyHero.hp<=eatk){ doAttack(a,enemyHero); continue; }
    // score all valid targets
    let best=null, bestScore=-1;
    for(const u of enemyUnits){ const s=aiScoreTarget(a,u); if(s>bestScore){ bestScore=s; best=u; } }
    let target=null;
    if(best && (best.hp<=eatk || best.atk>=3 || !canTargetHero(a,enemy))) target=best;
    else if(canTargetHero(a,enemy)) target=enemyHero; // go face if no good trade
    else target=best;
    if(target) doAttack(a,target); }
  if(G.over) return; triggerEndTurn(o); recomputeAuras(); cleanupDeaths(); if(checkWin()) return; clearTemp(o);
  setTimeout(()=>{ if(G.over) return; G.turn=0; startTurn(0); },500); }

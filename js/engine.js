"use strict";

/* =================== STATE =================== */
let G=null, uidCounter=1, SEL=null, PENDING=null, PLACING=null, DRAG=null, MOVING=null, MODE="ai", chosen=[];
let TIMER=null, timeLeft=90;
const TURN_SECONDS=90;
function newPlayer(cls,name){ const h=HEROES[cls];
  return { cls,name, hero:{isHero:true,owner:null,hp:30,maxHp:30,atk:0,canAttack:false,frenzy:0,frenzyNext:0},
    baht:0,maxBaht:0, deck:[],hand:[], front:new Array(FRONT_MAX).fill(null), back:new Array(BACK_MAX).fill(null),
    weapon:null, immune:false, power:h, powerUsed:false, fatigue:0, deadMinions:[], blockedLanes:{front:0,back:0}, auraBlockedLanes:{} }; }

function rand(a){ return a[Math.floor(Math.random()*a.length)]; }
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function allUnits(p){ return p.front.concat(p.back).filter(Boolean); }
function effAtk(m){ if(m.isHero) return m.atk; const base=m.atk+(m.auraAtk||0)+(m.tempAtk||0); return G&&G.p&&G.p[m.owner]&&G.p[m.owner].halfAtk ? Math.floor(base/2) : base; }
function fieldCount(p){ return allUnits(p).length; }
function canPlace(p,line){ return fieldCount(p)<FIELD_MAX && p[line].includes(null); }
// ตีใกล้ในทัพหลังโจมตีไม่ได้ · ตีไกล/ลอบสังหารในทัพหลังโจมตีได้
function canUnitAttack(m){ if(m.cannotAttack||m.auraCannotAttack) return false; if(m.line==="back" && !(m.ranged||m.assassin)) return false; return m.canAttack && effAtk(m)>0; }
function viewer(){ return MODE==="ai"?0:G.turn; }
const LOG_HISTORY=[];
function log(msg){ const el=document.getElementById("log"); const d=document.createElement("div"); d.textContent=msg;
  d.style.cursor="pointer"; d.title="คลิกเพื่อดูประวัติการต่อสู้ทั้งหมด";
  d.onclick=()=>{ if(typeof showLogHistory==="function") showLogHistory(); };
  el.prepend(d); while(el.children.length>24) el.removeChild(el.lastChild);
  LOG_HISTORY.push({round:(typeof G!=="undefined"&&G)?G.round:0, msg});
  if(LOG_HISTORY.length>400) LOG_HISTORY.shift(); }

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
  target.hp-=n; floatText(target.uid,"-"+n,"#ff5a5a"); if(n>=4) screenShake();
  if(n>0 && !target.silenced){ const cd=CARDS[target.cardId]; if(cd&&cd.onDamaged) cd.onDamaged(target.owner,target,n); } }
function addTerror(m,n){ m.terror=(m.terror||0)+n; floatText(m.uid,"😱+"+n,"#c39bff"); if(typeof SFX!=="undefined") SFX.terror(); }
function locate(unit){ for(const p of G.p) for(const line of ["front","back"]){ const i=p[line].indexOf(unit); if(i>=0) return {p,line,i}; } return null; }
function buffNeighbors(unit,a,h){ const L=locate(unit); if(!L) return; [L.p[L.line][L.i-1],L.p[L.line][L.i+1]].forEach(n=>{ if(n) buffMinion(n,a,h); }); }
// ขวัญกำลังใจจากการสังหาร = บัฟโจมตี "ชั่วคราว" (หมดเมื่อจบเทิร์น) กันบวกสะสมรัวๆ
function moraleNeighbors(unit){ const L=locate(unit); if(!L) return; [L.p[L.line][L.i-1],L.p[L.line][L.i+1]].forEach(n=>{ if(n){ n.tempAtk=(n.tempAtk||0)+1; floatText(n.uid,"+1 ขวัญ","#ffd24a"); } }); }
function clearTemp(o){ allUnits(G.p[o]).forEach(m=>{ m.tempAtk=0; delete m.doubleAttack; delete m._doubleUsed;
    if(m.moonless!==undefined){ m.moonless--; if(m.moonless<=0){ delete m.moonless; m.atk=CARDS[m.cardId].atk; } } });
  G.p[o].hand.forEach(e=>{ if(e.tempCost){ e.cost=CARDS[e.id]?CARDS[e.id].cost:e.cost; delete e.tempCost; } });
  // Decrement this player's lane blockades (temporary ones applied by enemy expire after their turn)
  const bl=G.p[o].blockedLanes; if(bl){ for(const ln of ["front","back"]) if(bl[ln]>0) bl[ln]--; } }
function pullToFront(unit){ const L=locate(unit); if(!L) return; if(L.line==="front") return; const idx=L.p.front.indexOf(null); if(idx<0) return; L.p[L.line][L.i]=null; unit.line="front"; L.p.front[idx]=unit; }

function silenceMinion(m){ if(!m||m.isHero) return; const d=CARDS[m.cardId];
  m.atk=d.atk; m.hp=Math.min(m.hp,d.hp); m.maxHp=d.hp;
  m.taunt=false; m.shield=false; m.stealth=false; m.lifesteal=false;
  m.ranged=false; m.assassin=false; m.charge=false; m.cannotAttack=false;
  m.auraAtk=0; m.tempAtk=0; m.terror=0; m.silenced=true; delete m.onAttacked; delete m.elusive; delete m.permBlockLane;
  floatText(m.uid,"เงียบ!","#c0c0c0"); }

function bounceToHand(target){ if(!target||target.isHero) return;
  const p=G.p[target.owner]; const L=locate(target); if(!L) return;
  L.p[L.line][L.i]=null;
  if(p.hand.length<10) p.hand.push({id:target.cardId, cost:CARDS[target.cardId].cost});
  else log(p.name+" มือเต็ม การ์ดหาย");
  floatText("hero"+target.owner,CARDS[target.cardId].name+" กลับมือ","#ffe066");
  log(CARDS[target.cardId].name+" กลับขึ้นมือ "+(target.owner===0?"เรา":"ศัตรู")); }

// ขโมยยูนิตศัตรูมาเป็นฝ่าย o (อำนาจเงินตราของออกญาวิชาเยนทร์)
function stealUnit(o,m){ if(!m||m.isHero) return false; if(fieldCount(G.p[o])>=FIELD_MAX) return false;
  const L=locate(m); if(!L) return false; L.p[L.line][L.i]=null;
  m.owner=o; m.canAttack=false; m.canMove=false;
  let line=m.line; let idx=G.p[o][line].indexOf(null);
  if(idx<0){ line=line==="front"?"back":"front"; idx=G.p[o][line].indexOf(null); }
  if(idx<0) return false; m.line=line; G.p[o][line][idx]=m; floatText(m.uid,"💰 ซื้อตัว!","#ffe066"); return true; }

function triggerMine(o,inst,line,idx){ if(!G.mines) return; const mi=G.mines.findIndex(m=>m.eLine===o&&m.line===line&&m.idx===idx); if(mi<0) return; G.mines.splice(mi,1); log(`💣 ทุ่นระเบิดยันต์ระเบิด! ${inst.name} รับ 3 ดาเมจ`); dealDamage(inst,3); floatText(inst.uid,"💣-3","#ff4400"); }
function summonInst(o,inst){ const p=G.p[o];
  for(const line of ["front","back"]){ if(fieldCount(p)>=FIELD_MAX) break;
    const idx=p[line].indexOf(null); if(idx<0) continue;
    inst.line=line; p[line][idx]=inst;
    triggerMine(o,inst,line,idx);
    if(line==="back"&&!inst.canAttack&&allUnits(p).some(m=>m!==inst&&CARDS[m.cardId].auraBackCharge&&!m.silenced)) inst.canAttack=true;
    return; } }

function drawCard(o,n){ const p=G.p[o];
  for(let i=0;i<n;i++){ if(p.deck.length===0){ p.fatigue++; if(!G.p[o].immune) p.hero.hp-=p.fatigue; const fatigueDisplay=G.p[o].immune?"อมตะ":"-"+p.fatigue; const fatigueColor=G.p[o].immune?"#9fe8ff":"#ff5a5a"; log(`${p.name} การ์ดหมดกอง ได้รับความเสียหายจากความเหนื่อยล้า ${p.fatigue}`); floatText("hero"+o,fatigueDisplay,fatigueColor); continue; }
    if(p.hand.length>=10){ p.deck.pop(); log(`${p.name} มือเต็ม การ์ดถูกเผา`); continue; }
    const id=p.deck.pop(); p.hand.push({id, cost:CARDS[id].cost}); } }

function recomputeAuras(){
  for(const p of G.p){ p.immune=false; p.machineForge=false; p.locked=false; p.halfAtk=false; p.auraBlockedLanes={};
    for(const m of allUnits(p)){ m.auraAtk=0; m.auraTaunt=false; m.elusive=false; m.auraCannotAttack=false; } }
  for(const p of G.p) for(const m of allUnits(p)){ if(CARDS[m.cardId].auraHalfEnemyAtk && !m.silenced) G.p[1-m.owner].halfAtk=true; }
  // Razadarit permanent lane blockade
  for(const p of G.p) for(const m of allUnits(p)){ if(m.permBlockLane && !m.silenced) G.p[1-m.owner].auraBlockedLanes[m.permBlockLane]=true; }
  for(const p of G.p){ for(const line of ["front","back"]){ p[line].forEach((m,i)=>{ if(!m) return; const d=CARDS[m.cardId];
    if(d.formation && !m.silenced) d.formation(m,p,line,i);
    if(d.auraImmune && !m.silenced) p.immune=true;
    if(d.auraForge && !m.silenced) p.machineForge=true; }); } }
  // ออร่าสะกดทัพ (ขุนพันธ์): ฝ่ายตรงข้ามสลับตำแหน่งไม่ได้ + ถูกเปิดล่องหนถาวร
  for(let o=0;o<2;o++){ if(allUnits(G.p[o]).some(m=>CARDS[m.cardId].auraLockdown && !m.silenced)){
    const en=G.p[1-o]; en.locked=true; allUnits(en).forEach(u=>{ if(u.stealth) u.stealth=false; }); } }
  // Bayinnaung: allied soldiers get +2 auraAtk + auraTaunt
  for(const p of G.p) for(const m of allUnits(p)){
    if(CARDS[m.cardId].auraBuffSoldiers && !m.silenced){
      allUnits(p).forEach(u=>{ if(!u.silenced && CARDS[u.cardId].tag==="soldier"){ u.auraAtk+=2; u.auraTaunt=true; } }); } }
  // Shinsawbu: enemies in blockaded lanes get auraCannotAttack
  for(const p of G.p) for(const m of allUnits(p)){
    if(CARDS[m.cardId].auraSiegeDisarm && !m.silenced){
      const ep=G.p[1-m.owner];
      for(const ln of ["front","back"]){
        if((ep.blockedLanes?.[ln]||0)>0||ep.auraBlockedLanes?.[ln]) ep[ln].filter(Boolean).forEach(u=>{ u.auraCannotAttack=true; }); } } }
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
      if(m.hp<=0){ if(m._subjugated){ arr[idx]=null; continue; }
        G.deathsThisTurn=(G.deathsThisTurn||0)+1; const d=CARDS[m.cardId];
        log((m._panic?"😱 ":"💥 ")+m.name+(m._panic?" สติแตก!":" ถูกทำลาย"));
        if(typeof SFX!=="undefined") SFX.unitDeath();
        arr[idx]=null;
        if(m.cardId==="barricade"){ const di=G.p[o].hand.findIndex(c=>c.id==="dismantle_order"); if(di!==-1){ G.p[o].hand.splice(di,1); log("⚒️ คำสั่งรื้อถอนหมดความหมาย — หายไปจากมือ"); } }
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
function canTargetHero(attacker,o){ if(attacker&&!attacker.isHero&&!attacker.silenced&&CARDS[attacker.cardId]?.noHeroAttack) return false; const def=G.p[o]; if(def.immune) return false; return !frontWall(def); }
function canTargetUnit(attacker,t){ const def=G.p[t.owner]; if(t.stealth) return false;
  if(attacker.assassin) return true; // ลอบสังหาร: ทะลุทัพหน้าไปเก็บทัพหลัง + ข้ามคุ้มกัน
  if(!attacker.isHero && !attacker.silenced && CARDS[attacker.cardId].reach){
    // Reach: can target any row, but taunt still applies globally
    const allVis=[...def.front,...def.back].filter(u=>u&&!u.stealth);
    const tauntUs=allVis.filter(u=>u.taunt||u.auraTaunt); return tauntUs.length ? !!(t.taunt||t.auraTaunt) : true; }
  const front=def.front.filter(u=>u&&!u.stealth);
  if(front.length){ // ทัพหน้ายังอยู่ = ปกป้องทั้งทัพหลังและฮีโร่ ตีได้แค่ทัพหน้า
    if(t.line!=="front") return false; const tt=front.filter(u=>u.taunt||u.auraTaunt); if(tt.length) return !!(t.taunt||t.auraTaunt); return true; }
  // ทัพหน้าโล่งแล้ว = เลือกตีทัพหลังได้ (หรือพุ่งใส่ฮีโร่)
  if(t.line!=="back") return false; const back=def.back.filter(u=>u&&!u.stealth); const tt=back.filter(u=>u.taunt||u.auraTaunt); if(tt.length) return !!(t.taunt||t.auraTaunt); return true; }
function canAttackTarget(attacker,target){ if(target.isHero) return canTargetHero(attacker,target.owner); if(target.owner===attacker.owner) return false; return canTargetUnit(attacker,target); }

/* การ์ดในมือนี้เล่นได้ตอนนี้ไหม (จ่ายไหว + มีที่วาง/มีเป้าหมาย) */
function spellHasTarget(o,ttype){ const me=G.p[o],en=G.p[1-o];
  if(ttype==="friendlyUnit") return allUnits(me).length>0;
  if(ttype==="enemyUnit") return allUnits(en).some(u=>!u.stealth && !u.elusive);
  if(ttype==="enemyUnitAny") return allUnits(en).length>0;
  if(ttype==="enemyChar") return allUnits(en).some(u=>!u.stealth) || (!en.immune && !frontWall(en));
  if(ttype==="anyUnit") return allUnits(me).length>0 || allUnits(en).some(u=>!u.stealth);
  if(ttype==="ownBarricade") return allUnits(me).some(u=>u.cardId==="barricade");
  if(ttype==="anyBarricade") return G.p.some(pp=>allUnits(pp).some(u=>u.cardId==="barricade"));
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
  if(type==="ownBarricade") return !target.isHero && target.owner===ownerIdx && target.cardId==="barricade";
  if(type==="anyBarricade") return !target.isHero && target.cardId==="barricade";
  if(type==="friendlyUnit") return !target.isHero && target.owner===ownerIdx;
  if(type==="enemyUnit") return !target.isHero && target.owner!==ownerIdx && !target.stealth && !target.elusive;
  if(type==="enemyUnitAny") return !target.isHero && target.owner!==ownerIdx;   // เจาะล่องหน/คุ้มกัน (ดวล)
  if(type==="enemyChar"){ if(target.isHero) return target.owner!==ownerIdx && !G.p[target.owner].immune && !frontWall(G.p[target.owner]); return target.owner!==ownerIdx && !target.stealth && !target.elusive; }
  if(type==="anyUnit") return !target.isHero && (target.owner===ownerIdx || !target.stealth);
  return false; }

function triggerOnEnemyPlay(caster, cost){
  allUnits(G.p[1-caster]).slice().forEach(m=>{ const d=CARDS[m.cardId]; if(d.onEnemyPlay&&!m.silenced) d.onEnemyPlay(1-caster,m,cost); }); }

/* =================== PLAY =================== */
function onCardClick(o,i){ if(typeof _suppressClick!=="undefined"&&_suppressClick){ _suppressClick=false; return; } if(typeof consumePeek==="function"&&consumePeek()) return; if(o!==G.turn||G.over||(MODE==="ai"&&G.turn===1)) return;
  const entry=G.p[o].hand[i]; const def=CARDS[entry.id];
  if(G.p[o].baht<entry.cost){ log("เงินไม่พอ"); return; }
  SEL=null;
  if(def.type==="minion"){ if(fieldCount(G.p[o])>=FIELD_MAX){ log(`สนามเต็ม (สูงสุด ${FIELD_MAX} ตัว)`); return; }
    PLACING=(PLACING&&PLACING.handIndex===i)?null:{handIndex:i}; PENDING=null; render(); return; }
  if(def.type==="weapon"){ pay(o,entry); G.p[o].hand.splice(i,1); (G.p[o].cardsPlayedThisTurn||=[]).push(entry.id); triggerOnEnemyPlay(o,entry.cost); equipWeapon(o,entry.id); finishPlay(o); return; }
  // spell
  if(def.target){ PENDING={kind:"spell",handIndex:i,owner:o,ttype:def.target,cost:entry.cost}; PLACING=null; render(); return; }
  pay(o,entry); G.p[o].hand.splice(i,1); (G.p[o].cardsPlayedThisTurn||=[]).push(entry.id); triggerOnEnemyPlay(o,entry.cost); log(`${G.p[o].name} ใช้ ${def.name}`); if(def.spell) def.spell(o,null); finishPlay(o); }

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

function captureUnit(o, target){
  const h=G.p[o].hand; if(h.length>=10) return 0;
  const loc=locate(target); if(!loc) return 0;
  const origHp=target.maxHp;
  h.push({id:target.cardId,cost:1,prisoner:true});
  loc.p[loc.line][loc.i]=null;
  floatText(target.uid,"กวาดต้อน!","#d4af37"); log(`${target.name} ถูกกวาดต้อน!`);
  return origHp; }

function blockadeLane(playerIdx, lane, turns){
  const bl=G.p[playerIdx].blockedLanes; if(!bl) G.p[playerIdx].blockedLanes={front:0,back:0};
  G.p[playerIdx].blockedLanes[lane]=(G.p[playerIdx].blockedLanes[lane]||0)+turns;
  floatText("hero"+playerIdx,"🚫 ปิดล้อม!","#d4af37");
  log(`เลน${lane==="front"?"ทัพหน้า":"ทัพหลัง"}ของ${G.p[playerIdx].name}ถูกปิดล้อม!`); }

function triggerOnPrisonerPlay(o){
  allUnits(G.p[1-o]).slice().forEach(m=>{ const d=CARDS[m.cardId]; if(d.onPrisonerPlay&&!m.silenced) d.onPrisonerPlay(1-o,m); }); }

function placeMinion(line,index){ if(!PLACING) return; const o=G.turn; const p=G.p[o]; const i=PLACING.handIndex; const entry=p.hand[i]; const def=CARDS[entry.id];
  if(p[line][index]){ log("พื้นที่นี้มียูนิตอยู่แล้ว"); return; }
  if(fieldCount(p)>=FIELD_MAX){ log(`สนามเต็ม (สูงสุด ${FIELD_MAX} ตัว)`); return; }
  if(p.baht<entry.cost){ log("เงินไม่พอ"); return; }
  // Lane blockade check
  const bl=p.blockedLanes; const abl=p.auraBlockedLanes;
  if((bl&&(bl[line]||0)>0)||(abl&&abl[line])){ log(`เลน${line==="front"?"ทัพหน้า":"ทัพหลัง"}ถูกปิดล้อม! วางยูนิตไม่ได้`); return; }
  pay(o,entry); p.hand.splice(i,1); (p.cardsPlayedThisTurn||=[]).push(entry.id); triggerOnEnemyPlay(o,entry.cost);
  const inst=makeInstance(entry.id,o); inst.line=line;
  // Prisoner stat override: captured units become 1/1
  if(entry.prisoner){ inst.atk=1; inst.hp=1; inst.maxHp=1; }
  inst.canAttack=inst.charge||(line==="back"&&allUnits(G.p[o]).some(m=>CARDS[m.cardId].auraBackCharge&&!m.silenced));
  p[line][index]=inst;
  recomputeAuras(); if(typeof render==="function"){
    render();
    const _se=document.getElementById("m"+inst.uid);
    if(_se){ _se.classList.add("anim-summon"); setTimeout(()=>_se.classList.remove("anim-summon"),420); } }
  triggerMine(o,inst,line,index);
  if(entry.prisoner){
    triggerOnPrisonerPlay(o);
    allUnits(G.p[o]).slice().forEach(m=>{ const d=CARDS[m.cardId]; if(d.onOwnPrisonerPlay&&!m.silenced) d.onOwnPrisonerPlay(o,m,inst); });
  }
  log(`${p.name} วาง ${def.name} (${line==="front"?"ทัพหน้า":"ทัพหลัง"})${entry.prisoner?" [เชลย 1/1]":""}`);
  if(line==="back" && !inst.ranged && !inst.assassin && !inst.cannotAttack) log(`⚠️ ${def.name} เป็นตัวตีใกล้ — อยู่ทัพหลังจะโจมตีไม่ได้ (ย้ายมาทัพหน้าเพื่อตี)`);
  if(def.general) buffNeighbors(inst,1,1);
  if(def.battlecry){
    if(def.battlecryTarget==="emptyEnemySlot"){
      const ep=G.p[1-o];
      if(["front","back"].some(ln=>ep[ln].includes(null))&&fieldCount(ep)<FIELD_MAX){
        PENDING={kind:"emptySlot",owner:o,isBattlecry:true,cardId:entry.id,inst};
        PLACING=null; SEL=null; recomputeAuras(); render(); return;
      }
    } else if(def.battlecryTarget && spellHasTarget(o,def.battlecryTarget)){
      PENDING={kind:"battlecry",cardId:entry.id,inst,owner:o,ttype:def.battlecryTarget};
      PLACING=null; SEL=null; recomputeAuras(); render(); return;
    } else {
      def.battlecry(o,null,inst);
    }
  }
  finishPlay(o); }

function equipWeapon(o,id){ const d=CARDS[id]; G.p[o].weapon={name:d.name,art:d.art,atk:d.atk,dur:d.dur,lifesteal:(d.kw||[]).includes("lifesteal"),img:id};
  G.p[o].hero.atk=d.atk+(G.p[o].hero.frenzy||0); G.p[o].hero.canAttack=true; log(`${G.p[o].name} ถืออาวุธ ${d.name}`); }

function useHeroPower(o,target){ const p=G.p[o]; if(p.powerUsed){ log("ใช้พลังไปแล้ว"); return; } if(p.baht<2){ log("เงินไม่พอ"); return; }
  if(p.power.powerTarget==="emptyEnemySlot"&&!target){ PENDING={kind:"emptySlot",owner:o}; render(); return; }
  if(p.power.powerTarget && !target){ PENDING={kind:"power",owner:o,ttype:p.power.powerTarget}; render(); return; }
  p.baht-=2; p.powerUsed=true; log(`${p.name} ใช้พลัง: ${p.power.hpName}`);
  if(o!==viewer() && typeof announce==="function") announce(p.cls+"-hero-power","⚡ "+p.power.hpName,p.power.hpDesc,p.cls);
  p.power.power(o,target); finishPlay(o); }

function resolveEmptySlot(line,idx,targetOwner){
  if(!PENDING||PENDING.kind!=="emptySlot") return;
  const o=PENDING.owner; const ep=G.p[targetOwner];
  if(ep[line][idx]){ log("ช่องนั้นมียูนิตอยู่แล้ว"); return; }
  if(fieldCount(ep)>=FIELD_MAX){ log("สนามศัตรูเต็มแล้ว"); return; }
  if(PENDING.isBattlecry){
    const def=CARDS[PENDING.cardId]; if(def.battlecry) def.battlecry(o,{isSlot:true,owner:targetOwner,line,idx},PENDING.inst);
    PENDING=null; recomputeAuras(); cleanupDeaths(); if(!checkWin()) render(); return;
  }
  const p=G.p[o]; p.baht-=2; p.powerUsed=true;
  log(`${p.name} ใช้พลัง: ${p.power.hpName}`);
  if(o!==viewer()&&typeof announce==="function") announce(p.cls+"-hero-power","⚡ "+p.power.hpName,p.power.hpDesc,p.cls);
  p.power.power(o,{isSlot:true,owner:targetOwner,line,idx}); finishPlay(o); }

/* =================== COMBAT =================== */
function doAttack(attacker,target){ const eatk=effAtk(attacker);
  const isHeroAtt=!!attacker.isHero;
  const okAtk = isHeroAtt ? (attacker.canAttack && eatk>0) : canUnitAttack(attacker);
  if(!okAtk){ log(isHeroAtt?"ฮีโร่โจมตีไม่ได้":(attacker.line==="back"?"ตัวตีใกล้ในทัพหลังโจมตีไม่ได้":"ยังโจมตีไม่ได้")); return; }
  if(!canAttackTarget(attacker,target)){
    let why="เลือกเป้าหมายนี้ไม่ได้";
    if(target.isHero){ if(G.p[target.owner].immune) why="ฮีโร่ศัตรูเป็นอมตะ"; else if(frontWall(G.p[target.owner])) why="ต้องเคลียร์ทัพหน้าศัตรูก่อนถึงตีฮีโร่ได้"; else if(!attacker.isHero&&CARDS[attacker.cardId]?.noHeroAttack&&!attacker.silenced) why="ยูนิตนี้โจมตีฮีโร่โดยตรงไม่ได้"; }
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
  if(!isHeroAtt&&attacker.doubleAttack&&!attacker._doubleUsed){ attacker._doubleUsed=true; attacker.canAttack=true; }
  if(!isHeroAtt){ const _ao=attacker.owner; allUnits(G.p[_ao]).forEach(m=>{ const d=CARDS[m.cardId]; if(d.onAllyAttack&&!m.silenced) d.onAllyAttack(_ao,m,attacker); }); }
  if(target.isHero){ dealDamage(target,eatk); if(lifesteal) healHero(attacker.owner,eatk); log(`${atkName} ตีฮีโร่ ${eatk}`); }
  else { if(!isHeroAtt) target._killer=attacker; const back=effAtk(target); const hadShield=target.shield;
    const prevTargetHp=target.hp;
    dealDamage(target,eatk); if(lifesteal&&!hadShield) healHero(attacker.owner,eatk);
    if(!hadShield && target.onAttacked) target.onAttacked(attacker);
    if(fromBack){ floatText(attacker.uid,"Snipe!","#9fe8ff"); }
    else { dealDamage(attacker,back); if(target.lifesteal&&back>0) healHero(target.owner,back); }
    if(!isHeroAtt && target.hp<=0 && G.p[attacker.owner].cls==="human") moraleNeighbors(attacker);
    // Trample: excess to hero + one bonus attack (flag prevents chaining)
    if(!isHeroAtt && !hadShield && target.hp<=0 && CARDS[attacker.cardId].trample && target.line==="front" && !attacker._trampledThisTurn){
      const excess=eatk-prevTargetHp; if(excess>0){ log(`⚔️ ช้างศึกทะลุ! ความเสียหายส่วนเกิน ${excess}`); dealDamage(G.p[1-attacker.owner].hero,excess); }
      attacker._trampledThisTurn=true; attacker.canAttack=true; }
    // Overrun: chaining kills re-enable attack (canMove stays false)
    if(!isHeroAtt && target.hp<=0 && CARDS[attacker.cardId].overrun){ attacker.canAttack=true; floatText(attacker.uid,"Overrun!","#ff9944"); }
    if(!isHeroAtt && !target.isHero && target.hp<=0 && attacker.hp>0 && !attacker.silenced && CARDS[attacker.cardId].conquest){ buffMinion(attacker,1,1); floatText(attacker.uid,"พิชิต! +1/+1","#d4af37"); }
    if(!isHeroAtt && !target.isHero && target.hp<=0 && !attacker.silenced && CARDS[attacker.cardId].subjugate && !CARDS[target.cardId].token){
      const h=G.p[attacker.owner].hand; if(h.length<10){ h.push({id:target.cardId,cost:1,prisoner:true}); target._subjugated=true;
        floatText(target.uid,"กวาดต้อน!","#d4af37"); log(`${attacker.name} กวาดต้อน ${target.name}!`); } }
    // stunOnHit: target loses attack ability this turn
    if(!isHeroAtt && CARDS[attacker.cardId].stunOnHit && !target.isHero && target.hp>0 && !target.silenced){ target.canAttack=false; floatText(target.uid,"หลงเสน่ห์!","#ff88cc"); }
    log(`${atkName} ${fromBack?"ยิง":"ปะทะ"} ${target.name}`);
    if(!isHeroAtt){ const _da=CARDS[attacker.cardId]; if(_da.onAttack&&!attacker.silenced) _da.onAttack(attacker.owner,attacker,target); } }
  if(isHeroAtt){ triggerHeroAttack(attacker.owner);
    if(wpn){ wpn.dur--; if(wpn.dur<=0){ G.p[attacker.owner].weapon=null; G.p[attacker.owner].hero.atk=(G.p[attacker.owner].hero.frenzy||0); log(`${atkName} อาวุธพัง`); } } }
  SEL=null; recomputeAuras();
  // Animate dying units before removing them from board
  { const _dEls=[];
    for(const _gp of G.p) for(const _ln of ["front","back"])
      for(const _m of _gp[_ln]) if(_m&&_m.hp<=0&&!_m._subjugated){
        const _de=document.getElementById("m"+_m.uid); if(_de){_de.classList.add("anim-die");_dEls.push(1);} }
    if(_dEls.length) setTimeout(()=>{ cleanupDeaths(); if(!checkWin()) render(); },440);
    else { cleanupDeaths(); if(!checkWin()) render(); } } }

/* =================== TURNS =================== */
function startTurn(o){ const p=G.p[o]; if(o===0){ if(G.started) G.round++; G.started=true; }
  p.maxBaht=Math.min(10,p.maxBaht+1); p.baht=p.maxBaht; p.powerUsed=false;
  p.hero.frenzy=p.hero.frenzyNext||0; p.hero.frenzyNext=0; p.hero.atk=(p.weapon?p.weapon.atk:0)+p.hero.frenzy; p.hero.canAttack=p.hero.atk>0;
  allUnits(p).forEach(m=>{ m.canAttack=true; m.canMove=true; delete m._trampledThisTurn; }); G.deathsThisTurn=0;
  p._sangRevived=false; p._yoiUsed=false; p.cardsPlayedThisTurn=[];
  drawCard(o,1); log(`— เทิร์น ${p.name} (${p.baht} บาท) —`); recomputeAuras(); if(checkWin()) return; render(); startTimer();
  if(MODE==="ai"&&o===1) setTimeout(aiTurn,700); }

function endTurn(){ if(G.over) return; if(MODE==="ai"&&G.turn===1) return;
  if(typeof SFX!=="undefined") SFX.endTurn();
  stopTimer();
  if(PENDING && PENDING.kind==="battlecry"){ const def=CARDS[PENDING.cardId]; if(def.battlecry) def.battlecry(PENDING.owner,null,PENDING.inst); }
  triggerEndTurn(G.turn); recomputeAuras(); if(checkWin()) return;
  clearTemp(G.turn);
  allUnits(G.p[G.turn]).forEach(m=>{ m.canAttack=true; m.canMove=true; });
  SEL=null;PENDING=null;PLACING=null;DRAG=null;MOVING=null; G.turn=1-G.turn;
  if(MODE==="hotseat") showPassScreen(); else startTurn(G.turn); }

/* =================== AI =================== */
function aiTurn(){ if(G.over) return; const o=1;
  function playNext(safety){
    if(G.over || safety>40) return aiFinishTurn(o);
    const p=G.p[o]; let bi=-1, bs=-1;
    p.hand.forEach((e,i)=>{ const d=CARDS[e.id]; if(e.cost>p.baht) return;
      if(d.type==="minion" && fieldCount(p)>=FIELD_MAX) return;
      if(d.type==="minion" && d.battlecryTarget && d.battlecryTarget!=="emptyEnemySlot" && !aiSpellTarget(d.battlecryTarget)) return;
      if(d.type==="minion" && d.battlecryTarget==="emptyEnemySlot" && !aiSpellTarget("emptyEnemySlot")) return;
      if(d.target && !aiSpellTarget(d.target)) return;
      const s=aiCardScore(o,e); if(s>bs){ bs=s; bi=i; } });
    if(bi<0) return aiFinishTurn(o);
    const e=p.hand[bi]; const d=CARDS[e.id];
    if(d.type==="minion"){
      let line=(d.ranged||d.cannotAttack||d.assassin)?"back":"front"; if(!canPlace(p,line)) line=(line==="front"?"back":"front");
      // AI blockade check
      const aibl=p.blockedLanes; const aiabl=p.auraBlockedLanes;
      if((aibl&&(aibl[line]||0)>0)||(aiabl&&aiabl[line])){ line=(line==="front"?"back":"front"); }
      if(!canPlace(p,line)){ return aiFinishTurn(o); }
      const idx=p[line].indexOf(null);
      pay(o,e); p.hand.splice(bi,1); (p.cardsPlayedThisTurn||=[]).push(e.id); triggerOnEnemyPlay(o,e.cost);
      const inst=makeInstance(e.id,o); inst.line=line;
      if(e.prisoner){ inst.atk=1; inst.hp=1; inst.maxHp=1; }
      inst.canAttack=inst.charge||(line==="back"&&allUnits(G.p[o]).some(m=>CARDS[m.cardId].auraBackCharge&&!m.silenced));
      p[line][idx]=inst; triggerMine(o,inst,line,idx);
      if(e.prisoner){
        triggerOnPrisonerPlay(o);
        allUnits(G.p[o]).slice().forEach(m=>{ const dm=CARDS[m.cardId]; if(dm.onOwnPrisonerPlay&&!m.silenced) dm.onOwnPrisonerPlay(o,m,inst); });
      }
      log(`${p.name} วาง ${d.name}`);
      if(d.general) buffNeighbors(inst,1,1);
      if(d.battlecry){ const tg=d.battlecryTarget?aiSpellTarget(d.battlecryTarget):null; d.battlecry(o,tg,inst); }
      recomputeAuras(); cleanupDeaths(); }
    else if(d.type==="weapon"){
      pay(o,e); p.hand.splice(bi,1); (p.cardsPlayedThisTurn||=[]).push(e.id);
      if(typeof announce==="function") announce(e.id,"⚔️ "+d.name,d.desc||"",p.cls);
      equipWeapon(o,e.id); }
    else {
      const tg=d.target?aiSpellTarget(d.target):null; pay(o,e); p.hand.splice(bi,1); (p.cardsPlayedThisTurn||=[]).push(e.id); log(`${p.name} ใช้ ${d.name}`);
      if(typeof announce==="function") announce(e.id,"🔮 "+d.name,d.desc||"",p.cls);
      if(d.spell) d.spell(o,tg); recomputeAuras(); cleanupDeaths(); }
    if(checkWin()) return;
    render(); setTimeout(()=>playNext(safety+1), 480); }
  playNext(0); }

function aiFinishTurn(o){
  if(G.over) return;
  aiReposition(o); if(G.over) return;
  const p=G.p[o]; if(!p.powerUsed && p.baht>=2){
    if(p.power.powerTarget==="emptyEnemySlot"){
      const hp=G.p[1-o]; let slot=null;
      for(const ln of ["front","back"]){ for(let i=0;i<hp[ln].length;i++){ if(!hp[ln][i]&&!slot){ slot={isSlot:true,owner:1-o,line:ln,idx:i}; } } }
      if(slot) useHeroPower(o,slot);
    } else if(p.power.powerTarget){ const tg=aiSpellTarget(p.power.powerTarget); if(tg) useHeroPower(o,tg); } else useHeroPower(o); }
  if(G.over) return; render(); setTimeout(()=>aiAttacks(o),500); }

/* เลือกการ์ดที่จะเล่นด้วยค่าคุ้มค่า (ไม่ใช่แพงสุดเสมอ): ramp coin ก่อน, removal เมื่อมีเป้า, taunt เมื่อตามหลังบอร์ด */
function aiCardScore(o,e){ const d=CARDS[e.id]; const p=G.p[o], en=G.p[1-o];
  if(e.id==="coin") return 99;                       // เล่น coin ก่อนเพื่อแรมป์
  let s=e.cost*2;                                     // tempo baseline: ใหญ่กว่า = ดีกว่า
  const enAtk=allUnits(en).reduce((a,b)=>a+effAtk(b),0);
  const myAtk=allUnits(p).reduce((a,b)=>a+effAtk(b),0);
  const enBoard=allUnits(en).filter(u=>!u.stealth).length;
  if(d.type==="spell"){
    if(d.target==="enemyUnit"||d.target==="enemyChar") s+= enBoard?6:-6;   // removal ต้องมีเป้า
    if(!d.target) s+=3;                                                    // draw/aoe เล่นได้เรื่อยๆ
  }
  if((d.kw||[]).includes("taunt") && enAtk>myAtk) s+=7;                    // ตั้งกำแพงเมื่อตามหลัง
  return s; }

/* AI ใช้ "วิถีโจร": ย้ายยูนิตที่มี onReposition เพื่อทริกเอฟเฟกต์ (ยกเว้นตัวคุ้มกัน เก็บไว้เป็นกำแพง) */
function aiReposition(o){ const p=G.p[o]; if(p.locked) return;   // ถูกสะกดทัพ (ขุนพันธ์) — ย้ายไม่ได้
  for(const m of allUnits(p).slice()){ const d=CARDS[m.cardId];
    if(!d.onReposition || !m.canMove || m.silenced || m.taunt) continue;
    const other=m.line==="front"?"back":"front"; const idx=p[other].indexOf(null); if(idx<0) continue;
    const src=p[m.line].indexOf(m); if(src<0) continue;
    p[m.line][src]=null; m.line=other; p[other][idx]=m; m.canAttack=false; m.canMove=false;
    log(`${p.name} ใช้วิถีโจร: ${m.name}`); d.onReposition(o,m);
    recomputeAuras(); cleanupDeaths(); if(checkWin()) return; } }

function aiSpellTarget(type){ const me=G.p[1], en=G.p[0];
  if(type==="friendlyUnit"){ const u=allUnits(me); return u.length?u.reduce((a,b)=>effAtk(b)>effAtk(a)?b:a):null; }
  if(type==="enemyUnit"){ const u=allUnits(en).filter(x=>!x.stealth); return u.length?u.reduce((a,b)=>b.hp<a.hp?b:a):null; }
  if(type==="enemyUnitAny"){ const u=allUnits(en); return u.length?u.reduce((a,b)=>effAtk(b)>effAtk(a)?b:a):null; }
  if(type==="enemyChar"){ const u=allUnits(en).filter(x=>!x.stealth); if(u.length) return u.reduce((a,b)=>b.hp<a.hp?b:a); return (!en.immune&&!frontWall(en))?en.hero:null; }
  if(type==="anyUnit"){ const u=allUnits(en).filter(x=>!x.stealth); return u.length?u.reduce((a,b)=>b.hp<a.hp?b:a):null; }
  if(type==="emptyEnemySlot"){ for(const ln of ["front","back"]) for(let i=0;i<en[ln].length;i++) if(!en[ln][i]) return {isSlot:true,owner:0,line:ln,idx:i}; return null; }
  if(type==="ownBarricade"){ return allUnits(me).find(u=>u.cardId==="barricade")||null; }
  return null; }

function onBarricadePlaced(targetOwner){
  const h=G.p[targetOwner].hand;
  if(h.length<10){ h.push({id:"dismantle_order",cost:1}); log(`⚒️ ${G.p[targetOwner].name} ได้รับ 'คำสั่งรื้อถอน'!`); } }

function aiScoreTarget(attacker, target){
  if(target.isHero) return effAtk(attacker); // face damage = ATK value
  let score = target.atk * 3; // remove threats
  if(target.hp <= effAtk(attacker)) score += 150; // kill bonus
  if(target.taunt) score += 5;
  if(CARDS[target.cardId].endTurn || CARDS[target.cardId].auraImmune) score += 20; // remove dangerous aura/endturn units
  return score; }

/* AI โจมตีทีละตัว (มีดีเลย์ระหว่างตัว) ให้เห็นชัดเจน ไม่ใช่ตีพรวดพร้อมกัน
   เลือกเป้าหมายใหม่ทุกสเต็ป เพราะกระดานเปลี่ยนหลังแต่ละการตี */
function aiPickAttack(o){ const enemy=1-o;
  const list=allUnits(G.p[o]).filter(canUnitAttack);
  list.sort((a,b)=>{ const af=a.line==="back"&&(a.ranged||a.assassin), bf=b.line==="back"&&(b.ranged||b.assassin);
    if(af!==bf) return af?-1:1; return effAtk(b)-effAtk(a); });
  if(G.p[o].weapon && G.p[o].hero.canAttack && G.p[o].hero.atk>0) list.push(G.p[o].hero);
  for(const a of list){
    const eatk=effAtk(a), enemyHero=G.p[enemy].hero;
    const enemyUnits=allUnits(G.p[enemy]).filter(u=>!u.stealth && canAttackTarget(a,u));
    if(canTargetHero(a,enemy) && enemyHero.hp<=eatk) return {a,target:enemyHero};   // lethal first
    let best=null,bestScore=-1;
    for(const u of enemyUnits){ const s=aiScoreTarget(a,u); if(s>bestScore){ bestScore=s; best=u; } }
    let target=null;
    if(best && (best.hp<=eatk || best.atk>=3 || !canTargetHero(a,enemy))) target=best;
    else if(canTargetHero(a,enemy)) target=enemyHero;   // ไม่มีเทรดดี → ตีหน้า
    else target=best;
    if(target) return {a,target}; }
  return null; }

function aiAttacks(o){ if(G.over) return; let steps=0;
  (function step(){ if(G.over) return;
    const pick=(steps++<40)?aiPickAttack(o):null;
    if(pick){ doAttack(pick.a,pick.target); if(G.over) return; setTimeout(step,620); return; }
    // ไม่มีการโจมตีต่อ → จบเทิร์น AI
    triggerEndTurn(o); recomputeAuras(); cleanupDeaths(); if(checkWin()) return; clearTemp(o);
    setTimeout(()=>{ if(G.over) return; G.turn=0; startTurn(0); },500);
  })(); }

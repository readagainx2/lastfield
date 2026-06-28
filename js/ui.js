"use strict";

/* =================== RENDER =================== */
function el(tag,cls,txt){ const e=document.createElement(tag); if(cls)e.className=cls; if(txt!=null)e.textContent=txt; return e; }
// ชื่อการ์ดยาว (มักเป็น Legendary ที่มีฉายา) → เติมคลาสย่อขนาดตัวอักษรกันล้นกรอบ
function nameCls(name){ const n=(name||"").length; return n>=30?" xlong":n>=21?" long":""; }
const ART_EXTS=["png","jpg","jpeg","webp","svg"];
const DECK_SIZE=30;
function maxCopies(id){ return CARDS[id].rarity==="legendary"?1:2; }
let DBK={ faction:"human", tab:"own", mana:null, search:"", page:0, deck:{}, name:"ทัพหน้าทะลวงฟัน", deckId:null };
let chosenDecks=[null,null];
let _dbkOnClose=null;
function buildArt(cardId,emoji,wrapClass,emojiClass){ const wrap=el("div",wrapClass); const img=document.createElement("img"); img.alt=""; let i=0;
  img.onerror=()=>{ if(++i<ART_EXTS.length) img.src="art/"+cardId+"."+ART_EXTS[i]; else { wrap.innerHTML=""; if(emojiClass) wrap.appendChild(el("div",emojiClass,emoji)); else wrap.textContent=emoji; } };
  img.src="art/"+cardId+"."+ART_EXTS[0]; wrap.appendChild(img); return wrap; }

function render(){ if(G.over) return; hideTip(); hidePreview();
  const me=viewer(), you=1-me;
  renderOppHand(you);
  renderHeroRow("topRow",you,false); renderHeroRow("botRow",me,true);
  renderLine("oppBack",you,"back",false); renderLine("oppFront",you,"front",false);
  renderLine("myFront",me,"front",true); renderLine("myBack",me,"back",true);
  renderHand(me);
  const _hint=PENDING?"🎯 เลือกเป้าหมาย":PLACING?"📍 เลือกช่องวาง":"";
  const _isMyTurn=G.turn===viewer();
  const _turnLabel=_isMyTurn?"🟢 เทิร์นของคุณ!":"⏳ รอเทิร์นศัตรู…";
  document.getElementById("turnInfo").innerHTML=`<div class="ti-round">รอบ ${G.round}</div><div class="ti-name${_isMyTurn?" my-turn-label":""}">${_turnLabel}${_hint?"<br><span class='ti-hint'>"+_hint+"</span>":""}</div>`;
  const et=document.getElementById("endturn"); const busy=(MODE==="ai"&&G.turn===1);
  et.classList.toggle("waiting",busy);
  const suggest = !busy && noMoreActions(G.turn);
  et.classList.toggle("suggest",suggest);
  et.textContent = busy?"AI กำลังคิด…" : suggest?"จบเทิร์น ➜":"จบเทิร์น";
  const hint=document.getElementById("hint");
  hint.textContent = MOVING?"คลิกช่อง (↕) เพื่อย้าย — จะหมดสิทธิโจมตีเทิร์นนี้": PLACING?"คลิกช่อง (+) ในทัพหน้า/ทัพหลังเพื่อวางยูนิต": PENDING?"คลิกเป้าหมายของคาถา/พลัง": "";
  updateAim();
}
function cur(){ return G.p[G.turn]; }

/* อัปเดตเฉพาะจุดที่เปลี่ยน (Targeted DOM Updates):
   ถ้าโครงสร้าง DOM ของแถวฮีโร่/ยูนิตยังตรงกับรอบก่อน (ผู้เล่นคนเดิม/ยูนิตตัวเดิม)
   จะแก้แค่ตัวเลข/คลาสที่เปลี่ยน ไม่ลบ-สร้างใหม่ทั้งหมด (กันภาพกระพริบและลด reflow) */
function renderHeroRow(id,o,isMe){ const row=document.getElementById(id);
  if(row._owner!==o){ row.innerHTML=""; row._owner=o; buildHeroRow(row,o,isMe); }
  updateHeroRow(row,o,isMe); }

function buildHeroRow(row,o,isMe){ const p=G.p[o];
  const left=el("div","hero-side");
  const bahtEl=el("div","baht baht-"+(isMe?"mine":"opp")); left.appendChild(bahtEl); row._baht=bahtEl;
  const deckEl=el("div","deckinfo");
  if(isMe){ deckEl.classList.add("clickable"); deckEl.onclick=()=>showDeckList(o); }
  left.appendChild(deckEl); row._deck=deckEl;
  const gvBtn=el("button","graveyard-btn","⚰️"); gvBtn.onclick=()=>showGraveyard(o); left.appendChild(gvBtn); row._gvBtn=gvBtn;
  row._hand = isMe?null:el("div","deckinfo");
  if(row._hand) left.appendChild(row._hand);
  row.appendChild(left);

  const h=el("div","hero "+p.cls); h.id="hero"+o; h.appendChild(buildArt("hero_"+p.cls,p.power.art,"hart"));
  h.appendChild(el("div","hname",p.power.name));
  const hpEl=el("div","hp"); h.appendChild(hpEl); row._hp=hpEl;
  h.onclick=()=>onHeroClick(o);
  // ชี้ค้างที่ฮีโร่ที่ถืออาวุธ เพื่อดูเอฟเฟกต์ของอาวุธ (เช่น ดูดวิญญาณ)
  h.onmouseenter=()=>{ if(G.p[o].weapon) showPreview(G.p[o].weapon.img,G.p[o].weapon); else showHeroTip(G.p[o]); };
  h.onmouseleave=()=>{ hideTip(); hidePreview(); };
  row.appendChild(h); row._hero=h; row._atkgem=null; row._weapon=null;

  { const hpw=el("div","heropower"+(isMe?"":" opp")); hpw.appendChild(buildArt(p.cls+"-hero-power",p.power.art||"✨","",null));
    hpw.appendChild(el("div","hpcost","2"));
    addTip(hpw,p.power.hpName+": "+p.power.hpDesc); row.appendChild(hpw); row._heropower=hpw; }
  row._isMe=isMe; }

function updateHeroRow(row,o,isMe){ const p=G.p[o]; const h=row._hero;
  { let g=""; for(let i=0;i<10;i++) g+=`<span class="gem${i<p.baht?" full":i<p.maxBaht?" spent":" empty"}"></span>`;
    row._baht.innerHTML=`<div class="gem-row">${g}</div><div class="gem-label">${p.baht}<span class="gem-max">/${p.maxBaht}</span></div>`; }
  row._deck.textContent=(isMe?"🗒️ เด็ค ":"เด็ค ")+p.deck.length;
  if(row._hand) row._hand.textContent=`มือ ${p.hand.length}`;
  row._hp.textContent=p.hero.hp;
  if(row._gvBtn){ const n=p.deadMinions.length; row._gvBtn.textContent=n?"⚰️"+n:"⚰️"; row._gvBtn.style.opacity=n?".8":".3"; }
  if(p.hero.atk>0){ if(!row._atkgem){ row._atkgem=el("div","atkgem"); h.appendChild(row._atkgem); } row._atkgem.textContent=p.hero.atk; }
  else if(row._atkgem){ row._atkgem.remove(); row._atkgem=null; }
  if(p.weapon){ if(!row._weapon){ row._weapon=el("div","weapon"); h.appendChild(row._weapon); }
    row._weapon.innerHTML=`<span>${p.weapon.art}</span><span class="watk">${p.weapon.atk}</span>/<span class="wdur">${p.weapon.dur}</span>`; }
  else if(row._weapon){ row._weapon.remove(); row._weapon=null; }
  h.classList.toggle("immune",!!p.immune);
  const validH=isTargetableHero(o);
  const aimingH=!!SEL||!!(PENDING&&PENDING.ttype);
  const originH=(SEL&&SEL.isHero&&SEL.owner===o);
  h.classList.toggle("targetable",validH);
  h.classList.toggle("dim-target", aimingH && !validH && !originH);
  h.classList.toggle("ready", isMe && !!p.weapon && p.hero.canAttack && p.hero.atk>0 && !(MODE==="ai"&&G.turn===1));
  h.classList.toggle("selected", SEL===p.hero);
  h.classList.toggle("active-turn", G && !G.over && G.turn===o && !(MODE==="ai"&&G.turn===1));
  if(row._heropower){
    if(row._isMe){ const disabled=p.powerUsed||p.baht<2||(MODE==="ai"&&G.turn===1);
      row._heropower.classList.toggle("disabled",disabled);
      row._heropower.onclick=disabled?null:()=>useHeroPower(o); }
    else{ row._heropower.classList.toggle("disabled",p.powerUsed); row._heropower.onclick=null; } } }

function renderLine(id,o,line,isMe){ const row=document.getElementById(id);
  if(!row._init){ row.innerHTML="";
    const lbl=el("div","line-label");
    const sideTag=isMe?"<span class='ll-side my-side'>ฝ่ายเรา</span>":"<span class='ll-side opp-side'>ฝ่ายศัตรู</span>";
    lbl.innerHTML=(line==="front"?"⚔️ แนวหน้า":"🏹 แนวหลัง")+" "+sideTag;
    row.appendChild(lbl); row._slots=[]; row._init=true; }
  const arr=G.p[o][line];
  const placing = isMe && PLACING && G.turn===o && fieldCount(G.p[o])<FIELD_MAX;
  const moving = isMe && MOVING && G.turn===o && MOVING.owner===o && MOVING.srcLine!==line;
  const blockading = !isMe && PENDING && PENDING.kind==="emptySlot" && G.turn===PENDING.owner;
  const isBlockaded = isMe && ((G.p[o].blockedLanes?.[line]||0)>0 || G.p[o].auraBlockedLanes?.[line]);
  row.classList.toggle("placing", placing && arr.includes(null));
  row.classList.toggle("moving", moving && arr.includes(null));
  row.classList.toggle("blockading", blockading && arr.includes(null));
  row.classList.toggle("blockaded", !!isBlockaded);
  arr.forEach((m,idx)=>{ const prev=row._slots[idx];
    const mineHere = G.mines && G.mines.find(mn=>mn.placedBy===viewer()&&mn.eLine===o&&mn.line===line&&mn.idx===idx);
    const desiredKey = m?("m"+m.uid):(placing?"slot":moving?"moveslot":(blockading?"bslot"+(line+idx):(mineHere?"mine":"zone")));
    let node;
    if(prev && prev.key===desiredKey){ node=prev.node; if(m) updateMinionNode(node,m,isMe); }
    else { node = m?makeMinion(m,isMe): placing?makeSlot(line,idx): moving?makeMoveSlot(line,idx): blockading?makeBarricadeSlot(line,idx,o): makeZone(G.p[o].cls,mineHere);
      if(prev) prev.node.remove(); }
    row._slots[idx]={key:desiredKey,node}; row.appendChild(node); }); }

function makeZone(cls,mine){ const z=el("div","zone "+cls+(mine?" mine-trap":"")); if(mine){ const b=el("div","mine-icon","💣"); z.appendChild(b); } return z; }

function makeSlot(line,index){ const s=el("div","slot","+"); s.title="คลิกเพื่อวางยูนิตที่เลือกที่นี่"; s.dataset.line=line; s.dataset.idx=index; s.onclick=()=>placeMinion(line,index); return s; }
function makeMoveSlot(line,index){ const s=el("div","slot move-slot","↕"); s.onclick=()=>executeMove(line,index); return s; }
function makeBarricadeSlot(line,index,targetOwner){ const s=el("div","slot barricade-slot","🚧"); s.onclick=()=>resolveEmptySlot(line,index,targetOwner); return s; }

function makeMinion(m,isMe){ const d=el("div","minion"+(CARDS[m.cardId].rarity==="legendary"?" legendary":""));
  d.id="m"+m.uid; d.classList.add("own-"+G.p[m.owner].cls);
  d.appendChild(buildArt(m.cardId,m.art,"art"));
  const _ae=el("div","atk",effAtk(m)); _ae.title="⚔️ ค่าโจมตี (ATK) — ดาเมจที่ยูนิตนี้ทำต่อเทิร์น"; d.appendChild(_ae);
  const _he=el("div","hp",m.hp); _he.title="❤️ จุดชีวิต (HP) — ถ้าถึง 0 ยูนิตตาย"; d.appendChild(_he);
  let ic=""; if(m.ranged) ic+="🏹"; if(m.assassin) ic+="🗡️"; if(m.lifesteal) ic+="🩸"; if(m.charge) ic+="⚡";
  if(ic){ const _kw=el("div","kw",ic); _kw.title=(m.ranged?"🏹 ตีไกล: โจมตีโดยไม่โดนตีกลับ\n":"")+(m.assassin?"🗡️ ลอบสังหาร: ข้ามคุ้มกัน (Taunt) ได้\n":"")+(m.lifesteal?"🩸 ดูดวิญญาณ: ฟื้น HP ฮีโร่เท่าดาเมจที่ทำ\n":"")+(m.charge?"⚡ จู่โจม: โจมตีได้ทันทีที่ลงสนาม\n":""); d.appendChild(_kw); }
  if(isMe) d.onclick=()=>onMyMinionClick(m); else d.onclick=()=>onEnemyMinionClick(m);
  d.onmouseenter=()=>showPreview(m.cardId,m,d); d.onmouseleave=hidePreview;
  attachPeek(d,m.cardId,m);
  updateMinionNode(d,m,isMe); return d; }

/* แก้แค่ตัวเลข/สถานะของยูนิตที่มีอยู่แล้วในสนาม (โจมตี/เลือด/สถานะ) โดยไม่แตะ Artwork */
function updateMinionNode(d,m,isMe){
  d.classList.toggle("taunt",!!(m.taunt||m.auraTaunt));
  d.classList.toggle("shield",!!m.shield);
  d.classList.toggle("stealth",!!m.stealth);
  // Divine Shield ring
  let shieldRing=d.querySelector(".shield-ring");
  if(m.shield){ if(!shieldRing){ shieldRing=el("div","shield-ring"); d.appendChild(shieldRing); } }
  else if(shieldRing) shieldRing.remove();
  const ea=effAtk(m); const atkEl=d.querySelector(".atk"); atkEl.textContent=ea; atkEl.classList.toggle("buffed",ea>m.atk);
  const hpEl=d.querySelector(".hp"); hpEl.textContent=m.hp; hpEl.classList.toggle("dmg",m.hp<m.maxHp);
  let terrorEl=d.querySelector(".terror");
  if(m.terror>0){ if(!terrorEl){ terrorEl=el("div","terror"); d.appendChild(terrorEl); } terrorEl.textContent="😱"+m.terror; terrorEl.classList.toggle("terror-high",m.terror>=2); }
  else if(terrorEl) terrorEl.remove();
  const sick = !m.canAttack && !m.canMove;
  d.classList.toggle("sick", sick);
  let sickOv = d.querySelector(".sick-overlay");
  if(sick){ if(!sickOv){ sickOv=el("div","sick-overlay"); const si=document.createElement("img"); si.src="art/sleeping.svg"; si.alt=""; sickOv.appendChild(si); sickOv.appendChild(el("div","sick-label","หมดแรง")); d.appendChild(sickOv); } }
  else if(sickOv) sickOv.remove();
  let tauntBadge=d.querySelector(".taunt-badge");
  if(m.taunt||m.auraTaunt){ if(!tauntBadge){ tauntBadge=el("div","taunt-badge","🛡 คุ้มกัน"); d.appendChild(tauntBadge); } }
  else if(tauntBadge) tauntBadge.remove();
  const aiming = !!SEL || !!(PENDING&&PENDING.ttype);
  const valid = isTargetableMinion(m);
  const isOrigin = SEL===m || (PENDING&&PENDING.inst===m);
  if(isMe){ d.classList.toggle("ready", canUnitAttack(m) && !(MODE==="ai"&&G.turn===1) && !MOVING); d.classList.toggle("selected", SEL===m||(!!MOVING&&MOVING.uid===m.uid)); }
  d.classList.toggle("targetable", valid && !isMe);            // เป้าศัตรู = ขอบแดง
  d.classList.toggle("targetable-friend", valid && isMe);      // เป้าเพื่อน = ขอบเขียว
  d.classList.toggle("dim-target", aiming && !valid && !isOrigin); }  // หรี่เป้าที่เลือกไม่ได้


function renderOppHand(o){ const row=document.getElementById("handTop"); if(!row) return;
  const n=G.p[o].hand.length; if(row._oppSig===n) return; row._oppSig=n;
  row.innerHTML="";
  const oppCls=G.p[o].cls;
  for(let i=0;i<n;i++){ const cb=el("div","opp-card-back"+(oppCls==="ghost"?" ghost-back":"")); row.appendChild(cb); }
  if(n>0){ const badge=el("div","opp-hand-count","🃏 "+n); row.appendChild(badge); } }

function showGraveyard(o){ const p=G.p[o]; const ids=p.deadMinions||[];
  const ov2=el("div","overlay graveyard-ov"); ov2.innerHTML=`<div class="graveyard-box"><h3>⚰️ สุสาน — ${p.name} (${ids.length} ใบ)</h3><div class="graveyard-grid" id="gvGrid"></div><button class="btn" id="gvClose">ปิด</button></div>`;
  document.body.appendChild(ov2);
  const grid=ov2.querySelector("#gvGrid");
  if(!ids.length) grid.textContent="ยังไม่มีการ์ดที่ถูกทำลาย";
  else ids.forEach(id=>{ const fc=fullCardDom(id,null); fc.style.flex="0 0 auto"; grid.appendChild(fc); });
  ov2.querySelector("#gvClose").onclick=()=>ov2.remove();
  ov2.onclick=(e)=>{ if(e.target===ov2) ov2.remove(); }; }

function aiMulligan(o){ const p=G.p[o];
  // ทิ้งการ์ดแพง (6+) ทิ้งเสมอ, cost 5 ทิ้งครึ่งหนึ่ง, เก็บการ์ดถูกไว้เปิดเกม
  p.hand.forEach((e,i)=>{ if(e.id==="coin"||p.deck.length===0) return;
    const c=CARDS[e.id].cost; const toss = c>=6 || (c===5 && Math.random()<0.5);
    if(toss){ p.deck.push(e.id); p.deck=shuffle(p.deck);
      const nid=p.deck.pop(); p.hand[i]={id:nid,cost:CARDS[nid].cost}; } }); }

function showMulligan(o,onDone){ ov.classList.remove("hidden"); ov.classList.remove("startbg");
  const p=G.p[o]; const marked=new Set();
  const RARITY_LABEL={common:"ธรรมดา",rare:"หายาก",epic:"มหากาพย์",legendary:"ตำนาน"};
  function build(){
    ov.innerHTML=`<div class="mulligan-box"><h2>⟳ มัลลิแกน — ${p.name}</h2>
      <p>คลิกการ์ดที่ต้องการเปลี่ยน · กดซ้ำเพื่อยกเลิก</p>
      <div class="mulligan-hand" id="mlHand"></div>
      <button class="btn" id="mlOk" style="font-size:16px;padding:14px 40px">ยืนยัน${marked.size?` (เปลี่ยน ${marked.size} ใบ)`:""}</button></div>`;
    const hand=document.getElementById("mlHand");
    p.hand.forEach((entry,i)=>{
      const def=CARDS[entry.id]; const locked=entry.id==="coin";
      const w=el("div","ml-card"+(marked.has(i)?" marked":"")+(locked?" locked":""));
      const artW=buildArt(entry.id,def.art,"ml-art"); w.appendChild(artW);
      const costEl=el("div","ml-cost",""+entry.cost); w.appendChild(costEl);
      if(def.rarity) { const rl=el("div","ml-rarity",RARITY_LABEL[def.rarity]||def.rarity); w.appendChild(rl); }
      w.appendChild(el("div","ml-name",def.name));
      // stats row
      if(def.type==="minion"){ const stats=el("div","ml-stats");
        stats.appendChild(el("span","ml-atk","⚔ "+def.atk));
        stats.appendChild(el("span","ml-type",tribeLabel(def)));
        stats.appendChild(el("span","ml-hp","❤ "+def.hp));
        w.appendChild(stats);
      } else if(def.type==="weapon"){ const stats=el("div","ml-stats");
        stats.appendChild(el("span","ml-atk","⚔ "+def.atk));
        stats.appendChild(el("span","ml-type","อาวุธ"));
        stats.appendChild(el("span","ml-hp","🛡 "+def.dur));
        w.appendChild(stats);
      } else { w.appendChild(el("div","ml-stats","")); /* spell spacer */ }
      if(marked.has(i)){ const x=el("div","ml-x","✕ เปลี่ยน"); w.appendChild(x); }
      if(!locked) w.onclick=()=>{ marked.has(i)?marked.delete(i):marked.add(i); build(); };
      w.onmouseenter=()=>showPreview(entry.id); w.onmouseleave=hidePreview;
      hand.appendChild(w);
    });
    document.getElementById("mlOk").onclick=()=>{
      [...marked].sort((a,b)=>b-a).forEach(i=>{
        if(p.deck.length===0) return;
        p.deck.push(p.hand[i].id); p.deck=shuffle(p.deck);
        const nid=p.deck.pop(); p.hand[i]={id:nid,cost:CARDS[nid].cost}; });
      ov.classList.add("hidden"); onDone(); }; }
  build(); }

function renderHand(o){ const row=document.getElementById("handBot"); const p=G.p[o];
  const myTurn = G.turn===o && !(MODE==="ai"&&G.turn===1);
  const sig=p.hand.map(e=>e.id+":"+e.cost+(e.prisoner?"P":"")).join(",");
  if(row._handOwner===o && row._handSig===sig){
    // โครงสร้างมือไม่เปลี่ยน (ไม่มีการ์ดเข้า/ออก) → แก้แค่คลาสสถานะของแต่ละใบ
    const cards=[...row.querySelectorAll(".card")];
    p.hand.forEach((entry,i)=>{ const c=cards[i]; if(!c) return; const def=CARDS[entry.id];
      const unaffordable = p.baht<entry.cost||(MODE==="ai"&&G.turn===1);
      c.classList.toggle("unaffordable",unaffordable);
      c.classList.toggle("playable", !unaffordable && myTurn && canPlayCard(o,entry));
      c.classList.toggle("selectedcard", (PLACING&&PLACING.handIndex===i)||(PENDING&&PENDING.handIndex===i));
      c.draggable=false; });   // ใช้ pointer-drag เท่านั้น (กัน native HTML5 drag มาตัดการลาก)
    return; }
  [...row.querySelectorAll(".card")].forEach(c=>c.remove());
  p.hand.forEach((entry,i)=>{ const def=CARDS[entry.id]; let cls="card "+(def.rarity||"common")+" cls-"+def.cls; if(def.type==="spell") cls+=" spell";
    const unaffordable = p.baht<entry.cost||(MODE==="ai"&&G.turn===1);
    if(unaffordable) cls+=" unaffordable";
    else if(myTurn && canPlayCard(o,entry)) cls+=" playable";
    const c=el("div",cls);
    c.appendChild(el("div","cost"+(entry.cost<def.cost?" disc":""),entry.cost));
    const artEl=buildArt(entry.id,def.art,"art");
    const _ti=attackTypeIcon(def); if(_ti) artEl.appendChild(el("div","type-icon",_ti));
    artEl.appendChild(el("div","cname"+nameCls(def.name),def.name));
    c.appendChild(artEl);
    const descEl=el("div","desc"); const desc=def.desc||""; const ci=desc.indexOf(":");
    if(ci>-1) descEl.innerHTML=`<b>${desc.slice(0,ci+1)}</b>${desc.slice(ci+1)}`; else descEl.textContent=desc;
    const dLen=desc.length; descEl.style.fontSize=dLen>90?"4.5px":dLen>60?"5.2px":dLen>35?"6px":"7px";
    c.appendChild(descEl);
    const foot=el("div","tribe-row");
    if(entry.prisoner){ const pb=el("div","prisoner-badge","⛓️ เชลย"); c.appendChild(pb); }
    if(def.type==="minion"||def.type==="weapon") foot.appendChild(el("div","atk",entry.prisoner?1:def.atk));
    if(def.type==="minion") foot.appendChild(el("span","tribe",tribeLabel(def)));
    if(def.type==="minion"||def.type==="weapon") foot.appendChild(el("div","hp",entry.prisoner?1:(def.type==="weapon"?def.dur:def.hp)));
    c.appendChild(foot);
    if(PLACING&&PLACING.handIndex===i) c.classList.add("selectedcard"); if(PENDING&&PENDING.handIndex===i) c.classList.add("selectedcard");
    c.onclick=()=>onCardClick(o,i); c.onmouseenter=()=>showPreview(entry.id,null,c); c.onmouseleave=hidePreview;
    attachPeek(c,entry.id);
c.draggable=false; if(myTurn) c.onpointerdown=(e)=>startPointerDrag(o,i,e,c);
    row.appendChild(c); });
  row._handOwner=o; row._handSig=sig; }

/* targetable checks */
function isTargetableHero(o){ if(PENDING){ return spellValid(PENDING.ttype,{isHero:true,owner:o},PENDING.owner); }
  if(SEL && o!==G.turn) return canAttackTarget(SEL,G.p[o].hero); return false; }
function isTargetableMinion(m){ if(PENDING){ return spellValid(PENDING.ttype,m,PENDING.owner); }
  if(SEL) return canAttackTarget(SEL,m); return false; }

/* =================== CLICK =================== */
function onMyMinionClick(m){ if(consumePeek()) return; if(G.over||(MODE==="ai"&&G.turn===1)) return;
  if(PENDING){ if(isTargetableMinion(m)) resolvePending(m); return; }
  if(MOVING){
    if(MOVING.uid===m.uid){ MOVING=null; SEL=null; } else { MOVING=null; SEL=m; }
    PLACING=null; render(); return; }
  if(SEL===m){
    const p=G.p[m.owner], other=m.line==="front"?"back":"front";
    if(p.locked){ log("⛓️ ถูกสะกดทัพโดยขุนพันธ์ — สลับตำแหน่งไม่ได้"); SEL=null; render(); return; }
    if(m.canMove && p[other].includes(null)){ MOVING={uid:m.uid,srcLine:m.line,owner:m.owner}; PLACING=null;
      if(CARDS[m.cardId].onReposition) log(`✨ ย้าย ${m.name} จะเปิด 'วิถีโจร' (เอฟเฟกต์พิเศษ)`); render(); return; }
    SEL=null; PLACING=null; render(); return; }
  if(!canUnitAttack(m)){ SEL=m; PLACING=null; log(m.canMove?"โจมตีไม่ได้ — กดอีกครั้งเพื่อย้ายตำแหน่ง":"ยังเคลื่อนที่ไม่ได้เทิร์นนี้"); render(); return; }
  SEL=m; PLACING=null; render(); }
function onEnemyMinionClick(m){ if(consumePeek()) return; if(G.over) return; if(PENDING){ if(isTargetableMinion(m)) resolvePending(m); return; } if(SEL) doAttack(SEL,m); }
function onHeroClick(o){ if(G.over) return;
  if(PENDING){ if(o!==G.turn && isTargetableHero(o)) resolvePending(G.p[o].hero); return; }
  if(SEL && o!==G.turn){ doAttack(SEL,G.p[o].hero); return; }
  if(o===G.turn && !(MODE==="ai"&&G.turn===1)){ const p=G.p[o]; if(p.weapon&&p.hero.canAttack&&p.hero.atk>0){ SEL=(SEL===p.hero)?null:p.hero; PLACING=null; render(); } } }
function resolvePending(target){ const pn=PENDING; if(pn.kind==="spell"){ const o=pn.owner; const entry=G.p[o].hand[pn.handIndex]; const def=CARDS[entry.id];
    if(G.p[o].baht<entry.cost){ log("เงินไม่พอ"); return; } pay(o,entry); G.p[o].hand.splice(pn.handIndex,1); (G.p[o].cardsPlayedThisTurn||=[]).push(entry.id); triggerOnEnemyPlay(o,pn.cost||entry.cost||0); log(`${G.p[o].name} ใช้ ${def.name}`);
    if(o!==viewer()) announce(entry.id,"🔮 "+def.name,def.desc||"",G.p[o].cls);
    if(def.spell){ if(target) spellBurstAnim(target.isHero?"hero"+target.owner:"m"+target.uid); def.spell(o,target); } finishPlay(o); }
  else if(pn.kind==="power"){ useHeroPower(pn.owner,target); }
  else if(pn.kind==="battlecry"){ const def=CARDS[pn.cardId]; log(`${G.p[pn.owner].name} — ${def.name}: เปิดตัว!`); if(def.battlecry) def.battlecry(pn.owner,target,pn.inst); finishPlay(pn.owner); } }

/* =================== PREVIEW / TOOLTIP =================== */
let tipEl=null;
function hideTip(){ if(tipEl){ tipEl.remove(); tipEl=null; } }
function addTip(node,text){ node.addEventListener("mouseenter",e=>{ hideTip(); tipEl=el("div","tooltip",text); document.body.appendChild(tipEl); moveTip(e); });
  node.addEventListener("mousemove",moveTip); node.addEventListener("mouseleave",hideTip); }
function moveTip(e){ if(tipEl){ tipEl.style.left=(e.clientX+14)+"px"; tipEl.style.top=(e.clientY+14)+"px"; } }
function showHeroTip(p){ hideTip(); let t=p.name; if(p.immune) t+=" [อมตะ]"; if(p.weapon) t+=`\nอาวุธ ${p.weapon.atk}/${p.weapon.dur}`; tipEl=el("div","tooltip",t); document.body.appendChild(tipEl); }
const ATTR={human:"⚔️",ghost:"👻",neutral:"🪙",chaos:"🐅",hanthawaddy:"🐘"}, CLSLABEL={human:"ทหารอยุธยา",ghost:"ผี",neutral:"กลาง",chaos:"ซุ้มเสือโจร",hanthawaddy:"หงสาวดี"};
const TAGLABEL={machine:"เครื่องจักร",beast:"สัตว์ป่า",commander:"แม่ทัพ",building:"สิ่งปลูกสร้าง"};
const SOLDIER_LABEL={human:"ทหารอยุธยา",hanthawaddy:"ทหารหงสาวดี"};
function tribeLabel(d){ if(d.tag==="soldier") return SOLDIER_LABEL[d.cls]||"ทหาร"; return TAGLABEL[d.tag]||CLSLABEL[d.cls]||""; }
function attackTypeIcon(d){ if(d.type!=="minion"||d.cannotAttack) return ""; const kw=d.kw||[]; if(kw.includes("assassin")) return "🗡️"; if(kw.includes("ranged")) return "🏹"; return "⚔️"; }
function typeLabel(d){ return d.type==="minion"?"ตัวละคร":d.type==="weapon"?"อาวุธ":"คาถา"; }
function rarityStars(r){ return ({common:1,rare:2,epic:3,legendary:4})[r]||1; }
function fullCardDom(cardId,inst){ const d=CARDS[cardId];
  const wrap=el("div","pvw-cell");
  wrap.appendChild(el("div","cost",d.cost));
  let cls="card pvw-card "+(d.rarity||"common")+" cls-"+d.cls; if(d.type==="spell") cls+=" spell";
  const c=el("div",cls);
  const artEl=buildArt(cardId,d.art,"art");
  const _ti2=attackTypeIcon(d); if(_ti2) artEl.appendChild(el("div","type-icon",_ti2));
  const descEl=el("div","desc"); const desc=d.desc||""; const ci=desc.indexOf(":");
  if(ci>-1) descEl.innerHTML=`<b>${desc.slice(0,ci+1)}</b>${desc.slice(ci+1)}`; else if(desc) descEl.textContent=desc;
  artEl.appendChild(descEl); c.appendChild(artEl);
  c.appendChild(el("div","cname"+nameCls(d.name),d.name));
  const foot=el("div","tribe-row");
  if(d.type==="minion"||d.type==="weapon") foot.appendChild(el("div","atk",(inst?effAtk(inst):d.atk)));
  if(d.type==="minion") foot.appendChild(el("span","tribe",tribeLabel(d)));
  if(d.type==="minion"||d.type==="weapon") foot.appendChild(el("div","hp",d.type==="weapon"?(inst?inst.dur:d.dur):(inst?inst.hp:d.hp)));
  c.appendChild(foot); wrap.appendChild(c); return wrap; }
const GLOSS={
  taunt:["คุ้มกัน (Taunt)","ศัตรูต้องโจมตีตัวนี้ก่อนยูนิตอื่นในแถวเดียวกัน"],
  charge:["จู่โจม (Charge)","ลงสนามแล้วโจมตีได้ทันทีในเทิร์นนั้น"],
  stealth:["ล่องหน (Stealth)","ตกเป็นเป้าไม่ได้จนกว่าจะโจมตีครั้งแรก"],
  shield:["ยันต์ (Divine Shield)","กันความเสียหายครั้งแรกที่ได้รับ"],
  lifesteal:["ดูดวิญญาณ (Lifesteal)","ฟื้นฟูพลังชีวิตให้ฮีโร่ของคุณ เท่ากับความเสียหายที่ยูนิตนี้ทำได้"],
  ranged:["ตีไกล (Ranged)","โจมตีได้แม้อยู่ทัพหลัง · ยิงจากทัพหลังไม่โดนสวนกลับ"],
  assassin:["ลอบสังหาร (Assassin)","ทะลุทัพหน้าไปเก็บทัพหลังได้ และข้าม 'คุ้มกัน'"],
};
function mechExplain(d){ const out=[]; const has=k=>(d.kw||[]).includes(k);
  ["taunt","charge","stealth","shield","lifesteal","ranged","assassin"].forEach(k=>{ if(has(k)) out.push(GLOSS[k]); });
  if(d.cannotAttack) out.push(["โจมตีไม่ได้","ยูนิตนี้โจมตีปกติไม่ได้ เน้นใช้สกิล/เป็นกำแพง"]);
  if(d.general) out.push(["แม่ทัพ · ขวัญกำลังใจ","เปิดตัว: ยูนิตเพื่อนที่อยู่ติดกัน +1/+1"]);
  if(d.formation) out.push(["ค่ายกล (Formation)","ได้โบนัสตามตำแหน่ง/ยูนิตที่อยู่ติดกัน"]);
  if(d.battlecry) out.push(["เปิดตัว (Battlecry)","เอฟเฟกต์ทำงานทันทีเมื่อวางลงสนาม"]);
  if(d.deathrattle) out.push(["อาฆาต (Deathrattle)","เอฟเฟกต์ทำงานเมื่อยูนิตนี้ตาย"]);
  if(d.vengeance) out.push(["อาฆาต (Vengeance)","ทำงานเมื่อยูนิตนี้ถูกสังหาร"]);
  if(d.onAnyDeath) out.push(["ลางสังหรณ์","ทำงานเมื่อมียูนิตใดบนสนามตาย"]);
  if(d.onHeroAttack) out.push(["ขวัญกำลังใจ","ทำงานเมื่อฮีโร่ของคุณโจมตี"]);
  if(d.endTurn) out.push(["จบเทิร์น","เอฟเฟกต์ทำงานตอนจบเทิร์นของคุณ"]);
  if(d.auraImmune) out.push(["อมตะ (Immune)","ฮีโร่ของคุณเป็นอมตะตราบที่ยูนิตนี้อยู่บนสนาม"]);
  if((d.desc||"").includes("ขวัญผวา")) out.push(["ขวัญผวา (Terror)","สะสมครบ 3 สแต็ค ยูนิตจะสติแตกตายทันที"]);
  if(d.onReposition) out.push(["วิถีโจร (Repositioning)","เมื่อผู้เล่นสั่งย้ายยูนิตนี้ระหว่างทัพหน้า-หลัง จะทริกเกอร์เอฟเฟกต์พิเศษ (แต่จะสูญเสียสิทธิโจมตีเทิร์นนั้น)"]);
  return out; }
function explainBox(d){ const items=mechExplain(d); if(!items.length) return null;
  const box=el("div","mechbox"); box.appendChild(el("div","mechhead","📖 กลไกการ์ด"));
  items.forEach(([t,desc])=>{ const it=el("div","mechitem"); it.appendChild(el("div","mt",t)); it.appendChild(el("div","md",desc)); box.appendChild(it); });
  return box; }
function showPreview(cardId,inst,anchorEl){ if(typeof PDRAG!=="undefined"&&PDRAG&&PDRAG.moved) return; const p=document.getElementById("preview"); if(!p) return; p.innerHTML="";
  const box=explainBox(CARDS[cardId]); if(box) p.appendChild(box); p.appendChild(fullCardDom(cardId,inst)); p.classList.remove("hidden");
  // Hearthstone-style: ลอยการ์ดใหญ่ขึ้นตรงเหนือสิ่งที่ชี้ (ระยะสายตาเป็นศูนย์) — ไม่ใช่มุมจอ
  if(anchorEl && anchorEl.getBoundingClientRect){
    p.style.right="auto"; p.style.bottom="auto"; p.style.left="-9999px"; p.style.top="0px";
    requestAnimationFrame(()=>{ const r=anchorEl.getBoundingClientRect(); const pr=p.getBoundingClientRect();
      let left=r.left+r.width/2-pr.width/2;
      let top=r.top-pr.height-14;                                   // วางเหนือ
      if(top<8) top=Math.min(r.bottom+14, innerHeight-pr.height-8); // ไม่มีที่ด้านบน → พลิกลงล่าง
      left=Math.max(8,Math.min(left,innerWidth-pr.width-8));
      p.style.left=left+"px"; p.style.top=Math.max(8,top)+"px"; });
  } else { p.style.left="auto"; p.style.top="auto"; p.style.right="16px"; p.style.bottom="12px"; } }
function hidePreview(){ const p=document.getElementById("preview"); if(p){ p.classList.add("hidden"); p.innerHTML=""; } }

/* มือถือไม่มี hover — กดค้าง ~250ms เพื่อ "ส่อง" การ์ด (โชว์ preview ใหญ่ที่อ่านได้)
   แตะสั้น = เล่นตามปกติ · _peeked กันไม่ให้ปล่อยนิ้วแล้วเผลอเล่นการ์ด */
let _peekTimer=null, _peeked=false;
function attachPeek(node,cardId,inst){
  node.addEventListener("touchstart",()=>{ _peeked=false;
    _peekTimer=setTimeout(()=>{ _peeked=true; showPreview(cardId,inst,node); },250); },{passive:true});
  const clear=()=>{ if(_peekTimer){ clearTimeout(_peekTimer); _peekTimer=null; } };
  node.addEventListener("touchmove",clear,{passive:true});
  node.addEventListener("touchend",()=>{ clear(); if(_peeked) hidePreview(); });
  node.addEventListener("touchcancel",()=>{ clear(); hidePreview(); }); }
function consumePeek(){ if(_peeked){ _peeked=false; hidePreview(); return true; } return false; }


/* =================== DECK LIST (เช็กการ์ดในเด็คตัวเอง) =================== */
function showDeckList(o){ const p=G.p[o];
  const counts={}; p.deck.forEach(id=>counts[id]=(counts[id]||0)+1);
  const ids=Object.keys(counts).sort((a,b)=>(CARDS[a].cost-CARDS[b].cost)||CARDS[a].name.localeCompare(CARDS[b].name));
  ov.classList.remove("startbg"); ov.classList.remove("hidden");
  ov.innerHTML=`<h2>🗒️ การ์ดที่เหลือในเด็ค (${p.deck.length} ใบ)</h2>
    <div class="decklist">${ids.map(id=>{ const d=CARDS[id];
      return `<div class="decklist-item"><span class="dl-cost">${d.cost}</span><span class="dl-name">${d.name}</span><span class="dl-count">x${counts[id]}</span></div>`;
    }).join("")||"<div class='decklist-item'>เด็คหมดแล้ว</div>"}</div>
    <button class="btn" id="btnCloseDeck">ปิด</button>`;
  document.getElementById("btnCloseDeck").onclick=()=>{ ov.classList.add("hidden"); ov.innerHTML=""; render(); }; }

/* =================== DECK BUILDER (หน้าจัดทัพ) =================== */
function dbkDeckCount(){ return Object.values(DBK.deck).reduce((a,b)=>a+b,0); }

function dbkCollectionIds(){
  const targetCls = DBK.tab==="own"?DBK.faction:"neutral";
  let ids=Object.keys(CARDS).filter(id=>!CARDS[id].token && CARDS[id].cls===targetCls);
  if(DBK.mana!=null) ids=ids.filter(id=> DBK.mana>=6 ? CARDS[id].cost>=6 : CARDS[id].cost===DBK.mana);
  if(DBK.search) ids=ids.filter(id=>CARDS[id].name.includes(DBK.search));
  ids.sort((a,b)=>(CARDS[a].cost-CARDS[b].cost)||CARDS[a].name.localeCompare(CARDS[b].name));
  return ids; }

function dbkCardDom(id){
  const def=CARDS[id]; const count=DBK.deck[id]||0;
  const maxed = count>=maxCopies(id), full=dbkDeckCount()>=DECK_SIZE;
  let cls="card dbk-card "+(def.rarity||"common")+" cls-"+def.cls; if(def.type==="spell") cls+=" spell";
  if(maxed||full) cls+=" maxed";
  const wrap=el("div","dbk-cell");
  wrap.appendChild(el("div","cost",def.cost));
  const c=el("div",cls);
  const artEl=buildArt(id,def.art,"art");
  const _ti3=attackTypeIcon(def); if(_ti3) artEl.appendChild(el("div","type-icon",_ti3));
  const descEl=el("div","desc"); const desc=def.desc||""; const ci=desc.indexOf(":");
  if(ci>-1) descEl.innerHTML=`<b>${desc.slice(0,ci+1)}</b>${desc.slice(ci+1)}`; else if(desc) descEl.textContent=desc;
  artEl.appendChild(descEl);
  c.appendChild(artEl);
  c.appendChild(el("div","cname"+nameCls(def.name),def.name));
  const foot=el("div","tribe-row");
  if(def.type==="minion"||def.type==="weapon") foot.appendChild(el("div","atk",def.atk));
  if(def.type==="minion") foot.appendChild(el("span","tribe",tribeLabel(def)));
  if(def.type==="minion"||def.type==="weapon") foot.appendChild(el("div","hp",def.type==="weapon"?def.dur:def.hp));
  c.appendChild(foot);
  if(count>0) c.appendChild(el("div","dbk-owned","x"+count));
  c.onmouseenter=()=>showPreview(id); c.onmouseleave=hidePreview;
  if(!maxed && !full) c.onclick=()=>dbkAddCard(id);
  wrap.appendChild(c);
  return wrap; }

function dbkRenderGrid(){
  const grid=document.getElementById("dbkGrid"); if(!grid) return; grid.innerHTML="";
  const ids=dbkCollectionIds(); const pages=Math.max(1,Math.ceil(ids.length/8));
  if(DBK.page>=pages) DBK.page=pages-1; if(DBK.page<0) DBK.page=0;
  ids.slice(DBK.page*8,DBK.page*8+8).forEach(id=>grid.appendChild(dbkCardDom(id)));
  const pager=document.getElementById("dbkPager"); if(!pager) return;
  pager.innerHTML="";
  for(let i=0;i<pages;i++){
    const btn=el("button","dbk-pgbtn"+(i===DBK.page?" active":""),i+1);
    btn.onclick=(()=>{ const p=i; return ()=>{ DBK.page=p; dbkRenderGrid(); }; })();
    pager.appendChild(btn); } }

function dbkRenderDeck(){
  const list=document.getElementById("dbkDeckList"); if(!list) return; list.innerHTML="";
  const ids=Object.keys(DBK.deck).sort((a,b)=>(CARDS[a].cost-CARDS[b].cost)||CARDS[a].name.localeCompare(CARDS[b].name));
  if(!ids.length){
    const empty=el("div","dbk-empty");
    const icon=el("div","dbk-empty-icon",DBK.faction==="human"?"⚔️":DBK.faction==="ghost"?"👻":"🐅");
    empty.appendChild(icon); empty.appendChild(el("div",null,"คลิกที่การ์ดเพื่อจัดเข้าทัพ"));
    list.appendChild(empty);
  } else {
    ids.forEach(id=>{ const def=CARDS[id]; const item=el("div","dbk-ditem");
      const bg=el("div","dbk-ditem-bg"); bg.style.backgroundImage=`url('art/${id}.png')`; item.appendChild(bg);
      item.appendChild(el("span","dbk-dcost",def.cost));
      item.appendChild(el("span","dbk-dname",def.name));
      item.appendChild(el("span","dbk-dcount","x"+DBK.deck[id]));
      item.onmouseenter=()=>showPreview(id); item.onmouseleave=hidePreview;
      item.onclick=()=>dbkRemoveCard(id);
      list.appendChild(item); });
  }
  const total=dbkDeckCount();
  document.getElementById("dbkCount").textContent=total+" / "+DECK_SIZE;
  document.getElementById("dbkSave").classList.toggle("full",total===DECK_SIZE);
  const curve=document.getElementById("dbkCurve"); if(!curve) return;
  curve.innerHTML=""; const slots=[1,2,3,4,5,6,7]; const counts={};
  slots.forEach(c=>counts[c]=0);
  Object.keys(DBK.deck).forEach(id=>{ const c=Math.min(7,CARDS[id].cost); counts[c]=(counts[c]||0)+DBK.deck[id]; });
  const maxC=Math.max(1,...Object.values(counts));
  slots.forEach(c=>{ const col=el("div","dbk-curve-col"); const fill=el("div","dbk-curve-fill");
    fill.style.height=Math.round(counts[c]/maxC*100)+"%";
    if(counts[c]) fill.textContent=counts[c];
    col.appendChild(fill); col.appendChild(el("div","dbk-curve-lbl",c===7?"7+":c)); curve.appendChild(col); }); }

function dbkAddCard(id){
  const count=DBK.deck[id]||0; if(count>=maxCopies(id) || dbkDeckCount()>=DECK_SIZE) return;
  DBK.deck[id]=count+1; dbkRenderGrid(); dbkRenderDeck(); }

function dbkRemoveCard(id){
  if(!DBK.deck[id]) return; DBK.deck[id]--; if(DBK.deck[id]<=0) delete DBK.deck[id];
  dbkRenderGrid(); dbkRenderDeck(); }

/* ── Multi-deck storage ── */
function _getAllDecks(){ try{ return JSON.parse(localStorage.getItem("lastfield_decks_v2")||"[]"); }catch(e){ return []; } }
function _saveAllDecks(arr){ try{ localStorage.setItem("lastfield_decks_v2",JSON.stringify(arr)); }catch(e){} }
function _getActiveDeckId(cls){ return localStorage.getItem("lastfield_active_"+cls)||null; }

function dbkRenderSavedDecks(){
  const list=document.getElementById("dbkSavedList"); if(!list) return;
  const decks=_getAllDecks().filter(d=>d.cls===DBK.faction);
  list.innerHTML="";
  if(!decks.length){ list.appendChild(el("div","dbk-saved-empty","ยังไม่มีทัพที่บันทึก")); return; }
  decks.forEach(d=>{
    const count=Object.values(d.deck).reduce((a,b)=>a+b,0);
    const row=el("div","dbk-saved-row"+(DBK.deckId===d.id?" active":""));
    row.appendChild(el("span","dbk-saved-name",d.name));
    row.appendChild(el("span","dbk-saved-ct",count+"/"+DECK_SIZE));
    const load=el("button","dbk-saved-load","โหลด");
    load.onclick=()=>{
      DBK.deck={...d.deck}; DBK.name=d.name; DBK.deckId=d.id;
      document.getElementById("dbkDeckName").value=d.name;
      document.getElementById("dbkSave").textContent="💾 อัพเดตทัพ";
      localStorage.setItem("lastfield_active_"+DBK.faction,d.id);
      dbkRenderSavedDecks(); dbkRenderGrid(); dbkRenderDeck(); };
    const del=el("button","dbk-saved-del","✕");
    del.onclick=(e)=>{ e.stopPropagation();
      if(!confirm("ลบทัพ '"+d.name+"'?")) return;
      _saveAllDecks(_getAllDecks().filter(x=>x.id!==d.id));
      if(DBK.deckId===d.id){ DBK.deckId=null; DBK.deck={}; DBK.name="ทัพใหม่";
        document.getElementById("dbkDeckName").value=DBK.name;
        document.getElementById("dbkSave").textContent="💾 บันทึกทัพ";
        dbkRenderGrid(); dbkRenderDeck(); }
      dbkRenderSavedDecks(); };
    row.appendChild(load); row.appendChild(del);
    list.appendChild(row); }); }

function dbkSetFaction(f){ DBK.faction=f; DBK.page=0; DBK.deck={}; DBK.deckId=null; DBK.name="ทัพใหม่";
  const nameEl=document.getElementById("dbkDeckName"); if(nameEl) nameEl.value=DBK.name;
  const saveEl=document.getElementById("dbkSave"); if(saveEl) saveEl.textContent="💾 บันทึกทัพ";
  document.querySelectorAll("#dbkFactionTabs .dbk-ftab").forEach(b=>b.classList.toggle("active",b.dataset.f===f));
  const _he={human:"🤴",ghost:"👰",chaos:"🐅",hanthawaddy:"🐘"}; const hi=document.getElementById("dbkHeroImg"); hi.innerHTML=""; hi.appendChild(buildArt("hero_"+f,_he[f]||"🐅","",null));
  dbkRenderSavedDecks(); dbkRenderDeck(); dbkRenderGrid(); }

function showDeckBuilder(){
  ov.classList.remove("hidden"); ov.classList.remove("startbg"); ov.classList.add("dbk-active");
  DBK={ faction:DBK.faction||"human", tab:"own", mana:null, search:"", page:0, deck:DBK.deck||{}, name:DBK.name||"ทัพหน้าทะลวงฟัน", deckId:DBK.deckId||null };
  ov.innerHTML=`<div class="dbk">
    <div class="dbk-left">
      <div class="dbk-faction-bar" id="dbkFactionTabs">
        <button class="dbk-ftab" data-f="human">⚔️ อยุธยา</button>
        <button class="dbk-ftab" data-f="ghost">👻 พระโขนง</button>
        <button class="dbk-ftab" data-f="chaos">🐅 ซุ้มเสือโจร</button>
        <button class="dbk-ftab" data-f="hanthawaddy">🐘 หงสาวดี</button>
      </div>
      <div class="dbk-filterbar">
        <div class="dbk-tabs" id="dbkSubTabs">
          <button class="dbk-tab" data-tab="own">ฝ่ายเรา</button>
          <button class="dbk-tab" data-tab="neutral">กลาง</button>
        </div>
        <div class="dbk-mana-wrap" id="dbkManaFilter">
          <button class="dbk-manabtn" data-mana="all">ทั้งหมด</button>
          <button class="dbk-manabtn" data-mana="0">0</button>
          <button class="dbk-manabtn" data-mana="1">1</button>
          <button class="dbk-manabtn" data-mana="2">2</button>
          <button class="dbk-manabtn" data-mana="3">3</button>
          <button class="dbk-manabtn" data-mana="4">4</button>
          <button class="dbk-manabtn" data-mana="5">5</button>
          <button class="dbk-manabtn" data-mana="6">6+</button>
        </div>
        <div class="dbk-search"><input id="dbkSearch" placeholder="🔍 ค้นหา..."></div>
      </div>
      <div class="dbk-grid" id="dbkGrid"></div>
      <div class="dbk-pager" id="dbkPager"></div>
    </div>
    <div class="dbk-right">
      <div class="dbk-righthead">
        <div class="dbk-heroimg" id="dbkHeroImg"></div>
        <input class="dbk-deckname" id="dbkDeckName" value="${DBK.name}">
        <button class="dbk-close" id="dbkClose">✕</button>
      </div>
      <div class="dbk-saved-section">
        <div class="dbk-saved-header">
          <span>🗂️ ทัพที่บันทึก</span>
          <button class="dbk-saved-new" id="dbkNewDeck">+ ทัพใหม่</button>
        </div>
        <div class="dbk-saved-list" id="dbkSavedList"></div>
      </div>
      <div class="dbk-decklist" id="dbkDeckList"></div>
      <div class="dbk-curve" id="dbkCurve"></div>
      <div class="dbk-footer">
        <div class="dbk-count" id="dbkCount"></div>
        <button class="dbk-savebtn" id="dbkSave">${DBK.deckId?"💾 อัพเดตทัพ":"💾 บันทึกทัพ"}</button>
      </div>
    </div>
  </div>`;

  document.getElementById("dbkClose").onclick=()=>{ ov.classList.add("hidden"); ov.classList.remove("dbk-active"); ov.innerHTML=""; if(_dbkOnClose){ const cb=_dbkOnClose; _dbkOnClose=null; cb(); } else showStart(); };
  document.querySelectorAll("#dbkFactionTabs .dbk-ftab").forEach(b=>{ b.classList.toggle("active",b.dataset.f===DBK.faction);
    b.onclick=()=>dbkSetFaction(b.dataset.f); });
  document.querySelectorAll("#dbkSubTabs .dbk-tab").forEach(b=>{ b.classList.toggle("active",b.dataset.tab===DBK.tab);
    b.onclick=()=>{ DBK.tab=b.dataset.tab; DBK.page=0;
      document.querySelectorAll("#dbkSubTabs .dbk-tab").forEach(x=>x.classList.toggle("active",x===b)); dbkRenderGrid(); }; });
  document.querySelectorAll("#dbkManaFilter .dbk-manabtn").forEach(b=>{ b.classList.toggle("active",b.dataset.mana==="all");
    b.onclick=()=>{ DBK.mana=b.dataset.mana==="all"?null:Number(b.dataset.mana); DBK.page=0;
      document.querySelectorAll("#dbkManaFilter .dbk-manabtn").forEach(x=>x.classList.toggle("active",x===b)); dbkRenderGrid(); }; });
  document.getElementById("dbkSearch").oninput=(e)=>{ DBK.search=e.target.value.trim(); DBK.page=0; dbkRenderGrid(); };
  document.getElementById("dbkDeckName").oninput=(e)=>{ DBK.name=e.target.value; };
  const heroEmoji={human:"🤴",ghost:"👰",chaos:"🐅",hanthawaddy:"🐘"}; document.getElementById("dbkHeroImg").appendChild(buildArt("hero_"+DBK.faction,heroEmoji[DBK.faction]||"🐅","",null));
  document.getElementById("dbkNewDeck").onclick=()=>{
    DBK.deckId=null; DBK.deck={}; DBK.name="ทัพใหม่";
    document.getElementById("dbkDeckName").value=DBK.name;
    document.getElementById("dbkSave").textContent="💾 บันทึกทัพ";
    dbkRenderDeck(); dbkRenderSavedDecks(); dbkRenderGrid(); };
  document.getElementById("dbkSave").onclick=(e)=>{
    const btn=e.currentTarget;
    const all=_getAllDecks();
    if(DBK.deckId){
      const d=all.find(x=>x.id===DBK.deckId);
      if(d){ d.name=DBK.name; d.deck={...DBK.deck}; _saveAllDecks(all); }
    } else {
      const id=Date.now().toString(36);
      all.push({id,name:DBK.name,cls:DBK.faction,deck:{...DBK.deck}});
      _saveAllDecks(all); DBK.deckId=id;
    }
    localStorage.setItem("lastfield_active_"+DBK.faction,DBK.deckId);
    dbkRenderSavedDecks();
    btn.textContent="✅ บันทึกแล้ว!";
    setTimeout(()=>{ btn.textContent="💾 อัพเดตทัพ"; },1200); };

  dbkRenderGrid(); dbkRenderDeck(); dbkRenderSavedDecks(); }

/* =================== TIMER (1:30 ต่อเทิร์น) =================== */
function updateTimerUI(){ const t=document.getElementById("timer"); if(!t) return;
  // โหมดลุยเดี่ยว (vs AI) ไม่จับเวลา — กดดันโดยไม่จำเป็น
  if(!G || G.over || MODE==="ai"){ t.innerHTML=""; t._arc=false; return; }
  const r=20, circ=+(2*Math.PI*r).toFixed(1);
  const frac=Math.max(0,timeLeft/TURN_SECONDS); const off=+(circ*(1-frac)).toFixed(1);
  const urgent=timeLeft<=20; const clr=urgent?"#ff6b6b":"#f0c040";
  const m=Math.floor(timeLeft/60), s=timeLeft%60; const lbl=m+":"+(s<10?"0":"")+s;
  if(!t._arc){ t.innerHTML=`<svg class="timer-arc" viewBox="0 0 50 50" width="46" height="46">
    <circle cx="25" cy="25" r="${r}" stroke="rgba(255,255,255,.12)" fill="none" stroke-width="4"/>
    <circle class="arc-fg" cx="25" cy="25" r="${r}" fill="none" stroke-width="4" stroke-linecap="round"
      stroke-dasharray="${circ}" stroke-dashoffset="0" transform="rotate(-90 25 25)"/>
    <text class="arc-lbl" x="25" y="30" text-anchor="middle" font-size="12" font-weight="bold" font-family="inherit"></text>
  </svg>`; t._arc=true; }
  const fg=t.querySelector(".arc-fg"), lb=t.querySelector(".arc-lbl");
  if(fg){ fg.style.stroke=clr; fg.setAttribute("stroke-dashoffset",off); }
  if(lb){ lb.setAttribute("fill",clr); lb.textContent=lbl; }
  t.classList.toggle("timer-urgent",urgent); }
function stopTimer(){ if(TIMER){ clearInterval(TIMER); TIMER=null; } }
function startTimer(){ stopTimer(); if(!G || G.over || MODE==="ai"){ updateTimerUI(); return; }
  timeLeft=TURN_SECONDS; updateTimerUI();
  TIMER=setInterval(()=>{ timeLeft--; updateTimerUI();
    if(timeLeft<=0){ stopTimer(); if(!G.over && !(MODE==="ai"&&G.turn===1)){ log("⏱ หมดเวลา! จบเทิร์นอัตโนมัติ"); endTurn(); } } },1000); }

/* =================== ANIMATION การโจมตี (การ์ดพุ่งชน) =================== */
function lungeAnim(srcId,dstId,cls){ if(typeof document==="undefined") return;
  const s=document.getElementById(srcId), d=document.getElementById(dstId);
  if(!s||!d) return;
  const sr=s.getBoundingClientRect(), dr=d.getBoundingClientRect(); if(!sr.width) return;
  const dx=(dr.left+dr.width/2)-(sr.left+sr.width/2), dy=(dr.top+dr.height/2)-(sr.top+sr.height/2);
  const dist=Math.sqrt(dx*dx+dy*dy)||1; const nx=dx/dist, ny=dy/dist;
  const g=s.cloneNode(true);
  g.style.cssText=`position:fixed;left:${sr.left}px;top:${sr.top}px;width:${sr.width}px;height:${sr.height}px;margin:0;z-index:500;pointer-events:none;`;
  document.body.appendChild(g);
  // 1. Anticipation
  g.style.transition="transform 100ms ease-out";
  requestAnimationFrame(()=>g.style.transform=`translate(${-nx*18}px,${-ny*18}px) scale(0.95)`);
  // 2. Dash
  setTimeout(()=>{ g.style.transition="transform 90ms cubic-bezier(0.4,0,1,1)"; g.style.transform=`translate(${dx*.76}px,${dy*.76}px) scale(1.08)`; },100);
  // 3. Hit-Stop + reactions
  setTimeout(()=>{ g.style.transition="none"; hitReact(dstId,nx,ny); impactSparks(sr,dr,cls||"neutral"); },195);
  // 4. Recoil
  setTimeout(()=>{ g.style.transition="transform 150ms cubic-bezier(0,0,0.3,1)"; g.style.transform="translate(0,0) scale(1)"; },360);
  setTimeout(()=>g.remove(),520); }

function hitReact(id,nx,ny){ const t=document.getElementById(id); if(!t) return;
  t.classList.add("anim-flash");
  t.style.transition="transform 70ms ease-out"; t.style.transform=`translate(${nx*10}px,${ny*10}px)`;
  setTimeout(()=>{ t.style.transition="transform 80ms ease-out"; t.style.transform=""; },70);
  setTimeout(()=>{ t.style.transition=""; t.classList.remove("anim-flash"); t.classList.add("anim-shake"); setTimeout(()=>t.classList.remove("anim-shake"),300); },200); }

function impactSparks(sr,dr,cls){ const cx=(sr.left+sr.width/2+dr.left+dr.width/2)/2, cy=(sr.top+sr.height/2+dr.top+dr.height/2)/2;
  // ponytail: 6 div sparks; swap to canvas if count needs to scale
  const colors=cls==="human"?["#ff4400","#ffcc00","#ff8800"]:cls==="ghost"?["#9b30ff","#00ee88","#cc44ff"]:cls==="chaos"?["#d4860c","#ffd06a","#ff8800"]:cls==="hanthawaddy"?["#8b0000","#d4af37","#c0392b"]:["#fff","#aaa","#ffe066"];
  for(let i=0;i<6;i++){ const p=document.createElement("div"); const a=(i/6)*Math.PI*2; const r=28+Math.random()*20;
    p.style.cssText=`position:fixed;left:${cx-4}px;top:${cy-4}px;width:8px;height:8px;border-radius:50%;background:${colors[i%3]};pointer-events:none;z-index:600;transition:transform .32s ease-out,opacity .32s ease-out;`;
    document.body.appendChild(p);
    requestAnimationFrame(()=>{ p.style.transform=`translate(${Math.cos(a)*r}px,${Math.sin(a)*r}px) scale(0.2)`; p.style.opacity="0"; });
    setTimeout(()=>p.remove(),370); } }

function screenShake(){ const app=document.getElementById("app");
  app.classList.remove("anim-screen-shake");
  requestAnimationFrame(()=>app.classList.add("anim-screen-shake"));
  setTimeout(()=>app.classList.remove("anim-screen-shake"),250); }

function spellBurstAnim(targetId){ const t=document.getElementById(targetId); if(!t) return;
  const r=t.getBoundingClientRect(); const cx=r.left+r.width/2, cy=r.top+r.height/2;
  // Expanding ring
  const ring=document.createElement("div");
  ring.style.cssText=`position:fixed;left:${cx-48}px;top:${cy-48}px;width:96px;height:96px;border-radius:50%;border:2px solid rgba(180,140,255,.85);pointer-events:none;z-index:600;transition:transform .38s ease-out,opacity .38s ease-out;`;
  document.body.appendChild(ring);
  requestAnimationFrame(()=>{ ring.style.transform="scale(2.4)"; ring.style.opacity="0"; });
  setTimeout(()=>ring.remove(),420);
  // Flash target
  t.classList.add("anim-flash"); setTimeout(()=>t.classList.remove("anim-flash"),260);
  // Sparks
  const colors=["#c080ff","#ff80c0","#80ccff","#ffe060","#c0ffcc"];
  for(let i=0;i<10;i++){ const p2=document.createElement("div"); const a=(i/10)*Math.PI*2; const rd=36+Math.random()*24;
    p2.style.cssText=`position:fixed;left:${cx-5}px;top:${cy-5}px;width:10px;height:10px;border-radius:50%;background:${colors[i%5]};pointer-events:none;z-index:600;transition:transform .36s ease-out,opacity .36s ease-out;`;
    document.body.appendChild(p2);
    requestAnimationFrame(()=>{ p2.style.transform=`translate(${Math.cos(a)*rd}px,${Math.sin(a)*rd}px) scale(0.1)`; p2.style.opacity="0"; });
    setTimeout(()=>p2.remove(),400); } }

/* =================== HEARTHSTONE-STYLE POINTER DRAG (การ์ดตามเมาส์/นิ้ว) =================== */
let PDRAG=null, _suppressClick=false;
function startPointerDrag(o,i,e,cardEl){
  if(PDRAG) return;                                                 // มีการลากค้างอยู่ → ไม่เริ่มซ้อน (กันหลายนิ้ว/หลายปุ่ม)
  if(e.button!=null && e.button>0) return;                          // เมาส์ซ้าย/แตะเท่านั้น
  if(o!==G.turn||G.over||(MODE==="ai"&&G.turn===1)) return;
  const entry=G.p[o].hand[i]; if(!entry || G.p[o].baht<entry.cost) return;
  PDRAG={o,handIndex:i,id:entry.id,def:CARDS[entry.id],sx:e.clientX,sy:e.clientY,moved:false,clone:null,cardEl,pointerId:e.pointerId};
  window.addEventListener("pointermove",pdMove);
  window.addEventListener("pointerup",pdEnd);
  window.addEventListener("pointercancel",pdEnd); }
function pdMove(e){ if(!PDRAG || e.pointerId!==PDRAG.pointerId) return;   // เฉพาะ pointer เดิม
  if(!PDRAG.moved){
    if(Math.hypot(e.clientX-PDRAG.sx,e.clientY-PDRAG.sy)<8) return;  // ขยับน้อย = ถือเป็นคลิก ไม่ใช่ลาก
    PDRAG.moved=true; hidePreview();
    const clone=fullCardDom(PDRAG.id,null); clone.classList.add("drag-ghost");
    clone.style.position="fixed"; clone.style.zIndex="900"; clone.style.pointerEvents="none";
    document.body.appendChild(clone); PDRAG.clone=clone;
    if(PDRAG.cardEl) PDRAG.cardEl.classList.add("dragging-src");
    // ไฮไลต์ช่องวาง/เป้าหมายผ่านสถานะเดิม (PLACING/PENDING)
    if(PDRAG.def.type==="minion"){ if(fieldCount(G.p[PDRAG.o])<FIELD_MAX){ PLACING={handIndex:PDRAG.handIndex}; PENDING=null; render(); } }
    else if(PDRAG.def.type==="spell"&&PDRAG.def.target){ PENDING={kind:"spell",handIndex:PDRAG.handIndex,owner:PDRAG.o,ttype:PDRAG.def.target}; PLACING=null; render(); }
  }
  if(PDRAG.clone){ PDRAG.clone.style.left=e.clientX+"px"; PDRAG.clone.style.top=e.clientY+"px"; } }
function pdEnd(e){ if(PDRAG && e.pointerId!=null && e.pointerId!==PDRAG.pointerId) return;  // ไม่ใช่ pointer ที่กำลังลาก
  window.removeEventListener("pointermove",pdMove);
  window.removeEventListener("pointerup",pdEnd);
  window.removeEventListener("pointercancel",pdEnd);
  const d=PDRAG; PDRAG=null; if(!d) return;
  if(d.clone) d.clone.remove();
  if(d.cardEl) d.cardEl.classList.remove("dragging-src");
  if(!d.moved) return;                                              // แตะเฉยๆ (ไม่ได้ลาก) → ปล่อยให้ onclick จัดการ
  _suppressClick=true; setTimeout(()=>{ _suppressClick=false; },150); // กัน synthetic click ที่ตามหลัง pointerup
  resolvePointerDrop(d, document.elementFromPoint(e.clientX,e.clientY)); }
function elToTarget(el){ if(!el||!el.closest) return null;
  const mn=el.closest(".minion"); if(mn&&mn.id&&mn.id[0]==="m"){ const uid=+mn.id.slice(1); for(const p of G.p) for(const m of allUnits(p)) if(m.uid===uid) return m; }
  const h=el.closest(".hero"); if(h&&h.id&&h.id.indexOf("hero")===0){ const o=+h.id.slice(4); return G.p[o].hero; }
  return null; }
function resolvePointerDrop(d,el){ const o=d.o, def=d.def;
  // เทิร์นเปลี่ยน/เกมจบกลางการลาก (เช่น timer หมดใน PvP) → ยกเลิก กันวางผิดฝั่ง
  if(G.over || o!==G.turn){ cancelDragState(); return; }
  // มือเปลี่ยน (เช่นโดน effect) → index อาจไม่ตรง ยกเลิกเพื่อความปลอดภัย
  if(!G.p[o].hand[d.handIndex] || G.p[o].hand[d.handIndex].id!==d.id){ cancelDragState(); return; }
  if(def.type==="minion"){
    const slot=el&&el.closest?el.closest(".slot:not(.move-slot)"):null;
    if(slot&&slot.dataset&&slot.dataset.line!=null&&fieldCount(G.p[o])<FIELD_MAX){ PLACING={handIndex:d.handIndex}; placeMinion(slot.dataset.line,+slot.dataset.idx); }
    else cancelDragState();
    return; }
  const entry=G.p[o].hand[d.handIndex];
  if(def.type==="weapon"){
    if(entry&&G.p[o].baht>=entry.cost){ pay(o,entry); G.p[o].hand.splice(d.handIndex,1); equipWeapon(o,entry.id); finishPlay(o); }
    else cancelDragState();
    return; }
  // spell
  if(def.target){ const tgt=elToTarget(el);
    if(tgt && PENDING && spellValid(PENDING.ttype, tgt.isHero?{isHero:true,owner:tgt.owner}:tgt, PENDING.owner)) resolvePending(tgt);
    else cancelDragState();
  } else {  // คาถาไม่เล็งเป้า → ปล่อยที่ไหนก็ใช้
    if(entry&&G.p[o].baht>=entry.cost){ pay(o,entry); G.p[o].hand.splice(d.handIndex,1); log(`${G.p[o].name} ใช้ ${def.name}`); if(def.spell) def.spell(o,null); finishPlay(o); }
    else cancelDragState(); } }
function cancelDragState(){ PLACING=null; PENDING=null; SEL=null; render(); }

/* =================== AIM ARROW (Hearthstone-style) =================== */
let _aim={x:innerWidth/2,y:innerHeight/2};
function aimOriginEl(){
  if(SEL) return document.getElementById(SEL.isHero?("hero"+SEL.owner):("m"+SEL.uid));
  if(PENDING){
    if(PENDING.kind==="battlecry"&&PENDING.inst) return document.getElementById("m"+PENDING.inst.uid);
    if(PENDING.kind==="spell") return document.querySelector("#handBot .card.selectedcard");
    if(PENDING.kind==="power") return document.querySelector(".heropower:not(.opp)");
  }
  return null;
}
function isAiming(){ return !PDRAG && !!aimOriginEl(); }
function aimSvg(){ let s=document.getElementById("aimArrow");
  if(!s){ const NS="http://www.w3.org/2000/svg"; s=document.createElementNS(NS,"svg"); s.id="aimArrow";
    const line=document.createElementNS(NS,"path"); line.setAttribute("class","aim-line"); line.id="aimLine";
    const head=document.createElementNS(NS,"polygon"); head.setAttribute("class","aim-head"); head.id="aimHead";
    s.appendChild(line); s.appendChild(head); document.body.appendChild(s); }
  return s; }
function updateAim(){ const existing=document.getElementById("aimArrow");
  if(!isAiming()){ if(existing) existing.style.display="none"; return; }
  const origin=aimOriginEl(); if(!origin){ if(existing) existing.style.display="none"; return; }
  const svg=aimSvg(); svg.style.display="block";
  const r=origin.getBoundingClientRect(); const ox=r.left+r.width/2, oy=r.top+r.height/2;
  const mx=_aim.x, my=_aim.y;
  // เป้าใต้เคอร์เซอร์ valid ไหม → เปลี่ยนสีลูกศร (เขียว=ตีได้ / แดง=ยังไม่ valid)
  const tgt=elToTarget(document.elementFromPoint(mx,my)); let good=false;
  if(tgt){ const tobj=tgt.isHero?{isHero:true,owner:tgt.owner}:tgt;
    if(SEL) good=canAttackTarget(SEL,tobj);
    else if(PENDING&&PENDING.ttype) good=spellValid(PENDING.ttype,tobj,PENDING.owner); }
  const dist=Math.hypot(mx-ox,my-oy);
  const cx=(ox+mx)/2, cy=(oy+my)/2 - Math.min(150,dist*0.35) - 22;   // โค้งขึ้นแบบ HS
  const ang=Math.atan2(my-cy,mx-cx); const L=28,W=16;
  document.getElementById("aimLine").setAttribute("d",`M ${ox} ${oy} Q ${cx} ${cy} ${mx} ${my}`);
  document.getElementById("aimHead").setAttribute("points",
    `${mx},${my} ${mx-L*Math.cos(ang)+W*Math.sin(ang)},${my-L*Math.sin(ang)-W*Math.cos(ang)} ${mx-L*Math.cos(ang)-W*Math.sin(ang)},${my-L*Math.sin(ang)+W*Math.cos(ang)}`);
  svg.classList.toggle("aim-good",good);
}
if(!window._aimBound){ window._aimBound=true;
  window.addEventListener("pointermove",(e)=>{ _aim.x=e.clientX; _aim.y=e.clientY; if(isAiming()) updateAim(); },{passive:true}); }

/* =================== FLOAT =================== */
function floatText(anchorId,text,color){ const node=document.getElementById(typeof anchorId==="number"?"m"+anchorId:anchorId)||document.getElementById("m"+anchorId);
  const f=el("div","float",text); f.style.color=color; const r=node?node.getBoundingClientRect():{left:innerWidth/2,top:innerHeight/2,width:0};
  const isDmg=/^-\d+$/.test(text);
  f.style.left=(r.left+r.width/2-10)+"px"; f.style.top=(r.top-8)+"px";
  if(isDmg) f.classList.add("float-pop");
  document.body.appendChild(f); setTimeout(()=>f.remove(),isDmg?750:1000); }

/* =================== OPPONENT ACTION BANNER =================== */
let _announceTimer=null;
function announce(cardId, title, sub, cls){
  const existing=document.getElementById("actionBanner"); if(existing) existing.remove();
  clearTimeout(_announceTimer);
  const b=el("div","action-banner "+(cls||"neutral")); b.id="actionBanner";
  const who=cls&&G?G.p.find(p=>p.cls===cls)?.name:""; // ชื่อผู้เล่น
  if(who){ const lbl=el("div","ab-label",who+" ใช้"); b.appendChild(lbl); }
  // art thumbnail
  const img=document.createElement("img"); img.className="ab-art"; img.alt="";
  img.src="art/"+cardId+".png"; img.onerror=()=>img.remove();
  b.appendChild(img);
  b.appendChild(el("div","ab-title",title));
  if(sub){ const s=el("div","ab-sub"); const ci=sub.indexOf(":"); if(ci>-1) s.innerHTML=`<b>${sub.slice(0,ci+1)}</b>${sub.slice(ci+1)}`; else s.textContent=sub; b.appendChild(s); }
  document.body.appendChild(b);
  _announceTimer=setTimeout(()=>{ b.classList.add("ab-fade"); setTimeout(()=>{ if(b.parentNode) b.remove(); },360); },2000); }

/* =================== OVERLAYS =================== */
const ov=document.getElementById("overlay");
function showStart(){ ov.classList.remove("hidden"); ov.classList.add("startbg"); ov.innerHTML=`
  <div class="start-logo" id="startLogo"></div>
  <div class="start-tagline">เมื่อประวัติศาสตร์ ตำนาน และสตรีทฟู้ด... ทะลุมิติมาซัดกัน!</div>
  <div class="cta-row">
    <button class="btn cta" id="btnAI">ลุยเดี่ยว<br><span class="cta-sub">(VS AI)</span></button>
    <button class="btn cta alt" id="btnHot">ดวลเดือด<br><span class="cta-sub">(PvP 1v1)</span></button>
  </div>
  <div class="start-row2">
    <button class="btn-tutorial" id="btnStory">📜 เนื้อเรื่อง</button>
    <button class="btn-tutorial" id="btnHelp">📖 ตำราพิชัยสงคราม (วิธีเล่น)</button>
    <button class="btn-tutorial" id="btnDeckBuilder">🃏 จัดทัพ (Deck Builder)</button>
  </div>`;
  document.getElementById("startLogo").appendChild(buildArt("logo","LAST FIELD","",null));
  document.getElementById("btnAI").onclick=()=>{ MODE="ai"; chooseClass(); };
  document.getElementById("btnHot").onclick=()=>{ MODE="hotseat"; chooseClass(); };
  document.getElementById("btnStory").onclick=showStory;
  document.getElementById("btnHelp").onclick=showTutorial;
  document.getElementById("btnDeckBuilder").onclick=showDeckBuilder; }

/* =================== เนื้อเรื่อง (Story / Lore) =================== */
// แผนผังความสัมพันธ์ 4 ฝ่าย: มุมมองของ "แถว" ที่มีต่อ "คอลัมน์"
const REL_FACTIONS=[
  {key:"human",       icon:"🏰", name:"อยุธยา"},
  {key:"hanthawaddy", icon:"🐘", name:"หงสาวดี"},
  {key:"ghost",       icon:"👻", name:"พระโขนง"},
  {key:"chaos",       icon:"🐅", name:"ซุ้มเสือโจร"},
];
// [from][to] = {v:มุมมอง, t:โทน (foe/threat/prey/avoid)}
const REL_MATRIX={
  human:{ hanthawaddy:{v:"ศัตรูคู่อาฆาต",t:"foe"}, ghost:{v:"ภัยเหนือธรรมชาติ",t:"threat"}, chaos:{v:"กบฏทรยศ",t:"foe"} },
  hanthawaddy:{ human:{v:"เป้าหมายหลัก",t:"foe"}, ghost:{v:"ความงมงาย",t:"avoid"}, chaos:{v:"แรงงานเถื่อน",t:"prey"} },
  ghost:{ human:{v:"ผู้รบกวนความสงบ",t:"threat"}, hanthawaddy:{v:"เครื่องผลิตวิญญาณ",t:"prey"}, chaos:{v:"เหยื่ออันโอชะ",t:"prey"} },
  chaos:{ human:{v:"แหล่งขโมยเสบียง",t:"prey"}, hanthawaddy:{v:"มหาอำนาจต้องหลบ",t:"avoid"}, ghost:{v:"พื้นที่อันตราย",t:"avoid"} },
};
function buildRelMatrix(){
  let head="<tr><th class='rm-corner'>มุมมอง ↘ ต่อ →</th>";
  for(const c of REL_FACTIONS) head+=`<th class="rm-col f-${c.key}">${c.icon}<br>${c.name}</th>`;
  head+="</tr>";
  let rows="";
  for(const r of REL_FACTIONS){
    rows+=`<tr><th class="rm-row f-${r.key}">${r.icon} ${r.name}</th>`;
    for(const c of REL_FACTIONS){
      if(r.key===c.key){ rows+=`<td class="rm-self">—</td>`; continue; }
      const cell=REL_MATRIX[r.key][c.key];
      rows+=`<td class="rm-cell rm-${cell.t}">${cell.v}</td>`;
    }
    rows+="</tr>";
  }
  return `<table class="rel-matrix">${head}${rows}</table>`;
}

function showStory(){
  const m=el("div","tutorial-modal story-modal"); m.id="storyModal";
  m.innerHTML=`<div class="tutorial-box story-box">
    <h2>📜 ปฐมบทแห่งสมรภูมิสุดท้าย</h2>
    <p class="story-lead">ในยุคทองที่กรุงศรีอยุธยารุ่งเรืองถึงขีดสุดในฐานะมหานครแห่งมนตราและการค้าโลก แผ่นดินไหวครั้งใหญ่ที่ชานเมืองท้ายน้ำได้เผยให้เห็น <b>"ศิลานิลกาฬ"</b> (Aether-Onyx) แร่เวทมนตร์โบราณเปล่งประกายฟ้าอมม่วง ขุมพลังบริสุทธิ์ที่หลับใหลมานับพันปี</p>
    <p class="story-lead">พื้นที่นั้นบิดเบี้ยวด้วยรัศมีพลังงาน ท้องฟ้าย้อมสีออโรร่า ต้นไม้กลายเป็นคริสตัล ทางการสั่งปิดผนึกและขนานนามมันว่า <b>"Last Field"</b> ทว่ากลิ่นอายของแร่ได้ดึงดูดขั้วอำนาจทั้งสี่ให้มาเผชิญหน้ากัน...</p>
    <div class="story-factions">
      <div class="story-faction f-human">
        <h3>🛡️ ราชอาณาจักรอยุธยา</h3>
        <p class="story-quote">"อำนาจที่ควบคุมไม่ได้ คือหายนะที่รอวันปะทุ"</p>
        <p>กองทัพหลวงและนักรบเกราะหนักมองว่าแร่นี้คือดาบสองคม — ขับเคลื่อน <b>ทัพเครื่องจักร</b>และปืนใหญ่นารายณ์สังหารได้ แต่หากรั่วไหลจะล้างเมืองทั้งเมือง</p>
        <p class="story-goal">🎯 บุกเข้า Last Field เพื่อ <b>ปิดผนึก</b>เตาปฏิกรณ์ธรรมชาติ กางบาเรียคุ้มกันขีดสุด และผูกขาดการสกัดแร่เพื่อรัฐเท่านั้น</p>
      </div>
      <div class="story-faction f-ghost">
        <h3>👻 ผีพระโขนง</h3>
        <p class="story-quote">"แร่แห่งชีวิต คือกุญแจปลดแอกวิญญาณ"</p>
        <p>สำหรับภูตผี ศิลานิลกาฬคือ <b>"หยาดน้ำตาแห่งปรโลก"</b> ที่มีความถี่สอดคล้องกับโลกความตาย เมื่อวิญญาณดูดซับ ร่างโปร่งแสงจะก่อตัวเป็นรูปธรรมและไม่ดับสูญอีก</p>
        <p class="story-goal">🎯 เถรขวาดและมหาภูตตำนานต้องการยึดใจกลาง Last Field ประกอบพิธี <b>"ประตูผีจุติ"</b> เชื่อมโลกคนเป็น-คนตาย ปลดปล่อยกองทัพวิญญาณนับแสน</p>
      </div>
      <div class="story-faction f-chaos">
        <h3>🐅 ซุ้มโจรเสือ</h3>
        <p class="story-quote">"กฎหมายมีไว้ให้คนเขลา ส่วนพลังมีไว้ให้ผู้ล่า"</p>
        <p>ขุนโจรโลกมืดมองแร่เป็น <b>"ทองคำสีเลือด"</b> มูลค่ามหาศาลในตลาดมืด เศษแร่ก้อนเดียวซื้อกองเรือรบ หรือหลอมรวมกับกระบี่อาคมสร้างศาสตราทลายเกราะองครักษ์หลวง</p>
        <p class="story-goal">🎯 สอดแนม ลอบเร้น บุกปล้น! ขุนเสือสั่งระดมลูกสมุนสลับตำแหน่ง<b>ค่ายกล</b>เจาะแนวป้องกัน ขุดสายแร่หลักให้ได้มากที่สุดก่อนพื้นที่พังทลาย</p>
      </div>
      <div class="story-faction f-hanthawaddy">
        <h3>🐘 จักรวรรดิหงสาวดี</h3>
        <p class="story-quote">"แผ่นดินที่ไม่ยอมพิชิต ย่อมไม่คู่ควรกับจักรพรรดิ"</p>
        <p>บุเรงนองได้ยินถึงพลังแร่ศิลานิลกาฬจากสายลับทั่วสุวรรณภูมิ กองทัพหงสาวดีที่เคยเอาชนะอยุธยา กษัตริย์มอญ และพม่าได้มาเผชิญหน้าใน Last Field พร้อมยุทธวิธี<b>ล้อมกำแพงและกดขวัญ</b>ระดับตำนาน</p>
        <p class="story-goal">🎯 บุเรงนองต้องการแร่เพื่อ<b>หล่อหลอมจักรวรรดิอมตะ</b> — พิชิตทุกฝ่ายบนสนาม บันทึกชัยชนะลงในพงศาวดาร และขยายอาณาจักรหงสาวดีข้ามมิติ</p>
      </div>
      <div class="story-faction f-neutral">
        <h3>⚓ กองทัพอาสาต่างแดน</h3>
        <p class="story-quote">"ทุกความเสี่ยงบนโลกนี้ ย่อมมีราคาที่เหมาะสม"</p>
        <p>ข่าวลือเรื่องแร่ทรงพลังกว่ามานาทุกชนิดแพร่ไปตามเส้นทางสายไหมทางทะเล จักรวรรดิตะวันตก-ตะวันออกส่งสายลับ มือระเบิด และทหารรับจ้างระดับพระกาฬแฝงตัวเข้าอยุธยา</p>
        <p class="story-goal">🎯 ไม่ฝักใฝ่ฝ่ายใด — พร้อมหักหลังทัพหลวง ช่วยโจร หรือรับจ้างผี <b>หากค่าตอบแทนสูงพอ</b></p>
      </div>
    </div>
    <h2 class="rel-title">🔗 แผนผังความสัมพันธ์ระหว่างฝ่าย</h2>
    <p class="rel-lead">อ่านจากซ้าย: ฝ่ายในแถว <b>มองฝ่ายในคอลัมน์</b>อย่างไร · ศูนย์กลางความขัดแย้งคือการแย่งแร่ <b>ศิลานิลกาฬ</b></p>
    <div class="rel-matrix-wrap">${buildRelMatrix()}</div>
    <div class="rel-legend">
      <span class="rl foe">⚔️ ศัตรูที่ต้องบดขยี้</span>
      <span class="rl threat">⚠️ ภัยที่ต้องเฝ้าระวัง</span>
      <span class="rl prey">🩸 เหยื่อ/ทรัพยากร</span>
      <span class="rl avoid">🌫️ หลบเลี่ยง</span>
    </div>
    <p class="story-end">⚔️ เมื่อแนวพรมแดนแตกออกจากการปะทะครั้งแรก ท้องทุ่งนี้กลายเป็นกระดานหมากรุกนองเลือด ผู้ที่รอดชีวิตและครอบครองศิลาอาถรรพ์ จะเป็นผู้กำหนดอนาคตของจักรวาลอยุธยาทั้งหมด!</p>
    <div style="text-align:center;margin-top:14px;"><button class="btn" id="btnStoryClose">เข้าสู่สมรภูมิ ➜</button></div>
  </div>`;
  document.body.appendChild(m);
  document.getElementById("btnStoryClose").onclick=()=>m.remove();
  m.addEventListener("click",e=>{ if(e.target===m) m.remove(); }); }

/* =================== ตำราพิชัยสงคราม (Tutorial) =================== */
function showTutorial(){
  const m=el("div","tutorial-modal"); m.id="tutorialModal";
  m.innerHTML=`<div class="tutorial-box">
    <h2>📖 ตำราพิชัยสงคราม</h2>
    <div class="tut-grid">
      <div class="tut-row"><span class="lbl">ทัพหลัง</span>
        <div class="tut-slot back">🏹</div><div class="tut-slot back">🪄</div><div class="tut-slot back">🗡️</div></div>
      <div class="tut-row"><span class="lbl">ทัพหน้า</span>
        <div class="tut-slot front">🛡️</div><div class="tut-slot front">⚔️</div><div class="tut-slot front">⚔️</div><div class="tut-slot front">🛡️</div></div>
    </div>
    <ul class="tut-list">
      <li>กระดานแต่ละฝั่งมี <b>ทัพหน้า 4 ช่อง</b> และ <b>ทัพหลัง 3 ช่อง</b> (รวมสูงสุด 7 ตัว/ฝั่ง) วางแบบ Fixed Position เลือกช่องเองได้</li>
      <li><b>ทัพหน้า</b> ปกป้องทั้งทัพหลังและฮีโร่ — ตีใกล้ปะทะกันจะโดนสวนกลับทั้งคู่</li>
      <li><b>ตีไกล 🏹 / ลอบสังหาร 🗡️</b> ยิงจากทัพหลังได้โดยไม่โดนสวนกลับ (Snipe)</li>
      <li>ยูนิตตีใกล้ที่อยู่ทัพหลังจะ <b>ปลอดภัยแต่โจมตีไม่ได้</b></li>
      <li>ถ้าทัพหน้าศัตรูโล่งหมด เลือกได้ว่าจะตีทัพหลังหรือพุ่งเข้าตีฮีโร่</li>
      <li><b>ลอบสังหาร 🗡️</b> ทะลุทัพหน้าไปเก็บทัพหลังได้ทันที ข้ามตัว 'คุ้มกัน'</li>
      <li><b>วิถีโจร (ย้ายตำแหน่ง)</b> คลิกยูนิตที่วางแล้ว แล้วคลิกซ้ำเพื่อย้ายทัพหน้า↔หลัง — บางตัว (เสือตำนาน) จะเปิดเอฟเฟกต์พิเศษ แต่จะหมดสิทธิโจมตีเทิร์นนั้น</li>
      <li><b>ขวัญผวา 😱</b> สะสมครบ 3 สแต็ค ยูนิตจะสติแตกตายทันที (จุดเด่นฝ่ายผีพระโขนง)</li>
      <li><b>ยันต์ 🛡 (Divine Shield)</b> กันความเสียหายครั้งแรกที่ได้รับ แล้วหายไป</li>
      <li><b>ดูดวิญญาณ 🩸</b> ดาเมจที่ทำได้ = ฟื้นเลือดฮีโร่คุณเท่ากัน</li>
      <li>💡 บนมือถือ: <b>กดค้างที่การ์ด</b> เพื่อดูรายละเอียดแบบเต็ม</li>
    </ul>
    <div style="text-align:center;margin-top:14px;"><button class="btn" id="btnTutClose">เข้าใจแล้ว!</button></div>
  </div>`;
  document.body.appendChild(m);
  document.getElementById("btnTutClose").onclick=()=>m.remove();
  m.addEventListener("click",e=>{ if(e.target===m) m.remove(); }); }

function chooseClass(){ chosen=[]; chosenDecks=[null,null]; pickOne(0); }
function pickOne(idx){
  const who=MODE==="ai"?(idx===0?"คุณ":"AI"):`ผู้เล่น ${idx+1}`;
  const allCls=["human","ghost","chaos","hanthawaddy"];
  if(MODE==="ai"&&idx===1){ const left=allCls.filter(c=>!chosen.includes(c)); chosen.push(rand(left.length?left:allCls)); startGame(); return; }
  const featH=["taksin","warelephant","bangrajan","phichai"];
  const featG=["yommaraj","therakwat","krasue","pimark"];
  const featC=["suathai","kunsuea","kongkraphan","tattooer"];
  const featHan=["bayinnaung","ngahsinbyu","razadarit","blackbannermarshal"];
  ov.classList.remove("hidden"); ov.classList.remove("startbg");
  ov.innerHTML=`<h2 style="margin-bottom:10px">${who} — เลือกฝ่าย</h2>
  <div class="choose-row slide-in">
    <div class="choose-card human" id="pkHuman">
      <div class="big" id="bigHuman"></div>
      <div class="choose-hero-name">สมเด็จพระนเรศวรมหาราช</div>
      <div class="choose-faction-name">⚔️ กองทัพอยุธยา</div>
      <div class="choose-difficulty">★ เริ่มต้น</div>
      <div class="choose-faction-tags">คุมกระดาน · จัดค่ายกล · บุกทะลวง</div>
      <div class="choose-units" id="unitsHuman"></div>
    </div>
    <div class="choose-card ghost" id="pkGhost">
      <div class="big" id="bigGhost"></div>
      <div class="choose-hero-name">แม่นากพระโขนง</div>
      <div class="choose-faction-name">👻 อาณาเขตพระโขนง</div>
      <div class="choose-difficulty">★★ กลาง</div>
      <div class="choose-faction-tags">หลอกหลอน · ขวัญผวา · ลอบสังหาร</div>
      <div class="choose-units" id="unitsGhost"></div>
    </div>
    <div class="choose-card chaos" id="pkChaos">
      <div class="big" id="bigChaos"></div>
      <div class="choose-hero-name">เสือมเหศวร หัวหน้าซุ้มโจร</div>
      <div class="choose-faction-name">🐅 ซุ้มเสือโจร</div>
      <div class="choose-difficulty">★★★ ยาก</div>
      <div class="choose-faction-tags">อาคมคงกระพัน · เสือตำนาน · วิถีโจร</div>
      <div class="choose-units" id="unitsChaos"></div>
    </div>
    <div class="choose-card hanthawaddy" id="pkHanthawaddy">
      <div class="big" id="bigHanthawaddy"></div>
      <div class="choose-hero-name">พระมหาอุปราชา มังกะยอชวา</div>
      <div class="choose-faction-name">🐘 จักรวรรดิหงสาวดี</div>
      <div class="choose-difficulty">★★★ ยาก</div>
      <div class="choose-faction-tags">พิชิต · กดขวัญ · ล้อมกำแพง</div>
      <div class="choose-units" id="unitsHanthawaddy"></div>
    </div>
  </div>
  <div class="start-tagline slide-in">วีรบุรุษ วิญญาณ เสือตำนาน และจักรพรรดิผู้พิชิต... ใครจะเป็นผู้ครองสมรภูมิ!</div>`;
  document.getElementById("bigHuman").appendChild(buildArt("hero_human","🤴","choose-art","big"));
  document.getElementById("bigGhost").appendChild(buildArt("hero_ghost","👰","choose-art","big"));
  document.getElementById("bigChaos").appendChild(buildArt("hero_chaos","🐅","choose-art","big"));
  document.getElementById("bigHanthawaddy").appendChild(buildArt("hero_hanthawaddy","🐘","choose-art","big"));
  [["unitsHuman",featH],["unitsGhost",featG],["unitsChaos",featC],["unitsHanthawaddy",featHan]].forEach(([elId,feat])=>{
    const ul=document.getElementById(elId);
    feat.forEach(id=>{ const d=CARDS[id]; if(!d) return;
      const u=el("div","choose-unit"); u.innerHTML=`<span class="cu-art">${d.art}</span><span class="cu-name">${d.name}</span><span style="margin-left:auto;font-size:10px;opacity:.6">${d.cost}<img src="art/baht-coin.svg" width="12" height="12" style="vertical-align:middle;margin-left:1px"></span>`;
      ul.appendChild(u); }); });
  document.getElementById("pkHuman").onclick=()=>{ chosen.push("human"); nxt(idx); };
  document.getElementById("pkGhost").onclick=()=>{ chosen.push("ghost"); nxt(idx); };
  document.getElementById("pkChaos").onclick=()=>{ chosen.push("chaos"); nxt(idx); };
  document.getElementById("pkHanthawaddy").onclick=()=>{ chosen.push("hanthawaddy"); nxt(idx); };
  function nxt(i){ showDeckPicker(chosen[i],i,(deck)=>{ chosenDecks[i]=deck; if(i===0) pickOne(1); else startGame(); }); } }

function showDeckPicker(cls,idx,onChosen){
  const allDecks=_getAllDecks().filter(d=>d.cls===cls);
  const activeId=_getActiveDeckId(cls);
  const heroN={human:"สมเด็จพระนเรศวรมหาราช",ghost:"แม่นากพระโขนง",chaos:"เสือมเหศวร หัวหน้าซุ้มโจร",hanthawaddy:"พระมหาอุปราชา มังกะยอชวา"}[cls]||cls;
  const clsN={human:"⚔️ กองทัพอยุธยา",ghost:"👻 อาณาเขตพระโขนง",chaos:"🐅 ซุ้มเสือโจร",hanthawaddy:"🐘 จักรวรรดิหงสาวดี"}[cls]||cls;
  ov.classList.remove("hidden"); ov.classList.remove("startbg");
  ov.innerHTML=`<div class="dp-box slide-in">
    <div class="dp-header"><div class="dp-hero-name">${heroN}</div><div class="dp-cls-name">${clsN}</div></div>
    <h3 class="dp-title">เลือกทัพที่จะใช้</h3>
    <div class="dp-list" id="dpList"></div>
    <div class="dp-footer">
      <button class="btn dp-back-btn" id="dpBack">← เปลี่ยนฝ่าย</button>
      <button class="btn dp-edit-btn" id="dpEdit">✏️ จัดทัพ</button>
      <button class="btn dp-draft-btn" id="dpDraft">🎴 Draft</button>
    </div></div>`;
  const list=document.getElementById("dpList");

  // Default deck row
  const defRow=el("div","dp-row dp-default");
  defRow.innerHTML=`<div class="dp-row-info"><div class="dp-row-name">🏛 ทัพมาตรฐาน</div><div class="dp-row-sub">ทัพเริ่มต้น · ${DECK_SIZE} ใบ</div></div>`;
  const defBtn=el("button","dp-use","เล่นทัพนี้"); defBtn.onclick=()=>onChosen(null);
  defRow.appendChild(defBtn); list.appendChild(defRow);

  // Saved decks
  if(!allDecks.length){ list.appendChild(el("div","dp-empty","ยังไม่มีทัพที่บันทึก")); }
  else { allDecks.forEach(deck=>{
    const n=Object.values(deck.deck||{}).reduce((s,v)=>s+v,0);
    const isActive=deck.id===activeId;
    const row=el("div","dp-row"+(isActive?" dp-active":""));
    const info=el("div","dp-row-info");
    info.innerHTML=`<div class="dp-row-name">${deck.name}${isActive?'<span class="dp-badge">ล่าสุด</span>':''}</div><div class="dp-row-sub">${n} ใบ</div>`;
    const btn=el("button","dp-use","เล่นทัพนี้");
    btn.onclick=()=>{ const arr=[]; Object.entries(deck.deck||{}).forEach(([id,c])=>{ for(let i=0;i<c;i++) arr.push(id); }); onChosen(arr.length===DECK_SIZE?arr:null); };
    row.appendChild(info); row.appendChild(btn); list.appendChild(row);
  }); }

  document.getElementById("dpBack").onclick=()=>{ chosen.pop(); pickOne(idx); };
  document.getElementById("dpEdit").onclick=()=>{ _dbkOnClose=()=>showDeckPicker(cls,idx,onChosen); DBK.faction=cls; showDeckBuilder(); };
  document.getElementById("dpDraft").onclick=()=>showDraft(cls,idx,onChosen);
}

/* =================== LOG HISTORY =================== */
function showLogHistory(){
  const m=el("div","overlay log-history-ov"); m.onclick=e=>{ if(e.target===m) m.remove(); };
  const box=el("div","log-history-box");
  const hdr=el("div","lh-header"); hdr.innerHTML="📜 ประวัติการต่อสู้";
  const closeBtn=el("button","btn lh-close","✕"); closeBtn.onclick=()=>m.remove();
  hdr.appendChild(closeBtn); box.appendChild(hdr);
  const inner=el("div","log-history-inner");
  let curRound=-1;
  for(let i=LOG_HISTORY.length-1;i>=0;i--){
    const e=LOG_HISTORY[i];
    if(e.round!==curRound){ curRound=e.round;
      inner.appendChild(el("div","lh-round","รอบที่ "+curRound)); }
    inner.appendChild(el("div","lh-entry",e.msg)); }
  if(!LOG_HISTORY.length) inner.appendChild(el("div","lh-empty","ยังไม่มีประวัติ"));
  box.appendChild(inner); m.appendChild(box); document.body.appendChild(m); }

/* =================== DRAFT MODE =================== */
function showDraft(cls,idx,onChosen){
  const pool=Object.entries(CARDS).filter(([,d])=>!d.token&&(d.cls===cls||d.cls==="neutral")).map(([id])=>id);
  const draftDeck=[];
  const PICKS=15;
  let pickNum=0;
  function nextPick(){
    if(pickNum>=PICKS){ onChosen(draftDeck); return; }
    pickNum++;
    const shuffled=shuffle([...pool]);
    const choices=[];
    for(const id of shuffled){
      if(choices.includes(id)) continue;
      const cnt=draftDeck.filter(x=>x===id).length;
      const maxC=CARDS[id].rarity==="legendary"?1:2;
      if(cnt<maxC) choices.push(id);
      if(choices.length>=3) break;
    }
    showDraftPick(choices,pickNum,PICKS,draftDeck,(chosen)=>{ draftDeck.push(chosen); nextPick(); });
  }
  nextPick();
}

function showDraftPick(choices,current,total,draftDeck,onPick){
  ov.classList.remove("hidden"); ov.classList.remove("startbg");
  ov.innerHTML="";
  const modal=el("div","draft-modal");

  // ── Header: title + progress dots ──
  const hdr=el("div","draft-hdr");
  const htop=el("div","draft-htop");
  htop.innerHTML=`<span class="draft-label">🎴 Draft Mode</span><span class="draft-pick-num">เลือกการ์ดที่ <b>${current}</b> / ${total}</span>`;
  hdr.appendChild(htop);
  const dots=el("div","draft-dots");
  for(let i=0;i<total;i++){
    const cls=i<current-1?"draft-dot picked":i===current-1?"draft-dot current":"draft-dot";
    dots.appendChild(el("div",cls));
  }
  hdr.appendChild(dots);
  modal.appendChild(hdr);

  // ── Picks row: 3 cards full-width, never wrap ──
  const picks=el("div","draft-picks");
  choices.forEach(id=>{
    const def=CARDS[id];
    const wrap=el("div","draft-pick-wrap");
    const scaleBox=el("div","dc-scale-box");
    const scaleInner=el("div","dc-scale-inner");
    scaleInner.appendChild(fullCardDom(id,null));
    scaleBox.appendChild(scaleInner);
    wrap.appendChild(scaleBox);
    const RNAME={common:"ธรรมดา",rare:"หายาก",epic:"มหากาพย์",legendary:"ตำนาน"};
    const lbl=el("div","draft-pick-lbl");
    lbl.innerHTML=`<span class="dpl-r rarity-${def.rarity||"common"}">${RNAME[def.rarity||"common"]}</span>`
      +`<span class="dpl-c">${draftDeck.filter(x=>x===id).length}/${def.rarity==="legendary"?1:2}</span>`;
    wrap.appendChild(lbl);
    wrap.onclick=()=>{
      picks.querySelectorAll(".draft-pick-wrap").forEach(w=>w.classList.add("dn-fade"));
      wrap.classList.remove("dn-fade"); wrap.classList.add("dn-chosen");
      setTimeout(()=>onPick(id),200);
    };
    picks.appendChild(wrap);
  });
  modal.appendChild(picks);

  // ── Deck tracker footer ──
  const footer=el("div","draft-footer");
  // Mana curve
  const curve=el("div","ds-curve");
  const buckets={}; draftDeck.forEach(id=>{ const c=Math.min(CARDS[id].cost||0,7); buckets[c]=(buckets[c]||0)+1; });
  const maxB=Math.max(...Object.values(buckets),1);
  for(let c=0;c<=7;c++){
    const col=el("div","ds-col"); const cnt=buckets[c]||0;
    const bar=el("div","ds-bar"); bar.style.height=Math.round((cnt/maxB)*28)+"px";
    col.appendChild(bar); col.appendChild(el("div","ds-clabel",c===7?"7+":String(c))); curve.appendChild(col);
  }
  footer.appendChild(curve);
  // Card chips sorted by cost
  const chipWrap=el("div","ds-chips");
  const byCost={}; draftDeck.forEach(id=>{ const c=CARDS[id].cost||0; if(!byCost[c]) byCost[c]={}; byCost[c][id]=(byCost[c][id]||0)+1; });
  Object.keys(byCost).sort((a,b)=>+a-+b).forEach(cost=>{
    Object.entries(byCost[cost]).forEach(([id,cnt])=>{
      const chip=el("div","ds-chip");
      chip.innerHTML=`<span class="ds-cost">${cost}</span><span class="ds-cname">${CARDS[id].name}</span>${cnt>1?`<span class="ds-cnt">×${cnt}</span>`:""}`;
      chipWrap.appendChild(chip);
    });
  });
  if(!draftDeck.length) chipWrap.appendChild(el("span","ds-empty","ยังไม่มีการ์ด — เลือกการ์ดแรก!"));
  footer.appendChild(chipWrap);
  modal.appendChild(footer);
  ov.appendChild(modal);
}

function showPassScreen(onReady,toName,btnText){ ov.classList.remove("hidden"); ov.classList.remove("startbg");
  const name=toName||cur().name;
  ov.innerHTML=`<h1>📱➡️📱</h1><h2>ส่งเครื่องให้ ${name}</h2><p>อย่าให้คู่ต่อสู้เห็นการ์ดในมือ!</p><button class="btn" id="btnReady">${btnText||"พร้อม เริ่มเทิร์น"}</button>`;
  document.getElementById("btnReady").onclick=()=>{ ov.classList.add("hidden"); if(onReady) onReady(); else startTurn(G.turn); }; }
function showGameOver(w){ stopTimer(); ov.classList.remove("hidden"); ov.classList.remove("startbg"); const W=G.p[w];
  if(typeof SFX!=="undefined"){ const isPlayer0Win=w===viewer(); setTimeout(()=>isPlayer0Win?SFX.win():SFX.lose(),200); }
  ov.innerHTML=`<h1>🏆 ${W.name} ชนะ!</h1><h2>${CLSLABEL[W.cls]||W.cls} เป็นผู้พิชิต</h2><button class="btn" id="btnAgain">เล่นอีกครั้ง</button>`;
  document.getElementById("btnAgain").onclick=()=>location.reload(); }

function loadSavedDeck(cls){
  try{
    const all=_getAllDecks().filter(d=>d.cls===cls);
    const activeId=_getActiveDeckId(cls);
    const d=activeId?all.find(x=>x.id===activeId):all[all.length-1];
    if(d&&d.deck){ const a=[]; Object.entries(d.deck).forEach(([id,n])=>{ for(let i=0;i<n;i++) a.push(id); }); if(a.length===DECK_SIZE) return a; }
    // fallback: old single-deck storage
    const s=JSON.parse(localStorage.getItem("lastfield_deck_"+cls)||"null");
    if(s&&s.deck){ const a=[]; Object.entries(s.deck).forEach(([id,n])=>{ for(let i=0;i<n;i++) a.push(id); }); if(a.length===DECK_SIZE) return a; }
  }catch(e){}
  return DECKS[cls].slice(); }

function startGame(){ ov.classList.add("hidden"); ov.classList.remove("startbg"); document.getElementById("log").innerHTML=""; uidCounter=1;
  const names=MODE==="ai"?["คุณ","AI"]:["ผู้เล่น 1","ผู้เล่น 2"];
  G={ p:[newPlayer(chosen[0],names[0]),newPlayer(chosen[1],names[1])], turn:0, round:1, started:false, over:false, deathsThisTurn:0, mines:[] };
  G.p.forEach((p,o)=>{ p.hero.owner=o; p.deck=shuffle(chosenDecks[o]||loadSavedDeck(p.cls)); });
  drawCard(0,3); drawCard(1,4); G.p[1].hand.push({id:"coin",cost:0});
  log("⚔️ เริ่มศึก!");
  if(MODE==="hotseat"){
    showMulligan(0,()=>showPassScreen(()=>showMulligan(1,()=>showPassScreen(()=>startTurn(0),G.p[0].name,"พร้อม เริ่มเกม")),G.p[1].name,"ส่งต่อให้ จัดมัลลิแกน"));
  } else {
    showMulligan(0,()=>{ aiMulligan(1); startTurn(0); }); } }

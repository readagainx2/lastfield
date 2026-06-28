"use strict";
/* ===== HUMAN: กองทัพอยุธยา + เครื่องจักรอยุธยา ===== */
Object.assign(CARDS, {
  /* tokens */
  tahanrap:{name:"ทหารราบ",art:"🪖",cost:1,type:"minion",atk:1,hp:1,cls:"human",token:true,tag:"soldier"},
  ongkrak:{name:"องครักษ์",art:"🛡️",cost:2,type:"minion",atk:2,hp:2,cls:"human",token:true,tag:"soldier"},
  ironscrap:{name:"เศษเหล็กอาคม",art:"⚙️",cost:1,type:"spell",cls:"human",token:true,tag:"machine",target:"friendlyUnit",
    desc:"มอบ +2 พลังชีวิต ให้เครื่องจักร 1 ตัว",
    spell:(o,tg)=>{ if(!tg) return; if(CARDS[tg.cardId]&&CARDS[tg.cardId].tag==="machine"){ buffMinion(tg,0,2); floatText(tg.uid,"+2❤️","#7CFC00"); } else floatText(tg.uid,"ต้องใส่เครื่องจักร","#ff6b6b"); }},

  /* minions */
  conscript:{name:"ทหารเลวแนวหน้า",art:"🧍",cost:1,type:"minion",atk:1,hp:2,cls:"human",rarity:"common",tag:"soldier",
    desc:"ค่ายกล: หากมียูนิตที่มีค่าร่ายสูงกว่าอยู่ติดกัน จะได้รับพลังโจมตี +1",
    formation:(m,p,line,i)=>{ const a=p[line]; if([a[i-1],a[i+1]].some(n=>n&&CARDS[n.cardId].cost>CARDS[m.cardId].cost)) m.auraAtk+=1; }},
  suea:{name:"ทหารเสือพระนเรศวร",art:"🐯",cost:3,type:"minion",atk:2,hp:2,cls:"human",kw:["charge"],rarity:"common",tag:"soldier",desc:"จู่โจม"},
  archer:{name:"พลธนูหลวง",art:"🏹",cost:2,type:"minion",atk:2,hp:2,cls:"human",kw:["ranged"],rarity:"common",tag:"soldier",desc:"โจมตีระยะไกล"},
  royalguard:{name:"จตุรงคบาท",art:"💂",cost:3,type:"minion",atk:2,hp:4,cls:"human",kw:["taunt"],rarity:"rare",tag:"soldier",
    desc:"คุ้มกัน · ขวัญกำลังใจ: เมื่อฮีโร่คุณโจมตี ฟื้นพลังชีวิต 2",
    onHeroAttack:(o,self)=>{ self.hp=Math.min(self.maxHp,self.hp+2); floatText(self.uid,"+2","#7CFC00"); }},
  bangrajan:{name:"ชาวบ้านบางระจัน",art:"🧑‍🌾",cost:3,type:"minion",atk:3,hp:4,cls:"human",kw:["taunt"],rarity:"common",
    desc:"คุ้มกัน · อาฆาต: ยูนิตเพื่อนทุกตัวในสนาม +1/+1",
    deathrattle:(o)=>{ allUnits(G.p[o]).forEach(m=>buffMinion(m,1,1)); log("ชาวบ้านบางระจันสู้ตาย! ยูนิตเพื่อน +1/+1"); }},
  cannon:{name:"ปืนใหญ่จ่ารงค์",art:"💥",cost:5,type:"minion",atk:0,hp:4,cls:"human",rarity:"rare",cannotAttack:true,
    desc:"ไม่สามารถโจมตีปกติได้ · สิ้นสุดเทิร์น: ยิงดาเมจ 3 (หรือ 5 ถ้ามีคุ้มกันอยู่แถวหน้า)",
    endTurn:(o,self)=>{ const p=G.p[o]; const bonus=self.line==="back"&&p.front.some(u=>u&&u.taunt); const dmg=bonus?5:3;
      const e=allUnits(G.p[1-o]).filter(u=>!u.stealth); const tg=e.length?rand(e):G.p[1-o].hero; log(`ปืนใหญ่ยิง ${dmg}!`); dealDamage(tg,dmg); }},
  yamo:{name:"ท้าวสุรนารี (ย่าโม) วีรสตรีโคราช",art:"⚔️",cost:5,type:"minion",atk:3,hp:5,cls:"human",rarity:"legendary",general:true,
    desc:"แม่ทัพ · เปิดตัว: ยูนิตเพื่อนทุกตัว +1/+1 · ค่ายกล: ยูนิตข้างๆ มีโจมตี +1 เพิ่มเติม",
    battlecry:(o)=>{ allUnits(G.p[o]).forEach(m=>buffMinion(m,1,1)); log("ย่าโมจุดไฟกองทัพ! ทุกยูนิต +1/+1"); },
    formation:(m,p,line,i)=>{ const a=p[line]; [a[i-1],a[i+1]].forEach(n=>{ if(n) n.auraAtk+=1; }); }},
  maetap:{name:"แม่ทัพหน้า",art:"🎖️",cost:5,type:"minion",atk:4,hp:5,cls:"human",rarity:"rare",general:true,desc:"แม่ทัพ · เปิดตัว: ยูนิตเพื่อนที่อยู่ติดกัน +1/+1"},
  phichai:{name:"พระยาพิชัยดาบหัก ยอดขุนพลหาญ",art:"🗡️",cost:7,type:"minion",atk:5,hp:4,cls:"human",kw:["charge"],rarity:"legendary",
    desc:"จู่โจม · เปิดตัว: สร้างความเสียหายเท่ากับพลังโจมตียูนิตนี้ ใส่ยูนิตศัตรู 1 ตัว",
    battlecryTarget:"enemyUnit",
    battlecry:(o,tg,self)=>{ if(tg){ dealDamage(tg,self?self.atk:5); log(`พระยาพิชัยดาบหักโจมตี ${tg.name}!`); } }},
  taksin:{name:"พระเจ้าตากสินมหาราช ผู้กอบกู้แผ่นดิน",art:"👑",cost:7,type:"minion",atk:6,hp:6,cls:"human",rarity:"legendary",desc:"เปิดตัว: เรียกองครักษ์ 2/2 จำนวน 2 ตัว เข้าทัพหน้า",
    battlecry:(o)=>summon(o,"ongkrak",2,"front")},
  ekatotsarot:{name:"สมเด็จพระเอกาทศรถ จอมทัพปลุกพล",art:"🏰",cost:8,type:"minion",atk:5,hp:5,cls:"human",rarity:"legendary",
    desc:"เปิดตัว: ฟื้นคืนชีพ 'ทหารอยุธยา' ที่ตายไปแล้ว 3 ตัว (สุ่ม) พร้อมสถานะ 'จู่โจม'",
    battlecry:(o)=>{ const dead=G.p[o].deadMinions.filter(id=>CARDS[id].tag==="soldier"); if(!dead.length){ log("ไม่มีทหารอยุธยาที่ตายไป"); return; }
      const picked=shuffle(dead.slice()).slice(0,3);
      picked.forEach(id=>{ const inst=makeInstance(id,o); inst.canAttack=true; inst.charge=true; summonInst(o,inst); }); log(`พระเอกาทศรถฟื้นคืนชีพ ${picked.length} นาย!`); }},
  warelephant:{name:"เจ้าพระยาปราบหงสาวดี ช้างศึกคู่แผ่นดิน",art:"🐘",cost:8,type:"minion",atk:6,hp:7,cls:"human",tag:"beast",kw:["taunt"],rarity:"legendary",trample:true,
    desc:"คุ้มกัน · เหยียบ: หากช้างศึกโจมตีและทำลายยูนิตทัพหน้าศัตรู ดาเมจส่วนเกินทะลุไปยังฮีโร่ศัตรู"},

  /* spells */
  calltoarms:{name:"ประกาศศึก",art:"📣",cost:2,type:"spell",cls:"human",rarity:"common",desc:"จั่ว 2 ใบ · การ์ด 'ทหารอยุธยา' ที่จั่วได้ลดค่าร่าย 1",
    spell:(o)=>{ const before=G.p[o].hand.length; drawCard(o,2); const drawn=G.p[o].hand.slice(before);
      drawn.forEach(e=>{ if(CARDS[e.id].tag==="soldier"){ e.cost=Math.max(0,e.cost-1); } }); }},
  plukkwan:{name:"ปลุกขวัญกำลังใจ",art:"🔥",cost:2,type:"spell",cls:"human",rarity:"common",target:"friendlyUnit",desc:"ยูนิตเพื่อน +2/+2",
    spell:(o,tg)=>buffMinion(tg,2,2)},
  looksorn:{name:"ลูกศรพิฆาต",art:"🎯",cost:3,type:"spell",cls:"human",rarity:"common",target:"enemyChar",desc:"สร้างความเสียหาย 3",
    spell:(o,tg)=>dealDamage(tg,3)},

  /* ===== NEW HUMAN COMBO CARDS ===== */
  dualbladevanguard:{name:"ทหารทะลวงฟันดาบคู่",art:"⚔️",cost:2,type:"minion",atk:2,hp:2,cls:"human",rarity:"common",tag:"soldier",
    desc:"คอมโบ: หากคุณลงการ์ด 'ทหารอยุธยา' ใบอื่นไปแล้วในเทิร์นนี้ ได้รับ 'จู่โจม' และโจมตี +2",
    battlecry:(o,tg,self)=>{ const played=G.p[o].cardsPlayedThisTurn||[];
      const soldierCount=played.filter(id=>CARDS[id]&&CARDS[id].tag==="soldier").length;
      // ตัวเองถูก push แล้วก่อน battlecry ดังนั้น >= 2 = มีทหารอื่นก่อนหน้า
      if(soldierCount>=2){ self.charge=true; self.canAttack=true; buffMinion(self,2,0);
        log("ทหารทะลวงฟันวิ่งตามน้ำ! คอมโบ: จู่โจม + โจมตี +2"); floatText(self.uid,"Combo!","#ffaa00"); } }},

  signalflagcommander:{name:"นายกองธงอาณัติ",art:"🚩",cost:3,type:"minion",atk:2,hp:4,cls:"human",rarity:"rare",tag:"soldier",
    battlecryTarget:"friendlyUnit",
    desc:"เปิดตัว: เลือกทหารอยุธยาเพื่อน 1 ตัวบนสนามนำกลับขึ้นมือ และลดค่าร่ายมันลง 2 หน่วย",
    battlecry:(o,tg,self)=>{ if(!tg||tg===self) return;
      if(CARDS[tg.cardId]&&CARDS[tg.cardId].tag==="soldier"){
        const p=G.p[o]; const L=locate(tg); if(!L) return;
        L.p[L.line][L.i]=null;
        const newCost=Math.max(0,CARDS[tg.cardId].cost-2);
        if(p.hand.length<10) p.hand.push({id:tg.cardId,cost:newCost});
        else { log("มือเต็ม! "+tg.name+" หายไป"); return; }
        log(`นายกองโบกธง! ดึง ${tg.name} กลับขึ้นมือ ค่าร่ายเหลือ ${newCost}`);
      } else floatText(self.uid,"ต้องเลือกทหารอยุธยา","#ff6b6b"); }},

  tacticalfallback:{name:"เสียงแตรถอยฉาก",art:"📯",cost:0,type:"spell",cls:"human",rarity:"epic",target:"friendlyUnit",
    desc:"นำยูนิตเพื่อน 1 ตัวบนสนามกลับขึ้นมือ การ์ดนั้นจะมีค่าร่ายเป็น 0 ในเทิร์นนี้",
    spell:(o,tg)=>{ if(!tg) return; const L=locate(tg); if(!L) return;
      L.p[L.line][L.i]=null;
      if(G.p[o].hand.length<10) G.p[o].hand.push({id:tg.cardId,cost:0,tempCost:true});
      log(`เสียงแตรถอยฉากดังขึ้น! ${tg.name} กลับขึ้นมือ ค่าร่ายเป็น 0 ในเทิร์นนี้`); }},

  /* ===== NEW HUMAN UNITS ===== */
  dangshield:{name:"พลโล่ดั้งทะลวงฟัน",art:"🛡️",cost:3,type:"minion",atk:2,hp:5,cls:"human",kw:["taunt"],rarity:"rare",tag:"soldier",
    desc:"คุ้มกัน · ค่ายกลดั้งหน้า: ยูนิตเพื่อนที่อยู่ด้านหลัง(คอลัมน์เดียวกัน) จะไม่ตกเป็นเป้าหมายเวทย์ของศัตรู",
    formation:(m,p,line,i)=>{ if(line==="front"&&p.back[i]){ p.back[i].elusive=true; } }},

  amathamat:{name:"กองอาทมาตสอดแนม",art:"🌿",cost:2,type:"minion",atk:2,hp:2,cls:"human",kw:["ranged"],rarity:"rare",tag:"soldier",
    desc:"โจมตีระยะไกล · เปิดตัว: ทำลาย 'ล่องหน' ของศัตรูในเลนเดียวกัน และได้รับโจมตี +1",
    battlecry:(o,tg,self)=>{ const p=G.p[o]; const pEnemy=G.p[1-o];
      let col=p.front.indexOf(self); if(col===-1) col=p.back.indexOf(self);
      if(col!==-1){ [pEnemy.front[col],pEnemy.back[col]].forEach(u=>{ if(u&&u.stealth){ u.stealth=false; floatText(u.uid,"ถูกพบตัว!","#ffaa00"); } }); }
      buffMinion(self,1,0); log("กองอาทมาตสอดแนมพบเป้าหมาย! โจมตี +1"); }},

  fieldmedic:{name:"หมอยาสนามหลวง",art:"🩺",cost:3,type:"minion",atk:1,hp:4,cls:"human",rarity:"rare",tag:"soldier",
    desc:"สิ้นสุดเทิร์น: ฟื้นฟูพลังชีวิต 2 หน่วย ให้ยูนิตเพื่อนที่อยู่ติดกันซ้ายและขวา",
    endTurn:(o,self)=>{ const p=G.p[o]; const line=p.front.includes(self)?p.front:p.back; const idx=line.indexOf(self);
      if(idx===-1) return;
      [line[idx-1],line[idx+1]].forEach(u=>{ if(u&&u.hp<u.maxHp){ u.hp=Math.min(u.maxHp,u.hp+2); floatText(u.uid,"+2❤️","#7CFC00"); } }); }},

  /* ===== NEW HUMAN SPELLS ===== */
  bamboopalisade:{name:"ยุทธการขวากชนัก",art:"🎋",cost:2,type:"spell",cls:"human",rarity:"epic",
    desc:"ยูนิตทัพหน้าของคุณทั้งหมด +2 พลังชีวิต และได้รับ 'สะท้อนกลับ' (สร้างดาเมจ 1 ใส่ศัตรูที่โจมตีพวกมัน)",
    spell:(o)=>{ let applied=false;
      G.p[o].front.forEach(u=>{ if(u){ buffMinion(u,0,2);
        const oldOnAttacked=u.onAttacked;
        u.onAttacked=(attacker)=>{ if(oldOnAttacked) oldOnAttacked(attacker); dealDamage(attacker,1); floatText(attacker.uid,"-1 ขวากชนัก","#ff5555"); };
        floatText(u.uid,"ติดขวากชนัก","#ffaa00"); applied=true; } });
      if(applied) log("กองทัพอยุธยาวางแนวขวากชนักที่ทัพหน้า!"); }},

  sapperdemolition:{name:"ระเบิดดินดำขุดอุโมงค์",art:"🧨",cost:4,type:"spell",cls:"human",rarity:"epic",target:"enemyUnit",
    desc:"เลือกยูนิตศัตรู 1 ตัว: สร้างความเสียหาย 4 ให้ยูนิตศัตรูทั้งหมดในเลน (คอลัมน์) นั้น",
    spell:(o,tg)=>{ if(!tg) return; const pEnemy=G.p[1-o];
      let col=pEnemy.front.indexOf(tg); if(col===-1) col=pEnemy.back.indexOf(tg);
      if(col!==-1){ log(`ดินดำระเบิดตู้มในเลนที่ ${col+1}!`); [pEnemy.front[col],pEnemy.back[col]].forEach(u=>{ if(u) dealDamage(u,4); }); } }},

  /* weapon */
  dabkhab:{name:"พระแสงดาบคาบค่าย",art:"🗡️",cost:3,type:"weapon",atk:3,dur:2,cls:"human",rarity:"epic",desc:"อาวุธ · โจมตีได้ 2 ครั้ง ดาเมจ 3"},

  /* ===== NEW HUMAN MACHINE UNITS & SPELL ===== */
  ironcrossbowcart:{name:"เกวียนหน้าไม้กลหน้ากระดาน",art:"🚜",cost:4,type:"minion",atk:3,hp:4,cls:"human",tag:"machine",kw:["ranged"],rarity:"rare",
    desc:"โจมตีระยะไกล · สิ้นสุดเทิร์น: สุ่มยิงความเสียหาย 1 หน่วย ใส่ศัตรู 2 ครั้ง",
    endTurn:(o,self)=>{ for(let i=0;i<2;i++){ const targets=[...allUnits(G.p[1-o]).filter(u=>!u.stealth),G.p[1-o].hero];
      if(targets.length){ const tg=rand(targets); dealDamage(tg,1); log(`เกวียนหน้าไม้กลยิงสาดกระสุนใส่ ${tg.name||"ฮีโร่"} 1 ดาเมจ!`); } } }},

  steamvent:{name:"ระบายความร้อนฉุกเฉิน",art:"💨",cost:2,type:"spell",cls:"human",rarity:"epic",target:"friendlyUnit",
    desc:"เลือกเครื่องจักรฝ่ายคุณ 1 ตัว: ฟื้นฟูพลังชีวิตจนเต็ม และสุ่มทำดาเมจเท่ากับที่ฟื้นฟูไปใส่ศัตรู 1 ตัว",
    spell:(o,tg)=>{ if(!tg) return;
      if(CARDS[tg.cardId]&&CARDS[tg.cardId].tag==="machine"){
        const heal=tg.maxHp-tg.hp;
        if(heal>0){ tg.hp=tg.maxHp; floatText(tg.uid,`+${heal}❤️`,"#7CFC00"); log(`ระบายความร้อน! ฟื้นฟู ${heal} หน่วย`);
          const targets=[...allUnits(G.p[1-o]).filter(u=>!u.stealth),G.p[1-o].hero];
          if(targets.length){ const et=rand(targets); dealDamage(et,heal); log(`ไอน้ำพุ่งกระแทก ${et.name||"ฮีโร่"} ทำดาเมจ ${heal}!`); }
        } else log("เครื่องจักรพลังชีวิตเต็มอยู่แล้ว ระบายความร้อนไม่เกิดผลดาเมจ");
      } else floatText(tg.uid,"ต้องใส่เครื่องจักร","#ff6b6b"); }},

  luangakkani:{name:"หลวงอัคนีรจนา ปรมาจารย์แห่งคลังแสง",art:"🔧",cost:6,type:"minion",atk:4,hp:6,cls:"human",tag:"soldier",rarity:"legendary",
    desc:"เปิดตัว: สุ่มนำ 'เครื่องจักร' ที่ตายไปแล้ว 1 ตัวขึ้นมือและร่าย 0 · ค่ายกล: เครื่องจักรติดกันโจมตี +2",
    battlecry:(o)=>{ const dead=G.p[o].deadMinions.filter(id=>CARDS[id]&&CARDS[id].tag==="machine");
      if(dead.length){ const id=rand(dead); if(G.p[o].hand.length<10) G.p[o].hand.push({id,cost:0}); log(`หลวงอัคนีรจนากู้คืน ${CARDS[id].name} และปรับค่าร่ายเป็น 0!`); }
      else log("ไม่มีเครื่องจักรที่ถูกทำลายให้กู้คืน"); },
    formation:(m,p,line,i)=>{ const a=p[line]; [a[i-1],a[i+1]].forEach(n=>{ if(n&&CARDS[n.cardId]&&CARDS[n.cardId].tag==="machine") n.auraAtk+=2; }); }},

  /* machine minions */
  naraikannon:{name:"ปืนใหญ่นารายณ์สังหาร มหาอัคนีล้างทัพ",art:"💣",cost:5,type:"minion",atk:4,hp:5,cls:"human",tag:"machine",rarity:"legendary",cannotAttack:true,
    desc:"สิ้นสุดเทิร์น: ยิงดาเมจเท่าค่าโจมตีใส่ศัตรูสุ่ม",
    endTurn:(o,self)=>{ const targets=[...allUnits(G.p[1-o]).filter(u=>!u.stealth),G.p[1-o].hero]; const tg=rand(targets); dealDamage(tg,effAtk(self)); log(`ปืนใหญ่นารายณ์ยิง ${effAtk(self)} ดาเมจ!`); }},
  ironphayon:{name:"หุ่นพยนต์โลหะ",art:"🤖",cost:4,type:"minion",atk:3,hp:5,cls:"human",tag:"machine",rarity:"rare",kw:["taunt"],
    desc:"คุ้มกัน · อาฆาต: สร้างเศษเหล็กอาคม ขึ้นมือ 1 ใบ",
    deathrattle:(o)=>{ G.p[o].hand.push({id:"ironscrap",cost:CARDS["ironscrap"].cost}); log("หุ่นพยนต์แตกเป็นเศษเหล็กอาคม!"); }},
  rhinochariot:{name:"รถศึกเกราะระมาด",art:"🛡️",cost:5,type:"minion",atk:5,hp:4,cls:"human",tag:"machine",rarity:"epic",kw:["charge"],overrun:true,
    desc:"จู่โจม · Overrun: หากสังหาร Minion ศัตรูได้ โจมตีต่อได้ทันที"},
  firekite:{name:"ว่าวอัคคีปักษา",art:"🪁",cost:3,type:"minion",atk:3,hp:2,cls:"human",tag:"machine",rarity:"rare",
    desc:"เปิดตัว: สร้างดาเมจ 2 ใส่ยูนิตศัตรู 1 ตัว",
    battlecryTarget:"enemyUnit",
    battlecry:(o,tg)=>{ if(tg) dealDamage(tg,2); }},
  aetherforge:{name:"เตาหลอมพลังงานศิลา",art:"🔥",cost:2,type:"minion",atk:0,hp:4,cls:"human",tag:"machine",rarity:"epic",cannotAttack:true,auraForge:true,
    desc:"ออร่า: การ์ดเครื่องจักรในมือต้นทุน -1 และเครื่องจักรในสนาม +1 โจมตี"},
});

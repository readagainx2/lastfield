"use strict";
/* ===== GHOST: อาณาเขตพระโขนง ===== */
Object.assign(CARDS, {
  /* token */
  wandering:{name:"วิญญาณเร่ร่อน",art:"👻",cost:1,type:"minion",atk:1,hp:1,cls:"ghost",token:true,kw:["stealth"]},

  /* minions */
  kumari:{name:"กุมารีเสียงกระซิบ",art:"👧",cost:2,type:"minion",atk:1,hp:3,cls:"ghost",rarity:"rare",
    desc:"เปิดตัว: สุ่มมอบ 'ขวัญผวา' 1 ขั้น ใส่ยูนิตศัตรู 2 ตัว",
    battlecry:(o)=>{ const enemies=[...allUnits(G.p[1-o]).filter(u=>!u.stealth)].sort(()=>Math.random()-.5);
      enemies.slice(0,2).forEach(u=>addTerror(u,1)); log(`กุมารีกระซิบ! ขวัญผวา 1 ใส่ศัตรู ${Math.min(2,enemies.length)} ตัว!`); }},
  phantomdancer:{name:"นางรำไร้เงา",art:"💃",cost:4,type:"minion",atk:3,hp:5,cls:"ghost",rarity:"epic",
    desc:"สิ้นสุดเทิร์น: ได้รับ +1/+1 ต่อยูนิตศัตรูที่ติด 'ขวัญผวา' บนสนาม",
    endTurn:(o,self)=>{ const n=allUnits(G.p[1-o]).filter(u=>(u.terror||0)>0).length;
      if(n>0){ buffMinion(self,n,n); log(`นางรำไร้เงาดูดซับ! +${n}/+${n}`); } }},
  soulshade:{name:"ร่างเงาดูดขวัญ",art:"🌫️",cost:5,type:"minion",atk:4,hp:4,cls:"ghost",kw:["charge"],rarity:"epic",
    desc:"จู่โจม · สลายภาพลวงตา: เมื่อโจมตีศัตรูที่ติด 'ขวัญผวา' มอบขวัญผวาเพิ่ม 2 ขั้น",
    onAttack:(o,self,tg)=>{ if((tg.terror||0)>0){ addTerror(tg,2); log("ร่างเงาสูบขวัญ! ขวัญผวา +2!"); } }},
  glowsprite:{name:"พรายน้ำเรืองแสง",art:"💧",cost:1,type:"minion",atk:1,hp:2,cls:"ghost",kw:["stealth"],rarity:"common",
    desc:"ล่องหน · อาฆาต: สุ่มลดโจมตียูนิตศัตรู 1 ตัวลง 1",
    deathrattle:(o)=>{ const e=allUnits(G.p[1-o]).filter(u=>!u.stealth); if(e.length){ const t=rand(e); t.atk=Math.max(0,t.atk-1); floatText(t.uid,"-1⚔️","#c060ff"); log(`พรายน้ำสาป ${t.name} โจมตี -1!`); } }},
  restless:{name:"วิญญาณตายโหง",art:"🩸",cost:1,type:"minion",atk:2,hp:1,cls:"ghost",rarity:"common",
    desc:"อาฆาต: มอบ 'ขวัญผวา' 1 ให้ยูนิตที่สังหารมัน",
    vengeance:(o,self,ctx)=>{ if(ctx.killer && ctx.killer.owner!==o) addTerror(ctx.killer,1); }},
  omencrow:{name:"อีกาบอกลาง",art:"🐦‍⬛",cost:3,type:"minion",atk:1,hp:3,cls:"ghost",tag:"beast",rarity:"rare",
    desc:"เมื่อยูนิตใดก็ตามตาย จั่วการ์ด 1 ใบ", onAnyDeath:(o)=>drawCard(o,1)},
  krasue:{name:"กระสือ",art:"🔮",cost:4,type:"minion",atk:3,hp:2,cls:"ghost",kw:["assassin","lifesteal","stealth"],rarity:"rare",desc:"ลอบสังหาร · ดูดวิญญาณ · ล่องหน"},
  pop:{name:"ปอบ",art:"😈",cost:2,type:"minion",atk:2,hp:2,cls:"ghost",rarity:"common",
    desc:"อาฆาต: สุ่มมอบ ขวัญผวา 1 ขั้น ให้ยูนิตศัตรู 1 ตัว",
    deathrattle:(o)=>{ const e=allUnits(G.p[1-o]).filter(u=>!u.stealth); if(e.length){ addTerror(rand(e),1); log("ปอบตายแล้ว! ขวัญผวา 1 ใส่ศัตรูสุ่ม"); } }},
  ramphi:{name:"นางรำผี",art:"💃",cost:3,type:"minion",atk:2,hp:4,cls:"ghost",kw:["stealth"],rarity:"common",stunOnHit:true,
    desc:"ล่องหน · เสน่ห์รำ: ยูนิตที่ถูกโจมตีโดยนางรำผีจะโจมตีไม่ได้ในเทิร์นนั้น"},
  takian:{name:"นางตะเคียน พฤกษามรณะขังวิญญาณ",art:"🌳",cost:7,type:"minion",atk:5,hp:7,cls:"ghost",rarity:"legendary",
    desc:"สิ้นสุดเทิร์น: อัญเชิญ 'รากไม้มายา (0/2 คุ้มกัน)' ในเลนว่าง · ออร่าสะกด: ยูนิตศัตรูตรงข้ามรากไม้มายาโจมตีไม่ได้",
    endTurn:(o,self)=>{ summon(o,"takianroot",1); log("นางตะเคียนอัญเชิญรากไม้มายา!"); }},
  takianroot:{name:"รากไม้มายา",art:"🌿",cost:0,type:"minion",atk:0,hp:2,cls:"ghost",kw:["taunt"],rarity:"token",token:true,cannotAttack:true,
    desc:"คุ้มกัน · ออร่าสะกด: ยูนิตศัตรูในคอลัมน์เดียวกันโจมตีไม่ได้",
    formation:(m,p,line,i)=>{ const en=G.p[1-m.owner]; [en.front[i],en.back[i]].forEach(u=>{ if(u) u.auraCannotAttack=true; }); }},
  morphi:{name:"หมอผีดำ",art:"🧙",cost:4,type:"minion",atk:3,hp:4,cls:"ghost",kw:["ranged"],rarity:"rare",desc:"ตีไกล · เปิดตัว: ดาเมจ 2 ฮีโร่ศัตรู + ฮีล 2 ฮีโร่เรา",
    battlecry:(o)=>{ dealDamage(G.p[1-o].hero,2); healHero(o,2); }},
  soulpop:{name:"ปอบกลืนวิญญาณ",art:"😈",cost:3,type:"minion",atk:2,hp:2,cls:"ghost",rarity:"rare",
    desc:"เปิดตัว: ทำลายยูนิตเพื่อน 1 ตัว เพื่อดูดซับโจมตีและพลังชีวิตของยูนิตนั้น",
    battlecryTarget:"friendlyUnit",
    battlecry:(o,tg,self)=>{ if(!tg||tg===self) return; const a=tg.atk,h=tg.maxHp; const L=locate(tg); if(!L) return;
      L.p[L.line][L.i]=null; (G.p[o].deadMinions||=[]).push(tg.cardId); floatText(tg.uid,"กลืนกิน!","#c060ff");
      self.atk+=a; self.hp+=h; self.maxHp+=h; floatText(self.uid,`+${a}/+${h}`,"#7CFC00");
      log(`ปอบกลืนวิญญาณ ${tg.name}! +${a}⚔️ +${h}❤️`); }},
  shadowpret:{name:"เปรตกำแพงเงา",art:"🦴",cost:3,type:"minion",atk:3,hp:6,cls:"ghost",kw:["taunt"],rarity:"common",noHeroAttack:true,
    desc:"คุ้มกัน · ไม่สามารถโจมตีฮีโร่ศัตรูโดยตรง"},
  ancientarmor:{name:"เกราะวิญญาณโบราณ",art:"⚔️",cost:3,type:"minion",atk:3,hp:3,cls:"ghost",rarity:"rare",
    desc:"สิ้นสุดเทิร์น: หากยังมีชีวิตอยู่ ฟื้นฟูพลังชีวิตจนเต็ม",
    endTurn:(o,self)=>{ if(self.hp>0&&self.hp<self.maxHp){ self.hp=self.maxHp; floatText(self.uid,"⚔️ฟื้น!","#7CFC00"); log("เกราะวิญญาณโบราณฟื้นฟูพลังชีวิตจนเต็ม!"); } }},
  pret:{name:"เปรต",art:"🦴",cost:5,type:"minion",atk:2,hp:7,cls:"ghost",kw:["taunt","lifesteal"],rarity:"epic",desc:"คุ้มกัน · ดูดวิญญาณ"},
  pimark:{name:"พี่มาก วิญญาณพิทักษ์รักนิรันดร์",art:"🧎",cost:5,type:"minion",atk:4,hp:6,cls:"ghost",kw:["taunt"],rarity:"legendary",
    desc:"คุ้มกัน · อาวรณ์รัก: ทุกครั้งที่ยูนิตนี้รับดาเมจ ฟื้นฟูพลังชีวิตฮีโร่ฝ่ายคุณเท่ากับดาเมจนั้น",
    onDamaged:(o,self,dmg)=>{ healHero(o,dmg); }},
  yommaraj:{name:"พระยายมราช ตุลาการแห่งปรโลก",art:"💀",cost:8,type:"minion",atk:6,hp:6,cls:"ghost",rarity:"legendary",
    desc:"เปิดตัว: มินเนี่ยนทุกตัวบนสนาม (ยกเว้นตัวนี้) พลังชีวิตสูงสุดและพลังชีวิตปัจจุบันกลายเป็น 1",
    battlecry:(o,tg,self)=>{ [...allUnits(G.p[0]),...allUnits(G.p[1])].forEach(u=>{ if(u===self) return; u.maxHp=1; u.hp=Math.min(u.hp,1); floatText(u.uid,"HP→1","#c060ff"); }); log("พระยายมราชตัดสิน! มินเนี่ยนทุกตัวพลังชีวิตสูงสุดกลายเป็น 1!"); }},
  shrine:{name:"ศาลเพียงตากลืนกินแสง นิวาสถานรวมวิญญาณ",art:"🛕",cost:4,type:"minion",atk:0,hp:8,cls:"ghost",rarity:"legendary",cannotAttack:true,
    desc:"สิ่งปลูกสร้าง (โจมตีไม่ได้) · สิ้นสุดเทิร์น: สุ่มฟื้นคืนชีพยูนิต 'ผี' ฝ่ายคุณที่ตายไปแล้ว 1 ตัว พร้อม 'ล่องหน'",
    endTurn:(o,self)=>{ const dead=G.p[o].deadMinions.filter(id=>CARDS[id]&&CARDS[id].cls==="ghost"&&CARDS[id].type==="minion"&&!CARDS[id].token);
      if(!dead.length){ log("ไม่มีวิญญาณผีให้ฟื้นคืนชีพ"); return; }
      const id=rand(dead); const inst=makeInstance(id,o); inst.stealth=true; summonInst(o,inst);
      log(`ศาลเพียงตาฟื้น ${CARDS[id].name} กลับสู่สนาม พร้อมล่องหน!`); }},
  spiritguardian:{name:"มหาภูตผู้พิทักษ์",art:"👿",cost:0,type:"minion",atk:5,hp:5,cls:"ghost",kw:["taunt"],rarity:"token",token:true,desc:"คุ้มกัน"},
  therakwat:{name:"เถรขวาด ปฐมบทจอมขมังเวทย์",art:"🧿",cost:6,type:"minion",atk:4,hp:5,cls:"ghost",rarity:"legendary",
    desc:"เปิดตัว: ทำลายยูนิตเพื่อน 1 ตัว → อัญเชิญ 'มหาภูตผู้พิทักษ์ (5/5 คุ้มกัน)' หากค่าร่ายยูนิตที่ถูกทำลาย ≥ 3 มหาภูตได้รับ 'ดูดเลือด'",
    battlecryTarget:"friendlyUnit",
    battlecry:(o,tg,self)=>{ if(!tg||tg===self) return;
      const sacCost=CARDS[tg.cardId].cost; const L=locate(tg); if(!L) return;
      L.p[L.line][L.i]=null; (G.p[o].deadMinions||=[]).push(tg.cardId); floatText(tg.uid,"บูชายัญ!","#c060ff");
      const inst=makeInstance("spiritguardian",o); if(sacCost>=3) inst.lifesteal=true; summonInst(o,inst);
      log(`เถรขวาดบูชายัญ ${tg.name}! มหาภูตผู้พิทักษ์${sacCost>=3?" + ดูดเลือด":""}!`); }},
  phantomelephant:{name:"พญาคชสารอาถรรพ์",art:"🐘",cost:8,type:"minion",atk:6,hp:8,cls:"ghost",kw:["taunt"],rarity:"legendary",auraHalfEnemyAtk:true,
    desc:"คุ้มกัน · ออร่าสะกดทัพ: ยูนิตศัตรูทั้งหมดมีพลังโจมตีลดลงครึ่งหนึ่ง (ปัดเศษลง)"},
  spectraljunk:{name:"สำเภาข้ามภพ",art:"⛵",cost:9,type:"minion",atk:4,hp:9,cls:"ghost",rarity:"legendary",
    desc:"เปิดตัว: อัญเชิญยูนิตผีที่ตายแล้วทั้งหมดกลับสู่สนาม (พลังชีวิต 1 + ล่องหน) จนเต็มพื้นที่ว่าง",
    battlecry:(o)=>{ const dead=G.p[o].deadMinions.filter(id=>CARDS[id]&&CARDS[id].cls==="ghost"&&CARDS[id].type==="minion"&&!CARDS[id].token);
      if(!dead.length){ log("ไม่มีวิญญาณผีที่จะอัญเชิญ"); return; }
      let count=0; for(const id of dead){
        if(fieldCount(G.p[o])>=FIELD_MAX) break;
        const inst=makeInstance(id,o); inst.hp=1; inst.maxHp=Math.max(1,inst.maxHp); inst.stealth=true; summonInst(o,inst); count++;
      } log(`สำเภาข้ามภพอัญเชิญวิญญาณ ${count} ดวงกลับสู่สนาม!`); }},
  krongkraduk:{name:"โครงกระดูก",art:"☠️",cost:1,type:"minion",atk:1,hp:1,cls:"ghost",rarity:"common",
    desc:"อาฆาต: ฟื้นคืนชีพเป็น 1/1 (ครั้งเดียว)",
    deathrattle:(o,self)=>{ if(self._revived) return; const inst=makeInstance("krongkraduk",o); inst._revived=true; inst.hp=1; inst.maxHp=1; summonInst(o,inst); floatText(self.uid,"☠️ ฟื้น!","#aaffaa"); }},

  /* spells */
  arm:{name:"ยืดแขนเก็บมะนาว",art:"🫳",cost:3,type:"spell",cls:"ghost",rarity:"rare",target:"enemyUnit",desc:"ดึงยูนิตศัตรู 1 ตัวมาทัพหน้า + ดาเมจ 2",
    spell:(o,tg)=>{ pullToFront(tg); dealDamage(tg,2); }},
  terrorspell:{name:"สาปขวัญผวา",art:"😱",cost:2,type:"spell",cls:"ghost",rarity:"common",target:"enemyUnit",desc:"ขวัญผวา 2 ขั้นใส่ยูนิตศัตรู (3 ขั้น = ทำลายทันที)",
    spell:(o,tg)=>addTerror(tg,2)},
  kamsap:{name:"คำสาปอาถรรพ์",art:"📿",cost:3,type:"spell",cls:"ghost",rarity:"rare",target:"enemyChar",desc:"เสียหาย 3 + ฮีลฮีโร่เรา 3",
    spell:(o,tg)=>{ dealDamage(tg,3); healHero(o,3); }},

  stonestatus:{name:"รูปปั้นหินศิลา",art:"🗿",cost:0,type:"minion",atk:0,hp:2,cls:"ghost",kw:["taunt"],rarity:"token",token:true,cannotAttack:true,desc:"สิ่งปลูกสร้าง · คุ้มกัน"},
  moonlessdomain:{name:"อาณาเขตเดือนดับ",art:"🌑",cost:7,type:"spell",cls:"ghost",rarity:"legendary",
    desc:"สาปสงบ (Silence) ยูนิตศัตรูทั้งหมด + โจมตีกลายเป็น 0 จนจบเทิร์นถัดไปของศัตรู",
    spell:(o)=>{ let n=0; allUnits(G.p[1-o]).forEach(u=>{ silenceMinion(u); u.atk=0; u.moonless=1; n++; }); log(`อาณาเขตเดือนดับ! ศัตรู ${n} ตัวถูกสาป โจมตี→0 จนจบเทิร์นถัดไป!`); }},
  stonecurse:{name:"มนตร์สาปศิลาเร้นลับ",art:"🪨",cost:9,type:"spell",cls:"ghost",rarity:"legendary",target:"anyUnit",
    desc:"เลือกยูนิตในแถวใดแถวหนึ่ง: ยูนิตทุกตัวในแถวนั้น (ทั้งสองฝ่าย) กลายเป็น 'รูปปั้นหินศิลา (0/2 คุ้มกัน)'",
    spell:(o,tg)=>{ if(!tg) return; const targetLine=tg.line; let n=0;
      for(const pIdx of [0,1]){ G.p[pIdx][targetLine].forEach((u,i)=>{ if(!u) return;
        if(!CARDS[u.cardId].token) (G.p[pIdx].deadMinions||=[]).push(u.cardId);
        const statue=makeInstance("stonestatus",pIdx); statue.line=targetLine; statue.canAttack=false;
        G.p[pIdx][targetLine][i]=statue; n++; }); }
      log(`มนตร์สาปศิลา! ยูนิต ${n} ตัวในแถว${targetLine==="front"?"หน้า":"หลัง"}กลายเป็นรูปปั้นหิน!`); }},

  /* weapon */
  khiao:{name:"เคียวเก็บวิญญาณ",art:"⚰️",cost:4,type:"weapon",atk:2,dur:3,cls:"ghost",kw:["lifesteal"],rarity:"rare",desc:"อาวุธ · ดูดวิญญาณ"},
});

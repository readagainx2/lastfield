"use strict";
/* ===== CHAOS: ซุ้มเสือโจร ===== */
Object.assign(CARDS, {
  /* token */
  tigerbandit:{name:"โจรซุ้มเสือ",art:"🐯",cost:2,type:"minion",atk:2,hp:1,cls:"chaos",token:true},

  /* minions */
  lookchai:{name:"ลูกน้องซุ้ม",art:"🗡️",cost:1,type:"minion",atk:2,hp:1,cls:"chaos",rarity:"common",kw:["assassin"],desc:"ลอบสังหาร"},
  youngthug:{name:"หนุ่มซุ่มซ่าม",art:"🔫",cost:2,type:"minion",atk:3,hp:1,cls:"chaos",rarity:"common",kw:["charge"],desc:"จู่โจม"},
  wildgranny:{name:"ยายหัวร้อน",art:"🧧",cost:2,type:"minion",atk:1,hp:4,cls:"chaos",rarity:"common",kw:["taunt"],desc:"คุ้มกัน"},
  kadchuek:{name:"นักมวยคาดเชือกใต้ดิน",art:"🥊",cost:3,type:"minion",atk:3,hp:3,cls:"chaos",rarity:"rare",kw:["charge"],
    desc:"จู่โจม · คอมโบมวยดิบ: เมื่อถูกสลับตำแหน่งในเทิร์นนี้ ได้รับ 'โจมตี 2 ครั้ง' จนจบเทิร์น",
    onReposition:(o,self)=>{ self.doubleAttack=true; self.canAttack=true; floatText(self.uid,"คอมโบมวยดิบ!","#ffaa00"); log("นักมวยคาดเชือกจะตีได้ 2 ครั้งเทิร์นนี้!"); }},
  tattooer:{name:"ช่างสักยันต์",art:"🪡",cost:3,type:"minion",atk:1,hp:4,cls:"chaos",rarity:"rare",kw:["ranged"],
    desc:"ตีไกล · เปิดตัว: มอบยันต์ (Divine Shield) ใส่ยูนิตเพื่อน 1 ตัว",
    battlecryTarget:"friendlyUnit",
    battlecry:(o,tg)=>{ if(tg){ tg.shield=true; floatText(tg.uid,"ยันต์!","#ffe066"); } }},
  shamankru:{name:"หมอผีป่า",art:"🪄",cost:3,type:"minion",atk:2,hp:3,cls:"chaos",rarity:"rare",
    desc:"เปิดตัว: มอบพลังโจมตี +2 ชั่วคราว ให้ยูนิตเพื่อน 1 ตัว",
    battlecryTarget:"friendlyUnit",
    battlecry:(o,tg)=>{ if(tg){ tg.tempAtk=(tg.tempAtk||0)+2; floatText(tg.uid,"+2⚔️ ชั่วคราว","#d4860c"); log(`หมอผีป่ามอบพลัง +2 ให้ ${tg.name}`); } }},
  kongkraphan:{name:"ชายคงกระพัน",art:"💪",cost:4,type:"minion",atk:2,hp:5,cls:"chaos",rarity:"common",kw:["shield"],
    desc:"ยันต์ · อาฆาต: เรียกโจรซุ้มเสือ 2/1 จำนวน 2 ตัว",
    deathrattle:(o)=>summon(o,"tigerbandit",2)},
  warlordbandit:{name:"โจรหัวขบวน",art:"⚔️",cost:4,type:"minion",atk:4,hp:3,cls:"chaos",rarity:"rare",
    desc:"วิถีโจร: เมื่อสลับตำแหน่ง เรียกโจรซุ้มเสือ 1 ตัว",
    onReposition:(o)=>summon(o,"tigerbandit",1)},
  forestsniper:{name:"พรานป่าปืนร้าย",art:"🏹",cost:4,type:"minion",atk:3,hp:4,cls:"chaos",rarity:"rare",kw:["ranged","stealth"],desc:"ตีไกล · ล่องหน"},
  amuletboss:{name:"เจ้าพ่อพระเครื่อง",art:"🪬",cost:5,type:"minion",atk:3,hp:6,cls:"chaos",rarity:"epic",kw:["taunt"],
    desc:"คุ้มกัน · สิ้นสุดเทิร์น: ยูนิตเพื่อนสุ่ม 1 ตัวได้รับยันต์",
    endTurn:(o)=>{ const f=allUnits(G.p[o]).filter(u=>!u.shield); if(f.length){ const t=rand(f); t.shield=true; floatText(t.uid,"ยันต์!","#ffe066"); } }},

  /* legendaries */
  suathai:{name:"เสือดำ เงาสังหารพงไพร",art:"🐈‍⬛",cost:5,type:"minion",atk:5,hp:4,cls:"chaos",rarity:"legendary",kw:["assassin","stealth"],
    desc:"ลอบสังหาร · ล่องหน · วิถีโจร: สร้างดาเมจ 3 ใส่ยูนิตศัตรูสุ่ม",
    onReposition:(o)=>{ const e=allUnits(G.p[1-o]).filter(u=>!u.stealth); if(e.length) dealDamage(rand(e),3); }},
  suafai:{name:"เสือฝ้าย พยัคฆ์สายฟ้า",art:"🌾",cost:7,type:"minion",atk:5,hp:5,cls:"chaos",rarity:"legendary",kw:["charge"],
    desc:"จู่โจม · เปิดตัว: ดาเมจ 3 ใส่ยูนิตหรือฮีโร่ศัตรู",
    battlecryTarget:"enemyChar",
    battlecry:(o,tg)=>{ if(tg) dealDamage(tg,3); }},
  suamas:{name:"เสือมาศ ปราการเหล็กสยบฟ้า",art:"🪙",cost:6,type:"minion",atk:4,hp:6,cls:"chaos",rarity:"legendary",kw:["taunt"],
    desc:"คุ้มกัน · วิถีโจร: เมื่อสลับตำแหน่ง ได้รับยันต์ (Divine Shield)",
    onReposition:(o,self)=>{ self.shield=true; floatText(self.uid,"🛡️ ยันต์!","#ffe066"); log("เสือมาศสลับตำแหน่ง! ได้รับยันต์"); }},
  suea_bai:{name:"เสือใบ จ้าวพงไพร",art:"🐆",cost:7,type:"minion",atk:5,hp:7,cls:"chaos",rarity:"legendary",kw:["assassin"],
    desc:"ลอบสังหาร · ออร่า: ยูนิตเพื่อนที่ลงแถวหลัง โจมตีได้ทันทีในเทิร์นนั้น",
    auraBackCharge:true},
  suea_sang:{name:"เสือสังข์ ยมทูตปืนคู่ไร้เงา",art:"🌙",cost:5,type:"minion",atk:4,hp:4,cls:"chaos",rarity:"legendary",kw:["ranged","assassin"],
    desc:"ตีไกล · ลอบสังหาร · วิถีโจร: ยิงกระสุนอาคม 2 ดาเมจ ใส่ยูนิตศัตรูสุ่ม 2 ตัว",
    onReposition:(o,self)=>{
      const en=allUnits(G.p[1-o]).filter(u=>!u.stealth);
      const picked=[]; let pool=[...en];
      for(let i=0;i<2&&pool.length;i++){ const t=rand(pool); picked.push(t); pool=pool.filter(x=>x!==t); }
      picked.forEach(t=>{ dealDamage(t,2); floatText(t.uid,"💥-2","#ff9944"); });
      if(picked.length) log(`เสือสังข์ยิงกระสุนอาคม! โดน ${picked.length} ตัว`); }},
  suea_yoi:{name:"เสือย้อย จอมวิกลจริตวินาศกรรม",art:"💣",cost:6,type:"minion",atk:4,hp:5,cls:"chaos",rarity:"legendary",
    desc:"เปิดตัว: ดาเมจ 2 ใส่ยูนิตศัตรูทุกตัว · วิถีโจร: วางทุ่นระเบิดยันต์ในฝั่งศัตรูแบบสุ่ม (รับ 3 ดาเมจ)",
    battlecry:(o)=>{ allUnits(G.p[1-o]).forEach(u=>dealDamage(u,2)); log("เสือย้อยทิ้งระเบิด! ดาเมจ 2 ทุกศัตรู"); },
    onReposition:(o,self)=>{
      const lines=["front","back"]; const line=lines[Math.floor(Math.random()*2)];
      const maxIdx=line==="front"?FRONT_MAX:BACK_MAX;
      const idx=Math.floor(Math.random()*maxIdx);
      const existing=G.p[1-o][line][idx];
      if(existing){ dealDamage(existing,3); floatText(existing.uid,"💣-3","#ff4400"); log(`เสือย้อยระเบิดทันที! ${existing.name} รับ 3 ดาเมจ`); }
      else { if(!G.mines) G.mines=[]; G.mines.push({placedBy:o,eLine:1-o,line,idx}); floatText(self.uid,"💣 ดักแล้ว!","#ff6600"); log(`เสือย้อยวางทุ่นระเบิดในฝั่งศัตรู!`); } }},
  kunsuea:{name:"ขุนเสือ จ้าวซุ้มโจร",art:"🐅",cost:7,type:"minion",atk:5,hp:7,cls:"chaos",rarity:"legendary",general:true,
    desc:"แม่ทัพ · เปิดตัว: เรียกโจรซุ้มเสือ 3 ตัว · สิ้นสุดเทิร์น: ยูนิตเพื่อนทุกตัว +1 โจมตี",
    battlecry:(o)=>summon(o,"tigerbandit",3),
    endTurn:(o,self)=>{ allUnits(G.p[o]).filter(m=>m!==self).forEach(m=>{ m.atk++; floatText(m.uid,"+1⚔️","#d4860c"); }); }},

  /* spells */
  sakyan:{name:"สักยันต์",art:"🔯",cost:2,type:"spell",cls:"chaos",rarity:"common",target:"friendlyUnit",
    desc:"ยันต์ (Divine Shield) + +1/+1 ใส่ยูนิตเพื่อน",
    spell:(o,tg)=>{ tg.shield=true; buffMinion(tg,1,1); }},
  blackmagic:{name:"เวทมนตร์ดำ",art:"😈",cost:2,type:"spell",cls:"chaos",rarity:"common",target:"enemyUnit",
    desc:"สร้างความเสียหาย 2 ใส่ยูนิตศัตรู",
    spell:(o,tg)=>dealDamage(tg,2)},
  ambush:{name:"ซุ่มโจมตี",art:"🌿",cost:4,type:"spell",cls:"chaos",rarity:"common",
    desc:"จั่ว 2 ใบ + เรียกโจรซุ้มเสือ 1 ตัว",
    spell:(o)=>{ drawCard(o,2); summon(o,"tigerbandit",1); }},
  narokthai:{name:"นรกโปรย",art:"💥",cost:4,type:"spell",cls:"chaos",rarity:"rare",
    desc:"ดาเมจ 2 ใส่ยูนิตทุกตัวบนสนาม",
    spell:(o)=>{ [...allUnits(G.p[0]),...allUnits(G.p[1])].forEach(u=>dealDamage(u,2)); log("นรกโปรย! ดาเมจ 2 ทั่วสนาม"); }},

  /* weapon */
  amuletblade:{name:"กระบี่อาคม",art:"⚔️",cost:3,type:"weapon",atk:3,dur:2,cls:"chaos",rarity:"rare",kw:["lifesteal"],desc:"อาวุธ · ดูดวิญญาณ"},
});

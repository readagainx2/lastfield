"use strict";

const T = { taunt:"คุ้มกัน", charge:"จู่โจม", stealth:"ล่องหน", shield:"ยันต์", lifesteal:"ดูดวิญญาณ", ranged:"ตีไกล", assassin:"ลอบสังหาร" };
const FRONT_MAX=4, BACK_MAX=3, FIELD_MAX=FRONT_MAX+BACK_MAX;

/* =================== CARDS =================== */
const CARDS = {
  /* tokens */
  tahanrap:{name:"ทหารราบ",art:"🪖",cost:1,type:"minion",atk:1,hp:1,cls:"human",token:true,tag:"soldier"},
  ongkrak:{name:"องครักษ์",art:"🛡️",cost:2,type:"minion",atk:2,hp:2,cls:"human",token:true,tag:"soldier"},
  wandering:{name:"วิญญาณเร่ร่อน",art:"👻",cost:1,type:"minion",atk:1,hp:1,cls:"ghost",token:true,kw:["stealth"]},

  /* ===== HUMAN: กองทัพอยุธยา ===== */
  conscript:{name:"ทหารเลวแนวหน้า",art:"🧍",cost:1,type:"minion",atk:1,hp:2,cls:"human",rarity:"common",tag:"soldier",
    desc:"ค่ายกล: หากมียูนิตที่มีค่าร่ายสูงกว่าอยู่ติดกัน จะได้รับพลังโจมตี +1",
    formation:(m,p,line,i)=>{ const a=p[line]; if([a[i-1],a[i+1]].some(n=>n&&CARDS[n.cardId].cost>CARDS[m.cardId].cost)) m.auraAtk+=1; }},
  suea:{name:"ทหารเสือพระนเรศวร",art:"🐯",cost:3,type:"minion",atk:2,hp:2,cls:"human",kw:["charge"],rarity:"common",tag:"soldier",desc:"จู่โจม"},
  archer:{name:"พลธนูหลวง",art:"🏹",cost:2,type:"minion",atk:2,hp:2,cls:"human",kw:["ranged"],rarity:"common",tag:"soldier",desc:"โจมตีระยะไกล (สามารถข้ามทัพหน้าเพื่อโจมตีทัพหลังได้)"},
  royalguard:{name:"จตุรงคบาท",art:"💂",cost:3,type:"minion",atk:2,hp:4,cls:"human",kw:["taunt"],rarity:"rare",tag:"soldier",
    desc:"คุ้มกัน · ขวัญกำลังใจ: เมื่อฮีโร่คุณโจมตี ฟื้นพลังชีวิต 2",
    onHeroAttack:(o,self)=>{ self.hp=Math.min(self.maxHp,self.hp+2); floatText(self.uid,"+2","#7CFC00"); }},
  bangrajan:{name:"ชาวบ้านบางระจัน",art:"🧑‍🌾",cost:3,type:"minion",atk:3,hp:4,cls:"human",kw:["taunt"],rarity:"common",desc:"คุ้มกัน"},
  cannon:{name:"ปืนใหญ่จ่ารงค์",art:"💥",cost:5,type:"minion",atk:0,hp:4,cls:"human",rarity:"rare",cannotAttack:true,
    desc:"ไม่สามารถโจมตีปกติได้ · เมื่อจบเทิร์น: ทำความเสียหาย 3 หน่วยใส่ศัตรูแบบสุ่ม (ความเสียหายเพิ่มเป็น 5 หน่วย หากฝั่งเรามียูนิต 'คุ้มกัน' อยู่ในทัพหน้า)",
    endTurn:(o,self)=>{ const p=G.p[o]; const bonus=self.line==="back"&&p.front.some(u=>u&&u.taunt); const dmg=bonus?5:3;
      const e=allUnits(G.p[1-o]).filter(u=>!u.stealth); const tg=e.length?rand(e):G.p[1-o].hero; log(`ปืนใหญ่ยิง ${dmg}!`); dealDamage(tg,dmg); }},
  yamo:{name:"ท้าวสุรนารี (ย่าโม)",art:"⚔️",cost:5,type:"minion",atk:3,hp:5,cls:"human",rarity:"legendary",general:true,
    desc:"แม่ทัพ · เปิดตัว: ยูนิตเพื่อนทุกตัว +1/+1 · ค่ายกล: ยูนิตข้างๆ มีโจมตี +1 เพิ่มเติม",
    battlecry:(o)=>{ allUnits(G.p[o]).forEach(m=>buffMinion(m,1,1)); log("ย่าโมจุดไฟกองทัพ! ทุกยูนิต +1/+1"); },
    formation:(m,p,line,i)=>{ const a=p[line]; [a[i-1],a[i+1]].forEach(n=>{ if(n) n.auraAtk+=1; }); }},
  maetap:{name:"แม่ทัพหน้า",art:"🎖️",cost:5,type:"minion",atk:4,hp:5,cls:"human",rarity:"rare",general:true,desc:"แม่ทัพ · เปิดตัว: ยูนิตเพื่อนที่อยู่ติดกัน +1/+1"},
  phichai:{name:"พระยาพิชัยดาบหัก",art:"🗡️",cost:7,type:"minion",atk:5,hp:4,cls:"human",kw:["charge"],rarity:"legendary",
    desc:"จู่โจม · ยิ่งบาดเจ็บ ยิ่งดุดัน: หากพลังชีวิตต่ำกว่าเต็ม ได้รับ +2 โจมตี · อาฆาต: ปะทะสุดท้าย 3 ดาเมจ ใส่ยูนิตสุ่ม",
    formation:(m,p,line,i)=>{ if(m.hp<m.maxHp) m.auraAtk+=2; },
    deathrattle:(o)=>{ const e=allUnits(G.p[1-o]).filter(u=>!u.stealth); if(e.length){ dealDamage(rand(e),3); log("พระยาพิชัยดาบหักปะทะสุดท้าย!"); } }},
  taksin:{name:"พระเจ้าตากสินมหาราช",art:"👑",cost:7,type:"minion",atk:6,hp:6,cls:"human",rarity:"legendary",desc:"เปิดตัว: เรียกองครักษ์ 2/2 จำนวน 2 ตัว เข้าทัพหน้า",
    battlecry:(o)=>summon(o,"ongkrak",2,"front")},
  ekatotsarot:{name:"สมเด็จพระเอกาทศรถ",art:"🏰",cost:8,type:"minion",atk:5,hp:5,cls:"human",rarity:"legendary",
    desc:"เปิดตัว: ฟื้นคืนชีพ 'ทหาร' ที่ตายไปแล้ว 3 ตัว (สุ่ม) พร้อมสถานะ 'จู่โจม'",
    battlecry:(o)=>{ const dead=G.p[o].deadMinions.filter(id=>CARDS[id].tag==="soldier"); if(!dead.length){ log("ไม่มีทหารที่ตายไป"); return; }
      const picked=shuffle(dead.slice()).slice(0,3);
      picked.forEach(id=>{ const inst=makeInstance(id,o); inst.canAttack=true; inst.charge=true; summonInst(o,inst); }); log(`พระเอกาทศรถฟื้นคืนชีพ ${picked.length} นาย!`); }},
  warelephant:{name:"เจ้าพระยาปราบหงสาวดี",art:"🐘",cost:8,type:"minion",atk:6,hp:7,cls:"human",tag:"animal",kw:["taunt"],rarity:"legendary",trample:true,
    desc:"คุ้มกัน · เหยียบ (Trample): หากช้างศึกโจมตีและทำลายยูนิตทัพหน้าศัตรู ความเสียหายส่วนเกินจะทะลุไปยังฮีโร่ศัตรู และโจมตีต่อได้อีก 1 ครั้ง"},
  calltoarms:{name:"ประกาศศึก",art:"📣",cost:2,type:"spell",cls:"human",rarity:"common",desc:"จั่ว 2 ใบ · การ์ด 'ทหาร' ที่จั่วได้ลดค่าร่าย 1",
    spell:(o)=>{ const before=G.p[o].hand.length; drawCard(o,2); const drawn=G.p[o].hand.slice(before);
      drawn.forEach(e=>{ if(CARDS[e.id].tag==="soldier"){ e.cost=Math.max(0,e.cost-1); } }); }},
  plukkwan:{name:"ปลุกขวัญกำลังใจ",art:"🔥",cost:2,type:"spell",cls:"human",rarity:"common",target:"friendlyUnit",desc:"ยูนิตเพื่อน +2/+2",
    spell:(o,tg)=>buffMinion(tg,2,2)},
  looksorn:{name:"ลูกศรพิฆาต",art:"🎯",cost:3,type:"spell",cls:"human",rarity:"common",target:"enemyChar",desc:"สร้างความเสียหาย 3 (เล็งข้ามทัพได้)",
    spell:(o,tg)=>dealDamage(tg,3)},
  dabkhab:{name:"พระแสงดาบคาบค่าย",art:"🗡️",cost:3,type:"weapon",atk:3,dur:2,cls:"human",rarity:"epic",desc:"อาวุธ · ฮีโร่โจมตีได้เอง"},

  /* ===== GHOST: อาณาเขตพระโขนง ===== */
  restless:{name:"วิญญาณตายโหง",art:"🩸",cost:1,type:"minion",atk:2,hp:1,cls:"ghost",rarity:"common",
    desc:"อาฆาต: มอบ 'ขวัญผวา' 1 ให้ยูนิตที่สังหารมัน",
    vengeance:(o,self,ctx)=>{ if(ctx.killer && ctx.killer.owner!==o) addTerror(ctx.killer,1); }},
  omencrow:{name:"อีกาบอกลาง",art:"🐦‍⬛",cost:3,type:"minion",atk:1,hp:3,cls:"ghost",tag:"animal",rarity:"rare",
    desc:"เมื่อยูนิตใดก็ตามตาย จั่วการ์ด 1 ใบ", onAnyDeath:(o)=>drawCard(o,1)},
  krasue:{name:"กระสือ",art:"🔮",cost:4,type:"minion",atk:3,hp:2,cls:"ghost",kw:["assassin","lifesteal","stealth"],rarity:"rare",desc:"ลอบสังหาร · ดูดวิญญาณ · ล่องหน"},
  pop:{name:"ปอบ",art:"😈",cost:2,type:"minion",atk:2,hp:2,cls:"ghost",rarity:"common",desc:"อาฆาต: ทำความเสียหาย 1 หน่วยแก่ฮีโร่ศัตรู",
    deathrattle:(o)=>dealDamage(G.p[1-o].hero,1)},
  ramphi:{name:"นางรำผี",art:"💃",cost:3,type:"minion",atk:2,hp:4,cls:"ghost",kw:["stealth"],rarity:"common",desc:"ล่องหน"},
  takian:{name:"นางตะเคียน",art:"🌳",cost:4,type:"minion",atk:3,hp:5,cls:"ghost",kw:["taunt"],rarity:"legendary",
    desc:"คุ้มกัน · สิ้นสุดเทิร์น: เรียกวิญญาณเร่ร่อน 1/1 เข้าสนาม · อาฆาต: เรียกวิญญาณเร่ร่อน 3 ตัว และ +1 ขวัญผวา ใส่ศัตรูทุกตัว",
    endTurn:(o,self)=>{ summon(o,"wandering",1,"back"); log("นางตะเคียนเรียกวิญญาณ!"); },
    deathrattle:(o)=>{ summon(o,"wandering",3); allUnits(G.p[1-o]).forEach(u=>addTerror(u,1)); log("นางตะเคียนพิโรธ! วิญญาณ 3 ตัว + ขวัญผวาศัตรูทุกตัว!"); }},
  morphi:{name:"หมอผีดำ",art:"🧙",cost:4,type:"minion",atk:3,hp:4,cls:"ghost",kw:["ranged"],rarity:"rare",desc:"ตีไกล · เปิดตัว: ทำความเสียหาย 2 หน่วยแก่ฮีโร่ศัตรู และฟื้นฟูพลังชีวิตให้ฮีโร่ของเรา 2 หน่วย",
    battlecry:(o)=>{ dealDamage(G.p[1-o].hero,2); healHero(o,2); }},
  pret:{name:"เปรต",art:"🦴",cost:5,type:"minion",atk:2,hp:7,cls:"ghost",kw:["taunt","lifesteal"],rarity:"epic",desc:"คุ้มกัน · ดูดวิญญาณ"},
  pimark:{name:"พี่มาก...",art:"🧎",cost:5,type:"minion",atk:4,hp:5,cls:"ghost",rarity:"legendary",auraImmune:true,
    desc:"ตราบที่อยู่บนสนาม ฮีโร่แม่นากเป็น 'อมตะ' · เมื่อตาย ฮีโร่บ้าคลั่ง +3 โจมตีเทิร์นหน้า",
    deathrattle:(o)=>{ G.p[o].hero.frenzyNext=(G.p[o].hero.frenzyNext||0)+3; log("แม่นากบ้าคลั่ง! +3 โจมตีเทิร์นหน้า"); }},
  yommaraj:{name:"พระยายมราช",art:"💀",cost:7,type:"minion",atk:6,hp:6,cls:"ghost",rarity:"legendary",desc:"เปิดตัว: ทำลายยูนิตศัตรูที่พลังชีวิตน้อยที่สุด",
    battlecry:(o)=>{ const e=allUnits(G.p[1-o]); if(e.length){ let t=e.reduce((a,b)=>b.hp<a.hp?b:a); t.hp=-999; } }},
  shrine:{name:"ศาลเพียงตาอาถรรพ์",art:"🛕",cost:6,type:"minion",atk:0,hp:6,cls:"ghost",kw:["stealth"],rarity:"legendary",cannotAttack:true,auraDoubleRattle:true,
    desc:"ไม่สามารถโจมตีได้ · ล่องหน (Stealth) ถาวร · ออร่า: อาฆาตของยูนิตเพื่อนทุกตัวจะทำงาน 2 ครั้ง"},
  therakwat:{name:"เถรขวาด จอมขมังเวทย์",art:"🧿",cost:7,type:"minion",atk:4,hp:6,cls:"ghost",rarity:"legendary",
    desc:"เปิดตัว: มอบ 'ขวัญผวา' 1 ขั้นให้ยูนิตศัตรูทั้งหมด · สิ้นสุดเทิร์น: โจมตียูนิตศัตรูสุ่ม 1 ตัว ด้วยความเสียหายเท่ากับ 'ขวัญผวา' รวมของศัตรูทั้งหมด แล้วฮีลฮีโร่เรา",
    battlecry:(o)=>{ allUnits(G.p[1-o]).forEach(u=>addTerror(u,1)); log("เถรขวาดสาปขวัญผวาทุกศัตรู!"); },
    endTurn:(o,self)=>{ const enemies=allUnits(G.p[1-o]); const total=enemies.reduce((s,u)=>s+(u.terror||0),0);
      if(!total) return; const targets=enemies.filter(u=>!u.stealth); if(!targets.length) return;
      const tg=rand(targets); log(`เถรขวาดดูดวิญญาณ ${total} ขั้น!`); dealDamage(tg,total); healHero(o,total); }},
  krongkraduk:{name:"โครงกระดูก",art:"☠️",cost:1,type:"minion",atk:1,hp:1,cls:"ghost",rarity:"common",desc:""},
  arm:{name:"ยืดแขนเก็บมะนาว",art:"🫳",cost:3,type:"spell",cls:"ghost",rarity:"rare",target:"enemyUnit",desc:"ดึงยูนิตศัตรู 1 ตัวมายังทัพหน้า (ไม่สนใจสถานะ 'คุ้มกัน') และทำความเสียหาย 2 หน่วย",
    spell:(o,tg)=>{ pullToFront(tg); dealDamage(tg,2); }},
  terrorspell:{name:"สาปขวัญผวา",art:"😱",cost:2,type:"spell",cls:"ghost",rarity:"common",target:"enemyUnit",desc:"มอบสถานะ 'ขวัญผวา' 2 ขั้นให้ยูนิตศัตรู (หากสะสมครบ 3 ขั้น ยูนิตนั้นจะสติแตกและถูกทำลายทันที)",
    spell:(o,tg)=>addTerror(tg,2)},
  kamsap:{name:"คำสาปอาถรรพ์",art:"📿",cost:3,type:"spell",cls:"ghost",rarity:"rare",target:"enemyChar",desc:"เสียหาย 3 และฟื้นฮีโร่เรา 3",
    spell:(o,tg)=>{ dealDamage(tg,3); healHero(o,3); }},
  khiao:{name:"เคียวเก็บวิญญาณ",art:"⚰️",cost:4,type:"weapon",atk:2,dur:3,cls:"ghost",kw:["lifesteal"],rarity:"rare",desc:"อาวุธ · ดูดวิญญาณ"},

  /* ===== neutral ===== */
  dekwat:{name:"เด็กวัด",art:"🧒",cost:1,type:"minion",atk:1,hp:2,cls:"neutral",rarity:"common",desc:""},
  somtam:{name:"แม่ค้าส้มตำ",art:"🥗",cost:2,type:"minion",atk:2,hp:3,cls:"neutral",kw:["taunt"],rarity:"common",desc:"คุ้มกัน"},
  tuktuk:{name:"ลุงตุ๊กตุ๊ก",art:"🛺",cost:3,type:"minion",atk:3,hp:3,cls:"neutral",rarity:"common",desc:""},
  winmotor:{name:"วินมอเตอร์ไซค์",art:"🏍️",cost:2,type:"minion",atk:3,hp:1,cls:"neutral",kw:["charge"],rarity:"common",desc:"จู่โจม"},
  nosyaunt:{name:"ป้าข้างบ้าน",art:"👁️",cost:2,type:"minion",atk:1,hp:4,cls:"neutral",rarity:"rare",
    desc:"เปิดตัว: ทำลายสถานะ 'ล่องหน' ของยูนิตศัตรูทั้งหมด",
    battlecry:(o)=>{ allUnits(G.p[1-o]).forEach(u=>{ if(u.stealth){ u.stealth=false; floatText(u.uid,"เปิดเผย!","#ffe066"); } }); log("ป้าข้างบ้านเปิดเผยยูนิตล่องหนทั้งหมด!"); }},
  cityinsp:{name:"พี่เทศกิจ",art:"🦺",cost:3,type:"minion",atk:2,hp:3,cls:"neutral",rarity:"epic",
    desc:"เปิดตัว: ทำให้ยูนิต 1 ตัวเงียบ (รีเซ็ตสถานะและค่าพลังทั้งหมด)",
    battlecryTarget:"anyUnit",
    battlecry:(o,tg)=>{ if(!tg||tg.isHero) return; silenceMinion(tg); log(`พี่เทศกิจปิดปาก ${tg.name}!`); }},
  taxishift:{name:"แท็กซี่ส่งกะ",art:"🚕",cost:6,type:"minion",atk:3,hp:3,cls:"neutral",rarity:"epic",
    desc:"เปิดตัว: ส่งยูนิต 1 ตัวกลับขึ้นมือเจ้าของ",
    battlecryTarget:"anyUnit",
    battlecry:(o,tg)=>{ if(!tg) return; bounceToHand(tg); }},
  waterbma:{name:"พนักงานขับรถน้ำ กทม.",art:"🚛",cost:4,type:"minion",atk:2,hp:3,cls:"neutral",rarity:"rare",
    desc:"เปิดตัว: สาดน้ำสร้างความเสียหาย 1 หน่วยใส่ยูนิตศัตรูทั้งหมด",
    battlecry:(o)=>{ allUnits(G.p[1-o]).forEach(u=>dealDamage(u,1)); log("รถน้ำ กทม. สาดน้ำทั่วสนาม!"); }},
  deacon:{name:"ลุงมัคนายก",art:"🙏",cost:3,type:"minion",atk:2,hp:3,cls:"neutral",rarity:"rare",
    desc:"เปิดตัว: ขจัด 'ขวัญผวา' ทั้งหมดออกจากยูนิตเพื่อน และฟื้นพลังชีวิต 2 หน่วย",
    battlecry:(o)=>{ allUnits(G.p[o]).forEach(u=>{ u.terror=0; u.hp=Math.min(u.maxHp,u.hp+2); floatText(u.uid,"🙏+2","#7CFC00"); }); log("ลุงมัคนายกชำระขวัญทุกคน!"); }},

  coin:{name:"แบงก์ร้อย",art:"💵",cost:0,type:"spell",cls:"neutral",token:true,desc:"ได้เงิน 1 บาทในเทิร์นนี้",spell:(o)=>{ G.p[o].baht++; }},

  /* ===== CHAOS: ซุ้มเสือโจร ===== */
  /* token */
  tigerbandit:{name:"โจรซุ้มเสือ",art:"🐯",cost:2,type:"minion",atk:2,hp:1,cls:"chaos",token:true},

  /* minions */
  lookchai:{name:"ลูกน้องซุ้ม",art:"🗡️",cost:1,type:"minion",atk:2,hp:1,cls:"chaos",rarity:"common",kw:["assassin"],
    desc:"ลอบสังหาร"},
  youngthug:{name:"หนุ่มซุ่มซ่าม",art:"🔫",cost:2,type:"minion",atk:3,hp:1,cls:"chaos",rarity:"common",kw:["charge"],
    desc:"จู่โจม"},
  wildgranny:{name:"ยายหัวร้อน",art:"🧧",cost:2,type:"minion",atk:1,hp:4,cls:"chaos",rarity:"common",kw:["taunt"],
    desc:"คุ้มกัน"},
  tattooer:{name:"ช่างสักยันต์",art:"🪡",cost:3,type:"minion",atk:1,hp:4,cls:"chaos",rarity:"rare",kw:["ranged"],
    desc:"ตีไกล · เปิดตัว: มอบ 'ยันต์' (Divine Shield) ใส่ยูนิตเพื่อน 1 ตัว",
    battlecryTarget:"friendlyUnit",
    battlecry:(o,tg)=>{ if(tg){ tg.shield=true; floatText(tg.uid,"ยันต์!","#ffe066"); } }},
  shamankru:{name:"หมอผีป่า",art:"🪄",cost:3,type:"minion",atk:2,hp:3,cls:"chaos",rarity:"rare",
    desc:"เปิดตัว: มอบ 'ขวัญผวา' 1 ขั้น ใส่ยูนิตศัตรูทุกตัว",
    battlecry:(o)=>{ allUnits(G.p[1-o]).forEach(u=>addTerror(u,1)); log("หมอผีป่าสาปขวัญผวาทั้งทัพ!"); }},
  kongkraphan:{name:"ชายคงกระพัน",art:"💪",cost:4,type:"minion",atk:2,hp:5,cls:"chaos",rarity:"common",kw:["shield"],
    desc:"ยันต์ (Divine Shield) · อาฆาต: เรียกโจรซุ้มเสือ 2/1 เข้าสนาม 2 ตัว",
    deathrattle:(o)=>summon(o,"tigerbandit",2)},
  warlordbandit:{name:"โจรหัวขบวน",art:"⚔️",cost:4,type:"minion",atk:4,hp:3,cls:"chaos",rarity:"rare",
    desc:"วิถีโจร: เมื่อสลับตำแหน่ง เรียกโจรซุ้มเสือ 2/1 เข้าสนาม 1 ตัว",
    onReposition:(o)=>summon(o,"tigerbandit",1)},
  forestsniper:{name:"พรานป่าปืนร้าย",art:"🏹",cost:4,type:"minion",atk:3,hp:4,cls:"chaos",rarity:"rare",kw:["ranged","stealth"],
    desc:"ตีไกล · ล่องหน"},
  amuletboss:{name:"เจ้าพ่อพระเครื่อง",art:"🪬",cost:5,type:"minion",atk:3,hp:6,cls:"chaos",rarity:"epic",kw:["taunt"],
    desc:"คุ้มกัน · สิ้นสุดเทิร์น: ยูนิตเพื่อนสุ่ม 1 ตัวได้รับ 'ยันต์' (Divine Shield)",
    endTurn:(o)=>{ const f=allUnits(G.p[o]).filter(u=>!u.shield); if(f.length){ const t=rand(f); t.shield=true; floatText(t.uid,"ยันต์!","#ffe066"); } }},
  /* epics / legendaries */
  suathai:{name:"เสือดำ",art:"🐈‍⬛",cost:5,type:"minion",atk:5,hp:4,cls:"chaos",rarity:"legendary",tag:"animal",kw:["assassin","stealth"],
    desc:"ลอบสังหาร · ล่องหน · วิถีโจร: เมื่อสลับตำแหน่ง สร้างดาเมจ 3 ใส่ยูนิตศัตรูแบบสุ่ม",
    onReposition:(o)=>{ const e=allUnits(G.p[1-o]).filter(u=>!u.stealth); if(e.length) dealDamage(rand(e),3); }},
  suafai:{name:"เสือฝ้าย",art:"🌾",cost:7,type:"minion",atk:5,hp:5,cls:"chaos",rarity:"legendary",tag:"animal",kw:["charge"],
    desc:"จู่โจม · เปิดตัว: สร้างดาเมจ 3 ใส่ยูนิตหรือฮีโร่ศัตรู (เลือกได้)",
    battlecryTarget:"enemyChar",
    battlecry:(o,tg)=>{ if(tg) dealDamage(tg,3); }},
  suamas:{name:"เสือมาศ",art:"🪙",cost:6,type:"minion",atk:4,hp:6,cls:"chaos",rarity:"legendary",tag:"animal",kw:["taunt"],
    desc:"คุ้มกัน · วิถีโจร: เมื่อสลับตำแหน่ง: +4 โจมตีชั่วคราว และเรียกโจรซุ้มเสือ 2/1 เข้าสนาม 2 ตัว",
    onReposition:(o,self)=>{ self.tempAtk=4; summon(o,"tigerbandit",2); floatText(self.uid,"+4 ทะยาน!","#ffd700"); }},
  suea_bai:{name:"เสือใบ",art:"🐆",cost:7,type:"minion",atk:5,hp:7,cls:"chaos",rarity:"legendary",tag:"animal",kw:["assassin"],
    desc:"ลอบสังหาร · ตราบที่อยู่สนาม: ยูนิตเพื่อนที่เรียกลงแถวหลัง โจมตีได้ทันทีในเทิร์นนั้น",
    auraBackCharge:true},
  suea_sang:{name:"เสือสังข์",art:"🌙",cost:8,type:"minion",atk:6,hp:8,cls:"chaos",rarity:"legendary",tag:"animal",
    desc:"ครั้งแรกที่ยูนิตเพื่อนตายในแต่ละเทิร์น เรียกยูนิตนั้นกลับมาที่แถวหลังด้วย HP 1",
    onAnyDeath:(o,self,dead)=>{
      if(dead.owner!==o||dead===self) return;
      if(G.p[o]._sangRevived) return;
      G.p[o]._sangRevived=true;
      const inst=makeInstance(dead.cardId,o); inst.hp=1; inst.maxHp=dead.maxHp; inst.canAttack=false; inst.canMove=false;
      const bi=G.p[o].back.indexOf(null);
      if(bi>=0){ inst.line="back"; G.p[o].back[bi]=inst; }
      else { const fi=G.p[o].front.indexOf(null); if(fi>=0){ inst.line="front"; G.p[o].front[fi]=inst; } else return; }
      floatText(self.uid,"✨ ฟื้นชีพ!","#f0c040"); log(`${self.name}: ${dead.name} ฟื้นคืนชีพด้วย HP 1`); }},
  suea_yoi:{name:"เสือย้อย",art:"🦊",cost:7,type:"minion",atk:5,hp:7,cls:"chaos",rarity:"legendary",tag:"animal",
    desc:"ครั้งแรกที่ยูนิตแถวหน้าเพื่อนโจมตีในแต่ละเทิร์น หลังโจมตีเสร็จ ย้ายยูนิตนั้นไปแถวหลัง",
    onAllyAttack:(o,self,attacker)=>{
      if(attacker===self||attacker.line!=="front"||G.p[o]._yoiUsed) return;
      G.p[o]._yoiUsed=true;
      const fi=G.p[o].front.indexOf(attacker); if(fi<0) return;
      const bi=G.p[o].back.indexOf(null); if(bi<0) return;
      G.p[o].front[fi]=null; attacker.line="back"; G.p[o].back[bi]=attacker;
      floatText(attacker.uid,"→ แถวหลัง","#f0d070"); log(`${self.name}: ส่ง ${attacker.name} ถอยแถวหลัง`); }},
  kunsuea:{name:"ขุนเสือ จ้าวซุ้มโจร",art:"🐅",cost:7,type:"minion",atk:5,hp:7,cls:"chaos",rarity:"legendary",general:true,
    desc:"แม่ทัพ · เปิดตัว: เรียกโจรซุ้มเสือ 2/1 จำนวน 3 ตัว · สิ้นสุดเทิร์น: ยูนิตเพื่อนทุกตัว (ยกเว้นตัวเอง) +1 โจมตี",
    battlecry:(o)=>summon(o,"tigerbandit",3),
    endTurn:(o,self)=>{ allUnits(G.p[o]).filter(m=>m!==self).forEach(m=>{ m.atk++; floatText(m.uid,"+1⚔️","#d4860c"); }); }},

  /* spells */
  sakyan:{name:"สักยันต์",art:"🔯",cost:2,type:"spell",cls:"chaos",rarity:"common",target:"friendlyUnit",
    desc:"มอบ 'ยันต์' (Divine Shield) และ +1/+1 ใส่ยูนิตเพื่อน",
    spell:(o,tg)=>{ tg.shield=true; buffMinion(tg,1,1); }},
  blackmagic:{name:"เวทมนตร์ดำ",art:"😈",cost:2,type:"spell",cls:"chaos",rarity:"common",target:"enemyUnit",
    desc:"สร้างความเสียหาย 2 ใส่ยูนิตศัตรู",
    spell:(o,tg)=>dealDamage(tg,2)},
  ambush:{name:"ซุ่มโจมตี",art:"🌿",cost:4,type:"spell",cls:"chaos",rarity:"common",
    desc:"จั่ว 2 ใบ และเรียกโจรซุ้มเสือ 2/1 เข้าสนาม 1 ตัว",
    spell:(o)=>{ drawCard(o,2); summon(o,"tigerbandit",1); }},
  narokthai:{name:"นรกโปรย",art:"💥",cost:4,type:"spell",cls:"chaos",rarity:"rare",
    desc:"สร้างดาเมจ 2 ใส่ยูนิตทุกตัวบนสนาม (รวมของเรา)",
    spell:(o)=>{ [...allUnits(G.p[0]),...allUnits(G.p[1])].forEach(u=>dealDamage(u,2)); log("นรกโปรย! ดาเมจ 2 ทั่วสนาม"); }},

  /* weapon */
  amuletblade:{name:"กระบี่อาคม",art:"⚔️",cost:3,type:"weapon",atk:3,dur:2,cls:"chaos",rarity:"rare",kw:["lifesteal"],desc:"อาวุธ · ดูดวิญญาณ"},

  /* ===== MACHINE: เครื่องจักรอยุธยา ===== */
  /* token */
  ironscrap:{name:"เศษเหล็กอาคม",art:"⚙️",cost:1,type:"spell",cls:"human",token:true,tag:"machine",target:"friendlyUnit",
    desc:"มอบ +2 พลังชีวิต ให้เครื่องจักร 1 ตัว",
    spell:(o,tg)=>{ if(!tg) return; if(CARDS[tg.cardId]&&CARDS[tg.cardId].tag==="machine"){ buffMinion(tg,0,2); floatText(tg.uid,"+2❤️","#7CFC00"); } else floatText(tg.uid,"ต้องใส่เครื่องจักร","#ff6b6b"); }},

  /* minions */
  naraikannon:{name:"ปืนใหญ่นารายณ์สังหาร",art:"💣",cost:5,type:"minion",atk:4,hp:5,cls:"human",tag:"machine",rarity:"epic",cannotAttack:true,
    desc:"โจมตีอัตโนมัติ: ไม่สามารถสั่งโจมตีปกติได้ · สิ้นสุดเทิร์น: สร้างดาเมจเท่ากับค่าโจมตี ใส่ยูนิตหรือฮีโร่ศัตรูสุ่ม 1 เป้า",
    endTurn:(o,self)=>{ const targets=[...allUnits(G.p[1-o]).filter(u=>!u.stealth),G.p[1-o].hero]; const tg=rand(targets); dealDamage(tg,effAtk(self)); log(`ปืนใหญ่นารายณ์ยิง ${effAtk(self)} ดาเมจ!`); }},

  ironphayon:{name:"หุ่นพยนต์โลหะ",art:"🤖",cost:4,type:"minion",atk:3,hp:5,cls:"human",tag:"machine",rarity:"rare",kw:["taunt"],
    desc:"คุ้มกัน · อาฆาต: สร้างการ์ด 'เศษเหล็กอาคม' ขึ้นมือ 1 ใบ",
    deathrattle:(o)=>{ G.p[o].hand.push({id:"ironscrap",cost:CARDS["ironscrap"].cost}); log("หุ่นพยนต์แตกเป็นเศษเหล็กอาคม!"); }},

  rhinochariot:{name:"รถศึกเกราะระมาด",art:"🛡️",cost:5,type:"minion",atk:5,hp:4,cls:"human",tag:"machine",rarity:"epic",kw:["charge"],overrun:true,
    desc:"จู่โจม · Overrun: หากสังหาร Minion ศัตรูได้ สามารถโจมตีต่อได้ทันที (ทำซ้ำได้เรื่อยๆ)",
    },

  firekite:{name:"ว่าวอัคคีปักษา",art:"🪁",cost:3,type:"minion",atk:3,hp:2,cls:"human",tag:"machine",rarity:"rare",
    desc:"เปิดตัว: สร้างดาเมจ 2 ใส่ยูนิตศัตรู 1 ตัว",
    battlecryTarget:"enemyUnit",
    battlecry:(o,tg)=>{ if(tg) dealDamage(tg,2); }},

  aetherforge:{name:"เตาหลอมพลังงานศิลา",art:"🔥",cost:2,type:"minion",atk:0,hp:4,cls:"human",tag:"machine",rarity:"epic",cannotAttack:true,auraForge:true,
    desc:"ไม่สามารถโจมตีได้ · ออร่า: การ์ดเครื่องจักรในมือต้นทุน -1 และเครื่องจักรในสนาม +1 โจมตี"},
};

const HEROES = {
  human:{ name:"สมเด็จพระนเรศวรมหาราช", art:"🤴", cls:"human", hpName:"เกณฑ์ไพร่พล", hpDesc:"เรียกทหารราบ 1/1 เข้าทัพหน้า",
    power:(o)=>summon(o,"tahanrap",1,"front") },
  ghost:{ name:"แม่นากพระโขนง", art:"👰", cls:"ghost", hpName:"อาฆาต", hpDesc:"เสียหาย 1 ใส่เป้าหมาย + ฟื้นฮีโร่ 1", powerTarget:"enemyChar",
    power:(o,tg)=>{ dealDamage(tg,1); healHero(o,1); } },
  chaos:{ name:"เสือมเหศวร หัวหน้าซุ้มโจร", art:"🐅", cls:"chaos", hpName:"สักยันต์", hpDesc:"+1/+1 ใส่ยูนิตเพื่อน", powerTarget:"friendlyUnit",
    power:(o,tg)=>{ if(tg){ buffMinion(tg,1,1); log(`เสือมเหศวรสักยันต์ใส่ ${tg.name}!`); } } },
};

const DECKS = {
  human:["conscript","conscript","suea","suea","archer","archer","royalguard","royalguard","bangrajan","bangrajan",
         "cannon","cannon","yamo","yamo","maetap","maetap","phichai","phichai","taksin","ekatotsarot","warelephant",
         "calltoarms","calltoarms","plukkwan","plukkwan","looksorn","looksorn","dabkhab","dabkhab",
         "cityinsp"],
  ghost:["restless","restless","omencrow","omencrow","krasue","krasue","pop","pop","ramphi","ramphi",
         "takian","takian","morphi","morphi","pret","pret","pimark","yommaraj","shrine","therakwat",
         "arm","arm","terrorspell","terrorspell","kamsap","kamsap","khiao","khiao",
         "cityinsp","deacon"],
  chaos:["lookchai","lookchai","youngthug","youngthug","wildgranny","wildgranny",
         "tattooer","tattooer","shamankru","shamankru","kongkraphan","kongkraphan",
         "warlordbandit","warlordbandit","forestsniper","forestsniper",
         "amuletboss","suathai","suafai","suamas","kunsuea",
         "suea_bai","suea_sang","suea_yoi",
         "sakyan","sakyan","blackmagic","blackmagic","ambush","narokthai"],
};

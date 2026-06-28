"use strict";
/* ===== NEUTRAL: ทหารรับจ้างต่างชาติ (กลาง) ===== */
Object.assign(CARDS, {
  /* token */
  coin:{name:"พดด้วงอาคม",art:"🪙",cost:0,type:"spell",cls:"neutral",token:true,desc:"ได้รับค่าร่าย (Mana) เพิ่ม 1 หน่วยในเทิร์นนี้เท่านั้น",
    spell:(o)=>{ G.p[o].baht++;
      // อำนาจเงินตรา: ถ้ามีออกญาวิชาเยนทร์อยู่ ขโมยยูนิตศัตรูค่าร่าย ≤3
      const fal=allUnits(G.p[o]).find(m=>m.cardId==="falcon"&&!m.silenced);
      if(fal){ const t=allUnits(G.p[1-o]).filter(u=>!u.stealth && CARDS[u.cardId].cost<=3);
        if(t.length && fieldCount(G.p[o])<FIELD_MAX){ const v=rand(t); if(stealUnit(o,v)) log(`💰 อำนาจเงินตรา! ออกญาวิชาเยนทร์ซื้อตัว ${v.name} มาเป็นพวก`); } } }},

  /* minions */
  dekwat:{name:"ลูกเรือสำเภา",art:"⚓",cost:1,type:"minion",atk:1,hp:2,cls:"neutral",rarity:"common",desc:""},
  somtam:{name:"ทหารยามวิลันดา",art:"🛡️",cost:2,type:"minion",atk:2,hp:3,cls:"neutral",kw:["taunt"],rarity:"common",
    desc:"คุ้มกัน · อาฆาต: ได้รับเงิน 1 บาท",
    deathrattle:(o)=>{ G.p[o].baht++; floatText("hero"+o,"💵+1","#ffe066"); log("ทหารยามวิลันดาล้มลง! ได้เงินค่าจ้างคืน 1 บาท"); }},
  tuktuk:{name:"ทหารม้าเปอร์เซีย",art:"🐎",cost:3,type:"minion",atk:3,hp:3,cls:"neutral",rarity:"common",desc:""},
  winmotor:{name:"ซามูไรไร้สังกัด",art:"🥷",cost:2,type:"minion",atk:3,hp:1,cls:"neutral",kw:["charge"],rarity:"common",desc:"จู่โจม"},
  nosyaunt:{name:"สายลับโพ้นทะเล",art:"🔭",cost:2,type:"minion",atk:1,hp:4,cls:"neutral",rarity:"rare",
    desc:"เปิดตัว: ทำลายสถานะ 'ล่องหน' ของยูนิตศัตรูทั้งหมด",
    battlecry:(o)=>{ allUnits(G.p[1-o]).forEach(u=>{ if(u.stealth){ u.stealth=false; floatText(u.uid,"เปิดเผย!","#ffe066"); } }); log("สายลับโพ้นทะเลส่องเปิดเผยยูนิตล่องหนทั้งหมด!"); }},
  cityinsp:{name:"นักการทูตมืด",art:"🎭",cost:3,type:"minion",atk:2,hp:3,cls:"neutral",rarity:"epic",
    desc:"เปิดตัว: ทำให้ยูนิต 1 ตัวเงียบ (รีเซ็ตสถานะและค่าพลังทั้งหมด)",
    battlecryTarget:"anyUnit",
    battlecry:(o,tg)=>{ if(!tg||tg.isHero) return; silenceMinion(tg); log(`นักการทูตมืดสั่งระงับพลัง ${tg.name}!`); }},
  taxishift:{name:"กัปตันเรือลักลอบ",art:"🚢",cost:6,type:"minion",atk:3,hp:3,cls:"neutral",rarity:"epic",
    desc:"เปิดตัว: ส่งยูนิต 1 ตัวกลับขึ้นมือเจ้าของ",
    battlecryTarget:"anyUnit",
    battlecry:(o,tg)=>{ if(!tg) return; bounceToHand(tg); }},
  waterbma:{name:"มือระเบิดฟรังคี",art:"💣",cost:4,type:"minion",atk:2,hp:3,cls:"neutral",rarity:"rare",
    desc:"เปิดตัว: ดาเมจ 1 ใส่ยูนิตศัตรูทั้งหมด",
    battlecry:(o)=>{ allUnits(G.p[1-o]).forEach(u=>dealDamage(u,1)); log("มือระเบิดฟรังคีปาระเบิดเพลิงกวาดสนาม!"); }},
  deacon:{name:"บาทหลวงมิชชันนารี",art:"✝️",cost:3,type:"minion",atk:2,hp:3,cls:"neutral",rarity:"rare",
    desc:"เปิดตัว: ขจัดขวัญผวาออกจากยูนิตเพื่อน + ฟื้นพลังชีวิต 2",
    battlecry:(o)=>{ allUnits(G.p[o]).forEach(u=>{ u.terror=0; u.hp=Math.min(u.maxHp,u.hp+2); floatText(u.uid,"🙏+2","#7CFC00"); }); log("บาทหลวงมิชชันนารีชำระล้างคำสาปด้วยน้ำมนต์!"); }},

  /* legendaries (ทหารรับจ้างต่างชาติ) */
  khunphan:{name:"ขุนพันธ์ มือปราบอาคมสยบสิบทิศ",art:"🔫",cost:6,type:"minion",atk:5,hp:6,cls:"neutral",rarity:"legendary",kw:["taunt"],auraLockdown:true,
    desc:"คุ้มกัน · ออร่าสะกดทัพ: ศัตรูทุกตัวสลับตำแหน่งไม่ได้ และเสียสถานะล่องหน (แก้ทางสายโจรและสายผี)"},
  falcon:{name:"ออกญาวิชาเยนทร์ จอมบงการพดด้วงตรา",art:"📜",cost:5,type:"minion",atk:3,hp:5,cls:"neutral",rarity:"legendary",
    desc:"เปิดตัว: สร้าง 'พดด้วงอาคม' 2 ใบเข้ามือ · อำนาจเงินตรา: เมื่อร่าย 'พดด้วงอาคม' ขณะเขาอยู่บนสนาม ขโมยยูนิตศัตรูค่าร่าย ≤3 มา 1 ตัว",
    battlecry:(o)=>{ let n=0; for(let i=0;i<2;i++){ if(G.p[o].hand.length<10){ G.p[o].hand.push({id:"coin",cost:0}); n++; } } log(`ออกญาวิชาเยนทร์แจกพดด้วงอาคม ${n} ใบ!`); }},
  yamada:{name:"ยามาดะ นางามาสะ คมดาบอัสนีไร้สังกัด",art:"⚔️",cost:7,type:"minion",atk:6,hp:6,cls:"neutral",rarity:"legendary",
    desc:"ดวลเดือด — เปิดตัว: เลือกศัตรู 1 ตัวปะทะกันทันที (เจาะคุ้มกัน/ล่องหน) · ถ้ายามาดะรอด ฟื้นพลังชีวิตเต็ม",
    battlecryTarget:"enemyUnitAny",
    battlecry:(o,tg,self)=>{ if(!tg||tg.isHero||!self) return;
      const yAtk=effAtk(self), tAtk=effAtk(tg);
      log(`⚔️ ดวลเดือด! ยามาดะ ปะทะ ${tg.name}`);
      dealDamage(tg,yAtk); dealDamage(self,tAtk);
      if(self.hp>0){ self.hp=self.maxHp; floatText(self.uid,"ชนะดวล! ฟื้นเต็ม","#7CFC00"); log("ยามาดะชนะการดวล! ฟื้นพลังเต็ม"); } }},
});

"use strict";
/* ===== HANTHAWADDY EMPIRE: จักรวรรดิหงสาวดี ===== */
Object.assign(CARDS, {

  /* =================== TOKENS =================== */
  hanta_token_pike:{name:"พลหอกหงสาวดี",art:"🗡️",cost:0,type:"minion",atk:2,hp:3,cls:"hanthawaddy",rarity:"token",token:true,tag:"soldier",desc:""},
  hanta_token_monpike:{name:"พลหอกมอญ",art:"⚔️",cost:0,type:"minion",atk:1,hp:3,cls:"hanthawaddy",rarity:"token",token:true,tag:"soldier",desc:""},
  hanta_soldier:{name:"ไพร่พล",art:"🪖",cost:0,type:"minion",atk:1,hp:1,cls:"hanthawaddy",rarity:"token",token:true,tag:"soldier",desc:""},
  loyalguardian:{name:"องครักษ์ผู้ภักดี",art:"🛡️",cost:0,type:"minion",atk:3,hp:3,cls:"hanthawaddy",rarity:"token",token:true,tag:"soldier",desc:""},
  barricade:{name:"ไม้กั้นค่าย",art:"🚧",cost:0,type:"minion",atk:0,hp:1,cls:"hanthawaddy",rarity:"token",token:true,cannotAttack:true,
    desc:"ปิดล้อม · ยึดช่องสนามศัตรู · โจมตีไม่ได้"},
  dismantle_order:{name:"คำสั่งรื้อถอน",art:"⚒️",cost:1,type:"spell",cls:"neutral",rarity:"token",token:true,target:"ownBarricade",
    desc:"ทำลาย 'ไม้กั้นค่าย' 1 ชิ้นบนสนามของคุณ",
    spell:(o,tg)=>{ if(!tg||tg.cardId!=="barricade") return; tg.hp=0; floatText(tg.uid,"💥 รื้อถอน!","#ff5a5a"); log(`${G.p[o].name} รื้อถอนไม้กั้นค่าย!`); }},

  /* =================== COMMON =================== */
  hanta_pikeman:{name:"พลหอกธรรมดา",art:"🪖",cost:3,type:"minion",atk:3,hp:3,cls:"hanthawaddy",rarity:"common",tag:"soldier",reach:true,
    desc:"หอกยาว: ข้ามทัพหน้าโจมตีทัพหลังได้ · +2 โจมตีชั่วคราวเมื่อโจมตีเลนที่ถูกปิดล้อมหรือมีไม้กั้น",
    onAttack:(o,self,tg)=>{
      if(tg.isHero) return;
      const ep=G.p[1-o];
      const laneBarricade=ep[tg.line].some(u=>u&&u.cardId==="barricade");
      const laneBlocked=(ep.blockedLanes?.[tg.line]||0)>0||ep.auraBlockedLanes?.[tg.line];
      if(laneBarricade||laneBlocked){ self.tempAtk=(self.tempAtk||0)+2; floatText(self.uid,"+2⚔️ หอกยาว!","#d4af37"); } }},

  hanta_shieldwall:{name:"ทหารโล่หงสาวดี",art:"🛡️",cost:2,type:"minion",atk:1,hp:4,cls:"hanthawaddy",rarity:"common",kw:["taunt"],tag:"soldier",
    desc:"คุ้มกัน · เปิดตัว: วางไม้กั้นค่าย (0/1) ในช่องว่างของศัตรู",
    battlecryTarget:"emptyEnemySlot",
    battlecry:(o,target,self)=>{
      if(!target||!target.isSlot) return;
      const ep=G.p[target.owner];
      if(ep[target.line][target.idx]||fieldCount(ep)>=FIELD_MAX) return;
      const inst=makeInstance("barricade",target.owner); inst.line=target.line;
      ep[target.line][target.idx]=inst;
      floatText(inst.uid,"🚧","#d4af37"); log(`ทหารโล่วางไม้กั้นค่าย!`);
      onBarricadePlaced(target.owner); }},

  hanta_charger:{name:"พลม้าหงสาวดี",art:"🐎",cost:3,type:"minion",atk:3,hp:2,cls:"hanthawaddy",rarity:"common",kw:["charge"],tag:"soldier",subjugate:true,
    desc:"จู่โจม · กวาดต้อน: เมื่อสังหารยูนิตศัตรู นำสำเนา (ค่าร่าย 1 / 1/1) ขึ้นมือคุณแทน"},

  /* =================== RARE =================== */
  hanta_darkflag:{name:"นายกองธงดำ",art:"🚩",cost:3,type:"minion",atk:3,hp:3,cls:"hanthawaddy",rarity:"common",tag:"soldier",conquest:true,
    desc:"พิชิต: เมื่อสังหารยูนิต ได้ +1/+1"},

  hanta_suppress_spell:{name:"คำสั่งกดขวัญ",art:"📣",cost:2,type:"spell",cls:"hanthawaddy",rarity:"rare",target:"enemyUnit",
    desc:"ยูนิตศัตรู 1 ตัว โจมตี -2 เทิร์นนี้",
    spell:(o,tg)=>{ if(!tg) return; tg.tempAtk=(tg.tempAtk||0)-2; floatText(tg.uid,"-2⚔️ กดขวัญ","#d4af37"); log(`กดขวัญ! ${tg.name} โจมตี -2`); }},

  /* =================== EPIC =================== */
  hanta_cannon:{name:"ปืนล้อมกำแพงหงสาวดี",art:"💣",cost:5,type:"minion",atk:0,hp:6,cls:"hanthawaddy",rarity:"epic",cannotAttack:true,
    desc:"ปิด: โจมตีโดยตรงไม่ได้ · สิ้นสุดเทิร์น: 3 ดาเมจใส่ยูนิตทัพหน้าศัตรูสุ่ม",
    endTurn:(o,self)=>{
      const front=G.p[1-o].front.filter(Boolean).filter(u=>!u.stealth);
      if(!front.length){ log("ปืนล้อม: ไม่มีเป้าหมายทัพหน้า"); return; }
      const tg=rand(front); dealDamage(tg,3); floatText(self.uid,"💣 ยิง!","#d4af37"); log(`ปืนล้อมกำแพงยิง ${tg.name} 3 ดาเมจ!`); }},

  /* =================== LEGENDARIES =================== */

  wareru:{name:"วาเรรู ปฐมกษัตริย์พ่อค้า",art:"🌟",cost:5,type:"minion",atk:4,hp:5,cls:"hanthawaddy",rarity:"legendary",tag:"commander",
    desc:"เปิดตัว: เชลยในมือทุกใบกลายเป็น 'องครักษ์ผู้ภักดี' (3/3) ค่าร่าย 0",
    battlecry:(o)=>{
      let n=0; G.p[o].hand.forEach((e,i)=>{
        if(e.prisoner){ G.p[o].hand[i]={id:"loyalguardian",cost:0}; n++; }
      });
      if(n) log(`วาเรรูแปลงเชลย ${n} ตัว → องครักษ์ผู้ภักดี!`); else log("วาเรรู: ไม่มีเชลยในมือ"); }},

  ngahsinbyu:{name:"งาสินพยู คชสารเผือกสยบหล้า",art:"🐘",cost:8,type:"minion",atk:6,hp:8,cls:"hanthawaddy",rarity:"legendary",kw:["taunt"],tag:"beast",trample:true,
    desc:"คุ้มกัน · ทะลุ (Trample) · บุกทะลวง: ทำลายไม้กั้นทั้งหมดบนสนาม + กวาดต้อนยูนิตศัตรูในเลนนั้นค่าร่าย <4",
    onAttack:(o,self,tg)=>{
      // Destroy all barricades on field
      for(const pd of G.p) for(const ln of ["front","back"]){ for(let i2=0;i2<pd[ln].length;i2++) if(pd[ln][i2]&&pd[ln][i2].cardId==="barricade") pd[ln][i2]=null; }
      if(!tg.isHero){
        const ep=G.p[1-o]; const h=G.p[o].hand; const tline=tg.line;
        // Capture the killed target if cost<4
        if(tg.hp<=0 && !CARDS[tg.cardId].token && (CARDS[tg.cardId].cost||0)<4) tg._subjugated=true;
        // Capture remaining units in target line with cost<4
        ep[tline].forEach((u,i2)=>{
          if(!u||u===tg||CARDS[u.cardId].token||(CARDS[u.cardId].cost||0)>=4) return;
          if(h.length<10){ captureUnit(o,u); }
        });
      }
      floatText(self.uid,"🐘 บุกทะลวง!","#d4af37"); }},

  shinsawbu:{name:"ชินสอบู มหาราชินีแห่งยุคทอง",art:"👸",cost:6,type:"minion",atk:4,hp:6,cls:"hanthawaddy",rarity:"legendary",
    desc:"ออร่า: ยูนิตศัตรูในเลนที่ปิดล้อมถูกปลดอาวุธ (โจมตี 0) · สิ้นสุดเทิร์น: ยูนิตเพื่อนทุกตัวฟื้น 2",
    auraSiegeDisarm:true,
    endTurn:(o,self)=>{ allUnits(G.p[o]).forEach(u=>{ if(u.hp<u.maxHp){ u.hp=Math.min(u.maxHp,u.hp+2); floatText(u.uid,"+2❤️","#7CFC00"); } }); log("ชินสอบูบำรุงกองทัพ ฟื้น 2"); }},

  razadarit:{name:"ราซาดาริท จอมราชันย์ร้อยเล่ห์",art:"🏰",cost:7,type:"minion",atk:5,hp:6,cls:"hanthawaddy",rarity:"legendary",
    desc:"เปิดตัว: ปิดล้อมถาวรเลนยูนิตที่เลือก (ตราบที่อยู่บนสนาม) + กวาดต้อนยูนิตศัตรูในเลนนั้นที่โจมตี ≤2",
    battlecryTarget:"enemyUnit",
    battlecry:(o,tg,self)=>{
      if(!tg) return;
      self.permBlockLane=tg.line;
      if(!G.p[1-o].auraBlockedLanes) G.p[1-o].auraBlockedLanes={};
      G.p[1-o].auraBlockedLanes[tg.line]=true;
      const ep=G.p[1-o];
      [...ep[tg.line]].forEach(u=>{ if(!u||CARDS[u.cardId].token) return; if(effAtk(u)<=2) captureUnit(o,u); });
      floatText(tg.uid,"🚫 ปิดล้อมถาวร!","#d4af37"); log(`ราซาดาริทปิดล้อมเลน${tg.line==="front"?"ทัพหน้า":"ทัพหลัง"}ถาวร!`); }},

  tabinshwehti:{name:"ตะเบงชเวตี้ มหาราชผู้ทะเยอทะยาน",art:"⚡",cost:7,type:"minion",atk:5,hp:5,cls:"hanthawaddy",rarity:"legendary",kw:["charge"],tag:"commander",
    desc:"จู่โจม · ออร่า: ทุกครั้งที่เล่นเชลยลงสนาม สุ่มดาเมจ 2 ใส่ศัตรูและ +1 โจมตี",
    onPrisonerPlay:(o,self)=>{
      const en=allUnits(G.p[1-o]).filter(u=>!u.stealth);
      if(en.length){ const t=rand(en); dealDamage(t,2); floatText(t.uid,"-2 ตะเบงชเวตี้","#d4af37"); }
      self.atk++; floatText(self.uid,"+1⚔️","#d4af37"); log("ตะเบงชเวตี้เสริมพลัง! +1 โจมตี"); }},

  dhammazedi:{name:"ธรรมเจดีย์ มหาราชนักปราชญ์",art:"🙏",cost:6,type:"minion",atk:2,hp:7,cls:"hanthawaddy",rarity:"legendary",kw:["taunt"],tag:"commander",
    desc:"คุ้มกัน · เปิดตัว: กวาดต้อนยูนิตศัตรู 1 ตัว (ค่าร่าย 1 / 1/1 ขึ้นมือคุณ) + ฟื้นฮีโร่เท่ากับ HP เดิมของยูนิตนั้น",
    battlecryTarget:"enemyUnit",
    battlecry:(o,tg,self)=>{
      if(!tg) return;
      const origHp=tg.maxHp;
      captureUnit(o,tg);
      if(origHp>0){ healHero(o,origHp); floatText("hero"+o,"+"+origHp,"#7CFC00"); log(`ธรรมเจดีย์กวาดต้อน! ฟื้นฮีโร่ ${origHp}`); } }},

  bayinnaung:{name:"บุเรงนอง ผู้ชนะสิบทิศ",art:"👑",cost:8,type:"minion",atk:5,hp:7,cls:"hanthawaddy",rarity:"legendary",tag:"commander",
    desc:"ออร่าราชันย์: ไพร่พลเพื่อนทุกตัว +2 โจมตี + คุ้มกัน · เปิดตัว: เติมช่องว่างด้วยไพร่พล (1/1)",
    auraBuffSoldiers:true,
    battlecry:(o,tg,self)=>{
      for(const line of ["front","back"]){ G.p[o][line].forEach((u,i)=>{ if(!u&&fieldCount(G.p[o])<FIELD_MAX){ const s=makeInstance("hanta_soldier",o); s.line=line; G.p[o][line][i]=s; } }); }
      log("บุเรงนองรวบรวมไพร่พล!"); }},

  blackbannermarshal:{name:"แม่ทัพธงดำ ผู้พิชิตแนวรบ",art:"🚩",cost:4,type:"minion",atk:2,hp:5,cls:"hanthawaddy",rarity:"rare",tag:"commander",
    desc:"เปิดตัว: ปิดล้อมเลนของยูนิตที่เลือก (ศัตรูวางยูนิตในเลนนั้นไม่ได้เทิร์นถัดไป)",
    battlecryTarget:"enemyUnit",
    battlecry:(o,tg)=>{
      if(!tg) return; blockadeLane(1-o,tg.line,1);
      floatText(tg.uid,"🚫 ปิดล้อม!","#d4af37"); }},

  wargongensemble:{name:"ปี่พาทย์ประโคมศึก",art:"🥁",cost:4,type:"minion",atk:1,hp:5,cls:"hanthawaddy",rarity:"rare",tag:"machine",
    desc:"สิ้นสุดเทิร์น: ยูนิตศัตรูในแนวที่ฝ่ายคุณมียูนิตโจมตีสูงกว่า สูญเสียพลังชีวิต 1",
    endTurn:(o,self)=>{
      const ep=G.p[1-o]; let hit=false;
      for(const line of ["front","back"]){
        const myUnits=G.p[o][line].filter(Boolean);
        ep[line].filter(Boolean).forEach(eu=>{
          if(myUnits.some(mu=>effAtk(mu)>effAtk(eu))){ dealDamage(eu,1); floatText(eu.uid,"-1 กลองรบ","#d4af37"); hit=true; }
        });
      }
      if(hit) log("ปี่พาทย์ประโคมศึก! ศัตรูในแนวอ่อนกว่าสูญเสียพลังชีวิต 1");
    }},

  flankingoutrider:{name:"กองม้าตีโอบ",art:"🐎",cost:3,type:"minion",atk:3,hp:2,cls:"hanthawaddy",rarity:"common",tag:"soldier",kw:["charge"],
    desc:"จู่โจม · เปิดตัว: หากศัตรูไม่มียูนิตทัพหน้า — โจมตี +2 เทิร์นนี้",
    battlecry:(o,_,self)=>{
      if(!G.p[1-o].front.some(Boolean)){
        self.tempAtk=(self.tempAtk||0)+2;
        floatText(self.uid,"+2⚔️ ตีโอบ!","#d4af37");
        log("กองม้าตีโอบ! แนวหน้าว่าง — พุ่งโจมตีตรง +2");
      }
    }},

  provisioncamp:{name:"ค่ายพลาธิการแนวหน้า",art:"🏕️",cost:3,type:"minion",atk:0,hp:4,cls:"hanthawaddy",rarity:"rare",tag:"building",cannotAttack:true,
    desc:"สิ่งปลูกสร้าง · เมื่อเชลยลงสนาม: เชลยนั้นได้ +1/+1 และสุ่มฟื้นฟูยูนิตฝ่ายคุณ 1 หน่วย",
    onOwnPrisonerPlay:(o,self,prisoner)=>{
      if(!prisoner) return;
      prisoner.atk++; prisoner.hp++; prisoner.maxHp++;
      floatText(prisoner.uid,"+1/+1 ค่าย","#d4af37");
      const injured=allUnits(G.p[o]).filter(u=>u.hp<u.maxHp && u.uid!==prisoner.uid);
      if(injured.length){ const t=rand(injured); t.hp=Math.min(t.maxHp,t.hp+2); floatText(t.uid,"+2❤️ ค่าย","#7CFC00"); }
      log("ค่ายพลาธิการเสริมเชลยและฟื้นฟูกำลังพล!");
    }},

  encirclement:{name:"ยุทธวิธีล้อมจับ",art:"📯",cost:4,type:"spell",cls:"hanthawaddy",rarity:"epic",target:"enemyUnit",
    desc:"เลือกยูนิตศัตรู: ทำ 2 ดาเมจแก่ยูนิตทั้งหมดในแนวนั้น ยูนิตที่ตายถูกกวาดต้อนเป็นเชลย",
    spell:(o,tg)=>{
      if(!tg||tg.isHero) return;
      const lane=tg.line; const ep=G.p[1-o];
      const targets=[...ep[lane]].filter(Boolean);
      targets.forEach(u=>dealDamage(u,2));
      floatText("hero"+(1-o),"⚔️ ล้อมจับ!","#d4af37");
      const h=G.p[o].hand;
      targets.filter(u=>u.hp<=0&&!CARDS[u.cardId].token).forEach(u=>{
        if(h.length<10){ h.push({id:u.cardId,cost:1,prisoner:true}); u._subjugated=true; floatText(u.uid,"กวาดต้อน!","#d4af37"); log(`${u.name} ถูกกวาดต้อน!`); }
      });
      log(`ยุทธวิธีล้อมจับ! โจมตี${lane==="front"?"ทัพหน้า":"ทัพหลัง"}ศัตรูทั้งแนว`);
    }},

  subjugatorvanguard:{name:"กองทะลวงฟันกวาดต้อน",art:"🪤",cost:4,type:"minion",atk:2,hp:5,cls:"hanthawaddy",rarity:"rare",tag:"soldier",subjugate:true,
    desc:"กวาดต้อน · เปิดตัว: ลดโจมตีศัตรูที่เลือก -2 เทิร์นนี้",
    battlecryTarget:"enemyUnit",
    battlecry:(o,tg)=>{
      if(!tg) return;
      tg.tempAtk=(tg.tempAtk||0)-2;
      floatText(tg.uid,"-2⚔️ ปลดอาวุธ","#d4af37");
      log(`กองทะลวงฟันกวาดต้อน ปลดอาวุธ ${tg.name} -2 โจมตี!`);
    }},

  suppressxbow:{name:"พลหน้าไม้เพลิงสกัดทัพ",art:"🔥",cost:3,type:"minion",atk:2,hp:3,cls:"hanthawaddy",rarity:"common",tag:"soldier",kw:["ranged"],
    desc:"ระยะไกล · สิ้นสุดเทิร์น: แนวที่มีไม้กั้นหรือปิดล้อม — ศัตรูในแนวนั้น -1 HP",
    endTurn:(o,self)=>{
      const me=G.p[o], ep=G.p[1-o]; let hit=false;
      for(const line of ["front","back"]){
        const blocked=(ep.blockedLanes&&(ep.blockedLanes[line]||0)>0)||(ep.auraBlockedLanes&&ep.auraBlockedLanes[line]);
        if(me[line].some(u=>u&&u.cardId==="barricade")||ep[line].some(u=>u&&u.cardId==="barricade")||blocked){
          ep[line].filter(u=>u&&u.cardId!=="barricade"&&!u.stealth&&!u.elusive).forEach(u=>{ dealDamage(u,1); floatText(u.uid,"-1 สกัด","#d4af37"); hit=true; });
        }
      }
      if(hit) log("พลหน้าไม้เพลิงสกัดทัพ! ยิงศัตรูในเลนปิดล้อม/ไม้กั้น");
    }},

  quartermasterprov:{name:"นายพลาธิการเสบียง",art:"📋",cost:2,type:"minion",atk:1,hp:4,cls:"hanthawaddy",rarity:"rare",tag:"commander",
    desc:"เมื่อเชลยลงสนาม: จั่ว 1 ใบ",
    onOwnPrisonerPlay:(o,self)=>{ drawCard(o,1); floatText(self.uid,"+1 ใบ","#d4af37"); log("นายพลาธิการเสบียง! จั่ว 1 ใบจากเชลยใหม่"); }},

  vanguardelephant:{name:"พลช้างศึกทะลวงค่าย",art:"🐘",cost:5,type:"minion",atk:4,hp:6,cls:"hanthawaddy",rarity:"epic",tag:"beast",trample:true,
    desc:"ทะลวง · เมื่อทำลายศัตรู: วางไม้กั้นค่าย (0/1) ในช่องว่างบนสนามศัตรู",
    onAttack:(o,self,target)=>{
      if(target.isHero||target.hp>0) return;
      const ep=G.p[1-o]; const empty=[];
      for(const ln of ["front","back"]) ep[ln].forEach((u,i)=>{ if(!u) empty.push({ln,i}); });
      if(!empty.length) return;
      const slot=rand(empty); const bar=makeInstance("barricade",1-o); bar.line=slot.ln; bar.canAttack=false;
      ep[slot.ln][slot.i]=bar;
      floatText("hero"+(1-o),"🚧 ไม้กั้น!","#d4af37"); log("พลช้างศึกทะลวงค่าย! วางไม้กั้นบนสนามศัตรู");
    }},

  blacktigerscout:{name:"หน่วยสอดแนมพยัคฆ์ดำ",art:"🐆",cost:1,type:"minion",atk:1,hp:2,cls:"hanthawaddy",rarity:"common",tag:"soldier",kw:["stealth"],
    desc:"ล่องหน · สิ้นสุดเทิร์น: หากมีเชลยในมือหรือไม้กั้นบนสนาม — +1 HP",
    endTurn:(o,self)=>{
      if(G.p[o].hand.some(c=>c.prisoner)||allUnits(G.p[o]).some(u=>u.cardId==="barricade")){
        self.hp++; self.maxHp++; floatText(self.uid,"+1❤️ ซ่อน","#7CFC00"); log("สอดแนมพยัคฆ์ดำ! +1 HP จากพื้นที่ปลอดภัย");
      }
    }},

  plunderedict:{name:"ประกาศิตริบทรัพย์",art:"📜",cost:2,type:"spell",cls:"hanthawaddy",rarity:"rare",target:"anyBarricade",
    desc:"ทำลายไม้กั้นค่าย 1 ชิ้น (ของฝ่ายใดก็ได้) → จั่ว 2 ใบ",
    spell:(o,tg)=>{
      if(!tg||tg.cardId!=="barricade") return;
      tg.hp=0; floatText(tg.uid,"💥 ริบทรัพย์!","#d4af37");
      drawCard(o,2);
      log("ประกาศิตริบทรัพย์! รื้อไม้กั้น → จั่ว 2 ใบ");
    }},

});

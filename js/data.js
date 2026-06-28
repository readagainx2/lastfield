"use strict";

const T = { taunt:"คุ้มกัน", charge:"จู่โจม", stealth:"ล่องหน", shield:"ยันต์", lifesteal:"ดูดวิญญาณ", ranged:"ตีไกล", assassin:"ลอบสังหาร" };
const FRONT_MAX=4, BACK_MAX=4, FIELD_MAX=FRONT_MAX+BACK_MAX;

/* =================== CARDS (populated by data_*.js files) =================== */
const CARDS = {};

/* =================== HEROES =================== */
const HEROES = {
  human:{ name:"สมเด็จพระนเรศวรมหาราช", art:"🤴", cls:"human", hpName:"เกณฑ์ไพร่พล", hpDesc:"เรียกทหารราบ 1/1 เข้าทัพหน้า",
    power:(o)=>summon(o,"tahanrap",1,"front") },
  ghost:{ name:"แม่นากพระโขนง", art:"👰", cls:"ghost", hpName:"อาฆาต", hpDesc:"เสียหาย 1 ใส่เป้าหมาย + ฟื้นฮีโร่ 1", powerTarget:"enemyChar",
    power:(o,tg)=>{ dealDamage(tg,1); healHero(o,1); } },
  chaos:{ name:"เสือมเหศวร หัวหน้าซุ้มโจร", art:"🐅", cls:"chaos", hpName:"สักยันต์", hpDesc:"+1/+1 ใส่ยูนิตเพื่อน", powerTarget:"friendlyUnit",
    power:(o,tg)=>{ if(tg){ buffMinion(tg,1,1); log(`เสือมเหศวรสักยันต์ใส่ ${tg.name}!`); } } },
  hanthawaddy:{ name:"พระมหาอุปราชา มังกะยอชวา", art:"🐘", cls:"hanthawaddy",
    hpName:"อาณัติปิดล้อม", hpDesc:"วาง 'ไม้กั้นค่าย' 0/1 ในช่องว่างสนามศัตรู", powerTarget:"emptyEnemySlot",
    power:(o,target)=>{
      if(!target||!target.isSlot) return;
      const ep=G.p[target.owner];
      if(ep[target.line][target.idx]||fieldCount(ep)>=FIELD_MAX){ log("ช่องนั้นไม่ว่าง"); return; }
      const inst=makeInstance("barricade",target.owner); inst.line=target.line;
      ep[target.line][target.idx]=inst;
      floatText(inst.uid,"🚧 ไม้กั้นค่าย","#d4af37"); log(`มังกะยอชวาปิดล้อม! วางไม้กั้นค่ายในสนามศัตรู`);
      onBarricadePlaced(target.owner); } },
};

/* =================== DEFAULT DECKS (30 cards each) =================== */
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
         "suea_bai","suea_sang","suea_yoi","amuletblade",
         "sakyan","sakyan","blackmagic","blackmagic","narokthai"],
  hanthawaddy:["hanta_pikeman","hanta_pikeman","hanta_shieldwall","hanta_shieldwall","hanta_charger","hanta_charger",
               "hanta_darkflag","hanta_darkflag","hanta_suppress_spell","hanta_suppress_spell",
               "hanta_cannon","hanta_cannon",
               "bayinnaung","tabinshwehti","razadarit","shinsawbu","dhammazedi","wareru","ngahsinbyu","blackbannermarshal",
               "cityinsp","cityinsp","deacon","deacon","somtam","somtam","tuktuk","tuktuk","winmotor","winmotor"],
};

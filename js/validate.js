"use strict";
/* =================== CARD VALIDATOR ===================
   รันตอนโหลด (หลัง data_*.js, ก่อน engine.js) เพื่อจับ typo/ค่าผิด
   ของการ์ดใหม่ "ทันทีที่เปิดเกม" แทนที่จะพังเงียบๆ กลางเกม.

   เพิ่มการ์ดใหม่ = ดูว่า key/ค่าที่ใช้อยู่ในรายการด้านล่างไหม
   ถ้าใช้ key/กลไกใหม่จริง → เติมเข้า whitelist ที่นี่ทีเดียว.
   ฟิลด์ที่อนุญาตทั้งหมดอยู่ในไฟล์นี้ = สเปกการ์ดฉบับเดียวของเกม. */

const CARD_SCHEMA = {
  // ฟิลด์พื้นฐาน (ทุกการ์ด)
  base: ["name","art","cost","type","cls","desc","rarity","tag","kw","token"],
  // สแตตยูนิต / อาวุธ
  stats: ["atk","hp","dur"],
  // การเล็งเป้า
  targeting: ["target","battlecryTarget"],
  // hooks (ต้องเป็น function) — ชื่อที่ engine เรียกจริง
  hooks: ["battlecry","spell","endTurn","deathrattle","onReposition","formation",
          "onAttack","onHeroAttack","onAllyAttack","onAnyDeath","onDamaged",
          "onEnemyPlay","onPrisonerPlay","onOwnPrisonerPlay","vengeance"],
  // ธงพฤติกรรม (boolean) — engine เช็ค if(CARDS[..].flag)
  flags: ["cannotAttack","general","trample","overrun","reach","subjugate",
          "conquest","stunOnHit","noHeroAttack",
          "auraBackCharge","auraBuffSoldiers","auraDoubleRattle","auraForge",
          "auraHalfEnemyAtk","auraImmune","auraLockdown","auraSiegeDisarm"],
};
const CARD_KEYS = new Set([].concat(...Object.values(CARD_SCHEMA)));

const ENUMS = {
  type:   new Set(["minion","spell","weapon"]),
  rarity: new Set(["common","rare","epic","legendary","token"]),
  cls:    new Set(["human","ghost","chaos","hanthawaddy","neutral"]),
  tag:    new Set(["soldier","machine","beast","commander","building"]),
  kw:     new Set(["taunt","charge","stealth","shield","lifesteal","ranged","assassin"]),
  // สเปลล์เล็งได้แค่นี้ (ตรงกับ spellHasTarget/spellValid ใน engine)
  target: new Set(["friendlyUnit","enemyUnit","enemyUnitAny","enemyChar","anyUnit","ownBarricade","anyBarricade"]),
  // battlecry เล็งได้ทุกแบบของ spell + ช่องว่างฝั่งศัตรู
  battlecryTarget: new Set(["friendlyUnit","enemyUnit","enemyUnitAny","enemyChar","anyUnit","ownBarricade","anyBarricade","emptyEnemySlot"]),
};

function validateCards(cards, decks){
  const errs=[], warns=[];
  const E=(id,m)=>errs.push(`[${id}] ${m}`);
  const W=(id,m)=>warns.push(`[${id}] ${m}`);

  for(const [id,c] of Object.entries(cards)){
    // ฟิลด์บังคับ
    for(const k of ["name","art","cost","type","cls"]) if(c[k]===undefined) E(id,`ขาดฟิลด์บังคับ '${k}'`);
    if(typeof c.cost!=="undefined" && typeof c.cost!=="number") E(id,`cost ต้องเป็นตัวเลข`);

    // enum
    for(const k of ["type","rarity","cls","tag"])
      if(c[k]!==undefined && !ENUMS[k].has(c[k])) E(id,`${k} ไม่รู้จัก: "${c[k]}" (มี: ${[...ENUMS[k]].join(", ")})`);
    if(c.target!==undefined && !ENUMS.target.has(c.target)) E(id,`target ไม่รู้จัก: "${c.target}"`);
    if(c.battlecryTarget!==undefined && !ENUMS.battlecryTarget.has(c.battlecryTarget)) E(id,`battlecryTarget ไม่รู้จัก: "${c.battlecryTarget}"`);
    if(c.kw!==undefined){ if(!Array.isArray(c.kw)) E(id,`kw ต้องเป็น array`);
      else c.kw.forEach(k=>{ if(!ENUMS.kw.has(k)) E(id,`kw ไม่รู้จัก: "${k}" (มี: ${[...ENUMS.kw].join(", ")})`); }); }

    // key แปลกปลอม (จับ typo ชื่อ property/hook)
    for(const k of Object.keys(c)) if(!CARD_KEYS.has(k)) E(id,`key ไม่รู้จัก: "${k}" — สะกดผิด? (ดู whitelist ใน validate.js)`);

    // hook ต้องเป็น function
    for(const h of CARD_SCHEMA.hooks) if(c[h]!==undefined && typeof c[h]!=="function") E(id,`hook '${h}' ต้องเป็น function`);

    // กฎตามประเภท
    if(c.type==="minion"){
      if(typeof c.atk!=="number") E(id,`minion ต้องมี atk เป็นตัวเลข`);
      if(typeof c.hp!=="number") E(id,`minion ต้องมี hp เป็นตัวเลข`);
    }
    if(c.type==="spell"){
      if(typeof c.spell!=="function") E(id,`spell ต้องมีฟังก์ชัน spell()`);
      if(c.atk!==undefined||c.hp!==undefined) W(id,`spell ไม่ควรมี atk/hp`);
    }
    if(c.type==="weapon" && typeof c.dur!=="number") E(id,`weapon ต้องมี dur เป็นตัวเลข`);

    // ความสอดคล้องของ battlecry
    if(c.battlecryTarget!==undefined && typeof c.battlecry!=="function") E(id,`มี battlecryTarget แต่ไม่มีฟังก์ชัน battlecry()`);
    if(c.battlecry!==undefined && c.battlecryTarget===undefined && c.type==="minion"){ /* battlecry ไม่เล็งเป้า = ปกติ */ }
  }

  // อ้างอิงใน DECKS ต้องมีจริง
  if(decks) for(const [cls,list] of Object.entries(decks))
    list.forEach(id=>{ if(!cards[id]) E("DECK:"+cls,`อ้างถึงการ์ดที่ไม่มี: "${id}"`); });

  return {errs,warns};
}

// auto-run ในเบราว์เซอร์
if(typeof window!=="undefined" && typeof CARDS!=="undefined"){
  const {errs,warns}=validateCards(CARDS, typeof DECKS!=="undefined"?DECKS:null);
  warns.forEach(w=>console.warn("⚠️ การ์ด:",w));
  if(errs.length){ console.error(`❌ ตรวจการ์ดพบ ${errs.length} ปัญหา:`); errs.forEach(e=>console.error("  ",e)); }
  else console.log(`✅ ตรวจการ์ดผ่าน ${Object.keys(CARDS).length} ใบ`+(warns.length?` (เตือน ${warns.length})`:""));
}

if(typeof module!=="undefined") module.exports={validateCards,CARD_KEYS,ENUMS};

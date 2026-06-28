# Last Field — Art Production Brief (สิ่งที่ยังขาด)

Brief นี้ครอบคลุม **เฉพาะ asset ที่ต้องวาดจริง** (ศิลปิน หรือ AI image tool) — ไม่ใช่สิ่งที่ทำใน CSS ได้
ทุก prompt เขียนอังกฤษ (AI gen ทำงานดีกว่า) และ **ออกแบบให้ไม่มีตัวอักษรในภาพ** เพราะ:

> ⚠️ **AI วาดอักษรไทยไม่ได้** — ข้อความไทยทั้งหมด (ชื่อ/ปุ่ม/keyword) ใส่ทีหลังด้วย CSS overlay ในเกมอยู่แล้ว
> ภาพต้องเว้น "safe zone" ตรงที่โค้ดจะวางข้อความทับ

---

## 0. Style Bible (แปะหัว prompt ทุกครั้ง)

อ้างจาก [STITCH_BRIEF.md](STITCH_BRIEF.md) — "Modern Thai Stylized". ใช้เป็น **STYLE SUFFIX** ต่อท้ายทุก prompt:

```
STYLE: bold thick comic-book ink outlines, dynamic shonen-anime action energy,
cell-shaded flat shading, highly saturated high-contrast color, Thai kranok/gnok
line motifs and yantra glyphs reimagined as sleek graphic elements, inspired by
Thai street-art + vintage Thai movie posters + Gundam armour silhouettes.
Mood: dark, intense, street-level Thai supernatural mythology.
NEGATIVE: no text, no letters, no watermark, no chibi, no cute, no western fantasy,
no realistic photo, no signature.
```

## 0.1 Palette ล็อก (ตรงกับสีในโค้ดหลังแก้ A — ใส่ใน prompt เพื่อให้ art เข้าธีม)

| ฝ่าย | หลัก | Accent | ฐานมืด |
|---|---|---|---|
| 🏰 อยุธยา | crimson `#c0392b` | neon gold `#f0c040` | `#2e0a07` |
| 👻 พระโขนง | purple `#7a4fd0` | **specter cyan `#2ce8d0`** | `#100720` |
| 🐅 ซุ้มเสือ | **jungle green `#5fae3a`** | torch amber `#e0902a` | `#0c1a06` |
| 🐘 หงสาวดี | **antique gold `#d4af37`** | `#e8c451` | blood `#5a120c` |
| ศิลานิลกาฬ (แร่กลาง) | black-violet `#2a0a4a` | spirit glow `#b896ff` | — |

## 0.2 Convention
- ไฟล์ลงที่ `art/<name>.png` (โค้ดโหลด card art แบบ `art/<id>.png` อยู่แล้ว)
- ขนาดอ้างอิงของเดิม: card art **1024×1024**, hero portrait **1254×1254**, card back **1024×1536**

---

# TIER 1 — ผู้เล่นเห็นทุกเกม (ทำก่อน)

## 1. Victory / Defeat screen art ⭐ สำคัญสุด
**ตอนนี้:** [ui.js:1185-1187](js/ui.js#L1185) `showGameOver()` เป็น `🏆 ...ชนะ!` ข้อความล้วน ไม่มีภาพ
**ทำ:** 2 ภาพพื้นหลัง reusable (ไม่แยกฝ่าย เพื่อคุมจำนวน) — โค้ดเอา hero portrait เดิมมาวางทับเองได้
**สเปก:** `art/victory_bg.png` + `art/defeat_bg.png` · 1920×1080 · safe zone กลางจอเว้นไว้วางข้อความ/ปุ่ม
**โค้ดที่ต้องต่อ:** เพิ่ม `<img>`/`background` ใน `showGameOver()` + class `.win`/`.lose`

```
PROMPT (victory): Epic Thai mythological victory tableau, golden light burst from
above, falling gold petals and ember sparks, ornate kranok flame rays radiating
from a bright empty center, triumphant warm gold and crimson palette (#f0c040,
#c0392b), dark battlefield silhouette at bottom edge, vignette. Center 40% left
empty/bright for text overlay. 1920x1080 landscape. + STYLE SUFFIX

PROMPT (defeat): Somber Thai battlefield aftermath at dusk, broken spears and
drifting ash, cold desaturated palette with deep red vignette closing in from
edges, lone cracked yantra glyph dim on the ground, heavy shadow. Center 40%
darkened-but-clear for text overlay. 1920x1080 landscape. + STYLE SUFFIX
```

## 2. ศิลานิลกาฬ — แร่กลางเรื่อง ⭐
**ตอนนี้:** เป็นแกนความขัดแย้งทั้งเกม ([ui.js:913](js/ui.js#L913) พูดถึง) แต่ **ไม่มีภาพเลย**
**ทำ:** 2 เวอร์ชัน — (a) ก้อนแร่ hero shot, (b) ไอคอนเล็กใส่บนเส้นแนวรบกลางสนาม/หน้า start
**สเปก:** `art/nilakala_ore.png` 1024×1024 พื้นโปร่ง (PNG alpha) · `art/nilakala_icon.png` 256×256 โปร่ง
**โค้ดที่ต้องต่อ:** วางบน `#oppFront::after` (เส้นแนวรบที่เพิ่งทำใน B) หรือหน้า start

```
PROMPT: A jagged crystalline ore shard, black obsidian core shot through with
glowing violet spirit-energy veins (#b896ff over #2a0a4a), faint ghostly mist and
floating embers around it, levitating slightly, cracked yantra glyphs etched on
facets, dramatic rim light. Centered object on transparent background. + STYLE SUFFIX
```

---

# TIER 2 — เติมความครบของฝ่าย (ดู finished ขึ้น)

## 3. Hanthawaddy hero frame
**ตอนนี้:** มี `hero-frame-human/ghost/chaos.png` แต่ **หงสาวดีไม่มี** → ฝ่ายดูไม่ครบ
**ทำ:** `art/hero-frame-hanthawaddy.png` ให้เข้าชุดกับ 3 frame เดิม (เปิดของเดิมดู style/ขนาดก่อน)
**สเปก:** เท่า frame เดิม · พื้นโปร่ง · โทนทองคำ+เลือดหมู

```
PROMPT: Ornate circular hero portrait frame ring, Hanthawaddy Mon empire theme,
antique gold filigree (#d4af37) with deep blood-red enamel inlay (#5a120c),
peacock-feather and royal pagoda motifs, war-banner accents, thick ink outline,
hollow transparent center for portrait. Match an existing UI frame set.
Transparent background, square. + STYLE SUFFIX
```

## 4. Faction card backs ×3 (human, chaos, hanthawaddy)
**ตอนนี้:** มีแค่ `ghost_card_back.png` (1024×1536) ฝ่ายอื่นใช้ลาย CSS ([style.css opp-card-back](css/style.css#L183))
**ทำ:** 3 ใบให้เข้าชุดกับ ghost · `art/<faction>_card_back.png`
**สเปก:** 1024×1536 (2:3) · ลายสมมาตร กลางมีสัญลักษณ์ฝ่าย

```
PROMPT (human): Symmetrical Thai card back, Ayutthaya royal army crest centered,
crimson and neon-gold (#c0392b/#f0c040), kranok border frame, war-elephant + chedi
silhouette emblem, ornate but flat graphic. 2:3 portrait, no text. + STYLE SUFFIX
(chaos: jungle green #5fae3a + torch amber, tiger-claw + bandit talisman emblem)
(hanthawaddy: antique gold #d4af37 + blood, peacock + crown emblem)
```

## 5. Per-faction battlefield / territory overlay
**ทำไม:** ที่ค้างจาก B — อยากให้ "ครึ่งกระดานฝั่งเรารู้สึกเป็นแดนเรา"
**ทำ (ถูก/ยืดหยุ่นสุด):** 4 ภาพ **overlay โปร่งโทนสีฝ่าย** วางทับ `battlefield_field.png` เดิม (ไม่ต้องวาด bg ใหม่ทั้งใบ)
**สเปก:** `art/territory_<faction>.png` 1920×1080 · ส่วนใหญ่โปร่ง มีสี/ลายเข้มที่ขอบฐานฮีโร่ ค่อยจางขึ้นกลางจอ
**โค้ดที่ต้องต่อ:** JS เซ็ต class ฝ่ายที่ `#app`/board แล้ว CSS เลือก overlay (นี่คือส่วนที่ CSS-only ทำไม่ได้ใน B)

```
PROMPT: Semi-transparent battlefield ground overlay, glowing faction-colored
energy seeping from the bottom edge fading to transparent at center, faint kranok
ground-pattern, [FACTION COLOR]. Bottom-heavy, top transparent. 1920x1080. + STYLE SUFFIX
```

---

# TIER 3 — มีก็ดี (ถ้าไม่วาด ทำ CSS/SVG แทนได้)

## 6. Keyword icons ×7
คุ้มกัน(taunt) · จู่โจม(charge) · ล่องหน(stealth) · ยันต์(shield) · ดูดวิญญาณ(lifesteal) · ตีไกล(ranged) · ลอบสังหาร(assassin)
**สเปก:** SVG หรือ PNG 128×128 โปร่ง · ลายกนก/ยันต์ขาวเดี่ยว (monochrome ย้อมสีด้วย CSS ได้)
**ทางลัด:** ตอนนี้เป็น emoji/ตัวอักษร — ถ้ายังไม่จ้าง ใช้ SVG เส้นเดียวก็ยกระดับแล้ว

```
PROMPT: Set of minimalist single-line yantra-style glyph icons, white on
transparent, thick clean stroke, Thai sacred-geometry feel: [shield/charge/
stealth/...]. Flat, iconographic, no text. 128x128 each. + STYLE SUFFIX
```

## 7. Mana / baht orb
**ตอนนี้:** `.baht` เป็นกล่อง CSS ([style.css:1108](css/style.css#L1108)); Brief อยากได้ "crystal orb"
**สเปก:** `art/baht_orb.png` 128×128 โปร่ง — เม็ดคริสตัลทองเรืองแสง (เติม/ดับด้วย opacity)

---

# สรุปลำดับลงมือ
1. Victory + Defeat bg (เห็นทุกเกม, ตอนนี้โล่งสุด)
2. ศิลานิลกาฬ ore + icon (แกนเรื่องที่หายไป)
3. Hanthawaddy hero frame (อุดช่องว่างฝ่าย)
4. Card backs ×3
5. Territory overlay ×4 (+ ต่อ JS)
6. Keyword icons / mana orb (หรือทำ CSS แทน)

**หมายเหตุ:** ทุก asset ที่ "โค้ดที่ต้องต่อ" ระบุไว้ = หลังได้ art แล้วต้องแก้ JS/CSS นิดหน่อยเพื่อ wire เข้าเกม บอกได้เลยถ้าให้ทำส่วน wiring

# Last Field — Google Stitch Design Brief

## What is this game?

**Last Field** is a 1v1 digital collectible card game (CCG) played entirely in the browser (vanilla JS, no framework).
Two players take turns playing unit cards onto a battlefield to destroy the opponent's hero (30 HP).

Think: Hearthstone mechanics × Thai mythology aesthetics × dark comic-book street-art visual language.

---

## Visual Identity / Art Direction

**Style:** "Modern Thai Stylized"
Bold thick comic-book ink outlines · dynamic shonen-anime action poses · cell-shaded flat shading · highly saturated high-contrast colors · Thai kranok/gnok line motifs and yantra glyphs reimagined as sleek graphic design elements. Inspired by Thai street-art, vintage Thai movie posters (สี่กากบาท era), and Gundam-style armour silhouettes.

**Feel:** Dark, intense, street-level mythology. NOT cute/chibi. NOT Western fantasy. Thai supernatural grit.

**Typography:** Thai + Latin. Primary: Kanit Bold 700/900. Clean, punchy, no serifs.

---

## Color System — Per Faction

| Faction | Primary | Accent | Background | Emoji |
|---|---|---|---|---|
| Human (กองทัพอยุธยา) | `#c0392b` Crimson | `#f1c40f` Neon Gold | Red-brick battlefield at dusk | ⚔️ |
| Ghost (อาณาเขตพระโขนง) | `#4a0080` Deep Purple | `#00ffcc` Specter Cyan | Canal at night, spirit mist | 👻 |
| Chaos (ซุ้มเสือโจร) | `#d4860c` Burnt Amber | `#2d5a1b` Forest Green | Dense jungle, flickering oil lamp | 🐅 |
| Hanthawaddy (จักรวรรดิหงสาวดี) | `#8b0000` Dark Red | `#d4af37` Antique Gold | War camp, torchlit fortress | 🐘 |
| Neutral | `#2c2c2c` Dark Slate | `#888` Grey | Bangkok night street, neon signs | 🪙 |

---

## Screen Architecture

### 1. Start Screen
Full-bleed illustration (art/game-start-screen.png) + centered logo (art/logo.png).
Buttons: "เลือกฝ่าย" (Select Faction) · "สร้างทัพ" (Deck Builder) · "วิธีเล่น" (How to Play)

**Mood:** Epic title card, like a Thai blockbuster movie poster.

---

### 2. Faction Select Screen

A row of 4 large faction cards the player clicks to choose their hero.

**Each faction card contains:**
- Large hero portrait (1:1 art image, dramatic lighting)
- Hero name (Thai, Kanit Bold)
- Faction name with emoji
- Difficulty stars (★ to ★★★)
- Faction tags/keywords (e.g. "พิชิต · กดขวัญ · ล้อมกำแพง")
- Mini grid of 6 sample unit art thumbnails

**Layout:** Horizontal row of 4 cards, each ~200px wide. On hover: lifts 8px + glow border.

**Card backgrounds per faction:**
- Human: `linear-gradient(160deg, #3a0000, #1a0000)` border `#f1c40f`
- Ghost: `linear-gradient(160deg, #1a003a, #0a000a)` border `#4a0080`
- Chaos: `linear-gradient(160deg, #3a1a00, #1a0a00)` border `#d4860c`
- Hanthawaddy: `linear-gradient(160deg, #5a0000, #1a0000)` border `#d4af37`

---

### 3. Main Battlefield (In-Game)

```
┌─────────────────────────────────────────┐
│ [HAND — opponent cards face-down]       │  ← handTop
│ [OPP HERO]            [OPP MANA] [DECK] │  ← topRow
│ ── ── ── ── ── ── ── ── (back row)  ──  │  ← oppBack  (4 slots)
│ ── ── ── ── ── ── ── ── (front row) ──  │  ← oppFront (4 slots)
│ ─────── END TURN ──── CONCEDE ──────── │  ← midbar
│ ── ── ── ── ── ── ── ── (front row) ──  │  ← myFront  (4 slots)
│ ── ── ── ── ── ── ── ── (back row)  ──  │  ← myBack   (4 slots)
│ [MY HERO]             [MY MANA]  [DECK] │  ← botRow
│ [HAND — player cards face-up, fanned]   │  ← handBot
└─────────────────────────────────────────┘
```

**Background:** `art/battlefield_field.png` full-bleed.

#### Battlefield Lines (rows)
- 4 slots per row × 4 rows = 16 total minion slots
- Empty slots: ghost outline `zone` with faction-tinted glow when a card is ready to be placed
- Active (placing) slots: pulsing gold outline
- Blockaded slots (Hanthawaddy mechanic): red-tinted row with 🚫 label

#### Mana Bar
- 10 gems in a row (or crystal orbs)
- Filled = glowing faction color, empty = dark grey
- Thai label: "บาท" (currency theme, not "mana")

---

### 4. Unit Card (Hand & Board)

**Card dimensions:** ~80px × 120px (hand), ~72px × 72px (on board minion)

**Card anatomy (hand version):**
```
┌──────────────────┐
│ [COST]           │  ← top-left gem/crystal
│                  │
│   [ART IMAGE]    │  ← center, faction-tinted frame
│                  │
│ [CARD NAME]      │  ← overlay bar at bottom of art, faction gradient
│──────────────────│
│ [DESCRIPTION]    │  ← keyword-first: "คุ้มกัน · จู่โจม..."
│──────────────────│
│ [ATK] [TAG] [HP] │  ← bottom row: attack (sword icon) · tribe · health (heart icon)
└──────────────────┘
```

**Card rarities → frame/border treatment:**
- Common: thin faction-color border
- Rare: double border + subtle shimmer
- Epic: glowing border, inner glow pulse
- Legendary: gold foil border + corner ornament, distinct art frame

**Card states:**
- `playable`: bright glow border, slight scale-up, cursor pointer
- `unaffordable`: desaturated, 60% opacity
- `selectedcard`: lifted 4px, shadow pulse

**Keyword badges** (inside description, bold prefix):
- คุ้มกัน (Taunt) · จู่โจม (Charge) · ล่องหน (Stealth) · ยันต์ (Divine Shield) · ดูดวิญญาณ (Lifesteal) · ตีไกล (Ranged) · ลอบสังหาร (Assassin)

---

### 5. On-Board Minion (Unit Token)

**Minion tile:** ~72px × 72px card-like chip on the battlefield

```
┌───────────────┐
│ [ART IMAGE]   │
│ [NAME]        │  ← small overlay
├───────────────┤
│ [ATK] ║ [HP] │  ← bottom bar, attack left / health right
└───────────────┘
```

**States:**
- `can-attack`: bright pulsing border (green or gold), cursor crosshair
- `selected (SEL)`: highlighted border, glow
- `taunt`: blue shield badge on corner
- `stealth`: darkened/foggy overlay
- `shield` (Divine Shield): golden sparkle rim
- `sleeping` (exhausted): greyed out, sleeping icon overlay
- `legendary`: gold shimmer border
- **Enemy minion:** slightly red-tinted overlay at idle

**Faction border colors:**
- Human: `#c0392b`
- Ghost: `#4a0080`
- Chaos: `#d4860c`
- Hanthawaddy: `#8b0000`
- Neutral: `#444`

---

### 6. Hero Panel

**Layout:** Large portrait left, stats right

```
┌──────────────────────────────────┐
│ [HERO ART portrait, square]      │
│ [Name]     ❤️ HP/MaxHP           │
│            ⚔️ Weapon (if any)    │
│ [HERO POWER BUTTON]              │
│ [MANA GEMS row ● ● ● ○ ○...]     │
│ [DECK COUNT remaining]           │
└──────────────────────────────────┘
```

**Hero Power button:**
- Circle button, 48px diameter
- Idle: faction-colored glow
- Used (greyed): 50% opacity, no glow
- Hover: scale 1.05 + tooltip showing hero power description

**Hero HP bar:** glowing health orb or segmented bar. Turns red when < 10 HP.

---

### 7. Deck Builder Screen

**Layout:** Two-panel split

**Left panel:** Card collection browser
- Faction tabs at top: `⚔️ อยุธยา` | `👻 พระโขนง` | `🐅 ซุ้มเสือ` | `🐘 หงสาวดี` | `🪙 กลาง`
- Grid of cards (5-6 per row)
- Each card: art thumbnail + name + cost badge + owned count
- Filter/search bar
- Pagination

**Right panel:** Current deck
- Deck name input
- List of selected cards with `x1` / `x2` count and art strip
- Mana curve bar chart (0–7+ buckets)
- "บันทึก" (Save) / "โหลด" (Load) buttons
- Card count: `22/30` style counter

---

### 8. Card Preview (Hover/Tap)

Large overlay card (~200px wide) that appears on hover showing the full card at readable size.
Same anatomy as hand card but larger.
Appears to the side of the cursor, never off-screen.

---

### 9. Announcement / Announce Banner

Full-width banner that slides down from top center when a hero power or powerful card is played:
```
[FACTION ICON]  [ABILITY NAME — large Kanit Bold]  [DESCRIPTION — smaller]
```
Duration: 1.2s auto-dismiss. Faction-tinted gradient background.

---

### 10. Game Over Screen

Two states:

**Victory:** Gold confetti / light burst. "ชนะ!" large. Faction hero art (large). "เล่นอีกครั้ง" button.
**Defeat:** Darkened overlay, red vignette. "พ่ายแพ้" large. Enemy hero art. "ลองใหม่" button.

---

## Special Mechanic Visual Cues (Hanthawaddy Faction)

| Mechanic | Visual |
|---|---|
| **Barricade** (ไม้กั้นค่าย) placed on enemy slot | 🚧 icon in slot, golden border on that slot, enemy sees the slot occupied |
| **Lane Blockaded** | Whole row gets red vignette + "🚫 ปิดล้อม" label on row label |
| **Prisoner card in hand** | ⛓️ badge top-left of card, stats shown as 1/1 regardless of original |
| **Reach** (หอกยาว) unit | Can highlight back-row enemies when selected |
| **Subjugate** kill | Enemy unit's death spawns a prisoner card with capture animation |

---

## Key UI Components Summary (for Stitch component list)

1. `CardHandItem` — card in player's hand
2. `MinionTile` — unit on battlefield
3. `HeroPanel` — hero portrait + stats + hero power
4. `BattlefieldRow` — 4-slot minion row (front/back)
5. `ManaGems` — 10-gem mana display
6. `FactionPickCard` — large faction selector card
7. `DeckBuilderPanel` (left + right split)
8. `CardPreviewOverlay` — enlarged card on hover
9. `AnnounceBanner` — hero power / play announcement
10. `GameOverModal` — win/lose screen
11. `BarricadeSlot` — special occupied enemy slot (🚧)
12. `BlockadedRowOverlay` — row-level blockade indicator

---

## Fonts

- **Kanit** (Google Fonts) — weight 700, 900 — all Thai and title text
- **System sans-serif** — small labels, numbers

## Assets Available

- `art/<cardId>.png` — 1024×1024 card art for every unit/spell
- `art/hero_human.png`, `art/hero_ghost.png`, `art/hero_chaos.png` — hero portraits
- `art/battlefield_field.png` — main battlefield background
- `art/game-start-screen.png` — start screen illustration
- `art/logo.png` — game logo
- `art/baht-coin.svg` — mana currency icon

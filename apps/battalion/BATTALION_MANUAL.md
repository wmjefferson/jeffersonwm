# Battalion — Complete Manual of Gameplay, Mathematics & Glossary

> **Unified Reference Document:** Combines the **Gameplay Manual**, the **Game Engine & Emotion Math Specifications** (both live runtime formulas and original design specs), and the **Canonical Glossary & A–Z Legend**.

---

## Table of Contents

- [Part I: Manual of Gameplay](#part-i-manual-of-gameplay)
  - [1. Overview & Getting Started](#1-overview--getting-started)
  - [2. Reading the Command HUD](#2-reading-the-command-hud)
  - [3. The Core Daily Loop](#3-the-core-daily-loop)
  - [4. Safety Nets: Undo, Burnout & Resetting](#4-safety-nets-undo-burnout--resetting)
  - [5. Authoring & Curating Content (Data Editor & Settings)](#5-authoring--curating-content-data-editor--settings)
  - [6. Public Dashboard & Live Presence](#6-public-dashboard--live-presence)
  - [7. Playing on Android (App & Home-Screen Widgets)](#7-playing-on-android-app--home-screen-widgets)
- [Part II: Mathematics & Game Engine Reference](#part-ii-mathematics--game-engine-reference)
  - [8. Progression Curves (Level, XP & Health Level)](#8-progression-curves-level-xp--health-level)
  - [9. Player Stats & Dynamic HP Weighting](#9-player-stats--dynamic-hp-weighting)
  - [10. Action Impact, XP & Gold Formulas](#10-action-impact-xp--gold-formulas)
  - [11. Quest Difficulty & Habit Math](#11-quest-difficulty--habit-math)
  - [12. Mood Modifiers & Emotion Engine Math](#12-mood-modifiers--emotion-engine-math)
  - [13. Live Implementation vs. Design Spec Notes](#13-live-implementation-vs-design-spec-notes)
- [Part III: Canonical Glossary & A–Z Legend](#part-iii-canonical-glossary--a-z-legend)
  - [14. Rank Ladder (20 Tiers)](#14-rank-ladder-20-tiers)
  - [15. The 8 Player Stats & 6 Quest/Habit Categories](#15-the-8-player-stats--6-questhabit-categories)
  - [16. All 10 Moods & 11 Action Categories](#16-all-10-moods--11-action-categories)
  - [17. Key System & Authoring Terms](#17-key-system--authoring-terms)
  - [18. A–Z Quick Legend](#18-a-z-quick-legend)

---

# Part I: Manual of Gameplay

## 1. Overview & Getting Started

**Battalion** is an endless daily-life RPG that turns everyday actions, emotional check-ins, structured quests, and recurring habits into measurable character progression. Unlike games with a fixed ending, Battalion is built for continuous real-world tracking: positive routines raise your stats, XP, Gold, and Health Level, while neglected quests, stressful behaviors, or broken habits create meaningful—but recoverable—setbacks.

### Signing In & Accounts
- **Central Auth:** Sign in from the dashboard or the Android companion app using your JeffersonWM / Central Auth account (`wm`, personal player accounts, or guest/public viewing).
- **Roles:**
  - **`owner`**: Full administrative control, Master/Draft catalog curation, and cross-account editing in Data Editor.
  - **`admin`**: Personal interactive dashboard, Admin Activity Log visibility (including Clear/Delete audit entries), and Draft autocomplete access.
  - **`user`**: Personal interactive dashboard, custom Personal actions, and Draft autocomplete access.
  - **`master_template`**: Reference template profile holding canonical starter Quests, Habits, Emotions, and Master Actions.

---

## 2. Reading the Command HUD

At the top of the Admin Dashboard (`#admin`), a compact **two-row HUD banner** keeps your character status visible at all times:

- **Top Row:**
  - **Current Mood Face:** Large mood emoji spanning both banner rows on the left (e.g., `🙂`), reflecting your synced mood.
  - **Account Link:** Your account name on the left (linking directly to your Auth / JeffersonWM account page).
  - **Navigation Links (Right):** **Data Editor**, **Settings**, and **Sign Out**.
- **Bottom Row:**
  - **Rank Title & Level:** Your current military/RPG rank and level (e.g., `Veteran Lv 10`), aligned cleanly under your account name.
  - **3 Progress Bars:**
    1. **HP (`hp / max_hp`)** — Your live wellbeing meter.
    2. **HLTH (`Health Lv X`)** — Vitality progression bar that increases `max_hp` when leveled up.
    3. **XP (`xp / xp_to_next`)** — Overall character experience toward your next Rank/Level.
  - **Gold (`🪙`):** Your current Gold balance on the far right.

---

## 3. The Core Daily Loop

A typical day in Battalion moves naturally through four panels on the dashboard:

### Step 1: Check In — *"How am I Feeling?"*
1. Expand the **How am I Feeling?** accordion whenever your state shifts.
2. Pick one of the **10 top-level Mood faces** (`Terrible` through `Fantastic`) **or** drill into the **18 granular emotion categories** to log a specific emotion.
3. **Why it matters:** Your active **Mood Modifier** scales XP gained across activities from **`0.60×`** (`-40%` at `Terrible`) up to **`1.40×`** (`+40%` at `Fantastic`), while granular emotion logs award XP/Gold, update stats, sync your active mood, and update your **Rolling Emotional Baseline**.

### Step 2: Log Everyday Life — *"What am I Doing?"*
Every time you complete a real-world behavior—big or small—log it as an **Action**:
- **Browse by Category or Favorites:** Filter horizontally across the **11 Action Categories**, **All**, or **Favorites (`⭐`)**.
  - **Card Color Signals (Impact Tint):** Cards are tinted **Blue** (net positive), **Red** (net negative), **Gray** (neutral), or **Green** (your Personal actions).
  - **Pin Favorites:** Long-press/toggle any action to add or remove it from **Favorites (`⭐`)** for quick access on both web and Android widgets.
- **Write-In & Live Autocomplete:**
  - Start typing in the *"What am I doing?"* box above the mood faces.
  - After typing **3+ characters**, a live autocomplete dropdown displays matching **Master**, **Personal**, and (for Owner/Admin/User) **Draft** action candidates.
  - Press the **`Down` arrow** to highlight a suggestion and **`Enter`** to commit it—or press **`Enter`** on any custom text to log a custom write-in action immediately.

### Step 3: Tackle Structured Goals — *Daily Quests*
Quests are intentional tasks with explicit recurrence (`daily`, `weekly`, `monthly`, `one-time`), a category (`Discipline`, `Vitality`, `Social`, `Intellect`, `Creativity`, `Finance`), and a difficulty (`Easy`, `Medium`, `Hard`, `Epic`):
- **Complete (`✅`):** Grants scaled XP, Gold, category stat boost, and **+5 HP** (up to `max_hp`).
- **Skip (`⏭️`):** Costs **25%** of the task's `hp_penalty` (`Math.round((hp_penalty / 2) * 0.5)`) without marking a failure.
- **Fail (`❌`):** Costs **50%** of the task's `hp_penalty` (`Math.round(hp_penalty * 0.5)`). If HP drops to `0`, **Burnout** triggers.

### Step 4: Reinforce Routines — *Habits*
Habits track ongoing positive and negative behavioral patterns:
- **Positive Habit (`+`):** Earns XP, heals **+3 HP** (capped at `max_hp`), raises the mapped stat, and increments your **`current_streak`** (updating **`best_streak`** when surpassed). `Vitality` habits also grant **Health XP**.
- **Negative Habit (`-`):** Deals **`-3 HP`**, subtracts **`1`** from the mapped stat, and resets **`current_streak` to `0`**.

---

## 4. Safety Nets: Undo, Burnout & Resetting

- **Action Undo (`⟲ Undo`):** Tapped the wrong action? Click **Undo** on an action entry in the Activity Log to reverse its XP, Gold, and stat changes cleanly.
- **Burnout (`🔥`):** If failing a Quest drops your HP to **0**, Battalion enters Burnout (`is_burnout = 1`) and posts a reminder to recover (`🔥 BURNOUT! HP has reached 0. Take care of yourself!`). Completing positive actions, quests, and habits restores HP and pulls you back up.
- **Daily Reset & Selective Clear (`Analytics`):**
  - Daily tasks reset via `reset-daily`.
  - Under **Settings → Analytics**, you can clear entries across selected timeframes (`1 hour`, `6 hours`, `1 day`, `2 days`, `3 days`, `7 days`, `All Time`) and selected types (`actions`, `emotions`, `quests`, `habits`, `mood`), with an optional **Revert Stats** toggle to roll back stat changes caused by the cleared history.

---

## 5. Authoring & Curating Content (Data Editor & Settings)

### Data Editor (`#editor`)
The dedicated **Data Editor** manages all building blocks across tabs: **Actions**, **Tasks**, **Habits**, **Emotions**, **Starter Quests**, and **Starter Habits**.
- **Context Switcher:** Select which account or template context (`Master` vs. `Draft` vs. specific player) to inspect and edit right below the **Data Editor** heading.
- **Inline Editing:** Click any item name in the list to open its edit drawer/panel and tweak labels, categories, stat deltas, or move an item between **Master** and **Draft** lists.
- **Add New with 7 Quick Presets:** Instead of manually typing all 8 stat deltas when creating a new item, pick one of **7 Quick Presets** (`Terrible` through `Great`) to prefill balanced numbers, or adjust every number manually.

### Master vs. Draft vs. Personal Lists
- **Master List (`338` curated actions):** Global official catalog visible in everyone's action browser.
- **Draft List (`959` candidate actions):** Staging pool kept out of the main Master browser. The `owner` manages the full Draft list in Data Editor; `admin` and `user` accounts still see Draft options as autocomplete suggestions when typing in *"What am I doing?"*.
- **Personal Actions (`Green` tint):** User-specific custom actions scoped to an individual account.

### Settings Tabs
1. **General:** Account preferences, notification interval/schedule, and visibility settings (`is_public`).
2. **Analytics:** Visual stat history and the selective **Clear / Revert Stats** bar.
3. **Android Widget:** Configure the columns and buttons shown on your phone's **Action Panel Widget**.
4. **Template Management:** Export/Import **JSON / CSV** backups and manage Master template synchronization.

---

## 6. Public Dashboard & Live Presence

The **Public Dashboard (`#dashboard`)** provides a clean, real-time spectator view (or shared profile view via `?user=<slug>`) powered by Server-Sent Events (`/api/events/stream`) with a 5-minute polling fallback:
- **Animated Lion Banner:** A pixel/sprite lion walks forward along a scrolling forest trail (`140 px` burst per real-time action, emotion, or quest event, or `120 px` preview on click).
- **Filtered Activity Feed:** Public feeds automatically omit administrative maintenance events (`undo`, `cleared`, `deleted`, `full reset`, `🗑️`, `⟲`) while the Admin Activity Log retains full audit visibility.

---

## 7. Playing on Android (App & Home-Screen Widgets)

The Android companion app (`battvert03` app backdrop, `batthorz01` widget backdrop) stays synced with your web account via Central Auth (with logout/re-login support) and adds **3 resizable home-screen widgets**:

1. **Status Widget (`3×1` to `5×2`):**
   - At height `1` (`3×1`, `4×1`, `5×1`), shows a single stat (`HP`, `XP`, or `HLTH`) with large text and cycles stats on tap.
   - Expanding to height `2` (`3×2`, `4×2`, `5×2`) displays all three bars simultaneously.
2. **Shortcut Widget (`1×1` and larger):**
   - Assignable to any Action, Emotion, or Favorite (`⭐`), with customizable button color.
   - At height `1`, shows crisp wrapped text sized to fit; expanding to height `2` adds the item's emoji.
   - Long-pressing/reconfiguring opens the **Change Widget Shortcut** screen directly without removing the widget.
3. **Action Panel Widget (`2–4` columns):**
   - Multi-button grid customizable from **Settings → Android Widget** on the web so you can curate a whole panel at once.

---
---

# Part II: Mathematics & Game Engine Reference

## 8. Progression Curves (Level, XP & Health Level)

### Character Level & Rank Progression (`gameEngine.js`)
- **Level-Up Threshold:**
  $$\text{xp\_to\_next} = \lfloor 500 \times \text{level}^{1.8} \rfloor$$
- **Sample Milestones:**
  - Level 1 → 2: `500 XP`
  - Level 2 → 3: `1,741 XP`
  - Level 5 → 6: `9,059 XP`
  - Level 10 → 11: `31,547 XP`
- Excess XP carries forward when multiple levels are gained in a single event; each level up updates `player.title` from the **20-tier `TITLE_TIERS` table** (advancing every 2 levels).

### Health Level & Max HP Scaling (`gameEngine.js`)
- **Health XP Threshold:**
  $$\text{health\_xp\_to\_next} = \lfloor 100 \times \text{health\_level}^{1.5} \rfloor$$
- **Level-Up Reward:** Each Health Level increase permanently grants:
  $$\text{max\_hp} \leftarrow \text{max\_hp} + 10, \quad \text{hp} \leftarrow \text{max\_hp}\ (\text{full heal})$$
- **Sources of Health XP:**
  - Actions in categories `basic_needs`, `food_cooking`, or `health_fitness`, **or** any Action with `healthDelta > 0`, `energyDelta > 0`, or `hygieneDelta > 0`.
  - Quests with `category === 'vitality'`.
  - Positive Habits with `category === 'vitality'`.

---

## 9. Player Stats & Dynamic HP Weighting

### The 8 Core Stats (`schema.js`)
- **Clamped (`0`–`100`):** `stat_health` (default `50`), `stat_energy` (default `50`), `stat_hygiene` (default `50`), `stat_fun` (default `20`), `stat_discipline` (default `20`), `stat_social` (default `20`), `stat_stress` (default `30`, **inverted**).
- **Unclamped (`-∞` to `∞`):** `stat_money` (default `100`).

### Weighted HP Score Model
Overall wellbeing HP weights 7 core stats as follows:

| Stat | HP Weight | Notes |
| :--- | :---: | :--- |
| `Health` | **25%** | Largest contributor to HP |
| `Energy` | **20%** | Second-largest contributor |
| `Hygiene` | **15%** | Daily upkeep |
| `Fun` | **15%** | Leisure & emotional recharge |
| `Discipline` | **10%** | Consistency & follow-through |
| `Social` | **10%** | Connection |
| `Stress` *(inverted)* | **5%** | Evaluated as `(100 - Stress)` — higher Stress drags HP down |
| `Money` | **0%** | Tracked independently of HP |

---

## 10. Action Impact, XP & Gold Formulas

### 1. Emotion-Scaled Stat Deltas (`actions.js` & `emotionEngine.js`)
For each stat `delta` defined on an Action:
1. Obtain emotion `multiplier` (from `calculateActionImpact`, clamped to the action's `emotion_multiplier_band` around `0.85–1.20` plus rolling baseline & tag shifts).
2. Scale with minimum preservation for non-zero intent:
   - If `delta === 0` → `0`
   - Otherwise `scaled = Math.round(delta * multiplier)`, ensuring if `scaled === 0` and `multiplier > 0` it preserves sign (`delta > 0 ? 1 : -1`).
3. Apply any flat bonus from active emotion overrides, then clamp all 7 non-money stats to `[0, 100]` (`stat_money` stays unclamped).

### 2. Action HP Change (`actions.js`)
Using the applied deltas `(dH, dE, dHy, dF, dD, dSo, dSt)`:
$$\text{computedHP} = \text{round}\big(dH \cdot 0.25 + dE \cdot 0.20 + dHy \cdot 0.15 + dF \cdot 0.15 + dD \cdot 0.10 + dSo \cdot 0.10 - dSt \cdot 0.05\big)$$
- Let `baseScore = dH + dE + dHy + dF + dD + dSo - dSt`.
- If `baseScore > 0`, HP change has a **`+2 HP` minimum floor** (`Math.max(2, computedHP)`), capped at `max_hp`.

### 3. Action XP & Gold (`actions.js`)
$$\text{rawXP} = \max\big(5,\ \text{baseScore} \times 2 + \lfloor \text{time\_minutes} / 2 \rfloor\big)$$
- Scaled by `calculateXP(rawXP, player.mood_modifier, 0)` (floor `1` if positive).
- **Gold Earned:**
  $$\text{goldEarned} = \text{round}(\text{xpEarned} \times 0.4)$$

### 4. Action Undo (`actions.js`)
Reversing a logged action subtracts the exact logged stat deltas (re-clamping bounded stats to `0–100`), subtracts `xp_earned` (with floor `0`), subtracts `gold_earned` (with floor `0`), reverses `hp_change` within `[0, max_hp]`, and decrements `times_performed`.

---

## 11. Quest Difficulty & Habit Math

### Base XP Formula (`gameEngine.js`)
$$\text{calculateXP}(\text{baseXP}, \text{moodModifier}, \text{streakBonus}) = \max\Big(1,\ \text{round}\big(\text{baseXP} \times \text{moodModifier} \times (1 + \text{streakBonus})\big)\Big)$$

### Quest Difficulty Multipliers (`gameEngine.js`)
| Difficulty | XP Mult | Gold Mult | Stat Mult | Base HP Penalty | Fail Penalty Applied (`50%`) | Skip Penalty Applied (`25%`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `easy` | `1×` | `1×` | `1×` | `-2` | `-1 HP` | `-1 HP` *(rounded)* |
| `medium` | `2.5×` | `2×` | `2×` | `-5` | `-3 HP` | `-1 HP` |
| `hard` | `5×` | `5×` | `3×` | `-10` | `-5 HP` | `-3 HP` |
| `epic` | `10×` | `10×` | `5×` | `-20` | `-10 HP` | `-5 HP` |

### Habits (`habits.js`)
- **Positive:** `xp = calculateXP(habit.xp_reward, player.mood_modifier, streakBonus)`, `gold = habit.gold_reward`, `hp = min(hp + 3, max_hp)`, `current_streak += 1`, `best_streak = max(best_streak, current_streak)`, mapped stat `+= habit.stat_reward`.
- **Negative:** `hp = max(hp - 3, 0)`, mapped stat `-= 1`, `current_streak = 0`.
- **Category → Stat Mapping:** `discipline → stat_discipline`, `vitality → stat_health` (+ Health XP), `social → stat_social`, `intellect → stat_discipline`, `creativity → stat_fun`, `finance → stat_money`.

---

## 12. Mood Modifiers & Emotion Engine Math

### Mood XP Modifier (`mood.js`)
- `terrible`: `0.60` · `miserable`: `0.70` · `bad`: `0.80` · `unpleasant`: `0.90` · `okay`: `1.00`
- `fine`: `1.05` · `good`: `1.10` · `great`: `1.20` · `excellent`: `1.30` · `fantastic`: `1.40`

### Emotion Check-In Rewards (`emotions.js`)
- Counts positive stat deltas (`posDeltas`) from the logged emotion:
  $$\text{xpEarned} = \max(5,\ \text{posDeltas} \times 5), \qquad \text{goldEarned} = \lfloor \text{xpEarned} \times 0.4 \rfloor$$
- Syncs `current_mood` and `mood_modifier` (`syncPlayerMood`) from the emotion's `tier` (`1–5`) and valence.

### Emotion Engine Calculations (`emotionEngine.js` & `other/emotion-action-formula-spec.md`)
1. **Rolling Emotional Baseline (`emotionEngine.js`):**
   - Inspects the last **5 emotion logs**.
   - Adjusts by `±0.02` per emotion tier based on emotional valence, clamped to **`[0.80, 1.20]`**.
2. **Tag Affinity (`emotionEngine.js`):**
   - Compares `action.emotion_tags` against the active emotion's `favored_tags` and `avoided_tags`.
   - Live runtime shift uses **`tier × 0.03`** per matched tag (plus matching `emotion_overrides` and flat modifiers).
3. **Original Formula Spec (`other/emotion-action-formula-spec.md`) Pseudocode:**
   ```text
   mult = 1.0
   mult += favored_matches * band.tag_step - avoided_matches * band.tag_step
   mult += aligned_motives * band.motive_step - misaligned_motives * band.motive_step
   if emotion.tier >= 4 and favored_matches > avoided_matches: mult += tier_pressure[tier]
   if emotion.tier >= 4 and avoided_matches > favored_matches: mult -= tier_pressure[tier]
   mult = clamp(mult, band.min, band.max)
   final_delta = round(base_action_delta * mult) + emotion.flat_modifier_for_same_metric
   ```
   Where spec `tier_pressure` = Tier 1: `0.0`, Tier 2: `0.03`, Tier 3: `0.06`, Tier 4: `0.10`, Tier 5: `0.15`.

---

## 13. Live Implementation vs. Design Spec Notes

When updating site copy or balancing sheets, note these three differences between older design specs (`other/battalion_game_mechanics.md` & `other/emotion-action-formula-spec.md`) and the active live codebase:

1. **Rank Ladder:** Earlier mechanics docs listed **7 four-level tiers** (`Recruit` → `Legend`). Live code in `backend/utils/gameEngine.js` runs **20 two-level tiers** (`Recruit` at Lv 1–2 up to `Sovereign` at Lv 39+).
2. **Sensitivity Band Bounds:** The formula spec drafted `low: 0.95–1.10`, `medium: 0.85–1.20`, `high: 0.70–1.35` with `tag_step` `0.03 / 0.06 / 0.10`, whereas `battalion_game_mechanics.md` lists `0.90–1.10`, `0.85–1.20`, `0.80–1.30`, and `emotionEngine.js` uses `0.85–1.20` default clamping with `tier * 0.03` tag steps.
3. **Quest Failure HP Penalty:** Live `backend/routes/tasks.js` tones down task `hp_penalty` by **50%** on fail (`Math.round(hp_penalty * 0.5)`) and **25%** on skip (`Math.round((hp_penalty / 2) * 0.5)`).

---
---

# Part III: Canonical Glossary & A–Z Legend

## 14. Rank Ladder (20 Tiers)

| Levels | Rank | Levels | Rank |
| :--- | :--- | :--- | :--- |
| **1 – 2** | `Recruit` | **21 – 22** | `Marshal` |
| **3 – 4** | `Cadet` | **23 – 24** | `Champion` |
| **5 – 6** | `Soldier` | **25 – 26** | `Hero` |
| **7 – 8** | `Trooper` | **27 – 28** | `Paragon` |
| **9 – 10** | `Veteran` | **29 – 30** | `Legend` |
| **11 – 12** | `Sentinel` | **31 – 32** | `Mythic` |
| **13 – 14** | `Warden` | **33 – 34** | `Titan` |
| **15 – 16** | `Captain` | **35 – 36** | `Ascendant` |
| **17 – 18** | `Major` | **37 – 38** | `Immortal` |
| **19 – 20** | `Commander` | **39+** | `Sovereign` |

---

## 15. The 8 Player Stats & 6 Quest/Habit Categories

### The 8 Player Stats
| Stat | Icon | Default | Range | HP Weight | Short Definition |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Health** | ❤️ | `50` | `0–100` | `25%` | Physical vitality, sleep, nutrition, movement, and medical care. |
| **Energy** | ⚡ | `50` | `0–100` | `20%` | Daily stamina, alertness, and physical/mental readiness. |
| **Hygiene** | 🧼 | `50` | `0–100` | `15%` | Cleanliness, grooming, and personal upkeep. |
| **Fun** | 🎮 | `20` | `0–100` | `15%` | Joy, hobbies, leisure, and creative recharge. |
| **Discipline** | 🎯 | `20` | `0–100` | `10%` | Consistency, focus, structure, and follow-through. |
| **Social** | 🤝 | `20` | `0–100` | `10%` | Relationships, connection, communication, and community. |
| **Stress** | 😰 | `30` | `0–100` | `5%` *(inv.)* | Mental/emotional strain (`100 - Stress` feeds HP; lower is better). |
| **Money** | 💵 | `100` | Unclamped | `0%` | Financial health score (separate from earned Gold). |

### The 6 Quest & Habit Categories (`STAT_META`)
`Discipline 🎯` (`stat_discipline`) · `Vitality ❤️` (`stat_health` + Health XP) · `Social 🤝` (`stat_social`) · `Intellect 🧠` (`stat_discipline`) · `Creativity 🎨` (`stat_fun`) · `Finance 💰` (`stat_money`)

---

## 16. All 10 Moods & 11 Action Categories

### The 10 Moods
| Mood | Emoji | Multiplier | Short Tooltip |
| :--- | :---: | :---: | :--- |
| **Terrible** | 😫 | `0.60×` | *"Total rock bottom."* |
| **Miserable** | 😢 | `0.70×` | *"Highly uncomfortable and suffering."* |
| **Bad** | 🙁 | `0.80×` | *"Plainly negative and down."* |
| **Unpleasant** | 😒 | `0.90×` | *"Slightly off and unhappy."* |
| **Okay** | 😐 | `1.00×` | *"The flat, neutral middle."* |
| **Fine** | 🙂 | `1.05×` | *"A little bit good."* |
| **Good** | 😊 | `1.10×` | *"Pleasing and positive overall."* |
| **Great** | 😁 | `1.20×` | *"High energy and smiling."* |
| **Excellent** | 🤩 | `1.30×` | *"Wonderfully happy and bright."* |
| **Fantastic** | 🥳 | `1.40×` | *"Absolute peak top form."* |

### The 11 Action Categories
`basic_needs` (Basic Needs & Sleep) · `food_cooking` (Food & Cooking) · `home_care` (Home Care & Cleaning) · `work_study` (Work & Study) · `money_admin` (Money & Life Admin) · `health_fitness` (Health & Fitness) · `social_relationships` (Social & Relationships) · `leisure_growth` (Leisure & Personal Growth) · `errands_mobility` (Errands & Mobility) · `caregiving_parenting` (Caregiving & Parenting) · `maintenance_repair` (Maintenance & Repair)

---

## 17. Key System & Authoring Terms

- **20 Emotion Tags:** `routine`, `restorative`, `social`, `creative`, `administrative`, `risky`, `conflict`, `identity`, `escape`, `care`, `achievement`, `comfort`, `discipline_building`, `health_support`, `hygiene`, `financial`, `learning`, `mobility`, `domestic`, `stimulation`.
- **Emotion Overrides:** Conditional rules (including `high_intensity_risky_actions` and `social_restoration_actions`) plus flat modifiers applied during emotional states.
- **Master / Draft / Personal Lists:** `Master` (`338` curated global actions), `Draft` (`959` candidate actions for owner management & live write-in autocomplete), `Personal` (green-tinted user-authored actions).
- **7 Quick Presets:** Fast-fill quality tiers (`Terrible` through `Great`) inside Data Editor's Add New modal.
- **Template Management & Analytics:** Settings tabs for JSON/CSV import/export, history breakdowns, and selective Clear / **Revert Stats**.

---

## 18. A–Z Quick Legend

| Term | Area | 1-Line Summary |
| :--- | :--- | :--- |
| **Achievements** | Progression | Auto-unlocked milestones for activity, streak, and level targets (9 checks). |
| **Action** | Activity | Logged everyday behavior from Master, Draft, Personal, or custom write-in input. |
| **Action Panel Widget** | Android | 2–4 column home-screen widget customized remotely from Settings → Android Widget. |
| **Activity Log** | UI / History | Chronological feed of actions, quests, habits, emotions, level-ups, and system events. |
| **Burnout** | Status | Exhaustion state (`is_burnout = 1`) triggered when failing a Quest drops HP to `0`. |
| **Data Editor** | Authoring | Dedicated tab/page to search, preset-fill, edit, and switch Master/Draft/Starter items. |
| **Difficulty (`Easy`–`Epic`)** | Quests | 4-tier multiplier scaling XP (`1×`–`10×`), Gold (`1×`–`10×`), Stats (`1×`–`5×`), and HP risk. |
| **Discipline** | Stat / Category | Core stat (`0–100`, 10% HP weight) and Quest/Habit category tracking focus & follow-through. |
| **Draft List** | Lists | Staging pool of non-Master actions managed by Owner and surfaced in autocomplete. |
| **Emotion Check-In** | Emotions | Feeling log across 18 categories; grants XP/Gold, shifts stats, and syncs Mood. |
| **Emotion Overrides** | Engine | Special rule families altering impacts when intense feelings meet specific action families. |
| **Emotion Tags** | Engine | 20 affinity tags (`favored_tags` / `avoided_tags`) shifting multipliers by emotion tier. |
| **Energy** | Stat | Core stat (`0–100`, 20% HP weight) tracking stamina and alertness. |
| **Favorites (`⭐`)** | UI / Quick Access | Pinned actions for fast filtering on web and one-tap Android widget selection. |
| **Fun** | Stat | Core stat (`0–100`, 15% HP weight) tracking joy, play, and creative recharge. |
| **Gold (`🪙`)** | Currency | Reward currency earned alongside XP (`~40%` of XP on actions/emotions). |
| **Habit** | Activity | Positive (`+3 HP`, streak `+1`) or negative (`-3 HP`, streak reset) behavioral trigger. |
| **Health (`stat_health`)** | Stat | Core stat (`0–100`, 25% HP weight) representing physical wellness. |
| **Health Level / HLTH** | Progression | Vitality track (`100 * level^1.5` XP); each level adds `+10 Max HP` and full heal. |
| **HP** | Vitals | Health Points meter driven by weighted stat deltas, quests, habits, and Health Level max HP. |
| **Hygiene** | Stat | Core stat (`0–100`, 15% HP weight) measuring cleanliness and personal upkeep. |
| **Impact Tint** | UI | Action card color cue: Blue (positive), Red (negative), Gray (neutral), Green (personal). |
| **Level (`Lv`)** | Progression | Character level scaled by `floor(500 * level^1.8)` XP per level. |
| **Lion Banner** | Public Dash | Animated banner where the lion walks forward whenever live events arrive. |
| **Master List** | Lists | Official curated baseline catalog (`master_template`) shared across accounts. |
| **Money (`stat_money`)** | Stat | Unclamped financial health score (separate from Gold currency). |
| **Mood / Mood Modifier** | Emotions | 10-step HUD state (`Terrible` `0.60×` to `Fantastic` `1.40×`) scaling XP rewards. |
| **Personal Actions** | Lists | Custom account-owned actions tinted green in the action grid. |
| **Quest (Daily Quest)** | Activity | Scheduled `daily`/`weekly`/`monthly`/`one-time` task with Complete (`+5 HP`), Fail, and Skip. |
| **Rank Title** | Progression | 20 two-level progression ranks from `Recruit` (Lv 1–2) to `Sovereign` (Lv 39+). |
| **Revert Stats** | Analytics | Selective log-clearing tool that rolls back stat deltas for chosen types and timeframes. |
| **Rolling Baseline** | Emotions | Clamped (`0.80–1.20`) momentum modifier averaged from the last 5 emotion logs. |
| **Sensitivity Band** | Engine | Action multiplier bounds gating how strongly emotions swing outcomes. |
| **Shortcut Widget** | Android | Resizable `1×1+` Android home-screen button bound to any Action, Emotion, or Favorite. |
| **Social** | Stat / Category | Core stat (`0–100`, 10% HP weight) and Quest/Habit category for relationships/connection. |
| **Status Widget** | Android | Android widget showing 1 rotating stat (`3×1`–`5×1`) or all 3 bars (`3×2`–`5×2`). |
| **Streak** | Habits | Consecutive positive habit completions (`current_streak` / `best_streak`). |
| **Stress** | Stat | Inverted core stat (`0–100`, 5% HP weight via `100 - Stress`); lower is healthier. |
| **Template Management** | Settings | JSON/CSV export, import, and Master template sync controls. |
| **Undo (`⟲`)** | UI / Recovery | One-click reversal of a logged action's XP, Gold, HP, and stat changes. |
| **XP** | Progression | Experience Points earned toward Rank and Level progression. |

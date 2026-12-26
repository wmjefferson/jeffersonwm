# Battalion — Game Glossary & Legend

> **Purpose:** Canonical reference for every Battalion term, stat, system, and UI label. Each entry includes a **Short Definition** (ready for tooltips, landing pages, badges, and help modals) alongside **Mechanics & Details** (verified against the codebase).

---

## Table of Contents

1. [Core Progression & Vitals](#1-core-progression--vitals)
2. [Rank Progression Ladder (20 Tiers)](#2-rank-progression-ladder-20-tiers)
3. [The 8 Core Player Stats](#3-the-8-core-player-stats)
4. [Activities: Actions, Quests & Habits](#4-activities-actions-quests--habits)
5. [Moods, Emotions & Multiplier Engine](#5-moods-emotions--multiplier-engine)
6. [Lists, Authoring & Data Management](#6-lists-authoring--data-management)
7. [Accounts, Views & Android Companion](#7-accounts-views--android-companion)
8. [A–Z Quick Legend](#8-a-z-quick-legend)

---

## 1. Core Progression & Vitals

### Level (`Lv`)
- **Short Definition:** Overall player progression rank earned by accumulating XP across all logged activities.
- **Mechanics & Details:** Players start at **Level 1 (`Recruit`)**. Each level requires more XP than the last using a polynomial curve:
  - `xp_to_next = Math.floor(500 * Math.pow(level, 1.8))`
  - Example: Level 1 → Level 2 requires **500 XP**.

### XP (Experience Points)
- **Short Definition:** Primary progression points earned for logging Actions, completing Quests, maintaining positive Habits, and checking in with Emotions.
- **Mechanics & Details:**
  - **Actions:** `rawXP = max(5, baseScore * 2 + floor(time_minutes / 2))`, scaled by Mood Modifier and Emotion Engine multipliers.
  - **Emotions:** `xpEarned = Math.max(5, posDeltas * 5)`.
  - **Quests / Habits:** Calculated from base task XP via `calculateXP(baseXP, moodModifier, streakBonus)`.

### HP (Health Points)
- **Short Definition:** Overall wellbeing meter reflecting your physical, mental, and daily balance.
- **Mechanics & Details:**
  - Default `max_hp` starts at **100** and grows by **+10** each time your **Health Level** increases.
  - **Action HP Formula:** Derived from weighted deltas across 7 of the 8 core stats (`Health 25%`, `Energy 20%`, `Hygiene 15%`, `Fun 15%`, `Discipline 10%`, `Social 10%`, and inverted `Stress 5%`). Actions with a positive `baseScore > 0` receive at least a **+2 HP** floor.
  - **Quests & Habits:** Completing a Quest heals **+5 HP** (capped at `max_hp`); positive Habits grant **+3 HP**; negative Habits subtract **3 HP**; failed Quests apply `50%` of the task's `hp_penalty`; skipped Quests apply `25%` of `hp_penalty`.

### Health Level & Health XP (`HLTH`)
- **Short Definition:** Dedicated vitality progression bar fueled by physical self-care, nutrition, sleep, hygiene, and fitness.
- **Mechanics & Details:**
  - Tracks separately from main Level/XP using the curve: `health_xp_to_next = Math.floor(100 * Math.pow(health_level, 1.5))`.
  - **Level-Up Bonus:** Every Health Level up permanently adds **+10 Max HP** and performs a **full HP heal**.
  - **Earned From:** Actions in `basic_needs`, `food_cooking`, or `health_fitness` (or any Action with positive `health`, `energy`, or `hygiene` deltas), plus `vitality` Quests and `vitality` Habits.

### Gold (`🪙`)
- **Short Definition:** Earned in-game currency awarded alongside XP for productive actions, quests, habits, and emotional check-ins.
- **Mechanics & Details:**
  - **Actions:** `Math.round(xpEarned * 0.4)`
  - **Emotion Logs:** `Math.floor(xpEarned * 0.4)`
  - **Quests:** Fixed/scaled `gold_reward` per task difficulty.
  - **Floor:** Clamped at **0** minimum (`GREATEST(gold + delta, 0)`). Distinct from the **Money** player stat.

### Burnout (`is_burnout`)
- **Short Definition:** Critical exhaustion state triggered when HP hits 0 after failing a Quest.
- **Mechanics & Details:** When a failed Quest reduces `hp` to `0`, `is_burnout` activates and logs `🔥 BURNOUT! HP has reached 0. Take care of yourself!` to the Activity Log.

### Achievements
- **Short Definition:** Milestone badges automatically unlocked when reaching progression, streak, or activity thresholds.
- **Mechanics & Details:** Evaluated automatically after Actions, Quests, Habits, and Emotion Logs (9 tracked achievement checks in `gameEngine.js`).

---

## 2. Rank Progression Ladder (20 Tiers)

Ranks advance automatically every **2 levels** from Level 1 through Level 39+.

| Levels | Rank Title | Levels | Rank Title |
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

## 3. The 8 Core Player Stats

Every Battalion character maintains 8 numerical stats that respond to daily behavior and shape HP.

| Stat | Key | Default | Range | HP Weight | Short Definition |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Health** | `stat_health` | `50` | `0–100` | **25%** | Physical vitality, nutrition, sleep, exercise, and medical self-care. |
| **Energy** | `stat_energy` | `50` | `0–100` | **20%** | Daily stamina, alertness, and physical or mental readiness. |
| **Hygiene** | `stat_hygiene` | `50` | `0–100` | **15%** | Cleanliness, grooming, and personal environment upkeep. |
| **Fun** | `stat_fun` | `20` | `0–100` | **15%** | Joy, play, hobbies, creative recharge, and leisure. |
| **Discipline** | `stat_discipline` | `20` | `0–100` | **10%** | Focus, follow-through, consistency, structure, and mental rigor. |
| **Social** | `stat_social` | `20` | `0–100` | **10%** | Connection, communication, relationships, and community presence. |
| **Stress** | `stat_stress` | `30` | `0–100` | **5% (inverted)** | Mental/emotional pressure. **Lower is better** — HP uses `(100 - Stress)`, so rising Stress reduces HP. |
| **Money** | `stat_money` | `100` | Unclamped | **0%** | Long-term financial health score (can move freely negative or positive; separate from Gold currency). |

---

## 4. Activities: Actions, Quests & Habits

### Actions (`What am I Doing?`)
- **Short Definition:** Everyday real-life behaviors logged on the fly to update stats, XP, Gold, and HP.
- **UI & Behavior:**
  - **Live Autocomplete & Write-In:** Typing 3+ characters into *"What am I doing?"* suggests live matches (using `Down` arrow + `Enter` to commit), or you can press `Enter` to log any custom freeform action.
  - **Color Coding (Impact Tint):** Cards tint **Blue** (net positive impact), **Red** (net negative impact), **Gray** (neutral), or **Green** (Personal list action).
  - **Favorites (`⭐`):** Holding/toggling an action marks it as a Favorite for instant access on the web dashboard and Android widgets.
  - **Undo (`⟲ Undo`):** Reverts a logged action's XP, Gold, and stat changes directly from the Activity Log.
  - **Motives & Time:** Actions may include `time_minutes` (granting `+floor(time_minutes / 2)` raw XP) and motive metadata (50 defined everyday motives in the RPG system taxonomy).

#### The 11 Action Categories
| Category ID | Display Label | Focus |
| :--- | :--- | :--- |
| `basic_needs` | Basic Needs & Sleep | Sleep, rest, hydration, hygiene, biological essentials |
| `food_cooking` | Food & Cooking | Meals, meal prep, nutrition, coffee/drinks, eating habits |
| `home_care` | Home Care & Cleaning | Tidying, laundry, dishes, organizing living spaces |
| `work_study` | Work & Study | Deep work, career output, studying, projects, learning |
| `money_admin` | Money & Life Admin | Budgeting, bills, paperwork, scheduling, logistics |
| `health_fitness` | Health & Fitness | Workouts, cardio, mobility, medical appointments, recovery |
| `social_relationships` | Social & Relationships | Time with friends/family, calls, socializing, conflict resolution |
| `leisure_growth` | Leisure & Personal Growth | Hobbies, reading, games, media, creative play, reflection |
| `errands_mobility` | Errands & Mobility | Commuting, shopping, groceries, driving, out-of-home errands |
| `caregiving_parenting` | Caregiving & Parenting | Pet care, family support, helping dependents |
| `maintenance_repair` | Maintenance & Repair | Home/car/gear fixes, troubleshooting, upkeep |

---

### Daily Quests (Tasks)
- **Short Definition:** Structured objectives with explicit difficulty tiers, recurrence schedules, and win/loss HP stakes.
- **Recurrence Options:** `daily` (default), `weekly`, `monthly`, `one-time`.
- **Completion States:**
  - **Complete:** Awards calculated XP, `gold_reward`, `stat_reward` (mapped by category), and **+5 HP** (capped at `max_hp`).
  - **Fail:** Subtracts **50%** of `hp_penalty` from HP (`Math.round(hp_penalty * 0.5)`). Triggers **Burnout** if HP drops to `0`.
  - **Skip:** Subtracts **25%** of `hp_penalty` (`Math.round((hp_penalty / 2) * 0.5)`).

#### Quest Difficulty Tiers
| Difficulty | XP Multiplier | Gold Multiplier | Stat Multiplier | Base HP Penalty |
| :--- | :---: | :---: | :---: | :---: |
| **Easy** | `1.0×` | `1.0×` | `1.0×` | `-2 HP` |
| **Medium** | `2.5×` | `2.0×` | `2.0×` | `-5 HP` |
| **Hard** | `5.0×` | `5.0×` | `3.0×` | `-10 HP` |
| **Epic** | `10.0×` | `10.0×` | `5.0×` | `-20 HP` |

---

### Habits & Streaks
- **Short Definition:** Recurring positive or negative behavioral triggers tracked by consecutive streak counts.
- **Mechanics & Details:**
  - **Positive Habit (+):** Awards XP via `calculateXP`, heals **+3 HP** (capped at `max_hp`), adds the habit's stat reward, and increments `current_streak` (updating `best_streak` on new highs). `vitality` habits also award **Health XP**.
  - **Negative Habit (-):** Subtracts **3 HP** (floored at `0`), subtracts **1** from the mapped stat, and resets `current_streak` to `0`.

#### Quest & Habit Categories (`STAT_META`)
| Category | Icon | Stat Fed | Notes |
| :--- | :---: | :--- | :--- |
| **Discipline** | `🎯` | `stat_discipline` | Self-control, structure, execution |
| **Vitality** | `❤️` | `stat_health` | Also awards **Health XP** toward Max HP |
| **Social** | `🤝` | `stat_social` | Connection, communication, relationships |
| **Intellect** | `🧠` | `stat_discipline` | Study, problem-solving, cognitive focus |
| **Creativity** | `🎨` | `stat_fun` | Art, building, imagination, play |
| **Finance** | `💰` | `stat_money` | Budgeting, saving, financial tasks |

---

### Activity Log
- **Short Definition:** Real-time chronological accordion feed recording every gameplay event and stat change.
- **Contents:** Actions, completed/failed/skipped Quests, Habit hits, Emotion Check-ins, Level Ups, Burnout warnings, and (on the Admin Dashboard only) Clear/Delete maintenance events.

---

## 5. Moods, Emotions & Multiplier Engine

### Mood & Mood Modifier (`mood_modifier`)
- **Short Definition:** Your 10-level top-line emotional state displayed in the HUD banner, scaling XP rewards between `0.60×` and `1.40×`.
- **The 10 Moods:**

| Mood | Emoji | XP Modifier | Tooltip / Short Description |
| :--- | :---: | :---: | :--- |
| **Terrible** | 😫 | `0.60×` (`-40%`) | *"Total rock bottom."* |
| **Miserable** | 😢 | `0.70×` (`-30%`) | *"Highly uncomfortable and suffering."* |
| **Bad** | 🙁 | `0.80×` (`-20%`) | *"Plainly negative and down."* |
| **Unpleasant** | 😒 | `0.90×` (`-10%`) | *"Slightly off and unhappy."* |
| **Okay** | 😐 | `1.00×` (`+0%`) | *"The flat, neutral middle."* |
| **Fine** | 🙂 | `1.05×` (`+5%`) | *"A little bit good."* |
| **Good** | 😊 | `1.10×` (`+10%`) | *"Pleasing and positive overall."* |
| **Great** | 😁 | `1.20×` (`+20%`) | *"High energy and smiling."* |
| **Excellent** | 🤩 | `1.30×` (`+30%`) | *"Wonderfully happy and bright."* |
| **Fantastic** | 🥳 | `1.40×` (`+40%`) | *"Absolute peak top form."* |

---

### Emotion Check-Ins (`How am I Feeling?`)
- **Short Definition:** Granular emotion picker spanning 18 emotion categories that logs feelings, awards XP/Gold, updates stats, and recalibrates your active mood and emotional baseline.
- **Mechanics & Details:** Selecting an emotion applies stat deltas, awards `Math.max(5, posDeltas * 5)` XP and `Math.floor(xpEarned * 0.4)` Gold, syncs your overall `mood` (`syncPlayerMood`), and updates your Rolling Emotional Baseline.

### Rolling Emotional Baseline
- **Short Definition:** Short-term emotional momentum derived from your last 5 emotion logs that gently amplifies or dampens Action impacts.
- **Mechanics & Details:** Averages recent emotion tier offsets (`±0.02` per tier), clamped strictly to **`0.80` – `1.20`**.

### Sensitivity Bands (`emotion_multiplier_band`)
- **Short Definition:** Controls how strongly an Action's stat impact reacts to your current emotional state.
- **Bands:**
  - **Low:** `0.90 – 1.10`
  - **Medium (Default):** `0.85 – 1.20`
  - **High:** `0.80 – 1.30`

### Emotion Tags (`emotion_tags`)
- **Short Definition:** 20 behavioral/emotional affinity tags linking specific feelings with `favored_tags` or `avoided_tags` on Actions (`±tier * 0.03` per match).
- **Full Tag Taxonomy (20):** `routine`, `restorative`, `social`, `creative`, `administrative`, `risky`, `conflict`, `identity`, `escape`, `care`, `achievement`, `comfort`, `discipline_building`, `health_support`, `hygiene`, `financial`, `learning`, `mobility`, `domestic`, `stimulation`.

### Emotion Overrides (`emotion_overrides`)
- **Short Definition:** Conditional rule families (such as `high_intensity_risky_actions` and `social_restoration_actions`) plus flat bonuses that adjust Action outcomes when intense emotions collide with matching behaviors.

---

## 6. Lists, Authoring & Data Management

### Master List (`master_template`)
- **Short Definition:** The canonical curated catalog of Battalion actions (338 Master actions in the curated set) shared as the official template baseline.

### Draft List
- **Short Definition:** Candidate/staging action catalog (959 Draft actions) held outside the active Master list for curation and live write-in autocomplete.
- **Visibility:** Full Draft catalog management is restricted to the `owner` account; `admin` and `user` roles see Draft entries as live autocomplete possibilities inside *"What am I doing?"*. Actions can be moved freely between Master and Draft in Data Editor.

### Personal Actions
- **Short Definition:** Custom user-created actions belonging to a specific account, highlighted with a **green** tint in the dashboard.

### Data Editor & Quick Presets
- **Short Definition:** Dedicated management page for inspecting, editing, searching, and creating `Actions`, `Tasks`, `Habits`, `Emotions`, `Starter Quests`, and `Starter Habits`.
- **Account / Template Context Switcher:** Dropdown directly below the Data Editor heading allowing edits across accounts or Master/Draft templates.
- **7 Quick Presets (Add New):** Fast-fill impact templates (`Terrible` through `Great`) so creators can pick an overall quality preset instead of filling every stat delta by hand (while still supporting full manual overrides).

### Template Management
- **Short Definition:** Settings tab housing JSON/CSV export and import tools and Master template distribution/sync controls.

### Analytics & Revert Stats
- **Short Definition:** Settings tab displaying stat/history breakdowns alongside selective log clearing and stat rollback controls.
- **Clear / Revert Controls:** Choose a timeframe (`1 hour`, `6 hours`, `1 day`, `2 days`, `3 days`, `7 days`, or `All Time`), select specific data types (`actions`, `emotions`, `quests`, `habits`, `mood`), and optionally toggle **Revert Stats** to roll back the stat changes from cleared entries.

### Feed Sync (`log_to_feed`)
- **Short Definition:** Optional integration flag that publishes Battalion session activity and summary reports to the JeffersonWM feed.

---

## 7. Accounts, Views & Android Companion

### Account Roles
- **`owner`:** Full system control, Data Editor template authoring, and complete Draft catalog access.
- **`admin`:** Personal dashboard with Admin Activity Log (retains clear/delete audit entries) and Draft autocomplete suggestions.
- **`user`:** Standard player account with Draft autocomplete suggestions and Personal action support.
- **`master_template`:** System template account backing the canonical Master action/quest/habit/emotion definitions.
- **Public / Guest View (`/dashboard`):** Read-only public showcase view of live stats, logs, quests, and habits with administrative clear/delete entries filtered out.

### Web Dashboard vs. Admin Dashboard
- **Admin Dashboard (`admin.js`):** Interactive control center with the two-row HUD banner (Account link, Mood face, Rank & Level, HP / XP / HLTH bars, Gold), *"How am I Feeling?"*, *"What am I Doing?"*, Daily Quests, Habits, Activity Log, plus top navigation links to **Data Editor** and **Settings**.
- **Public Dashboard (`dashboard.js`):** Live viewer-facing display for sharing real-time Battalion status without editing/clearing controls.

### Android Companion App & Widgets
- **Short Definition:** Native Android client (`battvert03` app backdrop, `batthorz01` widget backdrop, Central Auth sign-in/refresh) bringing quick logging and live stats to your home screen.
- **The 3 Home-Screen Widgets:**
  1. **Status Widget:** `3×1`–`5×1` displays a single stat (`HP`, `XP`, or `HLTH`) and cycles on tap; resizing to `3×2`–`5×2` displays all three bars together.
  2. **Shortcut Widget:** `1×1+` expandable one-tap trigger assigned to any Action, Emotion, or Favorite with customizable button color, hold-to-reconfigure shortcut picker, and size-adaptive text/emoji wrapping.
  3. **Action Panel Widget:** `2–4` column panel whose buttons can be configured directly from **Settings → Android Widget** on the web.

---

## 8. A–Z Quick Legend

| Term | Category | 1-Line Summary |
| :--- | :--- | :--- |
| **Achievements** | Progression | Auto-unlocked milestones for hitting activity, streak, and level goals. |
| **Action** | Activity | Any logged everyday behavior from the Master, Draft, Personal, or custom write-in list. |
| **Action Panel Widget** | Android | Multi-column Android widget customized remotely from Settings → Android Widget. |
| **Activity Log** | UI / History | Accordion timeline of every logged action, quest, habit, emotion, and system event. |
| **Burnout** | Status | Exhaustion state triggered when failing a Quest drops HP to `0`. |
| **Data Editor** | Authoring | Dedicated page to create, preset-fill, search, edit, and organize Master/Draft/Starter items. |
| **Difficulty (`Easy`–`Epic`)** | Quests | 4-tier quest scale multiplying XP (`1×`–`10×`), Gold (`1×`–`10×`), Stats (`1×`–`5×`), and HP penalty (`2`–`20`). |
| **Discipline** | Stat / Category | Core stat (`0–100`, 10% HP weight) and Quest/Habit category tracking consistency and focus. |
| **Draft List** | Lists | Staging pool of non-Master actions available to Owner and surfaced in write-in autocomplete. |
| **Emotion Check-In** | Emotions | Logging a feeling from 18 categories; awards XP/Gold, shifts stats, and syncs Mood. |
| **Emotion Overrides** | Engine | Conditional rules altering action effects during high-intensity or restorative states. |
| **Emotion Tags** | Engine | 20 affinity tags (`favored_tags` / `avoided_tags`) adjusting action impact by `±tier * 0.03`. |
| **Energy** | Stat | Core stat (`0–100`, 20% HP weight) measuring stamina and readiness. |
| **Favorites (`⭐`)** | UI / Quick Access | Pinned actions for fast web filtering and Android Shortcut selection. |
| **Fun** | Stat | Core stat (`0–100`, 15% HP weight) measuring joy, play, and creative recharge. |
| **Gold (`🪙`)** | Currency | Reward currency earned alongside XP (`~40%` of XP on actions/emotions). |
| **Habit** | Activity | Ongoing positive (`+3 HP`, streak `+1`) or negative (`-3 HP`, streak reset) behavioral trigger. |
| **Health (`stat_health`)** | Stat | Core stat (`0–100`, largest HP weight at `25%`) reflecting physical wellbeing. |
| **Health Level / HLTH** | Progression | Vitality level bar; each level permanently raises `max_hp` by `+10` and heals to full. |
| **HP** | Vitals | Health Points meter driven by weighted stat deltas, quests, habits, and Health Level max HP. |
| **Hygiene** | Stat | Core stat (`0–100`, 15% HP weight) measuring cleanliness and personal upkeep. |
| **Impact Tint** | UI | Action card color signal: Blue (positive), Red (negative), Gray (neutral), Green (personal). |
| **Level (`Lv`)** | Progression | Character level scaled by `floor(500 * level^1.8)` XP per level. |
| **Master List** | Lists | Curated official action catalog (`master_template`) shared as the baseline standard. |
| **Money (`stat_money`)** | Stat | Unclamped financial wellbeing score (distinct from spendable/earned Gold). |
| **Mood / Mood Modifier** | Emotions | 10-step HUD state (`Terrible` `0.60×` to `Fantastic` `1.40×`) multiplying XP awards. |
| **Personal Actions** | Lists | User-authored custom actions tinted green in the UI. |
| **Quest (Daily Quest)** | Activity | Scheduled `daily`/`weekly`/`monthly`/`one-time` objective with Complete (`+5 HP`), Fail, and Skip outcomes. |
| **Rank Title** | Progression | 20 two-level military/RPG ranks from `Recruit` (Lv 1–2) to `Sovereign` (Lv 39+). |
| **Revert Stats** | Analytics | Selective log-clearing tool that can undo stat deltas across chosen types and timeframes. |
| **Rolling Baseline** | Emotions | Clamped (`0.80–1.20`) momentum modifier computed from the last 5 emotion logs. |
| **Sensitivity Band** | Engine | Per-action multiplier bounds (`Low`, `Medium`, `High`) gating emotional impact swings. |
| **Shortcut Widget** | Android | Resizable `1×1+` Android home-screen button bound to any Action, Emotion, or Favorite. |
| **Social** | Stat / Category | Core stat (`0–100`, 10% HP weight) and Quest/Habit category for relationships/connection. |
| **Status Widget** | Android | Android home-screen bar showing 1 rotating stat (`3×1`–`5×1`) or all 3 (`3×2`–`5×2`). |
| **Streak** | Habits | Consecutive positive completions (`current_streak` / `best_streak`); broken by negative hits. |
| **Stress** | Stat | Inverted core stat (`0–100`, 5% HP weight via `100 - Stress`); higher Stress hurts HP. |
| **Template Management** | Settings | JSON/CSV export, import, and Master template sync controls. |
| **Undo (`⟲`)** | UI / Recovery | One-click reversal of a logged action's XP, Gold, and stat changes. |
| **XP** | Progression | Experience Points earned from actions, quests, habits, and emotion logs toward Rank/Level. |

# Battalion — Public Dashboard Quick Guide & Legend

> **Scope:** Visitor-facing explanation covering **only** what appears on the **Public Dashboard** (`#dashboard` / shared `?user=` view), including **hover definitions** for every upper-section element and **what happens when Actions, Emotions, Quests, or Habits are pressed**. Admin tools (Data Editor, Draft catalogs, Revert Stats, Android widgets) are intentionally omitted.

---

## 1. What Happens When Any Action or Emotion Is Pressed

### When an Action Is Pressed (*"What am I Doing?"*)
1. **8 Stats Shift:** The action's stat deltas (`Health`, `Energy`, `Hygiene`, `Fun`, `Discipline`, `Social`, `Stress`, `Money`) are scaled by the player's **current emotional state & rolling baseline** (plus emotion tags/sensitivity), then applied (`0–100` for core stats; unclamped for `Money`).
2. **HP Recalculates:** Weighted stat deltas immediately shift **HP** (`Health 25%`, `Energy 20%`, `Hygiene 15%`, `Fun 15%`, `Discipline 10%`, `Social 10%`, inverted `Stress 5%`). Actions with a positive net score heal at least **+2 HP** (up to `max_hp`).
3. **XP & Gold Are Awarded:** Earns XP from score + time spent, scaled by the active **Mood Modifier** (`0.60×`–`1.40×`), plus **Gold** equal to `round(XP × 0.4)`.
4. **Health Lv Advances (If Physical/Wellness):** Actions supporting physical wellbeing (`basic_needs`, `food_cooking`, `health_fitness`, or positive `health` / `energy` / `hygiene` gains) also feed **Health Lv**. Each Health Level up adds **+10 Max HP** and heals HP to full.
5. **Live Feed & Lion:** Streams to the **Activity Feed** with `+XP` / `+G` badges, and the **Lion** walks forward along the trail.

### When an Emotion or Mood Is Pressed (*"How am I Feeling?"*)
1. **Mood & Multiplier Sync:** Picking a top-line mood (`Terrible` → `Fantastic`) or any granular feeling across 18 emotion categories updates **Current Mood** and sets the **Mood Modifier** (`0.60×` to `1.40×`), changing how much XP subsequent actions earn.
2. **Emotional Stat Deltas & Rewards:** Granular emotion check-ins apply their emotional stat deltas and award **`max(5, positive deltas × 5)` XP** and **`floor(XP × 0.4)` Gold**.
3. **Rolling Baseline Updates:** The check-in enters the **5-log Rolling Emotional Baseline** (`0.80×–1.20×`), tuning how strongly upcoming actions amplify positive outcomes or soften stressors.
4. **Live Feed & Lion:** Logs the feeling to the **Activity Feed** and triggers the **Lion** to take a step forward.

### When a Quest or Habit Is Pressed (Seen in `Tasks Done` & Activity Feed)
- **Daily Quests:** Completing a quest grants difficulty-scaled XP/Gold/Stats + **`+5 HP`** and increments **`tasks done`**. Skipping subtracts `25%` of its penalty; failing subtracts `50%` (and reaching `0 HP` triggers **Burnout**).
- **Habits:** Positive hits earn XP/Gold, **`+3 HP`**, and **`+1` Streak** (`Vitality` habits also grow **Health Lv**); negative hits cost **`-3 HP`**, `-1` stat, and reset the streak.

---

## 2. Upper Section Hover Definitions (`#dashboard`)

| Upper Element | Hover Definition |
| :--- | :--- |
| **Live Dot** | Real-time update stream — refreshes automatically whenever a new action, emotion, quest, or habit is logged. |
| **Lion Banner** | Animated companion banner: the Lion walks forward along the forest trail on each logged event (click to preview a stride). |
| **Level (`Lv`)** | Overall character level scaled by a rising XP curve (`floor(500 × level^1.8)` XP per level). |
| **Rank Title** | Military/RPG title advancing every 2 levels from `Recruit` (Lv 1–2) up to `Sovereign` (Lv 39+). |
| **HP Bar** | Wellbeing meter weighted across stats (`Health 25%` down to inverted `Stress 5%`). Positive actions/quests heal HP; failing quests at `0 HP` triggers Burnout. |
| **Health Lv Bar** | Vitality progression fueled by sleep, nutrition, hygiene, fitness & vitality habits/quests. Each Health Level up permanently adds `+10 Max HP` and heals to full. |
| **XP Bar** | Character experience toward the next Level and Rank, scaled by Current Mood (`0.60×`–`1.40×`). |
| **💰 Gold** | Earned currency awarded alongside XP (~`40%` of XP on actions and emotion logs, plus quest/habit rewards). |
| **😊 Current Mood** | 10-step emotional state (`Terrible` `0.60×` to `Fantastic` `1.40×`) synced from mood/emotion check-ins; scales XP rewards. |
| **✅ Tasks Done** | Lifetime count of structured Quests completed (`+5 HP` + scaled XP/Gold/Stat boost each). |

---

## 3. The 8 Stat Cards (Hover Definitions)

| Icon | Stat | Hover Definition |
| :---: | :--- | :--- |
| **⚡** | **Energy** | Daily stamina, alertness, and physical or mental readiness (`0–100`, `20%` of HP weight). |
| **😰** | **Stress** | Mental and emotional pressure (`0–100`, `5%` inverted HP weight: **lower is better**; rising Stress drags HP down). |
| **💵** | **Money** | Financial health score (**unclamped**; can go negative or positive and is separate from earned Gold currency). |
| **🤝** | **Social** | Relationships, communication, and community connection (`0–100`, `10%` of HP weight). |
| **❤️** | **Health** | Physical wellbeing, nutrition, sleep, exercise, and medical care (`0–100`, largest HP weight at `25%`). |
| **🧼** | **Hygiene** | Cleanliness, grooming, and personal environment upkeep (`0–100`, `15%` of HP weight). |
| **🎮** | **Fun** | Joy, play, hobbies, creative recharge, and leisure (`0–100`, `15%` of HP weight). |
| **🎯** | **Discipline** | Consistency, focus, structure, and follow-through (`0–100`, `10%` of HP weight). |

---

## 4. Rank Progression (Every 2 Levels)

`1–2 Recruit` → `3–4 Cadet` → `5–6 Soldier` → `7–8 Trooper` → `9–10 Veteran` → `11–12 Sentinel` → `13–14 Warden` → `15–16 Captain` → `17–18 Major` → `19–20 Commander` → `21–22 Marshal` → `23–24 Champion` → `25–26 Hero` → `27–28 Paragon` → `29–30 Legend` → `31–32 Mythic` → `33–34 Titan` → `35–36 Ascendant` → `37–38 Immortal` → `39+ Sovereign`

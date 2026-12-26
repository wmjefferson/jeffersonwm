const { db } = require('../db/db');

const TITLE_TIERS = [
  { minLevel: 39, title: 'Sovereign' },
  { minLevel: 37, title: 'Immortal' },
  { minLevel: 35, title: 'Ascendant' },
  { minLevel: 33, title: 'Titan' },
  { minLevel: 31, title: 'Mythic' },
  { minLevel: 29, title: 'Legend' },
  { minLevel: 27, title: 'Paragon' },
  { minLevel: 25, title: 'Hero' },
  { minLevel: 23, title: 'Champion' },
  { minLevel: 21, title: 'Marshal' },
  { minLevel: 19, title: 'Commander' },
  { minLevel: 17, title: 'Major' },
  { minLevel: 15, title: 'Captain' },
  { minLevel: 13, title: 'Warden' },
  { minLevel: 11, title: 'Sentinel' },
  { minLevel: 9, title: 'Veteran' },
  { minLevel: 7, title: 'Trooper' },
  { minLevel: 5, title: 'Soldier' },
  { minLevel: 3, title: 'Cadet' },
  { minLevel: 1, title: 'Recruit' },
];

const gameEngine = {
  /**
   * Resolve RPG rank title for a given player level (changes every 2 levels).
   */
  getTitleForLevel(level = 1) {
    const lvl = Number(level) || 1;
    const match = TITLE_TIERS.find(tier => lvl >= tier.minLevel);
    return match ? match.title : 'Recruit';
  },

  /**
   * Calculate XP earned with mood and streak bonuses
   */
  calculateXP(baseXP, moodModifier, streakBonus) {
    return Math.floor(baseXP * moodModifier * (1 + streakBonus * 0.1));
  },

  /**
   * Check if the player has leveled up and apply changes
   */
  async checkLevelUp(userId = 1) {
    const [[player]] = await db.execute('SELECT * FROM player WHERE id = ?', [userId]);
    if (!player) return { leveled_up: false };

    let leveledUp = false;
    let { level, xp, xp_to_next } = player;

    while (xp >= xp_to_next) {
      xp -= xp_to_next;
      level++;
      xp_to_next = Math.floor(500 * Math.pow(level, 1.8));
      leveledUp = true;
    }

    const title = this.getTitleForLevel(level);

    await db.execute(
      `UPDATE player SET level = ?, xp = ?, xp_to_next = ?, title = ?, updated_at = NOW() WHERE id = ?`,
      [level, xp, xp_to_next, title, userId]
    );

    return { leveled_up: leveledUp, new_level: level, new_title: title };
  },

  /**
   * Get the mood modifier for XP calculations
   */
  getMoodModifier(mood) {
    const modifiers = {
      terrible: 0.6,
      miserable: 0.7,
      bad: 0.8,
      unpleasant: 0.9,
      okay: 1.0,
      fine: 1.05,
      good: 1.1,
      great: 1.2,
      excellent: 1.3,
      fantastic: 1.4
    };
    return modifiers[mood] || 1.0;
  },

  /**
   * Get difficulty multipliers for rewards and penalties
   */
  getDifficultyMultiplier(difficulty) {
    const multipliers = {
      easy: { xp: 1, gold: 1, stat: 1, hp_penalty: 2 },
      medium: { xp: 2.5, gold: 2, stat: 2, hp_penalty: 5 },
      hard: { xp: 5, gold: 5, stat: 3, hp_penalty: 10 },
      epic: { xp: 10, gold: 10, stat: 5, hp_penalty: 20 }
    };
    return multipliers[difficulty] || multipliers.medium;
  },

  /**
   * Add an entry to the activity feed
   */
  async addActivity(userId = 1, type, message, icon, xpEarned = 0, goldEarned = 0) {
    await db.execute(
      `INSERT INTO activity_feed (user_id, type, message, icon, xp_earned, gold_earned) VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, type, message, icon, xpEarned, goldEarned]
    );
  },

  /**
   * Check and unlock achievements based on current player state
   */
  async checkAchievements(userId = 1) {
    const [[player]] = await db.execute('SELECT * FROM player WHERE id = ?', [userId]);
    if (!player) return [];
    const newlyUnlocked = [];

    const achievementChecks = [
      { key: 'first_task', condition: player.total_tasks_completed >= 1, name: 'First Step', description: 'Completed your first task!', icon: '👣' },
      { key: 'ten_tasks', condition: player.total_tasks_completed >= 10, name: 'Getting Going', description: 'Completed 10 tasks!', icon: '🔟' },
      { key: 'fifty_tasks', condition: player.total_tasks_completed >= 50, name: 'Dedicated', description: 'Completed 50 tasks!', icon: '⭐' },
      { key: 'hundred_tasks', condition: player.total_tasks_completed >= 100, name: 'Centurion', description: 'Completed 100 tasks!', icon: '💯' },
      { key: 'level_5', condition: player.level >= 5, name: 'Rising Star', description: 'Reached level 5!', icon: '⬆️' },
      { key: 'level_10', condition: player.level >= 10, name: 'Veteran', description: 'Reached level 10!', icon: '🎖️' },
      { key: 'level_25', condition: player.level >= 25, name: 'Elite', description: 'Reached level 25!', icon: '👑' },
      { key: 'rich', condition: player.gold >= 1000, name: 'Wealthy', description: 'Accumulated 1000 gold!', icon: '💰' },
      { key: 'healthy', condition: player.stat_health >= 50, name: 'Peak Performance', description: 'Health reached 50!', icon: '💪' }
    ];

    for (const check of achievementChecks) {
      if (check.condition) {
        const [[existing]] = await db.execute(
          'SELECT id FROM achievements WHERE user_id = ? AND `key` = ?',
          [userId, check.key]
        );
        if (!existing) {
          await db.execute(
            'INSERT IGNORE INTO achievements (user_id, `key`, name, description, icon) VALUES (?, ?, ?, ?, ?)',
            [userId, check.key, check.name, check.description, check.icon]
          );
          newlyUnlocked.push({ key: check.key, name: check.name, description: check.description, icon: check.icon });
          await this.addActivity(userId, 'achievement', `🏆 Achievement unlocked: ${check.name}`, '🏆', 0, 0);
        }
      }
    }

    return newlyUnlocked;
  },

  /**
   * Add Health XP and check for health level ups
   */
  async addHealthXP(userId = 1, amount = 0) {
    if (amount <= 0) return { leveled_up: false };

    const [[player]] = await db.execute('SELECT * FROM player WHERE id = ?', [userId]);
    if (!player) return { leveled_up: false };

    let { health_level, health_xp, health_xp_to_next, max_hp, hp } = player;

    // Default values if NULL
    health_level = health_level || 1;
    health_xp = health_xp || 0;
    health_xp_to_next = health_xp_to_next || 100;
    max_hp = max_hp || 100;
    hp = hp || 100;

    health_xp += amount;
    let leveledUp = false;

    while (health_xp >= health_xp_to_next) {
      health_xp -= health_xp_to_next;
      health_level++;
      health_xp_to_next = Math.floor(100 * Math.pow(health_level, 1.5));
      max_hp += 10; // increase max hp by 10
      hp = max_hp;  // fully heal player
      leveledUp = true;
    }

    await db.execute(
      `UPDATE player SET health_level = ?, health_xp = ?, health_xp_to_next = ?, max_hp = ?, hp = ?, updated_at = NOW() WHERE id = ?`,
      [health_level, health_xp, health_xp_to_next, max_hp, hp, userId]
    );

    if (leveledUp) {
      await this.addActivity(userId, 'levelup_health', `🍏 Health leveled up to Level ${health_level}! Max HP increased to ${max_hp}!`, '🍏', 0, 0);
    }

    return { leveled_up: leveledUp, new_level: health_level, new_max_hp: max_hp };
  },

  /**
   * Reset daily tasks completion status
   */
  async resetDailyTasks(userId = null) {
    if (userId) {
      await db.execute("UPDATE tasks SET is_completed_today = 0 WHERE recurrence = 'daily' AND user_id = ?", [userId]);
    } else {
      await db.execute("UPDATE tasks SET is_completed_today = 0 WHERE recurrence = 'daily'");
    }
  }
};

module.exports = gameEngine;

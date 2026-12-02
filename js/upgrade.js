export const materials = { pyro: 0, hydro: 0, cryo: 0, electro: 0, none: 0 };

export const worldState = {
  exp: 0,
  worldLevel: 0,
};

export function getNextWorldExp() {
  return 5 + worldState.worldLevel * 5;
}

export function addAdventureExp(amount = 1) {
  worldState.exp += amount;
  let leveledUp = false;
  while (worldState.exp >= getNextWorldExp()) {
    worldState.exp -= getNextWorldExp();
    worldState.worldLevel++;
    leveledUp = true;
  }
  return leveledUp;
}

export const upgrades = {
  atk:   { name: '攻擊力', level: 0, baseCost: 3, costPerLevel: 2, icon: '⚔' },
  hp:    { name: '生命上限', level: 0, baseCost: 3, costPerLevel: 2, icon: '❤' },
  skill: { name: '技能傷害', level: 0, baseCost: 4, costPerLevel: 2, icon: '✨' },
  speed: { name: '移動速度', level: 0, baseCost: 4, costPerLevel: 2, icon: '💨' },
};

export const ATK_BASE = 25, ATK_PER_LEVEL = 3;
export const HP_BASE = 100, HP_PER_LEVEL = 15;
export const SKILL_PER_LEVEL = 5;
export const SPEED_PER_LEVEL = 0.3;

export function getAtkBonus()    { return upgrades.atk.level * ATK_PER_LEVEL; }
export function getHpBonus()     { return upgrades.hp.level * HP_PER_LEVEL; }
export function getSkillBonus()  { return upgrades.skill.level * SKILL_PER_LEVEL; }
export function getSpeedBonus()  { return upgrades.speed.level * SPEED_PER_LEVEL; }
export function getUpgradeCost(key) {
  const u = upgrades[key];
  return u.baseCost + u.level * u.costPerLevel;
}

export function totalElementMats() {
  return materials.pyro + materials.hydro + materials.cryo + materials.electro;
}

export function canUpgrade(key) {
  return totalElementMats() >= getUpgradeCost(key);
}

export function doUpgrade(key) {
  if (!canUpgrade(key)) return false;
  let remaining = getUpgradeCost(key);
  const order = ['pyro', 'hydro', 'cryo', 'electro'];
  for (const el of order) {
    if (remaining <= 0) break;
    const take = Math.min(materials[el], remaining);
    materials[el] -= take;
    remaining -= take;
  }
  upgrades[key].level++;
  return true;
}

import { ALL_CHARACTERS, unlockedIds } from './characters.js';

export const gachaState = {
  pity5: 0, // 距離上次五星的抽數（10 抽硬保底）
};

export function rollWish(count = 1) {
  const cost = count * 2;
  if (materials.none < cost) return null;
  materials.none -= cost;

  const fiveStars = ALL_CHARACTERS.filter(c => c.stars === 5);
  const fourStars = ALL_CHARACTERS.filter(c => c.stars === 4);
  const results = [];

  for (let i = 0; i < count; i++) {
    gachaState.pity5++;
    // 軟保底：第 6 抽起每抽增加 20% 五星機率，第 10 抽 100% 必中
    const rate5 = gachaState.pity5 >= 10
      ? 1.0
      : gachaState.pity5 >= 6
        ? 0.15 + (gachaState.pity5 - 5) * 0.2
        : 0.12;

    const isFive = Math.random() < rate5;
    let picked;
    if (isFive) {
      gachaState.pity5 = 0; // 獲得五星後重設保底
      picked = fiveStars[Math.floor(Math.random() * fiveStars.length)];
    } else {
      picked = fourStars[Math.floor(Math.random() * fourStars.length)];
    }

    const isNew = !unlockedIds.has(picked.id);
    if (isNew) {
      unlockedIds.add(picked.id);
    } else {
      // 重複獲得角色轉化為對應元素核心（命星獎勵）
      const fallbackEl = ['pyro', 'hydro', 'cryo', 'electro'].includes(picked.element)
        ? picked.element
        : 'pyro';
      materials[fallbackEl] += picked.stars === 5 ? 5 : 2;
    }

    results.push({ char: picked, isNew });
  }
  return results;
}

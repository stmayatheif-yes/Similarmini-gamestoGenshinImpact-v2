import { materials, upgrades, HP_BASE, getHpBonus, worldState, gachaState } from './upgrade.js';
import { player } from './player.js';
import { crystals } from './world.js';
import { getActiveIndex, setActiveIndex, unlockedIds, partyIds } from './characters.js';
import { burstEnergy } from './skills.js';

const KEY = 'genshin_like_save_v1';
const VERSION = 1;

export function saveGame() {
  try {
    const data = {
      version: VERSION,
      savedAt: Date.now(),
      materials: { ...materials },
      upgrades: Object.fromEntries(Object.entries(upgrades).map(([k, v]) => [k, v.level])),
      worldState: { ...worldState },
      gachaState: { ...gachaState },
      unlockedIds: Array.from(unlockedIds),
      partyIds: [...partyIds],
      burstEnergy: { ...burstEnergy },
      activeChar: getActiveIndex(),
      playerHp: player.hp,
      crystals: crystals.map(c => c.collected),
    };
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    console.warn('save failed', e);
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== VERSION) return null;
    return data;
  } catch (e) {
    console.warn('load failed', e);
    return null;
  }
}

export function applySave(data) {
  if (!data) return;

  if (data.materials) {
    for (const k in materials) {
      if (typeof data.materials[k] === 'number') materials[k] = data.materials[k];
    }
  }
  if (data.upgrades) {
    for (const k in upgrades) {
      if (typeof data.upgrades[k] === 'number') upgrades[k].level = data.upgrades[k];
    }
  }
  if (data.worldState) {
    if (typeof data.worldState.exp === 'number') worldState.exp = data.worldState.exp;
    if (typeof data.worldState.worldLevel === 'number') worldState.worldLevel = data.worldState.worldLevel;
  }
  if (data.gachaState && typeof data.gachaState.pity5 === 'number') {
    gachaState.pity5 = data.gachaState.pity5;
  }
  if (Array.isArray(data.unlockedIds)) {
    unlockedIds.clear();
    data.unlockedIds.forEach(id => unlockedIds.add(id));
  }
  if (Array.isArray(data.partyIds) && data.partyIds.length === 4) {
    for (let i = 0; i < 4; i++) partyIds[i] = data.partyIds[i];
  }
  if (data.burstEnergy) {
    for (const k in burstEnergy) {
      if (typeof data.burstEnergy[k] === 'number') burstEnergy[k] = data.burstEnergy[k];
    }
  }
  if (typeof data.activeChar === 'number') setActiveIndex(data.activeChar);

  if (Array.isArray(data.crystals)) {
    data.crystals.forEach((collected, i) => {
      if (crystals[i] && collected) {
        crystals[i].collected = true;
        crystals[i].group.visible = false;
      }
    });
  }

  player.maxHp = HP_BASE + getHpBonus();
  player.hp = typeof data.playerHp === 'number'
    ? Math.min(player.maxHp, Math.max(1, data.playerHp))
    : player.maxHp;
}

export function clearSave() { localStorage.removeItem(KEY); }
export function hasSave() { return !!localStorage.getItem(KEY); }

let saveTimer = null;
let dirty = false;

export function markDirty() {
  dirty = true;
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    if (dirty) { saveGame(); dirty = false; }
  }, 2500);
}

export function flushSave() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  if (dirty) { saveGame(); dirty = false; }
}

export const ELEMENT = {
  PYRO: 'pyro',
  HYDRO: 'hydro',
  CRYO: 'cryo',
  ELECTRO: 'electro',
  ANEMO: 'anemo',
  GEO: 'geo',
  DENDRO: 'dendro',
};

export const ELEMENT_INFO = {
  pyro:    { name: '火', color: 0xff6b35, css: '#ff6b35', icon: '🔥' },
  hydro:   { name: '水', color: 0x3ba9ff, css: '#3ba9ff', icon: '💧' },
  cryo:    { name: '冰', color: 0x9be8ff, css: '#9be8ff', icon: '❄' },
  electro: { name: '雷', color: 0xb967ff, css: '#b967ff', icon: '⚡' },
  anemo:   { name: '風', color: 0x5ce6b8, css: '#5ce6b8', icon: '🍃' },
  geo:     { name: '岩', color: 0xf4c44e, css: '#f4c44e', icon: '🪨' },
  dendro:  { name: '草', color: 0x8be04e, css: '#8be04e', icon: '🌿' },
};

const REACTIONS = {
  'hydro-pyro':     { name: '蒸發', color: '#ff9a4d', mult: 2.0 },
  'cryo-pyro':      { name: '融化', color: '#ffb347', mult: 2.0 },
  'electro-hydro':  { name: '感電', color: '#b967ff', mult: 1.5, aoe: true, aoeColor: '#b967ff' },
  'cryo-electro':   { name: '超導', color: '#c8a0ff', mult: 1.2, aoe: true, aoeColor: '#c8a0ff' },
  'electro-pyro':   { name: '超載', color: '#ff5252', mult: 1.8, aoe: true, aoeColor: '#ff5252', knockback: 14 },
  'cryo-hydro':     { name: '凍結', color: '#8be9fd', mult: 1.1, freeze: 2.5 },

  'anemo-pyro':     { name: '擴散·火', color: '#ff8c66', mult: 1.3, aoe: true, aoeColor: '#ff6b35' },
  'anemo-hydro':    { name: '擴散·水', color: '#66c2ff', mult: 1.3, aoe: true, aoeColor: '#3ba9ff' },
  'anemo-cryo':     { name: '擴散·冰', color: '#b3f0ff', mult: 1.3, aoe: true, aoeColor: '#9be8ff' },
  'anemo-electro':  { name: '擴散·雷', color: '#cc99ff', mult: 1.3, aoe: true, aoeColor: '#b967ff' },

  'geo-pyro':       { name: '結晶·火', color: '#ffd166', mult: 1.15 },
  'geo-hydro':      { name: '結晶·水', color: '#ffd166', mult: 1.15 },
  'geo-cryo':       { name: '結晶·冰', color: '#ffd166', mult: 1.15 },
  'geo-electro':    { name: '結晶·雷', color: '#ffd166', mult: 1.15 },

  'dendro-pyro':    { name: '燃燒', color: '#ff7b29', mult: 1.6, aoe: true, aoeColor: '#ff7b29' },
  'dendro-hydro':   { name: '綻放', color: '#7ae582', mult: 1.7, aoe: true, aoeColor: '#7ae582' },
  'dendro-electro': { name: '激化', color: '#b5e48c', mult: 1.65 },
};

export function getReaction(a, b) {
  if (!a || !b || a === b) return null;
  const key = [a, b].sort().join('-');
  return REACTIONS[key] || null;
}

export const ALL_CHARACTERS = [
  // 初始解鎖 4 位（對應遊戲劇情初期解鎖的四位角色）
  { id: 'hydro',   name: '清泉·行者', stars: 4, element: 'hydro',   color: 0x3ba9ff, cloth: 0xe3f4ff, accent: 0x8fd4ff, icon: '💧' },
  { id: 'pyro',    name: '安柏·偵察', stars: 4, element: 'pyro',    color: 0xff6b35, cloth: 0xffe9dd, accent: 0xffaa66, icon: '🔥' },
  { id: 'cryo',    name: '凱亞·騎兵', stars: 4, element: 'cryo',    color: 0x9be8ff, cloth: 0xeafaff, accent: 0xd4f4ff, icon: '❄' },
  { id: 'electro', name: '麗莎·薔薇', stars: 4, element: 'electro', color: 0xb967ff, cloth: 0xf0e5ff, accent: 0xd4a0ff, icon: '⚡' },

  // 祈願限定五星角色（含風、岩、草、雷）
  { id: 'anemo5',   name: '溫迪·風神', stars: 5, element: 'anemo',   color: 0x5ce6b8, cloth: 0xe6fff6, accent: 0x99f5d8, icon: '🍃' },
  { id: 'geo5',     name: '鍾離·岩王', stars: 5, element: 'geo',     color: 0xf4c44e, cloth: 0xfff6dd, accent: 0xffe08a, icon: '🪨' },
  { id: 'dendro5',  name: '納西妲·草神', stars: 5, element: 'dendro', color: 0x8be04e, cloth: 0xf2ffe6, accent: 0xb8f584, icon: '🌿' },
  { id: 'electro5', name: '雷電將軍',   stars: 5, element: 'electro', color: 0x9d4edd, cloth: 0xf3e5ff, accent: 0xc77dff, icon: '⚡' },
];

// 已解鎖角色 ID 集合（初始擁有前 4 位）
export const unlockedIds = new Set(['hydro', 'pyro', 'cryo', 'electro']);

// 目前出戰的 4 人小隊 ID 陣列
export let partyIds = ['hydro', 'pyro', 'cryo', 'electro'];

let activeIndex = 0;

export function getCharacterById(id) {
  return ALL_CHARACTERS.find(c => c.id === id) || ALL_CHARACTERS[0];
}

export function getPartyCharacters() {
  return partyIds.map(id => getCharacterById(id));
}

export function getActiveIndex() { return activeIndex; }
export function getActiveCharacter() { return getPartyCharacters()[activeIndex]; }
export function setActiveIndex(i) { activeIndex = ((i % 4) + 4) % 4; }

export function togglePartyMember(charId) {
  if (!unlockedIds.has(charId)) return false;
  const existIdx = partyIds.indexOf(charId);
  if (existIdx !== -1) {
    // 若已在隊伍中，直接切換為當前操作角色
    activeIndex = existIdx;
    return true;
  }
  // 替換目前正在操控的隊伍位置
  partyIds[activeIndex] = charId;
  return true;
}

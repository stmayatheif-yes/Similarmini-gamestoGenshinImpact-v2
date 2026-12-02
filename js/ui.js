import * as THREE from 'three';
import { camera } from './core.js';
import { player, applyCharacterAppearance } from './player.js';
import { slimes } from './slime.js';
import { skillCD, BURSTS, burstEnergy } from './skills.js';
import { ELEMENT_INFO } from './elements.js';
import { ALL_CHARACTERS, unlockedIds, partyIds, getPartyCharacters, getActiveIndex, getActiveCharacter, togglePartyMember } from './characters.js';
import { materials, upgrades, getUpgradeCost, canUpgrade, doUpgrade, getAtkBonus, getHpBonus, getSkillBonus, getSpeedBonus, HP_BASE, worldState, getNextWorldExp, gachaState, rollWish } from './upgrade.js';
import { sfx } from './audio.js';
import { markDirty } from './save.js';

const hpFill = document.getElementById('hpFill');
const hpText = document.getElementById('hpText');
const worldLvEl = document.getElementById('worldLv');
const advExpEl = document.getElementById('advExp');
const advNextEl = document.getElementById('advNext');
const staminaWrap = document.getElementById('staminaWrap');
const staminaBar = document.getElementById('staminaBar');
const toastEl = document.getElementById('toast');
const damageTextsEl = document.getElementById('damageTexts');
const enemyBarsEl = document.getElementById('enemyBars');
const skillBtn = document.getElementById('skillBtn');
const burstBtn = document.getElementById('burstBtn');
const charBar = document.getElementById('charBar');
const matEls = {};
document.querySelectorAll('#materialsRow .mat').forEach(el => { matEls[el.dataset.el] = el; });

let toastTimer = 0;
export function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1400);
}

const _v = new THREE.Vector3();

/* ---------- 動態渲染右側 4 人出戰列 ---------- */
export function updateCharBar() {
  charBar.innerHTML = '';
  const party = getPartyCharacters();
  const idx = getActiveIndex();

  party.forEach((c, i) => {
    const btn = document.createElement('button');
    btn.className = 'char-btn' + (i === idx ? ' active' : '');
    btn.dataset.index = i;
    btn.style.color = ELEMENT_INFO[c.element].css;
    btn.style.background = `radial-gradient(circle at 35% 30%, ${ELEMENT_INFO[c.element].css}55, rgba(12,32,52,.55))`;
    btn.innerHTML = `<span>${c.icon}</span><span class="num">${i + 1}</span>`;
    btn.title = c.name;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      window.__switchCharacter(i);
    });
    charBar.appendChild(btn);
  });

  const ch = getActiveCharacter();
  const color = ELEMENT_INFO[ch.element].css;
  skillBtn.dataset.skill = ch.element;
  skillBtn.querySelector('.icon').textContent = ch.icon;
  skillBtn.style.borderColor = color + 'cc';
  skillBtn.style.boxShadow = `0 0 16px ${color}66, 0 8px 22px rgba(0,0,0,.18)`;

  burstBtn.querySelector('.icon').textContent = BURSTS[ch.element].icon;
  burstBtn.style.borderColor = color + 'cc';
}

/* ---------- 素材計數 ---------- */
export function refreshMaterials() {
  for (const k in matEls) {
    const el = matEls[k];
    const v = materials[k];
    el.querySelector('b').textContent = v;
    el.classList.toggle('has', v > 0);
  }
}

export function bumpMaterial(key) {
  const el = matEls[key];
  if (!el) return;
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  setTimeout(() => el.classList.remove('bump'), 220);
}

/* ---------- 每幀 UI ---------- */
export function updateUI() {
  const hpRatio = player.hp / player.maxHp;
  hpFill.style.width = (hpRatio * 100).toFixed(1) + '%';
  hpFill.style.background = hpRatio < 0.3
    ? 'linear-gradient(90deg,#ff5252,#ff8a65)'
    : 'linear-gradient(90deg,#66e07a,#b5f77e)';
  hpText.textContent = Math.ceil(player.hp) + '/' + player.maxHp;

  if (worldLvEl) worldLvEl.textContent = worldState.worldLevel;
  if (advExpEl) advExpEl.textContent = worldState.exp;
  if (advNextEl) advNextEl.textContent = getNextWorldExp();

  _v.set(player.group.position.x, player.group.position.y + 2.5, player.group.position.z).project(camera);
  const ratio = player.stamina / player.maxStamina;
  const show = _v.z < 1 && ratio < 0.995;
  if (show) {
    const sx = (_v.x * 0.5 + 0.5) * innerWidth;
    const sy = (-_v.y * 0.5 + 0.5) * innerHeight;
    staminaWrap.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%)`;
    staminaBar.style.width = (ratio * 100).toFixed(1) + '%';
    staminaBar.style.background = ratio < 0.28
      ? 'linear-gradient(90deg,#ff9a4d,#ff5252)'
      : 'linear-gradient(90deg,#9be86b,#ffe066)';
  }
  staminaWrap.style.opacity = show ? '1' : '0';

  for (const s of slimes) {
    if (s.dead) { if (s.bar) s.bar.style.opacity = '0'; continue; }
    if (!s.bar) {
      const bar = document.createElement('div');
      bar.className = 'enemy-bar';
      bar.innerHTML = '<div class="enemy-bar-fill"></div>';
      enemyBarsEl.appendChild(bar);
      s.bar = bar; s.barFill = bar.firstChild;
    }
    _v.set(s.group.position.x, s.group.position.y + 1.5, s.group.position.z).project(camera);
    if (_v.z > 1) { s.bar.style.opacity = '0'; continue; }
    const sx = (_v.x * 0.5 + 0.5) * innerWidth;
    const sy = (-_v.y * 0.5 + 0.5) * innerHeight;
    s.bar.style.opacity = '1';
    s.bar.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-100%)`;
    s.barFill.style.width = (s.hp / s.maxHp * 100).toFixed(0) + '%';
  }

  const ch = getActiveCharacter();
  const cd = skillCD[ch.element];
  if (cd > 0) { skillBtn.classList.add('on-cd'); skillBtn.querySelector('.cd-text').textContent = cd.toFixed(1); }
  else skillBtn.classList.remove('on-cd');

  const curE = burstEnergy[ch.element];
  const maxE = BURSTS[ch.element].energyCost;
  const pct = Math.min(100, Math.floor((curE / maxE) * 100));
  burstBtn.querySelector('.energy-text').textContent = pct >= 100 ? 'READY' : `${pct}%`;
  burstBtn.classList.toggle('ready', pct >= 100);
  burstBtn.style.boxShadow = pct >= 100
    ? `0 0 22px ${ELEMENT_INFO[ch.element].css}, 0 8px 22px rgba(0,0,0,.22)`
    : '0 8px 22px rgba(0,0,0,.22)';
}

export function spawnDamageNumber(worldPos, amount, element, overrideColor) {
  _v.copy(worldPos).project(camera);
  if (_v.z > 1) return;
  const sx = (_v.x * 0.5 + 0.5) * innerWidth;
  const sy = (-_v.y * 0.5 + 0.5) * innerHeight;
  const el = document.createElement('div');
  el.className = 'dmg-number';
  el.style.left = sx + 'px'; el.style.top = sy + 'px';
  el.style.color = overrideColor || (element ? ELEMENT_INFO[element].css : '#fff');
  el.textContent = amount;
  damageTextsEl.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

export function showReactionText(worldPos, reaction) {
  _v.copy(worldPos).project(camera);
  if (_v.z > 1) return;
  const sx = (_v.x * 0.5 + 0.5) * innerWidth;
  const sy = (-_v.y * 0.5 + 0.5) * innerHeight;
  const el = document.createElement('div');
  el.className = 'reaction-text';
  el.style.left = sx + 'px'; el.style.top = sy + 'px';
  el.style.color = reaction.color;
  el.textContent = reaction.name;
  damageTextsEl.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

/* ---------- 升級面板 ---------- */
const upPanel = document.getElementById('upgradePanel');
const upList = document.getElementById('upList');

function fmtBonus(key) {
  switch (key) {
    case 'atk':   return `+${getAtkBonus()} → +${getAtkBonus() + 3}`;
    case 'hp':    return `+${getHpBonus()} → +${getHpBonus() + 15}`;
    case 'skill': return `+${getSkillBonus()} → +${getSkillBonus() + 5}`;
    case 'speed': return `+${getSpeedBonus().toFixed(1)} → +${(getSpeedBonus() + 0.3).toFixed(1)}`;
  }
}

export function renderUpgradePanel() {
  upList.innerHTML = '';
  const total = materials.pyro + materials.hydro + materials.cryo + materials.electro;
  const sub = document.createElement('div');
  sub.className = 'up-sub';
  sub.textContent = `可用元素核：${total} 個`;
  upList.appendChild(sub);

  for (const key in upgrades) {
    const u = upgrades[key];
    const cost = getUpgradeCost(key);
    const ok = canUpgrade(key);
    const item = document.createElement('div');
    item.className = 'up-item';
    item.innerHTML = `
      <div class="ic">${u.icon}</div>
      <div class="info">
        <div><span class="lv">${u.name} Lv.${u.level}</span></div>
        <div class="desc">${fmtBonus(key)}</div>
      </div>
      <button class="up-btn" data-key="${key}" ${ok ? '' : 'disabled'}>消耗 ${cost}</button>
    `;
    upList.appendChild(item);
  }
  upList.querySelectorAll('.up-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.key;
      if (doUpgrade(key)) {
        showToast(`${upgrades[key].name} 升級成功！`);
        if (key === 'hp') {
          player.maxHp = HP_BASE + getHpBonus();
          player.hp = Math.min(player.maxHp, player.hp + 15);
        }
        refreshMaterials();
        renderUpgradePanel();
      }
    });
  });
  const resetBtn = document.getElementById('resetSaveBtn');
  if (resetBtn) {
    resetBtn.onclick = () => { if (window.__resetSave) window.__resetSave(); };
  }
}

export function openUpgradePanel() {
  closeWishPanel();
  renderUpgradePanel();
  upPanel.classList.add('open');
}
export function closeUpgradePanel() { upPanel.classList.remove('open'); }
export function isUpgradePanelOpen() { return upPanel.classList.contains('open'); }

/* ---------- 祈願與編隊面板 ---------- */
const wishPanel = document.getElementById('wishPanel');
const pityInfo = document.getElementById('pityInfo');
const wishResult = document.getElementById('wishResult');
const partySlots = document.getElementById('partySlots');
const rosterGrid = document.getElementById('rosterGrid');
const wish1Btn = document.getElementById('wish1Btn');
const wish5Btn = document.getElementById('wish5Btn');

export function renderWishPanel() {
  const remain = 10 - gachaState.pity5;
  pityInfo.textContent = `距離五星保底還需 ${remain} 抽 · 持有微光結晶 ✦ ${materials.none}`;
  wish1Btn.disabled = materials.none < 2;
  wish5Btn.disabled = materials.none < 10;

  // 渲染出戰 4 人隊伍
  partySlots.innerHTML = '';
  getPartyCharacters().forEach((c, idx) => {
    const slot = document.createElement('div');
    slot.className = 'party-slot';
    slot.style.borderColor = idx === getActiveIndex() ? '#ffe066' : ELEMENT_INFO[c.element].css + '88';
    slot.innerHTML = `<span class="ic">${c.icon}</span><b>${c.name.split('·')[0]}</b><br><small>${idx === getActiveIndex() ? '★ 出戰中' : `位置 ${idx + 1}`}</small>`;
    partySlots.appendChild(slot);
  });

  // 渲染角色圖鑑
  rosterGrid.innerHTML = '';
  ALL_CHARACTERS.forEach((c) => {
    const owned = unlockedIds.has(c.id);
    const inParty = partyIds.includes(c.id);
    const card = document.createElement('div');
    card.className = 'roster-item' + (owned ? '' : ' locked') + (inParty ? ' in-party' : '');
    card.innerHTML = `
      <span class="stars">${'★'.repeat(c.stars)}</span>
      <div style="font-size:20px;margin:2px 0;">${c.icon}</div>
      <div><b>${c.name.split('·')[0]}</b></div>
      <div style="font-size:10px;opacity:.75;">${owned ? (inParty ? '隊伍中' : '點擊上陣') : '未解鎖'}</div>
    `;
    if (owned) {
      card.addEventListener('click', () => {
        togglePartyMember(c.id);
        applyCharacterAppearance(getActiveCharacter());
        updateCharBar();
        sfx.switchChar();
        showToast(`已編入隊伍：${c.name}`);
        renderWishPanel();
        markDirty();
      });
    }
    rosterGrid.appendChild(card);
  });
}

function handleWish(count) {
  const res = rollWish(count);
  if (!res) return;
  sfx.upgrade();
  refreshMaterials();
  wishResult.innerHTML = '';
  let gotFive = false;

  res.forEach(({ char, isNew }) => {
    if (char.stars === 5) gotFive = true;
    const tag = document.createElement('div');
    tag.className = 'wish-card ' + (char.stars === 5 ? 'star5' : 'star4');
    tag.textContent = `${'★'.repeat(char.stars)} ${char.name} ${isNew ? '(NEW!)' : '(轉化元素核)'}`;
    wishResult.appendChild(tag);
  });

  if (gotFive) {
    sfx.reaction();
    showToast('🌟 金光閃耀！獲得五星神明角色！');
  }
  renderWishPanel();
  markDirty();
}

wish1Btn.addEventListener('click', () => handleWish(1));
wish5Btn.addEventListener('click', () => handleWish(5));

export function openWishPanel() {
  closeUpgradePanel();
  wishResult.innerHTML = '';
  renderWishPanel();
  wishPanel.classList.add('open');
}
export function closeWishPanel() { wishPanel.classList.remove('open'); }
export function isWishPanelOpen() { return wishPanel.classList.contains('open'); }

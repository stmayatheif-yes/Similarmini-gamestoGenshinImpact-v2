import * as THREE from 'three';
import { renderer, scene, camera, cam, sun } from './core.js';
import { player, updatePlayer, tryJumpOrGlide, tryAttack, applyCharacterAppearance } from './player.js';
import { spawnSlimes, updateSlimes, updateSlimeSpawning } from './slime.js';
import { updateCombat, doSkillDamage } from './combat.js';
import { updateUI, showToast, refreshMaterials, bumpMaterial, updateCharBar, openUpgradePanel, closeUpgradePanel, isUpgradePanelOpen, openWishPanel, closeWishPanel, isWishPanelOpen } from './ui.js';
import { crystals, CRYSTAL_TOTAL, updateWorldInteractables } from './world.js';
import { SKILLS, BURSTS, skillCD, burstEnergy, canUseSkill, canUseBurst, addElementalEnergy, spawnSkillEffect, spawnBurstEffect, updateSkillCDs, updateSkillEffects } from './skills.js';
import { updateDrops, setPickupCallback } from './drops.js';
import { ELEMENT_INFO } from './elements.js';
import { getActiveIndex, getActiveCharacter, setActiveIndex } from './characters.js';
import { materials, getSkillBonus, HP_BASE, getHpBonus } from './upgrade.js';
import { unlockAudio, sfx, toggleMute, isMuted } from './audio.js';
import { loadGame, applySave, saveGame, markDirty, flushSave, clearSave } from './save.js';

/* ========== 初始化 ========== */
const saveData = loadGame();
if (saveData) {
  applySave(saveData);
} else {
  player.maxHp = HP_BASE + getHpBonus();
  player.hp = player.maxHp;
  materials.none = 4; // 贈送新手見面禮：4 顆微光結晶（可體驗 2 抽祈願）
}

spawnSlimes(4);
document.getElementById('total').textContent = CRYSTAL_TOTAL;

applyCharacterAppearance(getActiveCharacter());
updateCharBar();
refreshMaterials();

let crystalCount = 0;
for (const c of crystals) if (c.collected) crystalCount++;
document.getElementById('got').textContent = crystalCount;

/* ========== 音頻解鎖 ========== */
let audioUnlocked = false;
function tryUnlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  unlockAudio();
}
window.addEventListener('pointerdown', tryUnlockAudio, { once: false });
window.addEventListener('keydown', tryUnlockAudio, { once: false });

/* ========== 音效 / 保存按鈕 ========== */
const muteBtn = document.getElementById('muteBtn');
muteBtn.textContent = isMuted() ? '🔇' : '🔊';
muteBtn.classList.toggle('off', isMuted());
muteBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  tryUnlockAudio();
  const m = toggleMute();
  muteBtn.textContent = m ? '🔇' : '🔊';
  muteBtn.classList.toggle('off', m);
  showToast(m ? '音效已靜音' : '音效已開啟');
});

const saveBtn = document.getElementById('saveBtn');
saveBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  tryUnlockAudio();
  if (saveGame()) {
    sfx.save();
    showToast('✓ 已保存');
  } else {
    showToast('保存失敗');
  }
});

/* ========== 素材拾取與元素充能 ========== */
setPickupCallback((el) => {
  materials[el]++;
  bumpMaterial(el);
  sfx.pickup();
  addElementalEnergy(el === 'none' ? getActiveCharacter().element : el, 15);
  if (el !== 'none') {
    showToast(`獲得 ${ELEMENT_INFO[el].name}之核 +1`);
  } else {
    showToast('獲得 微光結晶 +1');
  }
  markDirty();
});

/* ========== 角色切換（含 1 秒冷卻） ========== */
let switchCD = 0;
window.__switchCharacter = (i) => {
  if (i === getActiveIndex()) return;
  if (switchCD > 0) {
    showToast(`切換冷卻中 (${switchCD.toFixed(1)}s)`);
    return;
  }
  switchCD = 1.0;
  setActiveIndex(i);
  applyCharacterAppearance(getActiveCharacter());
  updateCharBar();
  sfx.switchChar();
  showToast(`切換至 ${getActiveCharacter().name} · ${ELEMENT_INFO[getActiveCharacter().element].name}`);
  markDirty();
};

/* ========== 元素戰技 (E) 與 元素爆發 (Q) ========== */
function useActiveSkill() {
  const ch = getActiveCharacter();
  const key = ch.element;
  if (!canUseSkill(key)) return;
  const skill = SKILLS[key];
  skillCD[key] = skill.cd;
  spawnSkillEffect(key, player.group.position);
  sfx.skill(key);
  doSkillDamage(player.group.position, skill.radius, skill.damage + getSkillBonus(), skill.element);
  addElementalEnergy(key, skill.energyGain);
}

function useActiveBurst() {
  const ch = getActiveCharacter();
  const key = ch.element;
  if (!canUseBurst(key)) {
    showToast(`${BURSTS[key].name} 能量不足 (${Math.floor(burstEnergy[key])}/${BURSTS[key].energyCost})`);
    return;
  }
  const burst = BURSTS[key];
  burstEnergy[key] = 0;
  player.invuln = Math.max(player.invuln, 1.2);
  spawnBurstEffect(key, player.group.position);
  sfx.skill(key);
  sfx.reaction();
  showToast(`✦ 元素爆發 · ${burst.name}！`);
  doSkillDamage(player.group.position, burst.radius, burst.damage + getSkillBonus() * 2, burst.element);

  if (burst.heal) {
    player.hp = Math.min(player.maxHp, player.hp + burst.heal);
    showToast(`✦ ${burst.name} · 恢復 ${burst.heal} HP`);
  }
  markDirty();
}

/* ========== 按鈕綁定 ========== */
document.getElementById('attackBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); tryUnlockAudio(); tryAttack(); });
document.getElementById('jumpBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); tryUnlockAudio(); tryJumpOrGlide(); });
document.getElementById('skillBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); tryUnlockAudio(); useActiveSkill(); });
document.getElementById('burstBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); tryUnlockAudio(); useActiveBurst(); });
document.getElementById('upgradeBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); openUpgradePanel(); });
document.getElementById('upClose').addEventListener('click', closeUpgradePanel);
document.getElementById('wishBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); openWishPanel(); });
document.getElementById('wishClose').addEventListener('click', closeWishPanel);

document.getElementById('upList').addEventListener('click', (e) => {
  const btn = e.target.closest('.up-btn');
  if (!btn) return;
  setTimeout(() => {
    if (!btn.disabled) sfx.upgrade();
    markDirty();
  }, 10);
});

window.__resetSave = () => {
  if (confirm('確定要重置所有進度嗎？此操作不可復原。')) {
    clearSave();
    location.reload();
  }
};

/* ========== 鍵盤 ========== */
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'KeyU') {
    isUpgradePanelOpen() ? closeUpgradePanel() : openUpgradePanel();
    return;
  }
  if (e.code === 'KeyG') {
    isWishPanelOpen() ? closeWishPanel() : openWishPanel();
    return;
  }
  if (e.code === 'Escape') { closeUpgradePanel(); closeWishPanel(); return; }
  if (isUpgradePanelOpen() || isWishPanelOpen()) return;

  if (e.code === 'Space') tryJumpOrGlide();
  if (e.code === 'KeyJ') tryAttack();
  if (e.code === 'KeyE') useActiveSkill();
  if (e.code === 'KeyQ') useActiveBurst();
  if (e.code === 'KeyM') {
    const m = toggleMute();
    muteBtn.textContent = m ? '🔇' : '🔊';
    muteBtn.classList.toggle('off', m);
  }
  if (e.code === 'Digit1') window.__switchCharacter(0);
  if (e.code === 'Digit2') window.__switchCharacter(1);
  if (e.code === 'Digit3') window.__switchCharacter(2);
  if (e.code === 'Digit4') window.__switchCharacter(3);
});

/* ========== 提示 ========== */
document.getElementById('hint').innerHTML = matchMedia('(pointer: coarse)').matches
  ? '拖曳畫面轉視角 · 左搖桿移動<br>右下：跳 / 攻 / 戰技(E) / 爆發(Q)'
  : 'WASD 移動 · 空白跳 · J 攻 · E 戰技 · Q 爆發<br>1~4 切角色 · G 祈願編隊 · U 升級';

/* ========== 相機 ========== */
const camTarget = new THREE.Vector3();
const camDesired = new THREE.Vector3();
const _tmp = new THREE.Vector3();
let camTargetY = 1.45;

function camOffset(out) {
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  return out.set(Math.sin(cam.yaw) * cp * cam.dist, sp * cam.dist, Math.cos(cam.yaw) * cp * cam.dist);
}

/* ========== 主循環 ========== */
let last = performance.now();
let lastHp = player.hp;
let respawnTimer = 0;
const gotEl = document.getElementById('got');

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const time = now / 1000;

  const paused = isUpgradePanelOpen() || isWishPanelOpen();

  if (!paused) {
    if (switchCD > 0) switchCD = Math.max(0, switchCD - dt);

    if (player.hp <= 0 && respawnTimer <= 0) {
      respawnTimer = 2;
      sfx.death();
      showToast('你倒下了…');
    }
    if (respawnTimer > 0) {
      respawnTimer -= dt;
      if (respawnTimer <= 0) {
        player.hp = player.maxHp;
        player.group.position.set(0, 0, -6);
        player.stamina = player.maxStamina;
        showToast('於七天神像處甦醒！');
        markDirty();
      }
    } else {
      updatePlayer(dt, time);
    }

    updateWorldInteractables(dt, time, player, showToast);
    updateSlimes(dt, time);
    updateSlimeSpawning(dt);
    updateCombat();
    updateSkillCDs(dt);
    updateSkillEffects(dt);
    updateDrops(dt, time, player.group.position);

    if (player.hp < lastHp) {
      const dmg = Math.round(lastHp - player.hp);
      showToast(`受到 ${dmg} 傷害`);
      markDirty();
    }
    lastHp = player.hp;

    for (const c of crystals) {
      if (c.collected) continue;
      c.group.position.y = c.baseY + Math.sin(time * 1.8 + c.phase) * 0.22;
      c.mesh.rotation.y += dt * 1.6;
      c.mesh.rotation.x = Math.sin(time * 0.9 + c.phase) * 0.3;
      c.halo.scale.setScalar(1 + Math.sin(time * 3 + c.phase) * 0.07);
      const dx = c.group.position.x - player.group.position.x;
      const dz = c.group.position.z - player.group.position.z;
      if (dx * dx + dz * dz < 2.4 * 2.4) {
        c.collected = true;
        c.group.visible = false;
        crystalCount++;
        gotEl.textContent = crystalCount;
        materials.none++; // 地圖收集微光結晶直接增加抽卡貨幣！
        bumpMaterial('none');
        sfx.pickup();
        showToast(crystalCount === CRYSTAL_TOTAL ? '✦ 全部結晶收集完成！' : '獲得 微光結晶 +1');
        markDirty();
      }
    }
  }

  camTargetY = THREE.MathUtils.lerp(camTargetY, player.group.position.y + 1.45, 1 - Math.exp(-9 * dt));
  camTarget.set(player.group.position.x, camTargetY, player.group.position.z);
  const targetDist = player.gliding ? 10.4 : 8.8;
  cam.dist = THREE.MathUtils.lerp(cam.dist, targetDist, 1 - Math.exp(-5 * dt));
  camDesired.copy(camTarget).add(camOffset(_tmp));
  if (camDesired.y < 0.9) camDesired.y = 0.9;
  camera.position.lerp(camDesired, 1 - Math.exp(-16 * dt));
  camera.lookAt(camTarget);

  const targetFov = player.sprinting ? 63 : 55;
  if (Math.abs(camera.fov - targetFov) > 0.02) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * dt));
    camera.updateProjectionMatrix();
  }

  sun.position.set(player.group.position.x + 45, 75, player.group.position.z + 30);
  sun.target.position.copy(player.group.position);
  sun.target.updateMatrixWorld();

  updateUI();
  renderer.render(scene, camera);
}
requestAnimationFrame(tick);

/* ========== 離頁保存 ========== */
window.addEventListener('beforeunload', () => { flushSave(); });
window.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushSave();
});

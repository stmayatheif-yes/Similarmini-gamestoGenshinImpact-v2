import * as THREE from 'three';
import { sfx } from './audio.js';
import { player } from './player.js';
import { slimes, damageSlime, applyElementalDamage } from './slime.js';
import { spawnDamageNumber, showReactionText, showToast } from './ui.js';
import { getActiveCharacter } from './characters.js';
import { ATK_BASE, getAtkBonus } from './upgrade.js';
import { campfires } from './world.js';

const ATTACK_RANGE = 2.4;
const ATTACK_HALF_ANGLE = Math.PI / 3;

const _hitPos = new THREE.Vector3();

export function updateCombat() {
  if (player.attacking <= 0) { player.hitDone = false; return; }
  const elapsed = 0.32 - player.attacking;
  if (elapsed >= 0.08 && !player.hitDone) {
    player.hitDone = true;
    doPlayerHit();
  }
}

function checkWorldElementInteract(centerPos, radius, element) {
  for (const cf of campfires) {
    const d = Math.hypot(cf.pos.x - centerPos.x, cf.pos.z - centerPos.z);
    if (d > radius) continue;
    if (element === 'pyro' && !cf.lit) {
      cf.lit = true;
      cf.flame.visible = true;
      showToast('🔥 點燃了營火！靠近可烹飪恢復生命');
    } else if (element === 'hydro' && cf.lit) {
      cf.lit = false;
      cf.flame.visible = false;
      showToast('💧 營火被水元素澆滅了');
    }
  }
}

function applyReactionAoE(source, reaction, damage) {
  const aoeDmg = Math.round(damage * 0.5);
  for (const other of slimes) {
    if (other === source || other.dead) continue;
    const odx = other.group.position.x - source.group.position.x;
    const odz = other.group.position.z - source.group.position.z;
    if (Math.hypot(odx, odz) > 3.5) continue;
    const dir = new THREE.Vector3(odx, 0, odz).normalize();
    damageSlime(other, aoeDmg, dir, 5);
    _hitPos.set(other.group.position.x, other.group.position.y + 1.2, other.group.position.z);
    spawnDamageNumber(_hitPos, aoeDmg, null, reaction.aoeColor);
  }
}

function doPlayerHit() {
  const dir = player.attackDir;
  if (!dir) return;
  const px = player.group.position.x;
  const pz = player.group.position.z;
  const element = getActiveCharacter().element;
  const dmg = ATK_BASE + getAtkBonus();

  checkWorldElementInteract(player.group.position, ATTACK_RANGE + 0.6, element);

  for (const s of slimes) {
    if (s.dead) continue;
    const dx = s.group.position.x - px;
    const dz = s.group.position.z - pz;
    const dist = Math.hypot(dx, dz);
    if (dist > ATTACK_RANGE + 0.6 || dist < 0.01) continue;
    const dot = (dx * dir.x + dz * dir.z) / dist;
    if (Math.acos(Math.max(-1, Math.min(1, dot))) > ATTACK_HALF_ANGLE) continue;

    const result = applyElementalDamage(s, dmg, element, dir);
    sfx.hit();
    _hitPos.set(s.group.position.x, s.group.position.y + 1.2, s.group.position.z);
    spawnDamageNumber(_hitPos, result.finalDamage, element);
    if (result.reaction) {
      showReactionText(_hitPos, result.reaction);
      sfx.reaction();
      if (result.reaction.aoe) applyReactionAoE(s, result.reaction, result.finalDamage);
    }
  }
}

export function doSkillDamage(centerPos, radius, damage, element) {
  checkWorldElementInteract(centerPos, radius, element);

  for (const s of slimes) {
    if (s.dead) continue;
    const dx = s.group.position.x - centerPos.x;
    const dz = s.group.position.z - centerPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > radius) continue;

    const dir = dist > 0.01
      ? new THREE.Vector3(dx, 0, dz).normalize()
      : new THREE.Vector3(0, 0, 1);

    const result = applyElementalDamage(s, damage, element, dir);
    sfx.hitStrong();
    _hitPos.set(s.group.position.x, s.group.position.y + 1.2, s.group.position.z);
    spawnDamageNumber(_hitPos, result.finalDamage, element);
    if (result.reaction) {
      showReactionText(_hitPos, result.reaction);
      sfx.reaction();
      if (result.reaction.aoe) applyReactionAoE(s, result.reaction, result.finalDamage);
    }
  }
}

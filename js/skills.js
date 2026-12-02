import * as THREE from 'three';
import { scene } from './core.js';

export const SKILLS = {
  hydro:   { element: 'hydro',   name: '水波',     cd: 5, radius: 4.5, damage: 18, energyGain: 25, color: 0x3ba9ff },
  pyro:    { element: 'pyro',    name: '火焰爆發', cd: 5, radius: 4.0, damage: 22, energyGain: 25, color: 0xff6b35 },
  cryo:    { element: 'cryo',    name: '冰霜領域', cd: 6, radius: 4.2, damage: 18, energyGain: 25, color: 0x9be8ff },
  electro: { element: 'electro', name: '雷擊',     cd: 5, radius: 4.0, damage: 20, energyGain: 25, color: 0xb967ff },
  anemo:   { element: 'anemo',   name: '高天之歌', cd: 4.5, radius: 5.2, damage: 24, energyGain: 28, color: 0x5ce6b8 },
  geo:     { element: 'geo',     name: '地心岩脊', cd: 5, radius: 4.5, damage: 26, energyGain: 25, color: 0xf4c44e },
  dendro:  { element: 'dendro',  name: '所聞遍計', cd: 4.5, radius: 5.0, damage: 23, energyGain: 28, color: 0x8be04e },
};

export const BURSTS = {
  hydro:   { element: 'hydro',   name: '潮汐涌動', energyCost: 60, radius: 7.5, damage: 45, heal: 28, color: 0x3ba9ff, icon: '🌊' },
  pyro:    { element: 'pyro',    name: '烈焰焚天', energyCost: 60, radius: 7.0, damage: 58, color: 0xff6b35, icon: '☄' },
  cryo:    { element: 'cryo',    name: '極寒風暴', energyCost: 60, radius: 7.5, damage: 48, color: 0x9be8ff, icon: '❄' },
  electro: { element: 'electro', name: '萬雷天牢', energyCost: 60, radius: 7.2, damage: 56, color: 0xb967ff, icon: '🌩' },
  anemo:   { element: 'anemo',   name: '風神之詩', energyCost: 60, radius: 8.5, damage: 62, color: 0x5ce6b8, icon: '🌪' },
  geo:     { element: 'geo',     name: '天動萬象', energyCost: 60, radius: 8.0, damage: 68, color: 0xf4c44e, icon: '🪐' },
  dendro:  { element: 'dendro',  name: '心景幻成', energyCost: 60, radius: 8.5, damage: 60, heal: 20, color: 0x8be04e, icon: '🌳' },
};

export const skillCD = { hydro: 0, pyro: 0, cryo: 0, electro: 0, anemo: 0, geo: 0, dendro: 0 };
export const burstEnergy = { hydro: 0, pyro: 0, cryo: 0, electro: 0, anemo: 0, geo: 0, dendro: 0 };

export function updateSkillCDs(dt) {
  for (const k in skillCD) if (skillCD[k] > 0) skillCD[k] -= dt;
}
export function canUseSkill(key) { return skillCD[key] <= 0; }
export function canUseBurst(key) { return burstEnergy[key] >= BURSTS[key].energyCost; }

export function addElementalEnergy(activeElement, amount) {
  for (const el in burstEnergy) {
    const mult = (el === activeElement) ? 1.0 : 0.6;
    const maxE = BURSTS[el].energyCost;
    burstEnergy[el] = Math.min(maxE, burstEnergy[el] + amount * mult);
  }
}

const effects = [];

export function spawnSkillEffect(key, position) {
  const skill = SKILLS[key];
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.1, 0.2, 40),
    new THREE.MeshBasicMaterial({ color: skill.color, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(position); ring.position.y = 0.15;
  scene.add(ring);

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 16, 12),
    new THREE.MeshBasicMaterial({ color: skill.color, transparent: true, opacity: 0.65 })
  );
  sphere.position.copy(position); sphere.position.y = 1.1;
  scene.add(sphere);

  effects.push({ ring, sphere, maxRadius: skill.radius, t: 0, duration: 0.65 });
}

export function spawnBurstEffect(key, position) {
  const burst = BURSTS[key];
  spawnSkillEffect(key, position);

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.85, 48),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.copy(position); outerRing.position.y = 0.25;
  scene.add(outerRing);

  const dummySphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.1),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  scene.add(dummySphere);

  effects.push({ ring: outerRing, sphere: dummySphere, maxRadius: burst.radius, t: 0, duration: 0.85 });
}

export function updateSkillEffects(dt) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    e.t += dt;
    const p = e.t / e.duration;
    if (p >= 1) {
      scene.remove(e.ring, e.sphere);
      e.ring.geometry.dispose(); e.ring.material.dispose();
      e.sphere.geometry.dispose(); e.sphere.material.dispose();
      effects.splice(i, 1);
      continue;
    }
    e.ring.scale.setScalar(1 + p * e.maxRadius);
    e.ring.material.opacity = 0.95 * (1 - p);
    e.sphere.scale.setScalar(1 + p * 1.4);
    e.sphere.material.opacity = 0.65 * (1 - p);
  }
}

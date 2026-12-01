import * as THREE from 'three';
import { scene } from './core.js';

/* ---------- 地面 ---------- */
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(160, 72).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x63a95e, roughness: 0.96 })
);
ground.receiveShadow = true;
scene.add(ground);

/* ---------- 遠山 ---------- */
const hillMat = new THREE.MeshStandardMaterial({ color: 0x589a54, roughness: 1, flatShading: true });
for (let i = 0; i < 18; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 65 + Math.random() * 80;
  const s = 9 + Math.random() * 15;
  const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), hillMat);
  hill.position.set(Math.cos(a) * r, -s * 0.58, Math.sin(a) * r);
  hill.scale.y = 0.55;
  scene.add(hill);
}

/* ---------- 石頭 ---------- */
const rockMat = new THREE.MeshStandardMaterial({ color: 0x8f98a3, roughness: 1, flatShading: true });
for (let i = 0; i < 30; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 18 + Math.random() * 92;
  const s = 1.1 + Math.random() * 2.3;
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
  rock.position.set(Math.cos(a) * r, s * 0.45, Math.sin(a) * r);
  rock.rotation.set(Math.random(), Math.random(), Math.random());
  rock.castShadow = true;
  rock.receiveShadow = true;
  scene.add(rock);
}

/* ---------- 樹 ---------- */
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 1 });
const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f8a4a, roughness: 0.95, flatShading: true });
for (let i = 0; i < 16; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 26 + Math.random() * 84;
  const h = 2.4 + Math.random() * 2.2;
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, h, 7), trunkMat);
  trunk.position.y = h / 2;
  trunk.castShadow = true;
  g.add(trunk);
  for (let k = 0; k < 2; k++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.7 - k * 0.4, 2.3, 8), leafMat);
    cone.position.y = h + 0.5 + k * 1.15;
    cone.castShadow = true;
    g.add(cone);
  }
  g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  g.rotation.y = Math.random() * Math.PI;
  scene.add(g);
}

/* ---------- 結晶 ---------- */
export const crystals = [];
const crystalGeo = new THREE.OctahedronGeometry(0.42, 0);
const crystalMat = new THREE.MeshStandardMaterial({
  color: 0x9ef0ff, emissive: 0x38d6ff, emissiveIntensity: 1.5,
  roughness: 0.15, metalness: 0.2, flatShading: true
});
const haloGeo = new THREE.SphereGeometry(0.95, 16, 12);
const haloMat = new THREE.MeshBasicMaterial({ color: 0x66e4ff, transparent: true, opacity: 0.16, depthWrite: false });

const COUNT = 14;
for (let i = 0; i < COUNT; i++) {
  const a = (i / COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
  const r = 11 + Math.random() * 81;
  const g = new THREE.Group();
  g.position.set(Math.cos(a) * r, 1.4, Math.sin(a) * r);
  const mesh = new THREE.Mesh(crystalGeo, crystalMat);
  mesh.castShadow = true;
  g.add(mesh);
  const halo = new THREE.Mesh(haloGeo, haloMat);
  g.add(halo);
  scene.add(g);
  crystals.push({ group: g, mesh, halo, baseY: 1.4, phase: Math.random() * Math.PI * 2, collected: false });
}
export const CRYSTAL_TOTAL = COUNT;

/* ---------- 七天神像 / 傳送錨點 ---------- */
export const statue = {
  pos: new THREE.Vector3(0, 0, -10),
  radius: 4.5,
  crystal: null,
};

(function buildStatue() {
  const g = new THREE.Group();
  g.position.copy(statue.pos);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.8, 0.6, 8),
    new THREE.MeshStandardMaterial({ color: 0xd8e2eb, roughness: 0.8 })
  );
  base.position.y = 0.3;
  base.receiveShadow = true;
  g.add(base);

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.75, 2.8, 8),
    new THREE.MeshStandardMaterial({ color: 0xeef5fa, roughness: 0.7 })
  );
  pillar.position.y = 1.9;
  pillar.castShadow = true;
  g.add(pillar);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({ color: 0x66f0ff, emissive: 0x38d6ff, emissiveIntensity: 1.6 })
  );
  gem.position.y = 3.9;
  g.add(gem);
  statue.crystal = gem;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(statue.radius - 0.15, statue.radius, 48),
    new THREE.MeshBasicMaterial({ color: 0x66f0ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);

  scene.add(g);
})();

/* ---------- 野外可互動營火 ---------- */
export const campfires = [];
const campfireCoords = [
  new THREE.Vector3(14, 0, 8),
  new THREE.Vector3(-18, 0, 15),
  new THREE.Vector3(8, 0, -26),
];

campfireCoords.forEach((pos) => {
  const g = new THREE.Group();
  g.position.copy(pos);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.3, 6), woodMat);
    log.position.y = 0.15;
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i / 4) * Math.PI;
    log.castShadow = true;
    g.add(log);
  }

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.1, 8),
    new THREE.MeshBasicMaterial({ color: 0xff6b35, transparent: true, opacity: 0.88 })
  );
  flame.position.y = 0.65;
  flame.visible = false;
  g.add(flame);

  scene.add(g);
  campfires.push({ group: g, pos, flame, lit: false, cookCD: 0 });
});

export function updateWorldInteractables(dt, time, player, onToast) {
  if (statue.crystal) {
    statue.crystal.rotation.y += dt * 1.5;
    statue.crystal.position.y = 3.9 + Math.sin(time * 2.2) * 0.15;
  }
  const distStatue = Math.hypot(player.group.position.x - statue.pos.x, player.group.position.z - statue.pos.z);
  if (distStatue <= statue.radius && player.hp > 0) {
    if (player.hp < player.maxHp) player.hp = Math.min(player.maxHp, player.hp + 25 * dt);
    if (player.stamina < player.maxStamina) player.stamina = Math.min(player.maxStamina, player.stamina + 40 * dt);
  }

  for (const cf of campfires) {
    if (cf.cookCD > 0) cf.cookCD -= dt;
    if (!cf.lit) continue;
    cf.flame.scale.set(
      1 + Math.sin(time * 14) * 0.12,
      1 + Math.cos(time * 11) * 0.18,
      1 + Math.sin(time * 14) * 0.12
    );
    const d = Math.hypot(player.group.position.x - cf.pos.x, player.group.position.z - cf.pos.z);
    if (d < 2.2 && cf.cookCD <= 0 && player.hp < player.maxHp && player.hp > 0) {
      cf.cookCD = 3.0;
      player.hp = Math.min(player.maxHp, player.hp + 20);
      if (onToast) onToast('🍖 營火烹飪完成 · 恢復 20 HP');
    }
  }
}

import * as THREE from 'three';

// Параметры 13 видов рыб (внешний вид, трофей и редкий трофей как в РР4)
export const SPECIES_DATA = {
  'Окунь':    { priceKg: 190, minKg: 0.08, maxKg: 1.85, trophyKg: 1.20, rareKg: 1.65, baitMax: 0.14, body: 0x4d7c0f, belly: 0xfef08a, fin: 0xef4444, stripes: 7, rx: 0.55, ry: 1.05, rz: 2.5, fight: 'shake' },
  'Щука':     { priceKg: 320, minKg: 0.45, maxKg: 11.5, trophyKg: 7.00, rareKg: 10.0, baitMax: 0,    body: 0x3f6212, belly: 0xfef9c3, fin: 0xb45309, stripes: 0, rx: 0.42, ry: 0.65, rz: 3.8, fight: 'dash', teeth: true },
  'Судак':    { priceKg: 520, minKg: 0.50, maxKg: 8.80, trophyKg: 5.50, rareKg: 7.80, baitMax: 0,    body: 0x64748b, belly: 0xf8fafc, fin: 0x94a3b8, stripes: 6, rx: 0.48, ry: 0.80, rz: 3.3, fight: 'heavy' },
  'Берш':     { priceKg: 460, minKg: 0.25, maxKg: 2.10, trophyKg: 1.40, rareKg: 1.85, baitMax: 0,    body: 0x475569, belly: 0xf1f5f9, fin: 0x64748b, stripes: 6, rx: 0.50, ry: 0.85, rz: 3.1, fight: 'heavy' },
  'Налим':    { priceKg: 490, minKg: 0.40, maxKg: 7.20, trophyKg: 4.50, rareKg: 6.30, baitMax: 0,    body: 0x713f12, belly: 0xd6d3d1, fin: 0x854d0e, stripes: 0, rx: 0.52, ry: 0.55, rz: 3.7, fight: 'bottom' },
  'Лещ':      { priceKg: 230, minKg: 0.60, maxKg: 4.60, trophyKg: 3.00, rareKg: 4.10, baitMax: 0,    body: 0x92400e, belly: 0xfde68a, fin: 0x451a03, stripes: 0, rx: 0.34, ry: 1.45, rz: 2.3, fight: 'broadside' },
  'Подлещик': { priceKg: 150, minKg: 0.15, maxKg: 0.59, trophyKg: 0.55, rareKg: 0.58, baitMax: 0,    body: 0x94a3b8, belly: 0xffffff, fin: 0x64748b, stripes: 0, rx: 0.34, ry: 1.40, rz: 2.3, fight: 'broadside' },
  'Плотва':   { priceKg: 140, minKg: 0.06, maxKg: 1.15, trophyKg: 0.80, rareKg: 1.05, baitMax: 0.13, body: 0x64748b, belly: 0xf8fafc, fin: 0xf97316, stripes: 0, rx: 0.45, ry: 1.00, rz: 2.6, fight: 'light' },
  'Язь':      { priceKg: 240, minKg: 0.25, maxKg: 3.40, trophyKg: 2.30, rareKg: 3.00, baitMax: 0,    body: 0x78716c, belly: 0xfef3c7, fin: 0xdc2626, stripes: 0, rx: 0.48, ry: 1.05, rz: 2.7, fight: 'dash' },
  'Уклейка':  { priceKg: 110, minKg: 0.02, maxKg: 0.14, trophyKg: 0.10, rareKg: 0.13, baitMax: 0.14, body: 0xcbd5e1, belly: 0xffffff, fin: 0x94a3b8, stripes: 0, rx: 0.35, ry: 0.72, rz: 3.2, fight: 'light' },
  'Ротан':    { priceKg: 120, minKg: 0.05, maxKg: 0.65, trophyKg: 0.45, rareKg: 0.58, baitMax: 0.13, body: 0x3f3f46, belly: 0xa1a1aa, fin: 0x52525b, stripes: 0, rx: 0.62, ry: 0.85, rz: 2.4, fight: 'shake' },
  'Корюшка':  { priceKg: 420, minKg: 0.03, maxKg: 0.22, trophyKg: 0.16, rareKg: 0.20, baitMax: 0.12, body: 0x38bdf8, belly: 0xf8fafc, fin: 0xbae6fd, stripes: 0, rx: 0.36, ry: 0.70, rz: 3.4, fight: 'light' },
  'Сиг':      { priceKg: 780, minKg: 0.35, maxKg: 3.80, trophyKg: 2.50, rareKg: 3.30, baitMax: 0,    body: 0x64748b, belly: 0xffffff, fin: 0x475569, stripes: 0, rx: 0.44, ry: 0.90, rz: 2.9, fight: 'dash' }
};

export function getTrophyStatus(speciesName, weightKg) {
  const sp = SPECIES_DATA[speciesName] || SPECIES_DATA['Окунь'];
  if (weightKg >= sp.rareKg) return 'rare';
  if (weightKg >= sp.trophyKg) return 'trophy';
  return 'normal';
}

function makeFishTexture(sp, maturity) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  const topColor = new THREE.Color(sp.body).multiplyScalar(1.15 - maturity * 0.32);
  const bellyColor = new THREE.Color(sp.belly);

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#' + topColor.getHexString());
  grad.addColorStop(0.55, maturity > 0.65 ? '#78716c' : '#cbd5e1');
  grad.addColorStop(1, '#' + bellyColor.getHexString());
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  if (sp.stripes > 0) {
    ctx.fillStyle = `rgba(15, 23, 42, ${0.38 + maturity * 0.3})`;
    for (let i = 0; i < sp.stripes; i++) {
      const x = 48 + i * 24;
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 12, 0); ctx.lineTo(x + 6, 85);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  for (let y = 12; y < 116; y += 10) {
    for (let x = 20; x < 236; x += 12) {
      ctx.beginPath(); ctx.arc(x, y, 5, -0.8, 0.8); ctx.stroke();
    }
  }
  return new THREE.CanvasTexture(c);
}

function createFishLabelSprite(speciesName, weightKg) {
  const sp = SPECIES_DATA[speciesName] || SPECIES_DATA['Окунь'];
  const status = getTrophyStatus(speciesName, weightKg);
  const isBaitFish = sp.baitMax > 0 && weightKg <= sp.baitMax;

  const c = document.createElement('canvas');
  c.width = 384; c.height = 96;
  const ctx = c.getContext('2d');

  ctx.fillStyle = status === 'rare' ? 'rgba(15, 23, 42, 0.92)' : 'rgba(10, 18, 28, 0.86)';
  ctx.beginPath(); ctx.roundRect(8, 8, 368, 80, 14); ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = status === 'rare' ? '#38bdf8' : (status === 'trophy' ? '#f59e0b' : 'rgba(148,163,184,0.45)');
  ctx.stroke();

  ctx.textAlign = 'center';
  if (status === 'rare') {
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('✦ РЕДКИЙ ТРОФЕЙ ✦', 192, 34);
  } else if (status === 'trophy') {
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('★ ТРОФЕЙ ★', 192, 34);
  } else if (isBaitFish) {
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Живцовый размер (можно в кан)', 192, 33);
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px sans-serif';
    ctx.fillText('Улов (сними второй рукой)', 192, 33);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 25px sans-serif';
  ctx.fillText(`${speciesName} — ${weightKg.toFixed(3)} кг`, 192, 68);

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  sprite.scale.set(0.38, 0.095, 1);
  return sprite;
}

export function createDetailedFish(speciesName, weightKg) {
  const sp = SPECIES_DATA[speciesName] || SPECIES_DATA['Окунь'];
  const maturity = Math.min(1, Math.max(0, (weightKg - sp.minKg) / Math.max(0.05, sp.maxKg - sp.minKg)));
  const group = new THREE.Group();

  const rx = sp.rx * (0.85 + maturity * 0.35);
  const ry = sp.ry * (0.86 + maturity * 0.34);
  const rz = sp.rz;

  const tex = makeFishTexture(sp, maturity);
  const bodyMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.42, roughness: 0.28 });
  const finMat = new THREE.MeshStandardMaterial({ color: sp.fin, transparent: true, opacity: 0.85, side: THREE.DoubleSide });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.055, 18, 16), bodyMat);
  torso.scale.set(rx, ry, rz);
  group.add(torso);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.085, 14), bodyMat);
  head.rotation.x = Math.PI / 2;
  head.scale.set(rx * 0.95, 1, ry * 0.9);
  head.position.set(0, 0.005, 0.055 * rz + 0.025);
  group.add(head);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.015, 0.055 * rz + 0.01);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.042 * rx, 0.012, 0.045), bodyMat);
  jaw.position.set(0, 0, 0.02);
  jawPivot.add(jaw);
  group.add(jawPivot);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });
  [-1, 1].forEach(side => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), eyeMat);
    eye.position.set(side * 0.028 * rx, 0.016, 0.055 * rz + 0.015);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), pupilMat);
    pupil.position.set(side * 0.005, 0, 0.002);
    eye.add(pupil);
    group.add(eye);
  });

  const dorsal = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.045), finMat);
  dorsal.rotation.y = Math.PI / 2;
  dorsal.position.set(0, 0.055 * ry + 0.015, 0);
  group.add(dorsal);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.055 * rz + 0.01);
  const tailFin = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.075), finMat);
  tailFin.rotation.y = Math.PI / 2;
  tailFin.position.set(0, 0, -0.045);
  tailPivot.add(tailFin);
  group.add(tailPivot);

  const scaleFactor = 0.62 + Math.pow(weightKg, 0.38) * 0.92;
  group.scale.setScalar(scaleFactor);

  const labelSprite = createFishLabelSprite(speciesName, weightKg);
  labelSprite.position.set(0, 0.22 / scaleFactor, 0);
  group.add(labelSprite);

  group.userData = { speciesName, weightKg, sp, trophyStatus: getTrophyStatus(speciesName, weightKg), jawPivot, tailPivot, labelSprite, vy: 0, onIce: false };
  return group;
}

export function updateFishAndLurePhysics({
  dt, t, tipWorld, lineMaxLen,
  lureMesh, lurePos, lureVel, lureInWater,
  caughtFishMesh, fishAttachedToHook, onIceHitSound
}) {
  if (lureMesh && !lureInWater && !fishAttachedToHook) {
    lureVel.y -= 9.81 * dt;
    lurePos.addScaledVector(lureVel, dt);

    if (lurePos.y <= 0.015) {
      if (lureVel.y < -1.2 && onIceHitSound) onIceHitSound();
      lurePos.y = 0.015;
      lureVel.y = 0;
      lureVel.x *= Math.max(0, 1 - 6 * dt);
      lureVel.z *= Math.max(0, 1 - 6 * dt);
    }

    const dist = lurePos.distanceTo(tipWorld);
    if (dist > lineMaxLen) {
      const pullDir = new THREE.Vector3().subVectors(tipWorld, lurePos).normalize();
      lurePos.copy(tipWorld).addScaledVector(pullDir, -lineMaxLen);
      if (lurePos.y < 0.015) lurePos.y = 0.015;
    }
    lureMesh.position.copy(lurePos);
  }

  if (caughtFishMesh && caughtFishMesh.visible && fishAttachedToHook) {
    const ud = caughtFishMesh.userData;
    ud.jawPivot.rotation.x = 0.15 + Math.abs(Math.sin(t * 5.5)) * 0.42;
    ud.tailPivot.rotation.y = Math.sin(t * 16) * 0.45;

    const targetPos = tipWorld.clone().add(new THREE.Vector3(0, -0.28, 0));
    if (targetPos.y <= 0.06) {
      ud.onIce = true;
      caughtFishMesh.position.x += (targetPos.x - caughtFishMesh.position.x) * Math.min(1, 5 * dt);
      caughtFishMesh.position.z += (targetPos.z - caughtFishMesh.position.z) * Math.min(1, 5 * dt);

      ud.vy -= 9.81 * dt;
caughtFishMesh.position.y += ud.vy * dt;
if (caughtFishMesh.position.y <= 0.045) {
caughtFishMesh.position.y = 0.045;
if (Math.sin(t * 7.5) > 0.88) {
ud.vy = 1.45 + Math.random() * 0.6;
if (onIceHitSound) onIceHitSound();
} else {
ud.vy = 0;
}
}
caughtFishMesh.rotation.set(0, Math.sin(t * 9) * 0.5, Math.PI / 2);
} else {
ud.onIce = false;
caughtFishMesh.position.lerp(targetPos, Math.min(1, 10 * dt));
caughtFishMesh.rotation.set(Math.PI / 2, Math.sin(t * 14) * 0.35, 0);
}
}
}
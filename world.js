import * as THREE from 'three';

export const LOCATIONS = [
  { id: 'toshnya', name: 'Река Тошня', radius: 75, sky: 0x8fb8de, ice: 0xdceeff, hummocks: false, island: true,
    spinFish: ['Щука', 'Окунь', 'Налим', 'Язь'], mormFish: ['Лещ', 'Плотва', 'Язь', 'Окунь', 'Подлещик', 'Уклейка'] },
  { id: 'katrom', name: 'Озеро Катромское', radius: 95, sky: 0x7ba4cc, ice: 0xd2e8ff, hummocks: false, island: false,
    spinFish: ['Щука', 'Окунь', 'Судак', 'Налим'], mormFish: ['Лещ', 'Подлещик', 'Плотва', 'Окунь', 'Уклейка'] },
  { id: 'nikolo', name: 'Николо-Катромское', radius: 85, sky: 0xa0c4e4, ice: 0xe3f2ff, hummocks: false, island: false,
    spinFish: ['Щука', 'Окунь', 'Налим', 'Язь'], mormFish: ['Плотва', 'Окунь', 'Подлещик', 'Лещ', 'Ротан'] },
  { id: 'beloe', name: 'Огромное Белое озеро', radius: 260, sky: 0x6b93bd, ice: 0xc8e2fa, hummocks: true, island: false,
    spinFish: ['Судак', 'Щука', 'Окунь', 'Налим', 'Берш'], mormFish: ['Лещ', 'Подлещик', 'Плотва', 'Окунь', 'Язь'] },
  { id: 'ladoga', name: 'Ладожский плёс', radius: 220, sky: 0x5c80a6, ice: 0xc0daf5, hummocks: true, island: true,
    spinFish: ['Судак', 'Окунь', 'Щука', 'Налим'], mormFish: ['Плотва', 'Окунь', 'Лещ', 'Подлещик', 'Корюшка', 'Сиг'] },
  { id: 'rybinka', name: 'Рыбинское вдхр.', radius: 240, sky: 0x769ac0, ice: 0xcfe6fa, hummocks: true, island: false,
    spinFish: ['Судак', 'Берш', 'Щука', 'Окунь', 'Налим'], mormFish: ['Лещ', 'Подлещик', 'Плотва', 'Язь', 'Окунь'] }
];

export const WEATHERS = [
  { id: 'clear', name: 'Ясно -14°C', wind: 0.15, snowRate: 0, fog: 0.006, skyMult: 1.0, biteMult: 0.95 },
  { id: 'cloudy', name: 'Пасмурно -4°C', wind: 0.25, snowRate: 0, fog: 0.009, skyMult: 0.82, biteMult: 1.15 },
  { id: 'snow', name: 'Снегопад -7°C', wind: 0.45, snowRate: 1.0, fog: 0.014, skyMult: 0.72, biteMult: 1.25 },
  { id: 'blizzard', name: 'Метель -18°C', wind: 0.95, snowRate: 2.5, fog: 0.024, skyMult: 0.58, biteMult: 0.65 }
];

export function getDepthAt(locId, x, z) {
  if (locId === 'toshnya') {
    const dIsland = Math.hypot(x - 14, z + 18);
    if (dIsland < 9) return 1.25;
    if (z < -36 && z > -44) return 0.6;
    const bend = Math.sin(z * 0.08) * 10;
    const distCenter = Math.abs(x - bend);
    if (distCenter < 5) return 3.8 + Math.sin(z * 0.15) * 1.1;
    if (distCenter < 11) return 2.25;
    if (distCenter < 17) return 1.2;
    return 0.5;
  }
  if (locId === 'katrom') {
    if (z > 18) return 0.5;
    const dNorth = Math.hypot(x, z + 22), dSouth = Math.hypot(x - 2, z - 4);
    if (dNorth < 11 || dSouth < 9) return 4.2;
    const r = Math.hypot(x * 1.3, z + 8);
    if (r < 22) return 2.3;
    if (r < 30) return 1.3;
    return 0.5;
  }
  if (locId === 'nikolo') {
    if (x < -8 && z > 2) return 0.5;
    const arcDist = Math.abs(Math.hypot(x - 4, z + 6) - 14);
    if (arcDist < 4.5 && z < 8) return 4.0;
    if (x > 2 && z > 0 && z < 26) return 2.2;
    if (Math.hypot(x, z) < 26) return 1.35;
    return 0.5;
  }
  if (locId === 'beloe') {
    const r = Math.hypot(x * 0.9, z + 45);
    if (r < 65) return 5.8 + Math.sin(x * 0.04) * 1.4;
    if (r < 110) return 2.9;
    if (r < 140) return 1.3;
    return 0.5;
  }
  if (locId === 'ladoga') {
    const r = Math.hypot(x, z + 40);
    return r < 50 ? 7.4 : (r < 95 ? 4.2 : (r < 125 ? 1.8 : 0.6));
  }
  const r = Math.hypot(x, z + 45);
  return r < 55 ? 6.2 : (r < 105 ? 3.2 : 1.1);
}

function createRealisticTree(trunkMat, branchMat, snowMat) {
  const tree = new THREE.Group();
  const kind = Math.random();

  if (kind < 0.5) {
    const h = 5.5 + Math.random() * 4.0;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.24, h, 8), trunkMat);
    trunk.position.y = h * 0.5;
    tree.add(trunk);

    const tiers = 8;
    for (let t = 0; t < tiers; t++) {
      const ratio = t / tiers;
      const y = 1.1 + ratio * (h - 1.3);
      const maxR = (1 - ratio * 0.8) * 2.0;
      const count = 6;
      for (let b = 0; b < count; b++) {
        const bGroup = new THREE.Group();
        bGroup.position.set(0, y, 0);
        bGroup.rotation.y = (b / count) * Math.PI * 2 + t * 0.65;
        bGroup.rotation.z = -0.28 - ratio * 0.12;

        const foliage = new THREE.Mesh(new THREE.ConeGeometry(maxR * 0.45, maxR, 6), branchMat);
        foliage.rotation.z = -Math.PI / 2;
        foliage.scale.set(0.45, 1, 0.9);
        foliage.position.set(maxR * 0.48, 0, 0);

        const snowCap = new THREE.Mesh(new THREE.ConeGeometry(maxR * 0.4, maxR * 0.92, 6), snowMat);
        snowCap.rotation.z = -Math.PI / 2;
        snowCap.scale.set(0.28, 1, 0.8);
        snowCap.position.set(maxR * 0.46, 0.09, 0);

        bGroup.add(foliage, snowCap);
        tree.add(bGroup);
      }
    }
  } else if (kind < 0.82) {
    const h = 7.5 + Math.random() * 4.0;
    const pineBark = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.9 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.22, h, 8), pineBark);
    trunk.position.y = h * 0.5;
    tree.add(trunk);

    for (let t = 0; t < 4; t++) {
      const y = h - 2.4 + t * 0.65;
      const r = 1.7 - t * 0.3;
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), branchMat);
      crown.scale.set(1, 0.55, 1);
      crown.position.y = y;
      const snowTop = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.92, 1), snowMat);
      snowTop.scale.set(1, 0.35, 1);
      snowTop.position.y = y + 0.22;
      tree.add(crown, snowTop);
    }
  } else {
    const h = 5.0 + Math.random() * 3.0;
    const birchMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.15, h, 8), birchMat);
    trunk.position.y = h * 0.5;
    tree.add(trunk);

    for (let b = 0; b < 6; b++) {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.035, 1.8, 5), snowMat);
      branch.position.set(0, h * (0.45 + b * 0.09), 0);
      branch.rotation.set(0.45, b * 1.1, 0.5);
      tree.add(branch);
    }
  }
  return tree;
}

function createReedCluster(reedMat, plumeMat, cattailMat) {
  const cluster = new THREE.Group();
  const stalks = 7 + Math.floor(Math.random() * 8);

  for (let i = 0; i < stalks; i++) {
    const h = 1.15 + Math.random() * 0.75;
    const ox = (Math.random() - 0.5) * 0.65;
    const oz = (Math.random() - 0.5) * 0.65;
    const tiltX = (Math.random() - 0.5) * 0.22;
    const tiltZ = (Math.random() - 0.5) * 0.22;

    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.018, h, 5), reedMat);
    stalk.position.set(ox, h * 0.5, oz);
    stalk.rotation.set(tiltX, 0, tiltZ);
    cluster.add(stalk);

    if (Math.random() < 0.6) {
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.22, 6), plumeMat);
      plume.position.set(ox + tiltZ * h * 0.4, h + 0.06, oz - tiltX * h * 0.4);
      plume.rotation.set(tiltX * 1.3, Math.random() * 3, tiltZ * 1.3);
      cluster.add(plume);
    } else {
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 7), cattailMat);
      head.position.set(ox + tiltZ * h * 0.35, h - 0.12, oz - tiltX * h * 0.35);
      head.rotation.set(tiltX, 0, tiltZ);
      cluster.add(head);
    }
  }
  return cluster;
}

function createIceSnag(woodMat, snowMat, scale) {
  const snag = new THREE.Group();
  const mainLog = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.16 * scale, 1.8 * scale, 7), woodMat);
  mainLog.position.set(0, 0.55 * scale, 0);
  mainLog.rotation.set(0.45, Math.random() * Math.PI, 0.35);
  snag.add(mainLog);

  for (let b = 0; b < 4; b++) {
    const bLen = (0.65 + Math.random() * 0.55) * scale;
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.02 * scale, 0.055 * scale, bLen, 6), woodMat);
    const y = (0.25 + b * 0.22) * scale;
    branch.position.set(0, y, 0);
    branch.rotation.set(0.5 + Math.random() * 0.4, b * 1.6, 0.45 + Math.random() * 0.3);

    const snowLine = new THREE.Mesh(new THREE.BoxGeometry(0.04 * scale, bLen * 0.85, 0.03 * scale), snowMat);
    snowLine.position.set(0, 0, 0.03 * scale);
    branch.add(snowLine);
    snag.add(branch);
  }
  return snag;
}
function createWalkInBuilding({ x, z, rotY, title, wallColor, signBg, type }) {
  const b = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.85 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });

  const W = 5.4, D = 4.8, H = 3.0;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), floorMat);
  floor.position.y = 0.06;
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), floorMat);
  ceiling.position.y = H;

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.2), wallMat);
  backWall.position.set(0, H / 2, -D / 2);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, H, D), wallMat);
  leftWall.position.set(-W / 2, H / 2, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, H, D), wallMat);
  rightWall.position.set(W / 2, H / 2, 0);

  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(2.0, H, 0.2), wallMat);
  frontLeft.position.set(-1.7, H / 2, D / 2);
  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(2.0, H, 0.2), wallMat);
  frontRight.position.set(1.7, H / 2, D / 2);
  const frontTop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.2), wallMat);
  frontTop.position.set(0, H - 0.35, D / 2);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 1.5, 4), roofMat);
  roof.position.y = H + 0.75; roof.rotation.y = Math.PI / 4;
  const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(4.05, 0.5, 4), snowMat);
  roofSnow.position.y = H + 1.28; roofSnow.rotation.y = Math.PI / 4;

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.05, 0.75), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 }));
  counter.position.set(0, 0.55, -1.35);
  const lamp = new THREE.PointLight(0xfef08a, 1.4, 8);
  lamp.position.set(0, 2.5, 0);

  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const cx = c.getContext('2d'); cx.fillStyle = signBg; cx.fillRect(0, 0, 512, 128);
  cx.strokeStyle = '#fff'; cx.lineWidth = 6; cx.strokeRect(6, 6, 500, 116);
  cx.fillStyle = '#fff'; cx.font = 'bold 34px sans-serif'; cx.textAlign = 'center';
  cx.fillText(title, 256, 76);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
  sign.position.set(0, 2.68, D / 2 + 0.14);

  b.add(floor, ceiling, backWall, leftWall, rightWall, frontLeft, frontRight, frontTop, roof, roofSnow, counter, lamp, sign);
  b.position.set(x, 0, z);
  b.rotation.y = rotY;
  b.userData = { type, title, counterWorld: new THREE.Vector3(0, 1.1, -1.35) };
  return b;
}

function createBuranSnowmobile() {
  const buran = new THREE.Group();
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.38, metalness: 0.15 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.42, roughness: 0.1 });

  [-0.26, 0.26].forEach(tx => {
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 1.65), blackMat);
    track.position.set(tx, 0.15, -0.25);
    buran.add(track);
  });

  const tunnel = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.16, 1.75), whiteMat);
  tunnel.position.set(0, 0.34, -0.25);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 1.05), seatMat);
  seat.position.set(0, 0.52, -0.22);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.32, 0.12), seatMat);
  backrest.position.set(0, 0.72, -0.72);
  buran.add(tunnel, seat, backrest);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.48, 1.05), orangeMat);
  hood.position.set(0, 0.52, 0.68);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.34, 0.42), orangeMat);
  nose.rotation.x = 0.35;
  nose.position.set(0, 0.42, 1.25);
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.48), glassMat);
  windshield.rotation.x = -0.35;
  windshield.position.set(0, 0.94, 0.32);

  const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.05), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  headlight.position.set(0, 0.54, 1.38);
  const spotLight = new THREE.SpotLight(0xfffbeb, 0, 45, 0.65, 0.4);
  spotLight.position.set(0, 0.58, 1.42);
  spotLight.target.position.set(0, 0.1, 14);
  buran.add(hood, nose, windshield, headlight, spotLight, spotLight.target);

  const steerPivot = new THREE.Group();
  steerPivot.position.set(0, 0, 1.15);
  const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.78, 10), blackMat);
  strut.position.y = 0.42;
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.74, 10), blackMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.82, -0.78);
  const singleSki = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 1.25), blackMat);
  singleSki.position.set(0, 0.03, 0.12);
  const skiTip = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.25), blackMat);
  skiTip.rotation.x = -0.45;
  skiTip.position.set(0, 0.09, 0.82);
  steerPivot.add(strut, handlebar, singleSki, skiTip);
  buran.add(steerPivot);

  const drawbar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.85), blackMat);
  drawbar.position.set(0, 0.24, -1.45);
  const sledTub = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 1.55), blackMat);
  sledTub.position.set(0, 0.18, -2.55);
  buran.add(drawbar, sledTub);

  return { group: buran, steerPivot, spotLight };
}
export function createWorld(scene) {
  const ambientLight = new THREE.HemisphereLight(0xffffff, 0x4b6e91, 1.2);
  const sunLight = new THREE.DirectionalLight(0xfff7eb, 1.2);
  sunLight.position.set(30, 45, 20);
  scene.add(ambientLight, sunLight);

  const snowCan = document.createElement('canvas'); snowCan.width = 256; snowCan.height = 256;
  const sCtx = snowCan.getContext('2d');
  sCtx.fillStyle = '#e8f4ff'; sCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const v = 220 + Math.floor(Math.random() * 35);
    sCtx.fillStyle = 'rgb(' + v + ',' + (v + 5) + ',255)';
    sCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const snowTex = new THREE.CanvasTexture(snowCan);
  snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping;
  snowTex.repeat.set(70, 70);

  const iceMat = new THREE.MeshStandardMaterial({ map: snowTex, color: 0xdceeff, roughness: 0.62 });
  const iceField = new THREE.Mesh(new THREE.CircleGeometry(340, 80), iceMat);
  iceField.rotation.x = -Math.PI / 2;
  scene.add(iceField);

  const snowCount = 1800;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 60;
    snowPos[i * 3 + 1] = Math.random() * 18;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 60;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowParticles = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.85 }));
  scene.add(snowParticles);

  const buildings = [
    createWalkInBuilding({ x: -8.5, z: 11.5, rotY: 0.3, title: 'РЫБОЛОВНЫЙ МАГАЗИН', wallColor: 0x78350f, signBg: '#0369a1', type: 'tackle' }),
    createWalkInBuilding({ x: -2.2, z: 12.5, rotY: 0.08, title: 'РЫБНЫЙ РЫНОК', wallColor: 0x713f12, signBg: '#15803d', type: 'market' }),
    createWalkInBuilding({ x: 4.2, z: 12.5, rotY: -0.1, title: 'КАФЕ «У ЛУНКИ»', wallColor: 0x92400e, signBg: '#d97706', type: 'cafe' }),
    createWalkInBuilding({ x: 10.5, z: 11.0, rotY: -0.35, title: 'ПРОКАТ БУРАНОВ', wallColor: 0x374151, signBg: '#b91c1c', type: 'rental' })
  ];
  buildings.forEach(b => scene.add(b));

  const buran = createBuranSnowmobile();
  buran.group.position.set(8.5, 0, 5.5);
  buran.group.rotation.y = Math.PI;
  scene.add(buran.group);

  let fishSchools = [];
  let snags = [];
  const envGroup = new THREE.Group();
  scene.add(envGroup);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.9 });
  const branchMat = new THREE.MeshStandardMaterial({ color: 0x163824, roughness: 0.8 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.65 });
  const reedMat = new THREE.MeshStandardMaterial({ color: 0xb59b6d });
  const plumeMat = new THREE.MeshStandardMaterial({ color: 0xe7d5b0, roughness: 0.9 });
  const cattailMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.95 });
  const snagWoodMat = new THREE.MeshStandardMaterial({ color: 0x291d14, roughness: 0.95 });
  const hummockMat = new THREE.MeshStandardMaterial({ color: 0xa5d8ff, roughness: 0.2 });

  function rebuildLocation(locIdx) {
    const loc = LOCATIONS[locIdx];
    while (envGroup.children.length) envGroup.remove(envGroup.children[0]);
    iceMat.color.setHex(loc.ice);

    const shoreBank = new THREE.Mesh(new THREE.BoxGeometry(loc.radius * 2.2, 1.4, 38), snowCapMat);
    shoreBank.position.set(0, 0.5, 28);
    envGroup.add(shoreBank);

    const treeCount = loc.radius > 150 ? 105 : 80;
    for (let i = 0; i < treeCount; i++) {
      const a = (i / treeCount) * Math.PI * 2;
      const dist = (a > 0.25 && a < 2.9) ? 19 + Math.random() * 24 : loc.radius * 0.48 + Math.random() * 24;
      const tree = createRealisticTree(trunkMat, branchMat, snowCapMat);
      tree.position.set(Math.cos(a) * dist, 0, Math.sin(a) * dist);
      tree.rotation.y = Math.random() * Math.PI * 2;
      envGroup.add(tree);
    }

    for (let i = 0; i < 65; i++) {
      const rx = (Math.random() - 0.5) * 56;
      const rz = 4.5 + Math.random() * 7.5;
      const clump = createReedCluster(reedMat, plumeMat, cattailMat);
      clump.position.set(rx, 0, rz);
      envGroup.add(clump);
    }

    if (loc.island) {
      const isl = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 8.8, 1.5, 18), snowCapMat);
      isl.position.set(14, 0.65, -18);
      envGroup.add(isl);

      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        const clump = createReedCluster(reedMat, plumeMat, cattailMat);
        clump.position.set(14 + Math.cos(a) * 8.6, 0, -18 + Math.sin(a) * 8.6);
        envGroup.add(clump);
      }
    }

    if (loc.hummocks) {
      for (let i = 0; i < 45; i++) {
        const hx = (Math.random() - 0.5) * 160, hz = -16 - Math.random() * 150;
        const slab = new THREE.Mesh(new THREE.BoxGeometry(1.5 + Math.random() * 2.2, 0.75 + Math.random() * 1.1, 0.35), hummockMat);
        slab.position.set(hx, 0.35, hz);
        slab.rotation.set(0.35, Math.random() * 3, 0.25);
        envGroup.add(slab);
      }
    }

    fishSchools = [];
    for (let s = 0; s < 26; s++) {
      const sx = (Math.random() - 0.5) * (loc.radius * 0.85);
      const sz = 4 - Math.random() * (loc.radius * 0.65);
      const d = getDepthAt(loc.id, sx, sz);

      let speciesPool;
      let sizeBias;
      if (d < 1.5) {
        speciesPool = loc.mormFish.filter(f => ['Плотва', 'Окунь', 'Уклейка', 'Ротан'].includes(f));
        if (loc.spinFish.includes('Щука') && Math.random() < 0.35) speciesPool.push('Щука');
        sizeBias = 0.15;
      } else if (d < 3.0) {
        speciesPool = [...loc.mormFish, ...loc.spinFish].filter(f => ['Окунь', 'Подлещик', 'Плотва', 'Язь', 'Щука'].includes(f));
        sizeBias = 0.5;
      } else {
        speciesPool = [...loc.mormFish, ...loc.spinFish].filter(f => ['Лещ', 'Судак', 'Берш', 'Налим', 'Сиг', 'Корюшка'].includes(f));
        sizeBias = 0.85;
      }
      if (!speciesPool.length) speciesPool = loc.mormFish;
      const species = speciesPool[Math.floor(Math.random() * speciesPool.length)];
      fishSchools.push({ x: sx, z: sz, depth: d, species, sizeBias, count: 3 + Math.floor(Math.random() * 7), fedTimer: 0 });
    }

    snags = [];
    for (let k = 0; k < 16; k++) {
      const kx = (Math.random() - 0.5) * (loc.radius * 0.72);
      const kz = -3 - Math.random() * (loc.radius * 0.58);
      const d = getDepthAt(loc.id, kx, kz);
      const size = 0.75 + Math.random() * 1.15;
      const sticksOut = size > 1.35 || d < 2.2;

      if (sticksOut) {
        const snagMesh = createIceSnag(snagWoodMat, snowCapMat, size);
        snagMesh.position.set(kx, 0, kz);
        envGroup.add(snagMesh);
      }
      snags.push({ x: kx, z: kz, radius: 1.15 * size, sticksOut, size });
    }
  }

  let gameMinutes = 8 * 60 + 15;
  let weatherIdx = 0;
  let weatherTimer = 0;

  function update({ dt, playerPos, groundbaitPoint }) {
    gameMinutes = (gameMinutes + dt * 24) % (24 * 60);
    const hh = Math.floor(gameMinutes / 60);
    const mm = Math.floor(gameMinutes % 60);
    const timeStr = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');

    weatherTimer += dt;
    if (weatherTimer > 240) {
      weatherTimer = 0;
      weatherIdx = (weatherIdx + 1) % WEATHERS.length;
    }
    const weather = WEATHERS[weatherIdx];

    const dayAngle = ((gameMinutes / (24 * 60)) - 0.25) * Math.PI * 2;
    const sunHeight = Math.sin(dayAngle);
    const daylight = Math.max(0.14, Math.min(1.0, (sunHeight + 0.35) * 1.15)) * weather.skyMult;

    const baseSky = new THREE.Color(0x7ba4cc).multiplyScalar(daylight);
    if (hh >= 16 && hh <= 19) baseSky.lerp(new THREE.Color(0xd97706), 0.25);
    scene.background = baseSky;
    scene.fog = new THREE.FogExp2(baseSky.getHex(), weather.fog);
    ambientLight.intensity = 0.25 + daylight * 1.05;
    sunLight.intensity = Math.max(0, sunHeight) * 1.3 * weather.skyMult;

    const posArr = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      if (weather.snowRate <= 0) {
        posArr[i * 3 + 1] = -10;
      } else {
        if (posArr[i * 3 + 1] < 0) posArr[i * 3 + 1] = 14;
        posArr[i * 3] += weather.wind * 2.8 * dt;
        posArr[i * 3 + 1] -= (1.4 + weather.snowRate * 0.9) * dt;
        if (Math.abs(posArr[i * 3] - playerPos.x) > 28) posArr[i * 3] = playerPos.x + (Math.random() - 0.5) * 50;
        if (Math.abs(posArr[i * 3 + 2] - playerPos.z) > 28) posArr[i * 3 + 2] = playerPos.z + (Math.random() - 0.5) * 50;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;

    if (groundbaitPoint && groundbaitPoint.timer > 0) {
      groundbaitPoint.timer -= dt;
      fishSchools.forEach(sc => {
        if (['Лещ', 'Подлещик', 'Плотва', 'Уклейка', 'Язь', 'Сиг'].includes(sc.species)) {
          const dist = Math.hypot(sc.x - groundbaitPoint.x, sc.z - groundbaitPoint.z);
          if (dist < 14 && dist > 0.3) {
            sc.x += ((groundbaitPoint.x - sc.x) / dist) * 0.18 * dt;
            sc.z += ((groundbaitPoint.z - sc.z) / dist) * 0.18 * dt;
            sc.fedTimer = 60;
          }
        }
      });
    }

    return {
      timeStr,
      hour: hh,
      isNight: hh >= 20 || hh < 6,
      isMiddaySlump: hh >= 12 && hh <= 15,
      weather,
      fishSchools,
      snags
    };
  }

  rebuildLocation(0);
  return {
    buildings,
    buran,
    rebuildLocation,
    update,
    getState: () => ({ fishSchools, snags, weather: WEATHERS[weatherIdx] })
  };
}

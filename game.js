import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 400);
const playerRig = new THREE.Group();
playerRig.add(camera);
scene.add(playerRig);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

const locations = [
  { id: 'toshnya', name: 'Река Тошня', radius: 65, sky: 0x8fb8de, ice: 0xdceeff, hummocks: false, island: true,
    spinFish: ['Щука', 'Окунь', 'Налим', 'Язь'], mormFish: ['Лещ', 'Плотва', 'Язь', 'Окунь', 'Подлещик', 'Уклейка'] },
  { id: 'katrom', name: 'Озеро Катромское', radius: 95, sky: 0x7ba4cc, ice: 0xd2e8ff, hummocks: false, island: false,
    spinFish: ['Щука', 'Окунь', 'Судак', 'Налим'], mormFish: ['Лещ', 'Подлещик', 'Плотва', 'Окунь', 'Уклейка'] },
  { id: 'forest', name: 'Лесной залив', radius: 80, sky: 0xa0c4e4, ice: 0xe3f2ff, hummocks: false, island: false,
    spinFish: ['Щука', 'Окунь', 'Налим', 'Язь'], mormFish: ['Плотва', 'Окунь', 'Подлещик', 'Лещ', 'Ротан'] },
  { id: 'beloe', name: 'Огромное Белое озеро', radius: 260, sky: 0x6b93bd, ice: 0xc8e2fa, hummocks: true, island: false,
    spinFish: ['Судак', 'Щука', 'Окунь', 'Налим', 'Берш'], mormFish: ['Лещ', 'Подлещик', 'Плотва', 'Окунь', 'Язь'] },
  { id: 'ladoga', name: 'Ладожский плёс', radius: 220, sky: 0x5c80a6, ice: 0xc0daf5, hummocks: true, island: true,
    spinFish: ['Судак', 'Окунь', 'Щука', 'Налим'], mormFish: ['Плотва', 'Окунь', 'Лещ', 'Подлещик'] },
  { id: 'rybinka', name: 'Рыбинское вдхр.', radius: 240, sky: 0x769ac0, ice: 0xcfe6fa, hummocks: true, island: false,
    spinFish: ['Судак', 'Берш', 'Щука', 'Окунь', 'Налим'], mormFish: ['Лещ', 'Подлещик', 'Плотва', 'Язь', 'Окунь'] }
];

const fishPrices = { 'Судак': 320, 'Щука': 240, 'Налим': 290, 'Лещ': 180, 'Язь': 190, 'Берш': 260, 'Окунь': 150, 'Подлещик': 120, 'Плотва': 100, 'Уклейка': 80, 'Ротан': 70 };
const sonarsList = ['Практик 6М', 'Практик 8', 'Практик 8 MAX', 'Garmin Panoptix'];
const boxesList = [{ name: 'Ящик 10 л', cap: 5, bonus: 1.0, w: 0.34 }, { name: 'Спутник 19 л', cap: 12, bonus: 1.15, w: 0.42 }, { name: 'Термоящик 30 л', cap: 25, bonus: 1.35, w: 0.52 }];
const luresSpin = ['Виб Попугай 32г', 'Раттлин 28г', 'Балансир 18г', 'Блесна-трубка'];
const luresMorm = ['Уралка с мотылём', 'Чёртик вольфрам', 'Гвоздешарик', 'Мормышка с опарышем'];

let locIdx = 0, sonarIdx = 0, boxIdx = 0, rodType = 'spin', lureIdx = 0, boxOpen = false;
let money = 500, sack = [], sledRented = false, onSled = false;

function getDepthAt(x, z) {
  const id = locations[locIdx].id;
  if (id === 'toshnya') {
    const dIsland = Math.hypot(x - 14, z + 18);
    if (dIsland < 9) return 1.25; // Красная протока вокруг острова 1-1.5м
    const bend = Math.sin(z * 0.08) * 10;
    const distCenter = Math.abs(x - bend);
    if (distCenter < 5) return 3.8 + Math.sin(z * 0.15) * 1.1; // Синяя яма 3-5м
    if (distCenter < 11) return 2.25; // Голубой стол 2-2.5м
    if (distCenter < 17) return 1.2; // Красный полив 1-1.5м
    return 0.5; // Жёлтая мель 0.5м
  }
  if (id === 'katrom') {
    if (z > 18) return 0.5; // Жёлтый южный залив 0.5м
    const dNorth = Math.hypot(x, z + 22), dSouth = Math.hypot(x - 2, z - 4);
    if (dNorth < 11 || dSouth < 9) return 4.1; // Две синие ямы 3-5м
    const r = Math.hypot(x * 1.3, z + 8);
    if (r < 22) return 2.3; // Голубой стол
    if (r < 30) return 1.3; // Красная бровка
    return 0.5;
  }
  if (id === 'forest') {
    if (x < -8 && z > 2) return 0.5; // Юго-западное мелководье 0.5м
    const arcDist = Math.abs(Math.hypot(x - 4, z + 6) - 14);
    if (arcDist < 4.5 && z < 8) return 3.9; // Дугообразная синяя яма 3-5м
    if (x > 2 && z > 0 && z < 26) return 2.2; // Голубой южный рукав
    if (Math.hypot(x, z) < 26) return 1.35; // Красный северный полив
    return 0.5;
  }
  if (id === 'beloe') {
    const r = Math.hypot(x * 0.9, z + 35);
    if (r < 55) return 5.6 + Math.sin(x * 0.05) * 1.4; // Огромная синяя чаша 4-7м
    if (r < 95) return 2.8; // Широкий бирюзовый стол 2-3.5м
    if (r < 120) return 1.3; // Красный свал 1-1.5м
    return 0.5; // Жёлтый берег 0.5м
  }
  if (id === 'ladoga') {
    const r = Math.hypot(x, z + 30);
    return r < 45 ? 7.4 : (r < 85 ? 4.2 : (r < 115 ? 1.8 : 0.6));
  }
  const r = Math.hypot(x, z + 35);
  return r < 50 ? 6.1 : (r < 95 ? 3.1 : 1.1);
}

scene.background = new THREE.Color(locations[0].sky);
scene.fog = new THREE.FogExp2(locations[0].sky, 0.009);
scene.add(new THREE.HemisphereLight(0xffffff, 0x4b6e91, 1.35));
const sun = new THREE.DirectionalLight(0xfff7eb, 1.25);
sun.position.set(25, 40, 18);
scene.add(sun);

const snowCan = document.createElement('canvas');
snowCan.width = 256; snowCan.height = 256;
const sCtx = snowCan.getContext('2d');
sCtx.fillStyle = '#e8f4ff'; sCtx.fillRect(0, 0, 256, 256);
for (let i = 0; i < 4500; i++) {
  const v = 225 + Math.floor(Math.random() * 30);
  sCtx.fillStyle = `rgb(${v},${v + 5},255)`;
  sCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
}
const snowTex = new THREE.CanvasTexture(snowCan);
snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping;
snowTex.repeat.set(65, 65);

const iceMat = new THREE.MeshStandardMaterial({ map: snowTex, color: locations[0].ice, roughness: 0.55 });
const iceField = new THREE.Mesh(new THREE.CircleGeometry(320, 72), iceMat);
iceField.rotation.x = -Math.PI / 2;
scene.add(iceField);
// Окружение: многоярусные ели, камыши, торосы и 3 здания базы на берегу
const envGroup = new THREE.Group();
scene.add(envGroup);
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b281c });
const needlesMat = new THREE.MeshStandardMaterial({ color: 0x183624 });
const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff });
const reedMat = new THREE.MeshStandardMaterial({ color: 0xb59b6d });
const hummockMat = new THREE.MeshStandardMaterial({ color: 0xa5d8ff, roughness: 0.2, metalness: 0.1 });

function makeSign(text, bg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const cx = c.getContext('2d'); cx.fillStyle = bg; cx.fillRect(0, 0, 512, 128);
  cx.strokeStyle = '#fff'; cx.lineWidth = 6; cx.strokeRect(6, 6, 500, 116);
  cx.fillStyle = '#fff'; cx.font = 'bold 36px sans-serif'; cx.textAlign = 'center';
  cx.fillText(text, 256, 76);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) });
}

function buildBuilding(x, z, rotY, title, wallColor, signBg) {
  const b = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.7, 3.4), new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.85 }));
  walls.position.y = 1.35;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.5, 4), new THREE.MeshStandardMaterial({ color: 0x334155 }));
  roof.position.y = 3.45; roof.rotation.y = Math.PI / 4;
  const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(3.15, 0.5, 4), snowCapMat);
  roofSnow.position.y = 3.98; roofSnow.rotation.y = Math.PI / 4;
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  win.position.set(-1.1, 1.5, 1.72);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 0.1), new THREE.MeshStandardMaterial({ color: 0x451a03 }));
  door.position.set(0.8, 1.0, 1.71);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), makeSign(title, signBg));
  sign.position.set(0, 2.45, 1.75);
  b.add(walls, roof, roofSnow, win, door, sign);
  b.position.set(x, 0, z); b.rotation.y = rotY;
  return b;
}

// 3 здания на берегу (у выхода на лёд)
const shopTackle = buildBuilding(-6.5, 9.5, 0.35, 'РЫБОЛОВНЫЙ МАГАЗИН', 0x78350f, '#0369a1');
const shopFish = buildBuilding(0, 10.5, 0, 'РЫБНЫЙ МАГАЗИН', 0x713f12, '#15803d');
const shopRental = buildBuilding(6.5, 9.5, -0.35, 'ПРОКАТ СНЕГОХОДОВ', 0x374151, '#b91c1c');
scene.add(shopTackle, shopFish, shopRental);

function rebuildEnvironment() {
  while (envGroup.children.length) envGroup.remove(envGroup.children[0]);
  const loc = locations[locIdx];
  scene.background.setHex(loc.sky);
  scene.fog.color.setHex(loc.sky);
  iceMat.color.setHex(loc.ice);

  // Береговой снег позади базы и лес по периметру
  const shoreBank = new THREE.Mesh(new THREE.BoxGeometry(loc.radius * 2.2, 1.2, 35), snowCapMat);
  shoreBank.position.set(0, 0.4, 24);
  envGroup.add(shoreBank);

  const treeCount = loc.radius > 150 ? 110 : 85;
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2;
    const dist = (a > 0.3 && a < 2.8) ? 16 + Math.random() * 25 : loc.radius * 0.45 + Math.random() * 25;
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 2.2, 6), trunkMat);
    trunk.position.y = 1.1; tree.add(trunk);
    for (let t = 0; t < 3; t++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2 - t * 0.45, 2.6, 7), needlesMat);
      cone.position.y = 2.4 + t * 1.4;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.7 - t * 0.35, 1.1, 7), snowCapMat);
      cap.position.y = 3.1 + t * 1.4;
      tree.add(cone, cap);
    }
    tree.position.set(Math.cos(a) * dist, 0, Math.sin(a) * dist);
    envGroup.add(tree);
  }

  // Камыши на мелководье
  for (let i = 0; i < 45; i++) {
    const rx = (Math.random() - 0.5) * 40, rz = 4 + Math.random() * 6;
    const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 1.1 + Math.random() * 0.5, 5), reedMat);
    reed.position.set(rx, 0.55, rz);
    envGroup.add(reed);
  }

  // Остров для Тошни и Ладоги
  if (loc.island) {
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 8.5, 1.4, 16), snowCapMat);
    isl.position.set(14, 0.6, -18);
    envGroup.add(isl);
  }

  // Ледяные торосы для Белого озера, Ладоги и Рыбинки
  if (loc.hummocks) {
    for (let i = 0; i < 40; i++) {
      const hx = (Math.random() - 0.5) * 140, hz = -15 - Math.random() * 140;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.4 + Math.random() * 2, 0.7 + Math.random() * 1.1, 0.35), hummockMat);
      slab.position.set(hx, 0.35, hz);
      slab.rotation.set(0.35, Math.random() * 3, 0.25);
      envGroup.add(slab);
    }
  }
}
rebuildEnvironment();

// Лунка
const holePos = new THREE.Vector3(0, 0.005, -0.55);
const snowMound = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 10, 28), snowCapMat);
snowMound.rotation.x = Math.PI / 2; snowMound.scale.set(1, 1, 0.45); snowMound.position.copy(holePos);
const waterHole = new THREE.Mesh(new THREE.CircleGeometry(0.088, 32), new THREE.MeshStandardMaterial({ color: 0x051524, roughness: 0.08, metalness: 0.9 }));
waterHole.rotation.x = -Math.PI / 2; waterHole.position.set(0, 0.008, -0.55);
scene.add(snowMound, waterHole);

// Интерактивный открывающийся ящик (3 объёма)
const tackleBox = new THREE.Group();
const boxBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.26), new THREE.MeshStandardMaterial({ color: 0x266b2b, roughness: 0.6 }));
boxBody.position.y = 0.16;
const boxLidPivot = new THREE.Group();
boxLidPivot.position.set(0, 0.32, -0.13);
const boxLid = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.07, 0.28), new THREE.MeshStandardMaterial({ color: 0x1b4f1f, roughness: 0.5 }));
boxLid.position.set(0, 0.035, 0.13);
boxLidPivot.add(boxLid);
const innerTray = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.22), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
innerTray.position.y = 0.305;
tackleBox.add(boxBody, boxLidPivot, innerTray);
tackleBox.position.set(0.48, 0, -0.45); tackleBox.rotation.y = -0.35;
scene.add(tackleBox);

// Спиннинг (без кивка) и Балалайка (с кивком)
const rod = new THREE.Group();
const corkMat = new THREE.MeshStandardMaterial({ color: 0xc88d55, roughness: 0.85 });
const spinGroup = new THREE.Group();
const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.18, 12), corkMat); grip.rotation.x = Math.PI / 2;
const reelSpool = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.024, 18), new THREE.MeshStandardMaterial({ color: 0xd9b036, metalness: 0.75 }));
reelSpool.rotation.z = Math.PI / 2; reelSpool.position.set(0, -0.038, -0.02);
const reelHandle = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.045, 0.01), new THREE.MeshStandardMaterial({ color: 0x111111 }));
reelHandle.position.set(0.018, -0.038, -0.02);
const blank = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0065, 0.5, 10), new THREE.MeshStandardMaterial({ color: 0x15171a }));
blank.rotation.x = Math.PI / 2; blank.position.set(0, 0.003, -0.33);
spinGroup.add(grip, reelSpool, reelHandle, blank);

const mormGroup = new THREE.Group();
const balalaika = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.022, 18), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
balalaika.rotation.z = Math.PI / 2;
const mormWhip = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.004, 0.26, 8), new THREE.MeshStandardMaterial({ color: 0x111111 }));
mormWhip.rotation.x = Math.PI / 2; mormWhip.position.set(0, 0.01, -0.15);
const kivok = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.002, 0.09), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
kivok.position.set(0, 0.01, -0.31);
mormGroup.add(balalaika, mormWhip, kivok);
mormGroup.visible = false;

const rodTip = new THREE.Object3D(); rodTip.position.set(0, -0.004, -0.58);
rod.add(spinGroup, mormGroup, rodTip);
rod.position.set(0.45, 0.41, -0.45); rod.rotation.set(0, 0.4, 0);
scene.add(rod);

const fishingLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0.01, -0.55)]), new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 }));
scene.add(fishingLine);
// Эхолот (4 модели с реалистичным дисплеем)
const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
const ctx = canvas.getContext('2d'), tex = new THREE.CanvasTexture(canvas);
const sonar = new THREE.Group();
const sonarBody = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.032, 0.22), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
const sonarScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.185), new THREE.MeshBasicMaterial({ map: tex }));
sonarScreen.rotation.x = -Math.PI / 2; sonarScreen.position.y = 0.018;
sonar.add(sonarBody, sonarScreen);
sonar.position.set(-0.28, 0.05, -0.52); sonar.rotation.set(0.45, 0.25, 0);
scene.add(sonar);

// Ледобур
const auger = new THREE.Group();
const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.18, 10), new THREE.MeshStandardMaterial({ color: 0x1d4ed8 }));
shaft.position.y = -0.35;
const augerBar = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.36, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
augerBar.rotation.z = Math.PI / 2;
auger.add(shaft, augerBar); auger.position.set(0.75, 0.92, -0.75);
scene.add(auger);

// Снегоход проката и сани
const sled = new THREE.Group();
sled.position.set(5.5, 0, 5.5); sled.rotation.y = Math.PI;
const hood = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.5, 1.9), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
hood.position.set(0, 0.48, 0.15);
const track = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.28, 1.5), new THREE.MeshStandardMaterial({ color: 0x18181b }));
track.position.set(0, 0.15, -0.25);
const cargoSled = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.32, 1.45), new THREE.MeshStandardMaterial({ color: 0x1f2937 }));
cargoSled.position.set(0, 0.17, -2.15);
sled.add(hood, track, cargoSled);
scene.add(sled);

// 3D-рыба
const caughtFish = new THREE.Group();
const fTorso = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 14), new THREE.MeshStandardMaterial({ color: 0x5c7c68, metalness: 0.45, roughness: 0.28 }));
fTorso.scale.set(0.52, 0.95, 2.7);
const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.085, 4), new THREE.MeshStandardMaterial({ color: 0xc2412d }));
fTail.rotation.x = Math.PI / 2; fTail.scale.set(0.18, 1, 1); fTail.position.z = -0.14;
caughtFish.add(fTorso, fTail); caughtFish.visible = false;
scene.add(caughtFish);

const grabbables = [rod, sonar, auger, tackleBox], controllers = [];
for (let i = 0; i < 2; i++) {
  const ctrl = renderer.xr.getController(i), glove = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.045, 0.11), new THREE.MeshStandardMaterial({ color: 0x2b303a }));
  glove.add(palm); ctrl.add(glove);
  ctrl.userData = { glove, held: null, gp: null };
  playerRig.add(ctrl); controllers.push(ctrl);
  ctrl.addEventListener('connected', e => { ctrl.userData.gp = e.data.gamepad; });
  ctrl.addEventListener('squeezestart', () => {
    const pos = new THREE.Vector3(); ctrl.getWorldPosition(pos);
    let nearest = null, minD = 0.45;
    for (const obj of grabbables) {
      const p = new THREE.Vector3(); obj.getWorldPosition(p);
      if (pos.distanceTo(p) < minD) { minD = pos.distanceTo(p); nearest = obj; }
    }
    if (nearest) {
      ctrl.attach(nearest);
      nearest.position.set(0, nearest === tackleBox ? -0.35 : 0, -0.04);
      nearest.rotation.set(0, 0, 0);
      ctrl.userData.held = nearest; glove.visible = false;
    }
  });
  ctrl.addEventListener('squeezeend', () => {
    if (ctrl.userData.held) {
      if (ctrl.userData.held === tackleBox) tackleBox.position.y = 0;
      scene.attach(ctrl.userData.held); ctrl.userData.held = null; glove.visible = true;
    }
  });
}

let lureDepth = 0.5, fishOn = null, biteActive = false, tension = 0, showFishTimer = 0, btnCooldown = 0;
let prevRodY = 1.0, swingBoost = 0, prevReelAngle = 0, statusMsg = 'Удачной рыбалки!';
const clock = new THREE.Clock(), tipWorld = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3();
function pulse(ctrl, p, ms) { const a = ctrl?.userData?.gp?.hapticActuators?.[0]; if (a?.pulse) a.pulse(p, ms); }

renderer.setAnimationLoop(() => {
  const dt = clock.getDelta(), t = clock.getElapsedTime(), loc = locations[locIdx];
  btnCooldown = Math.max(0, btnCooldown - dt);
  const rodCtrl = controllers.find(c => c.userData.held === rod) || null;
  const offCtrl = controllers.find(c => c !== rodCtrl) || null;
  const curDepth = getDepthAt(holePos.x, holePos.z);

  let triggerNow = false;
  for (let i = 0; i < controllers.length; i++) {
    const c = controllers[i], gp = c.userData.gp; if (!gp) continue;
    const axX = gp.axes[2] || 0, axY = gp.axes[3] || 0;

    // Ходьба стиком или езда на снегоходе
    if (i === 0 && (Math.abs(axX) > 0.15 || Math.abs(axY) > 0.15)) {
      if (onSled) {
        sled.rotation.y -= axX * 1.4 * dt;
        const dir = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), sled.rotation.y);
        sled.position.addScaledVector(dir, -axY * 7.5 * dt);
        playerRig.position.copy(sled.position);
      } else {
        camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
        right.crossVectors(fwd, camera.up).normalize();
        playerRig.position.addScaledVector(fwd, -axY * 2.4 * dt);
        playerRig.position.addScaledVector(right, axX * 2.4 * dt);
      }
    }
    if (i === 1 && Math.abs(axX) > 0.2 && !onSled) playerRig.rotation.y -= axX * 1.8 * dt;

    if (gp.buttons[0]?.pressed) {
      if (c === rodCtrl) triggerNow = true;
      if (btnCooldown <= 0) {
        const p = new THREE.Vector3(); c.getWorldPosition(p);
        // Открыть/закрыть ящик и сменить снасть/приманку
        if (p.distanceTo(tackleBox.position) < 0.65) {
          boxOpen = !boxOpen;
          boxLidPivot.rotation.x = boxOpen ? -1.4 : 0;
          if (boxOpen) {
            lureIdx = (lureIdx + 1) % 4;
            if (lureIdx === 0) { rodType = rodType === 'spin' ? 'morm' : 'spin'; spinGroup.visible = rodType === 'spin'; mormGroup.visible = rodType === 'morm'; rodTip.position.z = rodType === 'spin' ? -0.58 : -0.35; }
            statusMsg = (rodType === 'spin' ? luresSpin[lureIdx] : luresMorm[lureIdx]);
          }
          btnCooldown = 0.35;
        }
        // Взаимодействие с 3 зданиями на берегу
        if (p.distanceTo(shopTackle.position) < 4.2) {
          sonarIdx = (sonarIdx + 1) % sonarsList.length;
          boxIdx = (boxIdx + 1) % boxesList.length;
          tackleBox.scale.setScalar(0.85 + boxIdx * 0.22);
          sonarBody.material.color.setHex([0xf97316, 0x0ea5e9, 0x22c55e, 0x1e293b][sonarIdx]);
          statusMsg = `${sonarsList[sonarIdx]} + ${boxesList[boxIdx].name}`;
          btnCooldown = 0.5;
        }
        if (p.distanceTo(shopFish.position) < 4.2 && sack.length > 0) {
          const earned = Math.round(sack.reduce((s, f) => s + f.weight * (fishPrices[f.name] || 120), 0) * boxesList[boxIdx].bonus);
          money += earned; statusMsg = `Продано ${sack.length} шт за +${earned}₽!`; sack = [];
          btnCooldown = 0.5;
        }
        if (p.distanceTo(shopRental.position) < 4.2) {
          if (!sledRented && money >= 300) { money -= 300; sledRented = true; statusMsg = 'Снегоход арендован! Подойди и сядь (курок)'; }
          else if (sledRented) statusMsg = 'Снегоход ждёт у берега!';
          btnCooldown = 0.5;
        }
        if (p.distanceTo(sled.position) < 2.2) {
          onSled = !onSled;
          statusMsg = onSled ? 'За рулём снегохода (левый стик)' : 'Вы слезли со снегохода';
          btnCooldown = 0.5;
        }
      }
    }

    if (btnCooldown <= 0) {
  if (gp.buttons[4]?.pressed) {
    lureDepth = lureDepth + 0.4 > curDepth + 0.3 ? 0.3 : lureDepth + 0.4;
    statusMsg = `Глубина приманки: ${lureDepth.toFixed(1)} м`;
    btnCooldown = 0.25;
  }
  if (gp.buttons[5]?.pressed) {
    if (i === 1) {
      locIdx = (locIdx + 1) % locations.length;
      rebuildEnvironment();
      lureDepth = 0.5;
      fishOn = null;
      biteActive = false;
      playerRig.position.set(0, 0, 0);
      statusMsg = locations[locIdx].name;
    } else {
      holePos.set(playerRig.position.x, 0.005, playerRig.position.z - 0.55);
      snowMound.position.copy(holePos);
      waterHole.position.set(holePos.x, 0.008, holePos.z);
      statusMsg = `Новая лунка (${getDepthAt(holePos.x, holePos.z).toFixed(1)} м)`;
    }
    btnCooldown = 0.45;
  }
}

  }

  // Живой взмах спиннингом от руки + подсечка взмахом вверх + вращение катушки второй рукой
  let reelSpeed = 0;
  if (rodCtrl) {
    const rPos = new THREE.Vector3(); rodCtrl.getWorldPosition(rPos);
    const dy = (rPos.y - prevRodY) / Math.max(0.01, dt);
    prevRodY = rPos.y;
    if (dy > 0.65) {
      swingBoost = Math.min(0.8, swingBoost + dy * 0.15 * dt);
      if (biteActive && !fishOn) {
        const pool = rodType === 'spin' ? loc.spinFish : loc.mormFish;
        fishOn = { name: pool[Math.floor(Math.random() * pool.length)], weight: +(0.35 + Math.random() * 3.1).toFixed(2) };
        biteActive = false; tension = 0.35; pulse(rodCtrl, 1.0, 280);
      }
    }
    if (offCtrl) {
      const oPos = new THREE.Vector3(); offCtrl.getWorldPosition(oPos);
      if (oPos.distanceTo(rPos) < 0.35) {
        const ang = Math.atan2(oPos.y - rPos.y, oPos.z - rPos.z);
        const dAng = Math.abs(ang - prevReelAngle);
        if (dAng > 0.08 && dAng < 1.5) { reelSpeed = dAng * 4.5; reelSpool.rotation.x += dAng; pulse(offCtrl, 0.3, 25); }
        prevReelAngle = ang;
      }
    }
  }
  swingBoost = Math.max(0, swingBoost - 0.55 * dt);
  const effectiveDepth = Math.max(0.1, lureDepth - swingBoost);

  if (!fishOn && !biteActive && lureDepth > curDepth * 0.5 && Math.random() < dt * 0.45) {
    biteActive = true; if (rodCtrl) pulse(rodCtrl, 0.95, 220);
  }
  if (triggerNow && biteActive && !fishOn) {
    const pool = rodType === 'spin' ? loc.spinFish : loc.mormFish;
    fishOn = { name: pool[Math.floor(Math.random() * pool.length)], weight: +(0.35 + Math.random() * 3.1).toFixed(2) };
biteActive = false; tension = 0.35;
}
if (fishOn) {
  const pull = triggerNow ? 1.1 : reelSpeed;
  tension += (pull > 0.1 ? 0.45 : -0.32) * dt + Math.sin(t * 9) * 0.18 * dt;
  if (rodCtrl) pulse(rodCtrl, Math.min(1, tension), 60);
  lureDepth = Math.max(0, lureDepth - pull * 1.15 * dt);
  if (tension >= 1.0) { statusMsg = `Сход: ${fishOn.name}!`; fishOn = null; tension = 0; }
  else if (lureDepth <= 0.12) {
    if (sack.length < boxesList[boxIdx].cap) sack.push(fishOn);
    statusMsg = `Пойман: ${fishOn.name} (${fishOn.weight} кг)`;
    caughtFish.scale.setScalar(0.85 + fishOn.weight * 0.35);
    showFishTimer = 4.0; fishOn = null; tension = 0;
  }
}
blank.rotation.x = Math.PI / 2 - (fishOn ? 0.18 + tension * 0.22 : (biteActive ? 0.12 : 0));
kivok.rotation.x = biteActive ? 0.35 + Math.sin(t * 16) * 0.15 : (fishOn ? -0.4 : 0);
if (showFishTimer > 0) { showFishTimer -= dt; caughtFish.visible = true; caughtFish.position.set(holePos.x, 0.38 + Math.sin(t * 10) * 0.03, holePos.z); caughtFish.rotation.set(Math.PI / 2, Math.sin(t * 12) * 0.4, 0); }
else caughtFish.visible = false;
rodTip.getWorldPosition(tipWorld);
const posAttr = fishingLine.geometry.attributes.position;
posAttr.setXYZ(0, tipWorld.x, tipWorld.y, tipWorld.z); posAttr.setXYZ(1, holePos.x, 0.01, holePos.z); posAttr.needsUpdate = true;

// Отрисовка 4 разных дисплеев эхолотов
const sName = sonarsList[sonarIdx];
ctx.fillStyle = sName === 'Практик 6М' ? '#9ca3af' : '#05111a';
ctx.fillRect(0, 0, 256, 256);
ctx.fillStyle = sName === 'Практик 6М' ? '#111827' : '#38bdf8';
ctx.font = 'bold 15px sans-serif';
ctx.fillText(`${sName} | ${money}₽`, 8, 20);
ctx.font = '13px monospace';
ctx.fillText(`${loc.name}: ${curDepth.toFixed(1)}м | Садок: ${sack.length}/${boxesList[boxIdx].cap}`, 8, 38);
if (sName === 'Garmin Panoptix') {
  // Секторный LiveScope вид сбоку
  ctx.strokeStyle = '#1e3a5f';
  for (let r = 40; r <= 160; r += 40) { ctx.beginPath(); ctx.arc(40, 55, r, 0, Math.PI * 0.48); ctx.stroke(); }
  const lx = 75 + Math.sin(t * 2) * 8, ly = 65 + (effectiveDepth / curDepth) * 125;
  ctx.fillStyle = '#facc15'; ctx.fillRect(lx - 6, ly - 3, 12, 6);
  if (biteActive || fishOn) {
    const fx = lx + 26 + Math.sin(t * 6) * 14, fy = ly + 6;
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.ellipse(fx, fy, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
} else {
  // Классический столбец + флешер справа (6М / 8 / 8 MAX)
  ctx.fillStyle = sName === 'Практик 6М' ? '#374151' : '#92400e';
  ctx.fillRect(8, 195, 240, 14);
  if (sName === 'Практик 8 MAX') { ctx.strokeStyle = '#334155'; ctx.beginPath(); ctx.moveTo(135, 50); ctx.lineTo(135, 195); ctx.stroke(); }
  const ly = 60 + (effectiveDepth / curDepth) * 130;
  ctx.fillStyle = sName === 'Практик 6М' ? '#000' : '#facc15';
  ctx.fillRect(25, ly, 165, 5);
  if (biteActive || fishOn) {
    ctx.fillStyle = sName === 'Практик 6М' ? '#000' : '#ef4444';
    ctx.fillRect(60, ly + 8, 95, 12);
  }
}
ctx.fillStyle = sName === 'Практик 6М' ? '#000' : '#4ade80';
ctx.font = 'bold 13px sans-serif';
ctx.fillText(fishOn ? `ВЫВАЖИВАНИЕ: ${fishOn.name}` : (biteActive ? 'ПОКЛЁВКА! ВЗМАХНИ!' : statusMsg), 8, 242);
tex.needsUpdate = true;
renderer.render(scene, camera);
});

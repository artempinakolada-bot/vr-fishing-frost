import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 250);
camera.position.set(0, 1.5, 0.4);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

const locations = [
  { name: 'Река Тошня', depth: 3.4, sky: 0x8fb8de, ice: 0xd9ecff, fish: ['Судак', 'Окунь', 'Щука', 'Берш', 'Налим'] },
  { name: 'Белое озеро', depth: 5.8, sky: 0x6c94bd, ice: 0xc5e0fa, fish: ['Судак', 'Щука', 'Берш', 'Налим', 'Окунь'] },
  { name: 'Лесной залив', depth: 2.2, sky: 0xa6c8e8, ice: 0xe3f2ff, fish: ['Щука', 'Окунь', 'Судак', 'Ротан'] },
  { name: 'Ладожский плёс', depth: 7.5, sky: 0x5d82a8, ice: 0xbcd8f5, fish: ['Судак', 'Окунь', 'Щука', 'Налим'] },
  { name: 'Рыбинское вдхр.', depth: 6.2, sky: 0x7a9ec2, ice: 0xcbe3fa, fish: ['Судак', 'Берш', 'Щука', 'Окунь'] }
];
let locIdx = 0;

scene.background = new THREE.Color(locations[0].sky);
scene.fog = new THREE.FogExp2(locations[0].sky, 0.015);
scene.add(new THREE.HemisphereLight(0xffffff, 0x446688, 1.3));
const sun = new THREE.DirectionalLight(0xfff5e6, 1.2);
sun.position.set(18, 28, 12);
scene.add(sun);

const iceMat = new THREE.MeshStandardMaterial({ color: locations[0].ice, roughness: 0.35 });
const iceField = new THREE.Mesh(new THREE.CircleGeometry(130, 64), iceMat);
iceField.rotation.x = -Math.PI / 2;
scene.add(iceField);

const treeMat = new THREE.MeshStandardMaterial({ color: 0x1b3827, roughness: 0.9 });
for (let i = 0; i < 80; i++) {
  const a = (i / 80) * Math.PI * 2, dist = 45 + Math.random() * 35, h = 5 + Math.random() * 6;
  const tree = new THREE.Mesh(new THREE.ConeGeometry(2.2, h, 7), treeMat);
  tree.position.set(Math.cos(a) * dist, h / 2, Math.sin(a) * dist);
  scene.add(tree);
}

const iceRim = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.17, 32), new THREE.MeshStandardMaterial({ color: 0xf0f8ff, roughness: 0.9 }));
iceRim.rotation.x = -Math.PI / 2;
iceRim.position.set(0, 0.004, -0.55);
const waterHole = new THREE.Mesh(new THREE.CircleGeometry(0.08, 32), new THREE.MeshStandardMaterial({ color: 0x061624, roughness: 0.1, metalness: 0.85 }));
waterHole.rotation.x = -Math.PI / 2;
waterHole.position.set(0, 0.006, -0.55);
scene.add(iceRim, waterHole);

const tackleBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.28), new THREE.MeshStandardMaterial({ color: 0x2e7d32 }));
tackleBox.position.set(0.48, 0.19, -0.45);
tackleBox.rotation.y = -0.35;
scene.add(tackleBox);

const rod = new THREE.Group();
const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.019, 0.18, 12), new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.8 }));
handle.rotation.x = Math.PI / 2;
const reelFoot = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.03, 0.02), new THREE.MeshStandardMaterial({ color: 0x111111 }));
reelFoot.position.set(0, -0.022, -0.02);
const reelSpool = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.024, 18), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.7, roughness: 0.3 }));
reelSpool.rotation.z = Math.PI / 2;
reelSpool.position.set(0, -0.038, -0.02);
const blank = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.007, 0.48, 10), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.3 }));
blank.rotation.x = Math.PI / 2;
blank.position.set(0, 0.004, -0.32);
rod.add(handle, reelFoot, reelSpool, blank);
for (let r = 0; r < 4; r++) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.006 - r * 0.0008, 0.001, 8, 16), new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.8 }));
  ring.position.set(0, -0.004, -0.18 - r * 0.12);
  rod.add(ring);
}
const rodTip = new THREE.Object3D();
rodTip.position.set(0, -0.004, -0.56);
rod.add(rodTip);
rod.position.set(0.45, 0.41, -0.45);
rod.rotation.set(0, 0.4, 0);
scene.add(rod);

const fishingLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0.01, -0.55)]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
scene.add(fishingLine);
const canvas = document.createElement('canvas');
canvas.width = 256; canvas.height = 256;
const ctx = canvas.getContext('2d'), tex = new THREE.CanvasTexture(canvas);
const sonar = new THREE.Group();
const sonarBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.2), new THREE.MeshStandardMaterial({ color: 0xff6600 }));
const sonarScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.165), new THREE.MeshBasicMaterial({ map: tex }));
sonarScreen.rotation.x = -Math.PI / 2; sonarScreen.position.y = 0.016;
sonar.add(sonarBody, sonarScreen);
sonar.position.set(-0.28, 0.05, -0.52); sonar.rotation.set(0.45, 0.25, 0);
scene.add(sonar);

const auger = new THREE.Group();
const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.15, 12), new THREE.MeshStandardMaterial({ color: 0x1a68d1 }));
shaft.position.y = -0.35;
const spiral = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.45, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x124b9c, side: THREE.DoubleSide }));
spiral.position.y = -0.68;
const augerHandle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.025), new THREE.MeshStandardMaterial({ color: 0x222222 }));
auger.add(shaft, spiral, augerHandle); auger.position.set(0.75, 0.92, -0.75);
scene.add(auger);

const sled = new THREE.Group();
sled.position.set(-2.3, 0, -2.5); sled.rotation.y = 0.55;
const sledBody = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 2.1), new THREE.MeshStandardMaterial({ color: 0xd9381e }));
sledBody.position.y = 0.45;
const cargoSled = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.3, 1.4), new THREE.MeshStandardMaterial({ color: 0x22252a }));
cargoSled.position.set(0, 0.16, -2.1);
sled.add(sledBody, cargoSled);
scene.add(sled);

const tent = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.9, 2.2), new THREE.MeshStandardMaterial({ color: 0xf2a900, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }));
tent.position.set(0, 0.95, -0.3); tent.visible = false;
scene.add(tent);

const caughtFish = new THREE.Group();
const fBody = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshStandardMaterial({ color: 0x5c7d68, metalness: 0.4, roughness: 0.3 }));
fBody.scale.set(0.55, 1.0, 3.0);
const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 6), new THREE.MeshStandardMaterial({ color: 0xc94a38 }));
fTail.rotation.x = Math.PI / 2; fTail.position.z = -0.14;
caughtFish.add(fBody, fTail); caughtFish.visible = false;
scene.add(caughtFish);

const grabbables = [rod, sonar, auger], controllers = [];
for (let i = 0; i < 2; i++) {
  const ctrl = renderer.xr.getController(i), glove = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.045, 0.11), new THREE.MeshStandardMaterial({ color: 0x2b303a }));
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.07, 12), new THREE.MeshStandardMaterial({ color: 0x1c2026 }));
  cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.08;
  glove.add(palm, cuff); ctrl.add(glove);
  ctrl.userData = { glove, held: null, gp: null };
  scene.add(ctrl); controllers.push(ctrl);
  ctrl.addEventListener('connected', e => { ctrl.userData.gp = e.data.gamepad; });
  ctrl.addEventListener('squeezestart', () => {
    const pos = new THREE.Vector3(); ctrl.getWorldPosition(pos);
    let nearest = null, minD = 0.38;
    for (const obj of grabbables) {
      const p = new THREE.Vector3(); obj.getWorldPosition(p);
      if (pos.distanceTo(p) < minD) { minD = pos.distanceTo(p); nearest = obj; }
    }
    if (nearest) { ctrl.attach(nearest); nearest.position.set(0, 0, -0.04); nearest.rotation.set(0, 0, 0); ctrl.userData.held = nearest; glove.visible = false; }
  });
  ctrl.addEventListener('squeezeend', () => {
    if (ctrl.userData.held) { scene.attach(ctrl.userData.held); ctrl.userData.held = null; glove.visible = true; }
  });
}

let lureDepth = 0.5, fishOn = null, biteActive = false, tension = 0, catchCount = 0, lastCatch = 'Виб: Попугай 32г', showFishTimer = 0, btnCooldown = 0, prevTrigger = false;
const clock = new THREE.Clock(), tipWorld = new THREE.Vector3();
function pulse(ctrl, p, ms) { const a = ctrl?.userData?.gp?.hapticActuators?.[0]; if (a?.pulse) a.pulse(p, ms); }

renderer.setAnimationLoop(() => {
  const dt = clock.getDelta(), t = clock.getElapsedTime(), loc = locations[locIdx];
  btnCooldown = Math.max(0, btnCooldown - dt);
  const rodCtrl = controllers.find(c => c.userData.held === rod) || null;
  let triggerNow = false;
  for (const c of controllers) {
    const gp = c.userData.gp; if (!gp) continue;
    if (c === rodCtrl && gp.buttons[0]?.pressed) triggerNow = true;
    if (btnCooldown <= 0) {
      if (gp.buttons[4]?.pressed) { lureDepth = Math.min(loc.depth - 0.1, lureDepth + 0.5); btnCooldown = 0.25; }
      if (gp.buttons[5]?.pressed) {
        if (c === controllers[0]) tent.visible = !tent.visible;
        else { locIdx = (locIdx + 1) % locations.length; const l = locations[locIdx]; scene.background.setHex(l.sky); scene.fog.color.setHex(l.sky); iceMat.color.setHex(l.ice); lureDepth = 0.5; fishOn = null; biteActive = false; }
        btnCooldown = 0.4;
      }
    }
  }
  if (!fishOn && !biteActive && lureDepth > loc.depth * 0.55 && Math.random() < dt * 0.45) { biteActive = true; if (rodCtrl) pulse(rodCtrl, 0.95, 220); }
  if (triggerNow && !prevTrigger && biteActive && !fishOn) {
    fishOn = { name: loc.fish[Math.floor(Math.random() * loc.fish.length)], weight: +(0.4 + Math.random() * 2.8).toFixed(2) };
    biteActive = false; tension = 0.35; if (rodCtrl) pulse(rodCtrl, 1.0, 300);
  }
  if (fishOn) {
    tension += (triggerNow ? 0.55 : -0.3) * dt + Math.sin(t * 9) * 0.18 * dt;
    if (rodCtrl) pulse(rodCtrl, Math.min(1, tension), 60);
    if (triggerNow) lureDepth = Math.max(0, lureDepth - 1.15 * dt);
    if (tension >= 1.0) { lastCatch = 'Сход: ' + fishOn.name + '!'; fishOn = null; tension = 0; }
    else if (lureDepth <= 0.12) { catchCount++; lastCatch = fishOn.name + ' — ' + fishOn.weight + ' кг!'; caughtFish.scale.setScalar(0.8 + fishOn.weight * 0.35); showFishTimer = 4.0; fishOn = null; tension = 0; }
  }
  prevTrigger = triggerNow;
  blank.rotation.x = Math.PI / 2 - (fishOn ? 0.18 + tension * 0.22 : (biteActive ? 0.12 : 0));
  if (showFishTimer > 0) { showFishTimer -= dt; caughtFish.visible = true; caughtFish.position.set(0, 0.35 + Math.sin(t * 10) * 0.03, -0.55); caughtFish.rotation.set(Math.PI / 2, Math.sin(t * 14) * 0.5, 0); }
  else caughtFish.visible = false;
  rodTip.getWorldPosition(tipWorld);
  const posAttr = fishingLine.geometry.attributes.position; posAttr.setXYZ(0, tipWorld.x, tipWorld.y, tipWorld.z); posAttr.needsUpdate = true;
  ctx.fillStyle = '#071912'; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#39ff88'; ctx.font = 'bold 17px sans-serif'; ctx.fillText(loc.name, 10, 24);
  ctx.font = '15px monospace'; ctx.fillText('Глубина: ' + loc.depth.toFixed(1) + ' м', 10, 48); ctx.fillText('Виб: ' + lureDepth.toFixed(1) + ' м', 10, 70); ctx.fillText('Улов: ' + catchCount + ' шт', 10, 92);
  ctx.fillStyle = '#8c6239'; ctx.fillRect(10, 195, 236, 14);
  const y = 115 + (lureDepth / loc.depth) * 75;
  ctx.fillStyle = '#ffea00'; ctx.beginPath(); ctx.arc(128, y, 5, 0, Math.PI * 2); ctx.fill();
  if (biteActive || fishOn) { ctx.fillStyle = '#ff3b30'; ctx.fillRect(92, y + 6, 46, 10); ctx.font = 'bold 14px sans-serif'; ctx.fillText(fishOn ? 'ВЫВАЖИВАНИЕ: ' + fishOn.name : 'УДАР В РУКУ! ЖМИ КУРОК', 10, 112); }
  if (fishOn) { ctx.fillStyle = '#333'; ctx.fillRect(10, 214, 236, 12); ctx.fillStyle = tension > 0.75 ? '#ff3b30' : '#39ff88'; ctx.fillRect(10, 214, 236 * Math.max(0, Math.min(1, tension)), 12); }
  ctx.fillStyle = '#a8e6cf'; ctx.font = '13px sans-serif'; ctx.fillText(lastCatch, 10, 245);
  tex.needsUpdate = true;
  renderer.render(scene, camera);
});

import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 250);
camera.position.set(0, 1.6, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
document.body.append(renderer.domElement, VRButton.createButton(renderer));

renderer.xr.addEventListener('sessionstart', () => {
 document.getElementById('overlay').style.display = 'none';
});

const locations = [
 { name: 'Река Тошня', depth: 3.4, sky: 0x8fb8de, ice: 0xd9ecff, fish: ['Окунь', 'Плотва', 'Ерш', 'Подлещик', 'Щука', 'Язь', 'Голавль', 'Елец'] },
 { name: 'Белое озеро', depth: 5.8, sky: 0x6c94bd, ice: 0xc5e0fa, fish: ['Судак', 'Лещ', 'Берш', 'Налим', 'Окунь', 'Плотва', 'Снеток', 'Синец'] },
 { name: 'Лесной залив', depth: 2.2, sky: 0xa6c8e8, ice: 0xe3f2ff, fish: ['Окунь', 'Плотва', 'Краснопёрка', 'Щука', 'Ротан', 'Ерш', 'Карась', 'Линь'] },
 { name: 'Ладожский плёс', depth: 7.2, sky: 0x5c82a8, ice: 0xb8d8f8, fish: ['Окунь', 'Судак', 'Сиг', 'Налим', 'Корюшка', 'Плотва', 'Лещ', 'Щука'] },
 { name: 'Рыбинское вдхр.', depth: 6.4, sky: 0x7aa0c4, ice: 0xcce3fa, fish: ['Берш', 'Судак', 'Лещ', 'Окунь', 'Налим', 'Плотва', 'Синец', 'Ерш'] }
];
let locIdx = 0;

scene.background = new THREE.Color(locations[0].sky);
scene.fog = new THREE.FogExp2(locations[0].sky, 0.014);
scene.add(new THREE.HemisphereLight(0xffffff, 0x446688, 1.15));
const sun = new THREE.DirectionalLight(0xfff5e6, 1.2);
sun.position.set(18, 28, 12);
scene.add(sun);

const iceMat = new THREE.MeshStandardMaterial({ color: locations[0].ice, roughness: 0.35 });
const iceField = new THREE.Mesh(new THREE.CircleGeometry(130, 64), iceMat);
iceField.rotation.x = -Math.PI / 2;
scene.add(iceField);

const treeMat = new THREE.MeshStandardMaterial({ color: 0x1b3827, roughness: 0.9 });
for (let i = 0; i < 85; i++) {
 const a = (i / 85) * Math.PI * 2;
 const dist = 58 + Math.random() * 40;
 const h = 5 + Math.random() * 7;
 const tree = new THREE.Mesh(new THREE.ConeGeometry(2.3, h, 7), treeMat);
 tree.position.set(Math.cos(a) * dist, h / 2, Math.sin(a) * dist);
 scene.add(tree);
}

const holeGroup = new THREE.Group();
holeGroup.position.set(0, 0.004, -0.55);
const iceRim = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.17, 32), new THREE.MeshStandardMaterial({ color: 0xf0f8ff, roughness: 0.9 }));
iceRim.rotation.x = -Math.PI / 2;
const waterHole = new THREE.Mesh(new THREE.CircleGeometry(0.08, 32), new THREE.MeshStandardMaterial({ color: 0x061624, roughness: 0.1, metalness: 0.85 }));
waterHole.rotation.x = -Math.PI / 2;
waterHole.position.y = 0.002;
holeGroup.add(iceRim, waterHole);
scene.add(holeGroup);

const tackleBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.28), new THREE.MeshStandardMaterial({ color: 0x2e7d32 }));
tackleBox.position.set(0.48, 0.19, -0.45);
tackleBox.rotation.y = -0.35;
scene.add(tackleBox);

const sled = new THREE.Group();
sled.position.set(-2.5, 0, -2.7);
sled.rotation.y = 0.55;
const sledBody = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 2.1), new THREE.MeshStandardMaterial({ color: 0xd9381e }));
sledBody.position.y = 0.45;
const cargoSled = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.3, 1.4), new THREE.MeshStandardMaterial({ color: 0x22252a }));
cargoSled.position.set(0, 0.16, -2.1);
sled.add(sledBody, cargoSled);
scene.add(sled);

const tent = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.9, 2.2), new THREE.MeshStandardMaterial({ color: 0xf2a900, side: THREE.DoubleSide, transparent: true, opacity: 0.86 }));
tent.position.set(0, 0.95, -0.3);
tent.visible = false;
scene.add(tent);

const grabbables = [];

const rod = new THREE.Group();
const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0xc98a4b }));
handle.rotation.x = Math.PI / 2;
const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x333333 }));
reel.rotation.z = Math.PI / 2;
reel.position.set(0, -0.02, -0.04);
const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.006, 0.36, 8), new THREE.MeshStandardMaterial({ color: 0x111111 }));
whip.rotation.x = Math.PI / 2;
whip.position.set(0, 0.005, -0.24);
const nod = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.003, 0.08), new THREE.MeshStandardMaterial({ color: 0xff2a00 }));
nod.position.set(0, 0.005, -0.45);
rod.add(handle, reel, whip, nod);
rod.position.set(0.44, 0.41, -0.45);
scene.add(rod);
grabbables.push(rod);

const canvas = document.createElement('canvas');
canvas.width = 256; canvas.height = 256;
const ctx = canvas.getContext('2d');
const tex = new THREE.CanvasTexture(canvas);

const sonar = new THREE.Group();
const sonarBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.16), new THREE.MeshStandardMaterial({ color: 0xff6600 }));
const sonarScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.13), new THREE.MeshBasicMaterial({ map: tex }));
sonarScreen.rotation.x = -Math.PI / 2;
sonarScreen.position.y = 0.016;
sonar.add(sonarBody, sonarScreen);
sonar.position.set(-0.28, 0.03, -0.52);
sonar.rotation.x = 0.35;
scene.add(sonar);
grabbables.push(sonar);

const auger = new THREE.Group();
const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.15, 12), new THREE.MeshStandardMaterial({ color: 0x1a68d1 }));
shaft.position.y = -0.35;
const spiral = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.45, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x124b9c, side: THREE.DoubleSide }));
spiral.position.y = -0.68;
const augerHandle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.025), new THREE.MeshStandardMaterial({ color: 0x222222 }));
auger.add(shaft, spiral, augerHandle);
auger.position.set(0.75, 0.92, -0.75);
scene.add(auger);
grabbables.push(auger);

const caughtFishMesh = new THREE.Group();
const fBody = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), new THREE.MeshStandardMaterial({ color: 0x6c8c74, metalness: 0.4, roughness: 0.3 }));
fBody.scale.set(0.6, 1.0, 2.8);
const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 6), new THREE.MeshStandardMaterial({ color: 0xc94a38 }));
fTail.rotation.x = Math.PI / 2;
fTail.position.z = -0.12;
caughtFishMesh.add(fBody, fTail);
caughtFishMesh.visible = false;
scene.add(caughtFishMesh);

const fishingLine = new THREE.Line(
 new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0.01, -0.55)]),
 new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })
);
scene.add(fishingLine);
const controllers = [renderer.xr.getController(0), renderer.xr.getController(1)];
const heldItems = [null, null];

controllers.forEach((ctrl, idx) => {
 const glove = new THREE.Mesh(
 new THREE.BoxGeometry(0.075, 0.045, 0.11),
 new THREE.MeshStandardMaterial({ color: 0x2b303a, roughness: 0.8 })
 );
 ctrl.add(glove);
 scene.add(ctrl);

 ctrl.addEventListener('squeezestart', () => {
 if (heldItems.at(idx)) {
 scene.attach(heldItems.at(idx));
 heldItems.splice(idx, 1, null);
 glove.visible = true;
 } else {
 const ctrlPos = new THREE.Vector3();
 ctrl.getWorldPosition(ctrlPos);
 let closest = null, minDist = 0.35;
 for (const obj of grabbables) {
 const objPos = new THREE.Vector3();
 obj.getWorldPosition(objPos);
 const d = ctrlPos.distanceTo(objPos);
 if (d < minDist) { minDist = d; closest = obj; }
 }
 if (closest) {
 ctrl.attach(closest);
 closest.position.set(0, 0, 0);
 closest.rotation.set(0, 0, 0);
 heldItems.splice(idx, 1, closest);
 glove.visible = false;
 }
 }
 });
});

let depth = 1.5, tension = 0, near = false, bite = false, fish = null;
let count = 0, totalWeight = 0, lastText = 'Возьмите удочку с ящика (Grip)';
let trig0 = false, trig1 = false, prevB = false, prevY = false, showFishTimer = 0;

const buzz = (idx, v, d) => controllers.at(idx)?.gamepad?.hapticActuators?.at(0)?.pulse(v, d);

controllers.forEach((ctrl, idx) => {
 ctrl.addEventListener('selectstart', () => {
 if (idx === 0) trig0 = true; else trig1 = true;
 if (heldItems.at(idx) === rod && bite && !fish) {
 const l = locations.at(locIdx);
 const name = l.fish.at(Math.floor(Math.random() * l.fish.length));
 const w = +(0.15 + Math.random() * 2.6).toFixed(2);
 fish = { name, w };
 tension = 0.25;
 buzz(idx, 0.9, 180);
 }
 });
 ctrl.addEventListener('selectend', () => {
 if (idx === 0) trig0 = false; else trig1 = false;
 });
});

function switchLoc() {
 locIdx = (locIdx + 1) % locations.length;
 const l = locations.at(locIdx);
 scene.background.setHex(l.sky);
 scene.fog.color.setHex(l.sky);
 iceMat.color.setHex(l.ice);
 depth = Math.min(depth, l.depth - 0.2);
 fish = null; bite = false; near = false; tension = 0;
}

const clock = new THREE.Clock(), tip = new THREE.Vector3();

renderer.setAnimationLoop(() => {
 const dt = clock.getDelta();
 const t = clock.getElapsedTime();
 const l = locations.at(locIdx);

 const gp0 = controllers.at(0)?.gamepad?.buttons;
 const gp1 = controllers.at(1)?.gamepad?.buttons;
 const btnA = gp0?.at(4)?.pressed || false;
 const btnB = gp0?.at(5)?.pressed || false;
 const btnX = gp1?.at(4)?.pressed || false;
 const btnY = gp1?.at(5)?.pressed || false;

 if (btnB && !prevB) switchLoc();
 if (btnY && !prevY) tent.visible = !tent.visible;
 prevB = btnB; prevY = btnY;

 const rodHandIdx = heldItems.at(0) === rod ? 0 : (heldItems.at(1) === rod ? 1 : -1);
 const reeling = (rodHandIdx === 0 && trig0) || (rodHandIdx === 1 && trig1);
 const dropping = (btnA || btnX) && !fish;

 if (dropping) depth = Math.min(l.depth - 0.05, depth + dt * 1.4);

 if (reeling) {
 if (!fish) {
 depth = Math.max(0, depth - dt * 1.6);
 } else {
 const pullSpeed = Math.max(0.35, 1.5 - fish.w * 0.35);
 depth = Math.max(0, depth - dt * pullSpeed);
 tension = Math.min(1.0, tension + dt * (0.35 + fish.w * 0.22));
 buzz(rodHandIdx, 0.45, 40);

 if (tension >= 0.98) {
 lastText = `ОБРЫВ! (${fish.name} ${fish.w} кг)`;
 fish = null; bite = false; near = false; tension = 0;
 buzz(rodHandIdx, 1.0, 300);
 } else if (depth <= 0.1) {
 count++;
 totalWeight = +(totalWeight + fish.w).toFixed(2);
 lastText = `${fish.name} (${fish.w} кг)`;
 caughtFishMesh.scale.setScalar(0.7 + fish.w * 0.45);
 showFishTimer = 3.5;
 fish = null; bite = false; near = false; tension = 0;
 buzz(rodHandIdx, 1.0, 250);
 }
 }
 } else if (fish) {
 tension = Math.max(0.15, tension - dt * 0.55);
 depth = Math.min(l.depth - 0.1, depth + dt * 0.25 * fish.w);
 }

 if (showFishTimer > 0) {
 showFishTimer -= dt;
 caughtFishMesh.visible = true;
 caughtFishMesh.position.set(0, 0.35 + Math.sin(t * 10) * 0.03, -0.55);
 caughtFishMesh.rotation.y = Math.sin(t * 14) * 0.5;
 caughtFishMesh.rotation.x = Math.PI / 2;
 } else {
 caughtFishMesh.visible = false;
 }

 if (!fish && depth > l.depth * 0.65) {
 if (!near && Math.random() < dt * 0.28) near = true;
 if (near && !bite && Math.random() < dt * 0.38) {
 bite = true;
 if (rodHandIdx !== -1) buzz(rodHandIdx, 0.35, 100);
 }
 }

 nod.rotation.x = fish ? -0.65 + Math.sin(t * 25) * 0.15 : (bite ? -0.35 + Math.sin(t * 18) * 0.2 : -0.05);
 nod.getWorldPosition(tip);
 const pos = line.geometry.attributes.position;
 pos.setXYZ(0, tip.x, tip.y, tip.z);
 pos.needsUpdate = true;

 ctx.fillStyle = '#071912';
 ctx.fillRect(0, 0, 256, 256);
 ctx.fillStyle = '#39ff88';
 ctx.font = 'bold 17px sans-serif';
 ctx.fillText(l.name, 10, 24);
 ctx.font = '15px monospace';
 ctx.fillText(`Глубина: ${l.depth.toFixed(1)} м`, 10, 46);
 ctx.fillText(`Мормышка: ${depth.toFixed(1)} м`, 10, 66);
 ctx.fillText(`Улов: ${count} шт (${totalWeight} кг)`, 10, 86);

 if (fish) {
 ctx.fillStyle = '#222';
 ctx.fillRect(10, 96, 236, 12);
 ctx.fillStyle = tension > 0.75 ? '#ff2a00' : '#ffea00';
 ctx.fillRect(10, 96, 236 * tension, 12);
 }

 ctx.fillStyle = '#8c6239';
 ctx.fillRect(10, 202, 236, 14);
 const y = 122 + (depth / l.depth) * 76;
 ctx.fillStyle = '#ffea00';
 ctx.beginPath();
 ctx.arc(128, y, 5, 0, Math.PI * 2);
 ctx.fill();

 if (near || bite || fish) {
 ctx.fillStyle = bite || fish ? '#ff3b30' : '#00e5ff';
 ctx.fillRect(95, y + 6, 42, 10);
 ctx.font = 'bold 14px sans-serif';
 ctx.fillText(fish ? `ТАЩИ: ${fish.name} (${fish.w} кг)` : (bite ? 'ПОКЛЁВКА! ЖМИ КУРОК!' : 'Рыба у приманки'), 10, 125);
 }

 ctx.fillStyle = '#a8e6cf';
 ctx.font = '13px sans-serif';
 ctx.fillText(lastText, 10, 242);
 tex.needsUpdate = true;

 renderer.render(scene, camera);
});
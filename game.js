import { createIceRodMesh, createVibeMesh, createBalancerMesh, createScoopMesh, createIceAugerMesh } from './models.js';
import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  MORMYSHKI, VIBS, MONO_LINES, BRAID_LINES, LEADERS, TREBLES,
  BAITS, EQUIPMENT, CAFE_MENU
} from './tackleData.js';
import { SPECIES_DATA, createDetailedFish, updateFishAndLurePhysics } from './fish.js';
import { createPlayerBody } from './body.js';
import { createDetailedSonar, createPhysicsItem, stepItemPhysics } from './sonar.js';
import { sound } from './audio.js';
import { LOCATIONS, getDepthAt, createWorld } from './world.js';
import { PRO_GROUNDBAITS, createPromptSprite, createVRMenuSystem } from './ui.js';

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xdbeafe, 0.0055);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 500);
const playerRig = new THREE.Group();
playerRig.add(camera);
scene.add(playerRig);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.65;

const state = {
  locIdx: 0,
  money: 3500,
  hunger: 88,
  energy: 95,
  warmth: 96,
  rodType: 'spin',
  currentLure: { ...VIBS[0], treble: TREBLES[1] },
  currentLine: { ...BRAID_LINES[1] },
  lineWear: 0,
  currentLeader: { ...LEADERS[4] },
  currentTreble: { ...TREBLES[1] },
  currentBait: { ...BAITS[0] },
  baitCounts: { motyl: 30, oparysh: 20, worm: 15, repeynik: 15, mormysh_bait: 15, fish_cut: 10, live_bait: 0 },
  currentGroundbait: { ...PRO_GROUNDBAITS[1] },
  gbPortions: { gb_cheap: 0, gb_mid: 5, gb_pro: 0 },
  currentSonar: { ...EQUIPMENT.sonars[0] },
  sonarMode: 'pro',
  hasEchovisor: false,
  hasUnibox: false,
  hasHolder: false,
  hasRetriever: false,
  hasGaff: false,
  ownedTent: null,
  tentPlaced: false,
  currentAuger: { ...EQUIPMENT.augers[0] },
  currentBox: { ...EQUIPMENT.boxes[0] },
  sack: [],
  liveBaitCount: 2,
  buranRented: false,
  onBuran: false,
  headlightOn: false,
  dragLevel: 18
};

const world = createWorld(scene, (loc) => {
  const idx = LOCATIONS.findIndex((l) => l.id === loc.id);
  if (idx >= 0) state.locIdx = idx;
});
const promptUI = createPromptSprite(scene);
const vrMenu = createVRMenuSystem(scene);

const holes = [{ x: 0, z: -0.65, radius: 0.085, freeze: 0, feedLevel: 0 }];
let activeHole = holes[0];
let groundbaitPoint = { x: 0, z: -0.65, timer: 0, quality: 1, weightMult: 1, trophyMult: 1 };

const holeMesh = new THREE.Mesh(
  new THREE.CircleGeometry(0.088, 32),
  new THREE.MeshPhysicalMaterial({ color: 0x020b14, roughness: 0.05, metalness: 0.1, clearcoat: 1.0 })
);
holeMesh.rotation.x = -Math.PI / 2;
holeMesh.position.set(0, 0.005, -0.65);

const snowRim = new THREE.Mesh(
  new THREE.TorusGeometry(0.135, 0.032, 10, 28),
  new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
);
snowRim.rotation.x = Math.PI / 2;
snowRim.scale.set(1, 1, 0.42);
snowRim.position.set(0, 0.004, -0.65);
scene.add(holeMesh, snowRim);

const tentGroup = new THREE.Group();
const tentBody = new THREE.Mesh(
  new THREE.BoxGeometry(2.1, 1.85, 2.1),
  new THREE.MeshStandardMaterial({ color: 0xf97316, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
);
tentBody.position.y = 0.92;
const tentRoof = new THREE.Mesh(
  new THREE.ConeGeometry(1.55, 0.55, 4),
  new THREE.MeshStandardMaterial({ color: 0xf8fafc })
);
tentRoof.position.y = 2.1;
tentRoof.rotation.y = Math.PI / 4;
tentGroup.add(tentBody, tentRoof);
tentGroup.visible = false;
scene.add(tentGroup);
const tackleBox = new THREE.Group();
const boxMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.38, 0.34, 0.26),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.15 })
);
boxMesh.position.y = 0.17;
const boxLid = new THREE.Mesh(
  new THREE.BoxGeometry(0.40, 0.06, 0.28),
  new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45 })
);
boxLid.position.y = 0.36;
const boxStrap = new THREE.Mesh(
  new THREE.BoxGeometry(0.41, 0.04, 0.04),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 })
);
boxStrap.position.y = 0.22;
tackleBox.add(boxMesh, boxLid, boxStrap);
tackleBox.position.set(0.48, 0.01, -0.5);
tackleBox.userData.grabOffset = new THREE.Vector3(0, 0.32, 0);
createPhysicsItem(tackleBox, { halfHeight: 0.01, mass: 2.5 });
scene.add(tackleBox);

const rod = new THREE.Group();
const spinGroup = createIceRodMesh('vibe');
const reelPivot = spinGroup.userData.spoolGroup || new THREE.Group();

const mormGroup = createIceRodMesh('balalaika');
const kivok = mormGroup.userData.nodMesh || new THREE.Object3D();
mormGroup.visible = false;

const rodTip = new THREE.Object3D();
rodTip.position.set(0, 0, -0.60);
rod.add(spinGroup, mormGroup, rodTip);
rod.position.set(0.42, 0.42, -0.48);
rod.userData.grabOffset = new THREE.Vector3(0, 0, 0);
scene.add(rod);

const lureMesh = createVibeMesh(0x0284c7, 0xf97316);
const lurePos = new THREE.Vector3(0, 0.015, -0.65);
const lureVel = new THREE.Vector3();
lureMesh.position.copy(lurePos);
scene.add(lureMesh);

const fishingLine = new THREE.Line(
  new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
  new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 })
);
scene.add(fishingLine);

const auger = createIceAugerMesh();
auger.position.set(0.75, 0.01, -0.75);
createPhysicsItem(auger, { halfHeight: 0.01, mass: 3.2 });
scene.add(auger);

const scoop = createScoopMesh();
scoop.position.set(-0.48, 0.26, -0.52);
createPhysicsItem(scoop, { halfHeight: 0.26, mass: 0.4 });
scene.add(scoop);

const sonarObj = createDetailedSonar(scene);
sonarObj.group.position.set(-0.28, 0.09, -0.55);
sonarObj.group.userData.grabOffset = new THREE.Vector3(0, 0.02, 0);

const tipUps = [];
function spawnTipUp(x, z) {
  if (tipUps.length >= 5) return;
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.015, 20), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
  const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
  spool.rotation.z = Math.PI / 2;
  spool.position.set(0, 0.07, 0);
  const flagPivot = new THREE.Group();
  flagPivot.position.set(0.06, 0.02, 0);
  const spring = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.34, 0.008), new THREE.MeshStandardMaterial({ color: 0xd4d4d8 }));
  spring.position.y = 0.17;
  const flagCloth = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.06), new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide }));
  flagCloth.position.set(0.045, 0.31, 0);
  flagPivot.add(spring, flagCloth);
  flagPivot.rotation.z = 1.35;
  g.add(base, spool, flagPivot);
  g.position.set(x, 0.008, z);
  scene.add(g);
  tipUps.push({ group: g, spool, flagPivot, x, z, triggered: false, fish: null, timer: 12 + Math.random() * 25 });
}

const footprints = [];
const footMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.38 });
const footGeo = new THREE.PlaneGeometry(0.14, 0.28);
footGeo.rotateX(-Math.PI / 2);

function leaveFootprint(x, z, rotY, isBuran = false) {
  if (footprints.length > 260) {
    const old = footprints.shift();
    scene.remove(old.mesh);
  }
  const mesh = new THREE.Mesh(footGeo, footMat.clone());
  mesh.scale.set(isBuran ? 6.5 : 1.0, 1, isBuran ? 2.2 : 1.0);
  mesh.position.set(x, 0.003, z);
  mesh.rotation.y = rotY;
  scene.add(mesh);
  footprints.push({ mesh, life: 1.0 });
}

const grabbables = [rod, sonarObj.group, auger, tackleBox, scoop];
const controllers = [];
const raycaster = new THREE.Raycaster();
const tempMatrix = new THREE.Matrix4();
const itemBox = new THREE.Box3();

for (let i = 0; i < 2; i++) {
  const ctrl = renderer.xr.getController(i);
  ctrl.userData = { held: null, gp: null };
  playerRig.add(ctrl);
  controllers.push(ctrl);

  ctrl.addEventListener('connected', (e) => { ctrl.userData.gp = e.data.gamepad; });
  ctrl.addEventListener('disconnected', () => { ctrl.userData.gp = null; });

  ctrl.addEventListener('selectstart', () => {
    tempMatrix.identity().extractRotation(ctrl.matrixWorld);
    raycaster.ray.origin.setFromMatrixPosition(ctrl.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);

    if (sonarObj.raycastButtons(raycaster)) {
      sound.playSnap(950);
      return;
    }
    if (world.interactWorld(raycaster, playerBody.getFingerTips())) {
      return;
    }
  });

  ctrl.addEventListener('squeezestart', () => {
    sound.init();
    const p = new THREE.Vector3();
    ctrl.getWorldPosition(p);

    if (caughtFishMesh && caughtFishMesh.visible && fishAttachedToHook && p.distanceTo(caughtFishMesh.position) < 0.38) {
      fishAttachedToHook = false;
      caughtFishMesh.visible = false;
      sound.playSplash(0.7);
      sound.pulse(ctrl, 0.8, 120);

      const ud = caughtFishMesh.userData;
      const isBait = ud.sp.baitMax > 0 && ud.weightKg <= ud.sp.baitMax;
      if (isBait && state.liveBaitCount < 15) {
        state.liveBaitCount++;
      } else {
        const price = Math.round(ud.weightKg * ud.sp.priceKg * (ud.trophyStatus === 'rare' ? 3.5 : (ud.trophyStatus === 'trophy' ? 2.2 : 1.0)));
        state.sack.push({ name: ud.speciesName, weight: ud.weightKg, trophy: ud.trophyStatus, price });
        vrMenu.cafeOrders.forEach((ord) => {
          if (ord.species === ud.speciesName && ud.weightKg >= ord.minKg && ord.progress < ord.count) ord.progress++;
        });
      }
      return;
    }

    const rodCtrl = controllers.find((c) => c.userData.held === rod);
    if (rodCtrl && rodCtrl !== ctrl) {
      const reelWorld = new THREE.Vector3();
      reelPivot.getWorldPosition(reelWorld);
      if (p.distanceTo(reelWorld) < 0.28) {
        ctrl.userData.reeling = true;
        return;
      }
    }

    if (ctrl.userData.held) {
      const item = ctrl.userData.held;
      scene.attach(item);
      item.userData.held = false;
      ctrl.userData.held = null;
      return;
    }

    for (const item of grabbables) {
      if (item.userData.held) continue;
      itemBox.setFromObject(item).expandByScalar(0.28);
      if (itemBox.containsPoint(p) || p.distanceTo(item.position) < 0.52) {
        ctrl.attach(item);
        const off = item.userData.grabOffset || new THREE.Vector3();
        item.position.set(-off.x, -off.y, -off.z - 0.04);
        item.rotation.set(0, 0, 0);
        item.userData.held = true;
        ctrl.userData.held = item;
        sound.pulse(ctrl, 0.35, 35);
        break;
      }
    }
  });

  ctrl.addEventListener('squeezeend', () => {
    ctrl.userData.reeling = false;
  });
}

const playerBody = createPlayerBody(scene, playerRig, camera, controllers);

let lureInWater = true, lureDepth = 0.8, lineOutLen = 0.8;
let fishApproaching = false, biteActive = false, fishOn = null, snagged = false;
let tension = 0, btnCooldown = 0, stepDistAccum = 0, stepSide = 1;
let caughtFishMesh = null, fishAttachedToHook = false;
let prevRodY = 1, prevReelAngle = 0, drillAngleAccum = 0, prevDrillAngle = 0;

const clock = new THREE.Clock(), tipWorld = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3();

renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta());
  const t = clock.elapsedTime;
  const loc = LOCATIONS[state.locIdx];
  btnCooldown = Math.max(0, btnCooldown - dt);

  const fingerTips = playerBody.getFingerTips();
  sonarObj.checkTouchInteraction(fingerTips);

  const rodCtrl = controllers.find((c) => c.userData.held === rod) || null;
  const offCtrl = controllers.find((c) => c !== rodCtrl) || null;
  const curDepth = getDepthAt(state.locIdx, activeHole.x, activeHole.z);

  [tackleBox, sonarObj.group, auger, scoop].forEach((it) => stepItemPhysics(it, dt, (imp) => sound.playIceKnock(imp)));

  const worldState = world.update(dt, playerRig.position, playerRig.position, groundbaitPoint);

  let isMoving = false, moveSpeed = 0;
  let drillingNow = false;

  promptUI.hide();
  const camWorld = new THREE.Vector3();
  camera.getWorldPosition(camWorld);

  for (let i = 0; i < controllers.length; i++) {
    const c = controllers[i], gp = c.userData.gp;
    if (!gp) continue;
    const axX = gp.axes[2] || 0, axY = gp.axes[3] || 0;

    if (vrMenu.isOpen()) {
      if (btnCooldown <= 0) {
        if (Math.abs(axY) > 0.5) { vrMenu.moveCursor(axY > 0 ? 1 : -1); sound.playSnap(700); btnCooldown = 0.22; }
        if (Math.abs(axX) > 0.5) {
          const tabCounts = { box: 3, tackle: 5, cafe: 2, market: 1 };
          vrMenu.switchTab(axX > 0 ? 1 : -1, tabCounts[vrMenu.getMode()] || 1);
          sound.playSnap(850);
          btnCooldown = 0.25;
        }
        if (gp.buttons[5]?.pressed) { vrMenu.close(); btnCooldown = 0.3; }
        if (gp.buttons[0]?.pressed) {
          const sel = vrMenu.getSelectedItem(state);
          if (sel) {
            handleMenuSelect(sel);
            btnCooldown = 0.3;
          }
        }
      }
      continue;
    }

    if (i === 0 && (Math.abs(axX) > 0.15 || Math.abs(axY) > 0.15)) {
      isMoving = true;
      if (state.onBuran && world.buran) {
        moveSpeed = Math.abs(axY) * 8.5;
        world.buran.steerPivot.rotation.y = -axX * 0.45;
        world.buran.group.rotation.y -= axX * 1.35 * dt * (axY > 0.1 ? -1 : 1);
        const dir = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), world.buran.group.rotation.y);
        world.buran.group.position.addScaledVector(dir, -axY * 8.5 * dt);
        playerRig.position.copy(world.buran.group.position);
        stepDistAccum += moveSpeed * dt;
        if (stepDistAccum > 0.7) {
          stepDistAccum = 0;
          leaveFootprint(world.buran.group.position.x, world.buran.group.position.z, world.buran.group.rotation.y, true);
        }
      } else {
        moveSpeed = state.energy > 10 ? 2.5 : 1.2;
        camera.getWorldDirection(fwd);
        fwd.y = 0;
        fwd.normalize();
        right.crossVectors(fwd, camera.up).normalize();
        playerRig.position.addScaledVector(fwd, -axY * moveSpeed * dt);
        playerRig.position.addScaledVector(right, axX * moveSpeed * dt);
        stepDistAccum += moveSpeed * dt;
        if (stepDistAccum > 0.65) {
          stepDistAccum = 0;
          stepSide *= -1;
          leaveFootprint(playerRig.position.x + right.x * 0.14 * stepSide, playerRig.position.z + right.z * 0.14 * stepSide, Math.atan2(fwd.x, fwd.z), false);
        }
      }
    }

    if (i === 1 && Math.abs(axX) > 0.2 && !state.onBuran) {
      playerRig.rotation.y -= axX * 1.6 * dt;
    }

    if (c === rodCtrl && Math.abs(axY) > 0.55 && btnCooldown <= 0) {
      state.dragLevel = Math.max(1, Math.min(29, state.dragLevel + (axY > 0 ? 1 : -1)));
      sound.playSnap(1100 + state.dragLevel * 20);
      btnCooldown = 0.14;
    }

    if (c.userData.held === auger) {
      const aworld = new THREE.Vector3();
      auger.getWorldPosition(aworld);
      if (aworld.y < 0.85 && state.energy > 5) {
        const handPos = new THREE.Vector3();
        c.getWorldPosition(handPos);
        const ang = Math.atan2(handPos.z - aworld.z, handPos.x - aworld.x);
        const dang = Math.abs(ang - prevDrillAngle);
        if (dang > 0.06 && dang < 1.2) {
          drillingNow = true;
          drillAngleAccum += dang;
          auger.rotation.y += dang;
          state.energy = Math.max(0, state.energy - state.currentAuger.energyCost * 0.18 * dt);
          if (Math.random() < 0.35) sound.playIceDrill(controllers[0], controllers[1]);
          if (drillAngleAccum >= Math.PI * 5) {
            drillAngleAccum = 0;
            activeHole = { x: aworld.x, z: aworld.z, radius: state.currentAuger.diamMm / 1800, freeze: 0, feedLevel: 0 };
            holes.push(activeHole);
            holeMesh.position.set(activeHole.x, 0.005, activeHole.z);
            holeMesh.scale.setScalar(state.currentAuger.diamMm / 130);
            snowRim.position.set(activeHole.x, 0.004, activeHole.z);
            sound.playSplash(0.8);
          }
        }
        prevDrillAngle = ang;
      }
    }

    if (c.userData.held === scoop && btnCooldown <= 0) {
      const sworld = new THREE.Vector3();
      scoop.getWorldPosition(sworld);
      if (Math.hypot(sworld.x - activeHole.x, sworld.z - activeHole.z) < 0.25 && sworld.y < 0.25 && curDepth <= 2.1) {
        state.baitCounts.motyl = (state.baitCounts.motyl || 0) + 12;
        sound.playSplash(0.6);
        sound.pulse(c, 0.6, 100);
        btnCooldown = 2.0;
      }
    }
  }

  const pPos = playerRig.position;
  const trigPressed = (controllers[0]?.userData.gp?.buttons?.[0]?.pressed || controllers[1]?.userData.gp?.buttons?.[0]?.pressed);

  if (trigPressed && btnCooldown <= 0) {
    if (world.interactWorld(null, fingerTips)) {
      btnCooldown = 0.35;
    }
  }

  if (state.onBuran && world.buran) {
    promptUI.show(world.buran.group.position, 'B / Y', 'Слезть со снегохода «Буран»');
    if (btnCooldown <= 0 && (controllers[0]?.userData.gp?.buttons?.[5]?.pressed || controllers[1]?.userData.gp?.buttons?.[5]?.pressed)) {
      state.onBuran = false;
      btnCooldown = 0.4;
    }
  } else {
    for (const b of world.buildings) {
      const counterPos = b.userData.counterWorld.clone();
      if (pPos.distanceTo(counterPos) < 2.4 && !vrMenu.isOpen()) {
        const labels = {
          tackle: 'Открыть прилавок (Снасти, Эховизор, Палатки)',
          market: 'Сдать улов на Рыбный рынок',
          cafe: 'Меню кафе и Доска заказов РР4',
          rental: state.buranRented ? 'Снегоход «Буран» уже арендован' : 'Арендовать снегоход «Буран» (1 500 ₽)'
        };
        promptUI.show(counterPos, 'Курок', labels[b.userData.type]);
        if (trigPressed && btnCooldown <= 0) {
          if (b.userData.type === 'rental') {
            if (!state.buranRented && state.money >= 1500) {
              state.money -= 1500;
              state.buranRented = true;
              sound.playCoin();
            }
          } else {
            vrMenu.open(b.userData.type, counterPos, camWorld);
          }
          btnCooldown = 0.4;
        }
      }
    }

    if (!vrMenu.isOpen() && pPos.distanceTo(tackleBox.position) < 1.35) {
      promptUI.show(tackleBox.position, 'Курок', 'Открыть ящик (Инвентарь РР4)');
      if (trigPressed && btnCooldown <= 0) {
        vrMenu.open('box', tackleBox.position, camWorld);
        btnCooldown = 0.4;
      }
    } else if (!vrMenu.isOpen() && state.buranRented && world.buran && pPos.distanceTo(world.buran.group.position) < 2.2) {
      promptUI.show(world.buran.group.position, 'Курок', 'Сесть за руль «Бурана»');
      if (trigPressed && btnCooldown <= 0) {
        state.onBuran = true;
        btnCooldown = 0.4;
      }
    }
  }

  rodTip.getWorldPosition(tipWorld);
  let reelSpeed = 0, swingBoost = 0;

  if (rodCtrl) {
    const rPos = new THREE.Vector3();
    rodCtrl.getWorldPosition(rPos);
    const dy = (rPos.y - prevRodY) / Math.max(0.01, dt);
    prevRodY = rPos.y;
    if (dy > 0.55) {
      swingBoost = Math.min(0.45, dy * 0.25);
      if (biteActive && !fishOn && !fishAttachedToHook) {
        startFishFight(worldState, curDepth);
      }
    }
  }

  if (offCtrl && offCtrl.userData.reeling) {
    const oPos = new THREE.Vector3();
    offCtrl.getWorldPosition(oPos);
    const ang = Math.atan2(oPos.y - rPosYOrZero(rodCtrl), oPos.z - rPosZOrZero(rodCtrl));
    let dAng = ang - prevReelAngle;
    if (dAng > Math.PI) dAng -= Math.PI * 2;
    if (dAng < -Math.PI) dAng += Math.PI * 2;
    if (Math.abs(dAng) > 0.03) {
      reelSpeed = Math.abs(dAng) * 3.8;
      reelPivot.rotation.x += dAng;
      sound.pulse(offCtrl, 0.25, 18);
    }
    prevReelAngle = ang;
  }

  const distTipToHole = Math.hypot(tipWorld.x - activeHole.x, tipWorld.z - activeHole.z);

  if (lureInWater && !fishOn && distTipToHole > 1.35) {
    lureInWater = false;
    lineOutLen = 0.45;
    lurePos.set(activeHole.x, 0.025, activeHole.z);
    lureVel.set(0, 0, 0);
    biteActive = false;
    fishApproaching = false;
    sound.playSplash(0.35);
  }

  if (rodCtrl?.userData.gp?.buttons?.[4]?.pressed && btnCooldown <= 0 && !fishOn) {
    if (distTipToHole <= activeHole.radius + 0.45) {
      lureInWater = true;
      lureDepth = Math.min(curDepth, lureDepth + 0.65);
      lineOutLen = lureDepth + 0.3;
      sound.playSplash(0.45);
    } else {
      lureInWater = false;
      lineOutLen = Math.min(curDepth + 1.8, lineOutLen + 0.55);
    }
    btnCooldown = 0.25;
  }

  if (reelSpeed > 0.05) {
    if (lureInWater && !fishOn) {
      lureDepth = Math.max(0.15, lureDepth - reelSpeed * 0.45 * dt);
    } else if (!lureInWater) {
      lineOutLen = Math.max(0.18, lineOutLen - reelSpeed * 0.65 * dt);
    }
  }

  const effectiveDepth = Math.max(0.1, lureDepth - swingBoost);

  if (lureInWater && !fishOn && !biteActive && !snagged && !fishAttachedToHook) {
    const nearSnag = worldState.snags.some((sg) => Math.hypot(activeHole.x - sg.x, activeHole.z - sg.z) < sg.radius);
    if (nearSnag && lureDepth > curDepth - 0.25 && Math.random() < dt * 0.06) {
      snagged = true;
      tension = 0.65;
      sound.playIceKnock(0.9);
    }

    const nearSchool = worldState.fishSchools.find((sc) => Math.hypot(sc.x - activeHole.x, sc.z - activeHole.z) < 4.5);
    fishApproaching = !!nearSchool;

    if (nearSchool && Math.abs(effectiveDepth - Math.min(curDepth - 0.15, nearSchool.depth)) < 1.5) {
      const slumpMult = worldState.isMiddaySlump ? 0.55 : 1.0;
      const leaderMult = state.currentLeader ? state.currentLeader.stealth : 1.0;
      const gbMult = nearSchool.feedTimer > 0 ? 1.45 : 1.0;
      const biteChance = dt * 0.18 * worldState.weather.biteMult * slumpMult * leaderMult * gbMult;
      if (Math.random() < biteChance) {
        biteActive = true;
        if (rodCtrl) sound.pulse(rodCtrl, 0.8, 100);
      }
    }
  }

  if (fishOn) {
    const lineLimit = Math.min(state.currentLine.maxKg, state.currentLeader ? state.currentLeader.maxKg : 99);
    const dragForce = (state.dragLevel / 29) * lineLimit;
    const fishPull = fishOn.weight * (0.65 + Math.abs(Math.sin(t * 3.2)) * 0.85);

    if (fishPull > dragForce) {
      lureDepth = Math.min(curDepth + 3.0, lureDepth + (fishPull - dragForce) * 0.35 * dt);
      if (Math.random() < 0.45) sound.playDragClick(rodCtrl, Math.min(1, fishPull / lineLimit));
    } else if (reelSpeed > 0.05) {
      lureDepth = Math.max(0, lureDepth - reelSpeed * 0.55 * dt);
    }

    tension = Math.min(1.05, Math.max(0.1, (Math.min(fishPull, dragForce) + reelSpeed * 0.45) / lineLimit));
    state.lineWear = Math.min(100, state.lineWear + tension * 0.25 * dt);

    if (tension >= 1.0) {
      sound.playSnap(2200);
      fishOn = null;
      tension = 0;
    } else if (lureDepth <= 0.12) {
      caughtFishMesh = createDetailedFish(fishOn.name, fishOn.weight);
      caughtFishMesh.position.set(activeHole.x, 0.25, activeHole.z);
      scene.add(caughtFishMesh);
      fishAttachedToHook = true;
      sound.playSplash(0.9);
      fishOn = null;
      tension = 0;
    }
  }

  tipUps.forEach((tu) => {
    if (!tu.triggered) {
      tu.timer -= dt;
      if (tu.timer <= 0) {
        tu.triggered = true;
        tu.flagPivot.rotation.z = 0;
        tu.fish = { name: Math.random() > 0.45 ? 'Щука' : 'Судак', weight: +(1.2 + Math.random() * 5.8).toFixed(2) };
        sound.playSnap(1400);
      }
    } else {
      tu.spool.rotation.x += 0.5 * dt;
    }
  });

  if (lureInWater) {
    lurePos.set(activeHole.x, -effectiveDepth * 0.15, activeHole.z);
    lureMesh.position.copy(lurePos);
    if (biteActive && state.rodType === 'morm') {
      kivok.rotation.x = Math.sin(t * 28) * 0.35;
    } else {
      kivok.rotation.x *= 0.85;
    }
  } else {
    lureVel.y -= 9.8 * dt;
    lurePos.addScaledVector(lureVel, dt);
    const groundY = (pPos.y || 0) + 0.018;
    if (lurePos.y <= groundY) {
      lurePos.y = groundY;
      lureVel.x *= 0.82;
      lureVel.z *= 0.82;
      lureVel.y = 0;
    }
    const delta = new THREE.Vector3().subVectors(lurePos, tipWorld);
    const dist = delta.length();
    if (dist > lineOutLen && dist > 0.001) {
      delta.normalize();
      lurePos.copy(tipWorld).addScaledVector(delta, lineOutLen);
      lureVel.multiplyScalar(0.5);
    }
    lureMesh.position.copy(lurePos);
    lureMesh.lookAt(tipWorld.x, lurePos.y, tipWorld.z);
  }

  const lAttr = fishingLine.geometry.attributes.position;
  lAttr.setXYZ(0, tipWorld.x, tipWorld.y, tipWorld.z);
  const endTarget = fishAttachedToHook && caughtFishMesh
    ? caughtFishMesh.position
    : (lureInWater ? new THREE.Vector3(activeHole.x, 0.005, activeHole.z) : lurePos);
  lAttr.setXYZ(1, endTarget.x, endTarget.y, endTarget.z);
  lAttr.needsUpdate = true;

  const fadeRate = 0.004 + worldState.weather.wind * 0.045;
  for (let i = footprints.length - 1; i >= 0; i--) {
    footprints[i].life -= fadeRate * dt;
    footprints[i].mesh.material.opacity = Math.max(0, footprints[i].life * 0.38);
    if (footprints[i].life <= 0) {
      scene.remove(footprints[i].mesh);
      footprints.splice(i, 1);
    }
  }

  state.hunger = Math.max(0, state.hunger - 0.08 * dt);
  if (isMoving || drillingNow) {
    state.warmth = Math.min(100, state.warmth + 1.8 * dt);
    if (drillingNow) state.energy = Math.max(0, state.energy - 1.2 * dt);
  } else {
    const insideShelter = state.tentPlaced && pPos.distanceTo(tentGroup.position) < 1.6;
    if (insideShelter) {
      state.warmth = Math.min(100, state.warmth + 2.5 * dt);
    } else {
      state.warmth = Math.max(0, state.warmth - (0.04 + worldState.weather.wind * 0.14) * dt);
    }
    if (state.hunger > 25 && state.warmth > 25) state.energy = Math.min(100, state.energy + 0.6 * dt);
  }

  const sackWeight = state.sack.reduce((s, f) => s + f.weight, 0);
  sonarObj.update({
    dt, t,
    modelName: state.currentSonar.name,
    holePos: new THREE.Vector3(activeHole.x, 0, activeHole.z),
    holeRadius: activeHole.radius,
    hasUnibox: state.hasUnibox,
    hasHolder: state.hasHolder,
    onIceHitSound: () => sound.playIceKnock(0.4),
    curDepth,
    effectiveDepth,
    lureInWater,
    fishApproaching,
    biteActive,
    fishOn,
    locName: loc.name,
    sackWeight,
    boxConfig: state.currentBox.config
  });

  sound.updateAtmosphere({
    windStrength: worldState.weather.wind,
    engineActive: state.onBuran,
    engineSpeed: moveSpeed / 8.5
  });

  playerBody.update({
    dt, isMoving, moveSpeed, onSled: state.onBuran,
    stats: { ...state, timeStr: worldState.timeStr, weatherName: worldState.weather.name },
    tension, dragLevel: state.dragLevel
  });

  if (vrMenu.isOpen()) vrMenu.render(state);
  renderer.render(scene, camera);
});

function rPosYOrZero(ctrl) {
  if (!ctrl) return 0;
  const v = new THREE.Vector3();
  ctrl.getWorldPosition(v);
  return v.y;
}

function rPosZOrZero(ctrl) {
  if (!ctrl) return 0;
  const v = new THREE.Vector3();
  ctrl.getWorldPosition(v);
  return v.z;
}

function startFishFight(worldState, curDepth) {
  const loc = LOCATIONS[state.locIdx];
  const nearSchool = worldState.fishSchools.find((sc) => Math.hypot(sc.x - activeHole.x, sc.z - activeHole.z) < 4.5);
  const pool = state.rodType === 'spin' ? loc.spinFish : loc.mormFish;
  const speciesName = nearSchool && nearSchool.species ? nearSchool.species : pool[Math.floor(Math.random() * pool.length)];
  const sp = SPECIES_DATA[speciesName] || SPECIES_DATA['Окунь'];

  const depthBias = Math.min(1, curDepth / 5.5);
  const gbWeightBonus = groundbaitPoint.timer > 0 ? groundbaitPoint.weightMult : 1.0;
  const gbTrophyBonus = groundbaitPoint.timer > 0 ? groundbaitPoint.trophyMult : 1.0;
  const roll = Math.pow(Math.random(), Math.max(0.45, 1.0 - depthBias * 0.9) / gbTrophyBonus);
  const weight = +(Math.min(sp.maxKg, (sp.minKg + roll * (sp.maxKg - sp.minKg)) * gbWeightBonus)).toFixed(3);

  if (sp.teeth && (!state.currentLeader || !state.currentLeader.biteResistant) && Math.random() < 0.55) {
    sound.playSnap(2400);
    biteActive = false;
    return;
  }

  fishOn = { name: speciesName, weight };
  biteActive = false;
  tension = 0.25;
}

function handleMenuSelect(sel) {
  if (sel.action === 'toggleRod') {
    state.rodType = state.rodType === 'spin' ? 'morm' : 'spin';
    spinGroup.visible = state.rodType === 'spin';
    mormGroup.visible = state.rodType === 'morm';
  } else if (sel.action === 'nextLure') {
    const list = state.rodType === 'spin' ? VIBS : MORMYSHKI;
    const idx = (list.findIndex((x) => x.id === state.currentLure.id) + 1) % list.length;
    state.currentLure = { ...list[idx] };
    if (lureMesh.children && lureMesh.children[0]?.material) {
      lureMesh.children[0].material.color.setHex(state.currentLure.color);
    }
  } else if (sel.action === 'nextLine') {
    const allLines = new Array(...MONO_LINES, ...BRAID_LINES);
    const idx = (allLines.findIndex((x) => x.id === state.currentLine.id) + 1) % allLines.length;
    state.currentLine = { ...allLines.at(idx) };
    state.lineWear = 0;
  } else if (sel.action === 'nextLeader') {
    const idx = (LEADERS.findIndex((x) => x.id === state.currentLeader.id) + 1) % LEADERS.length;
    state.currentLeader = { ...LEADERS.at(idx) };
  } else if (sel.action === 'nextTreble') {
    const idx = (TREBLES.findIndex((x) => x.id === state.currentTreble.id) + 1) % TREBLES.length;
    state.currentTreble = { ...TREBLES.at(idx) };
  } else if (sel.action === 'nextBait') {
    const idx = (BAITS.findIndex((x) => x.id === state.currentBait.id) + 1) % BAITS.length;
    state.currentBait = { ...BAITS.at(idx) };
  } else if (sel.action === 'toggleSonarMode' && state.hasEchovisor) {
    state.sonarMode = state.sonarMode === 'pro' ? 'echovisor' : 'pro';
    sonarObj.cycleMode();
    sound.playSnap(1200);
  } else if (sel.action === 'nextGb') {
    const idx = (PRO_GROUNDBAITS.findIndex((x) => x.id === state.currentGroundbait.id) + 1) % PRO_GROUNDBAITS.length;
    state.currentGroundbait = { ...PRO_GROUNDBAITS.at(idx) };
    if ((state.gbPortions[state.currentGroundbait.id] || 0) > 0) {
      state.gbPortions[state.currentGroundbait.id]--;
      groundbaitPoint = {
        x: activeHole.x,
        z: activeHole.z,
        timer: 180,
        quality: state.currentGroundbait.quality,
        weightMult: state.currentGroundbait.weightMult,
        trophyMult: state.currentGroundbait.trophyMult
      };
      sound.playSplash(0.6);
    }
  } else if (sel.action === 'toggleTent' && state.ownedTent) {
    state.tentPlaced = !state.tentPlaced;
    tentGroup.visible = state.tentPlaced;
    tentGroup.position.set(activeHole.x, 0, activeHole.z);
    const s = state.ownedTent.size;
    tentGroup.scale.set(s / 2.1, 1, s / 2.1);
  } else if (sel.action === 'useRetriever' && state.hasRetriever && snagged) {
    snagged = false;
    tension = 0;
    sound.playIceKnock(0.8);
  } else if (sel.action === 'sellAll' && state.sack.length > 0) {
    const total = Math.round(state.sack.reduce((s, f) => s + f.price, 0) * state.currentBox.priceBonus);
    state.money += total;
    state.sack = new Array();
    sound.playCoin();
  } else if (sel.action === 'deliverOrder') {
    const ord = vrMenu.cafeOrders.at(sel.orderIdx);
    if (ord && ord.progress >= ord.count) {
      state.money += ord.reward;
      ord.progress = 0;
      ord.count++;
      sound.playCoin();
    }
  } else if (sel.price !== undefined && state.money >= sel.price) {
    state.money -= sel.price;
    sound.playCoin();
    if (sel.cat === 'lure') state.currentLure = { ...sel.item };
    if (sel.cat === 'tackle') {
      if (sel.item.type === 'line') {
        state.currentLine = { ...sel.item };
        state.lineWear = 0;
      } else if (sel.item.kind) {
        state.currentLeader = { ...sel.item };
      } else {
        state.currentTreble = { ...sel.item };
      }
    }
    if (sel.cat === 'bait') {
      if (sel.item.portions) {
        state.gbPortions[sel.item.id] = (state.gbPortions[sel.item.id] || 0) + sel.item.portions;
      } else {
        state.baitCounts[sel.item.id] = (state.baitCounts[sel.item.id] || 0) + sel.item.qty;
      }
    }
    if (sel.cat === 'sonar') state.currentSonar = { ...sel.item };
    if (sel.cat === 'upgrade') {
      if (sel.item.id === 'echovisor_sensor') state.hasEchovisor = true;
      if (sel.item.id === 'unibox_kit') {
        state.hasUnibox = true;
        state.hasHolder = true;
      }
    }
    if (sel.cat === 'bundle') {
      state.currentSonar = { ...EQUIPMENT.sonars.at(2) };
      state.hasEchovisor = true;
      state.hasUnibox = true;
      state.hasHolder = true;
    }
    if (sel.cat === 'tent') state.ownedTent = { ...sel.item };
    if (sel.cat === 'auger') {
      state.currentAuger = { ...sel.item };
    }
    if (sel.cat === 'box') {
      state.currentBox = { ...sel.item };
      tackleBox.scale.setScalar(sel.item.scale);
    }
    if (sel.cat === 'tool') {
      if (sel.item.id === 'lure_retriever') state.hasRetriever = true;
      if (sel.item.id === 'gaff') state.hasGaff = true;
      if (sel.item.id === 'tip_up') spawnTipUp(activeHole.x + 1.5, activeHole.z - 1.5);
    }
    if (sel.cat === 'food') {
      state.hunger = Math.min(100, state.hunger + sel.item.hunger);
      state.energy = Math.min(100, state.energy + sel.item.energy);
      state.warmth = Math.min(100, state.warmth + sel.item.warmth);
    }
  }
}


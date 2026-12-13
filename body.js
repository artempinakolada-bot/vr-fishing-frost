import * as THREE from 'three';

function makeSuitTexture(baseHex, accentHex) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#' + baseHex.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 128; i += 4) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
  }
  ctx.fillStyle = '#' + accentHex.toString(16).padStart(6, '0');
  ctx.fillRect(0, 96, 128, 10);
  return new THREE.CanvasTexture(c);
}

function buildDetailedArm(side, suitMat, gloveMat, cuffMat) {
  const isLeft = side === 'left';
  const sign = isLeft ? -1 : 1;

  const upperArm = new THREE.Group();
  const upperMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.30, 14), suitMat);
  upperMesh.position.y = -0.15;
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), suitMat);
  upperArm.add(upperMesh, shoulderCap);

  const foreArm = new THREE.Group();
  const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), suitMat);
  const foreMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.046, 0.27, 14), suitMat);
  foreMesh.position.y = -0.135;
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.048, 0.045, 14), cuffMat);
  cuff.position.y = -0.255;
  foreArm.add(elbowCap, foreMesh, cuff);

  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.032, 0.092), gloveMat);
  palm.position.set(0, 0, -0.015);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.04, 12), cuffMat);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.set(0, 0, 0.045);
  hand.add(palm, wrist);

  const fingers = [];
  const fingerSpecs = [
    { name: 'index',  x: -0.029 * sign, len: [0.028, 0.022, 0.018], r: 0.0085 },
    { name: 'middle', x: -0.009 * sign, len: [0.031, 0.024, 0.019], r: 0.0088 },
    { name: 'ring',   x:  0.011 * sign, len: [0.028, 0.022, 0.017], r: 0.0082 },
    { name: 'pinky',  x:  0.029 * sign, len: [0.022, 0.017, 0.014], r: 0.0072 }
  ];

  fingerSpecs.forEach(fs => {
    const fRoot = new THREE.Group();
    fRoot.position.set(fs.x, 0.002, -0.058);
    let parent = fRoot;
    const joints = [];
    fs.len.forEach((segLen, idx) => {
      const joint = new THREE.Group();
      if (idx > 0) joint.position.set(0, 0, -fs.len[idx - 1]);
      const seg = new THREE.Mesh(new THREE.CapsuleGeometry(fs.r * (1 - idx * 0.12), segLen * 0.65, 6, 8), gloveMat);
      seg.rotation.x = Math.PI / 2;
      seg.position.set(0, 0, -segLen * 0.5);
      joint.add(seg);
      parent.add(joint);
      parent = joint;
      joints.push(joint);
    });
    hand.add(fRoot);
    fingers.push({ name: fs.name, joints });
  });

  const thumbRoot = new THREE.Group();
  thumbRoot.position.set(-0.042 * sign, -0.006, -0.015);
  thumbRoot.rotation.set(0.25, 0.65 * sign, -0.45 * sign);
  const thumbJoints = [];
  let tParent = thumbRoot;
  [0.026, 0.022].forEach((segLen, idx) => {
    const j = new THREE.Group();
    if (idx > 0) j.position.set(0, 0, -0.026);
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, segLen * 0.65, 6, 8), gloveMat);
    seg.rotation.x = Math.PI / 2;
    seg.position.set(0, 0, -segLen * 0.5);
    j.add(seg);
    tParent.add(j);
    tParent = j;
    thumbJoints.push(j);
  });
  hand.add(thumbRoot);
  fingers.push({ name: 'thumb', joints: thumbJoints });

  let wristScreenTex = null, wristCtx = null;
  if (isLeft) {
    const wc = document.createElement('canvas');
    wc.width = 256; wc.height = 128;
    wristCtx = wc.getContext('2d');
    wristScreenTex = new THREE.CanvasTexture(wc);
    const watchBody = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.012, 0.042), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }));
    watchBody.position.set(0, 0.024, 0.038);
    const watchDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.050, 0.036), new THREE.MeshBasicMaterial({ map: wristScreenTex }));
    watchDisplay.rotation.x = -Math.PI / 2;
    watchDisplay.position.set(0, 0.0305, 0.038);
    hand.add(watchBody, watchDisplay);
  }

  return { upperArm, foreArm, hand, fingers, wristCtx, wristScreenTex };
}

function buildDetailedLeg(side, suitMat, kneePatchMat, bootMat, soleMat) {
  const hip = new THREE.Group();
  const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.078, 0.42, 14), suitMat);
  thigh.position.y = -0.21;
  hip.add(thigh);

  const knee = new THREE.Group();
  knee.position.y = -0.42;
  const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), kneePatchMat);
  const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.068, 0.36, 14), suitMat);
  shin.position.y = -0.18;

  const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.066, 0.24, 14), bootMat);
  bootShaft.position.y = -0.34;
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.075, 0.27), bootMat);
  foot.position.set(0, -0.445, -0.055);
  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), bootMat);
  toe.scale.set(1.0, 0.65, 1.2);
  toe.position.set(0, -0.445, -0.17);
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.022, 0.29), soleMat);
  sole.position.set(0, -0.482, -0.065);

  knee.add(kneeCap, shin, bootShaft, foot, toe, sole);
  hip.add(knee);
  return { hip, knee };
}

export function createPlayerBody(scene, playerRig, camera, controllers) {
  const suitTex = makeSuitTexture(0x283544, 0xf97316);
  const suitMat = new THREE.MeshStandardMaterial({ map: suitTex, roughness: 0.82 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const kneePatchMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.45 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.95 });

  const bodyRoot = new THREE.Group();
  const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.52, 16), suitMat);
  jacket.scale.set(1.15, 1, 0.72);
  jacket.position.set(0, -0.34, 0.06);
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.165, 0.18, 16), suitMat);
  pelvis.scale.set(1.12, 1, 0.72);
  pelvis.position.set(0, -0.65, 0.06);
  bodyRoot.add(jacket, pelvis);

  const leftLeg = buildDetailedLeg('left', suitMat, kneePatchMat, bootMat, soleMat);
  leftLeg.hip.position.set(-0.11, -0.70, 0.05);
  const rightLeg = buildDetailedLeg('right', suitMat, kneePatchMat, bootMat, soleMat);
  rightLeg.hip.position.set(0.11, -0.70, 0.05);
  bodyRoot.add(leftLeg.hip, rightLeg.hip);
  playerRig.add(bodyRoot);

  const leftArm = buildDetailedArm('left', suitMat, gloveMat, cuffMat);
  const rightArm = buildDetailedArm('right', suitMat, gloveMat, cuffMat);
  scene.add(leftArm.upperArm, leftArm.foreArm, rightArm.upperArm, rightArm.foreArm);

  if (controllers[0]) controllers[0].add(leftArm.hand);
  if (controllers[1]) controllers[1].add(rightArm.hand);

  let walkPhase = 0;
  const camPos = new THREE.Vector3(), camDir = new THREE.Vector3(), shoulderPos = new THREE.Vector3(), handPos = new THREE.Vector3();

  function update({ dt, isMoving, moveSpeed, onSled, stats, timeStr, weatherName, tension, dragLevel }) {
    camPos.copy(camera.position);
    camera.getWorldDirection(camDir);
    const bodyYaw = Math.atan2(camDir.x, camDir.z) + Math.PI;

    bodyRoot.position.set(camPos.x, camPos.y, camPos.z);
    bodyRoot.rotation.y = bodyYaw;

    const headHeight = Math.max(0.65, Math.min(1.85, camPos.y));
    const crouchBend = onSled ? 1.15 : Math.max(0, (1.62 - headHeight) * 1.45);

    if (isMoving && !onSled) {
      walkPhase += dt * (4.5 + moveSpeed * 2.2);
      const swing = Math.sin(walkPhase) * 0.48;
      leftLeg.hip.rotation.x = swing - crouchBend * 0.55;
      rightLeg.hip.rotation.x = -swing - crouchBend * 0.55;
      leftLeg.knee.rotation.x = Math.max(0, -swing * 0.85) + crouchBend;
      rightLeg.knee.rotation.x = Math.max(0, swing * 0.85) + crouchBend;
    } else {
      leftLeg.hip.rotation.x = -crouchBend * 0.65;
      rightLeg.hip.rotation.x = -crouchBend * 0.65;
      leftLeg.knee.rotation.x = crouchBend * 1.1;
      rightLeg.knee.rotation.x = crouchBend * 1.1;
    }

    [leftArm, rightArm].forEach((arm, idx) => {
      const ctrl = controllers[idx];
      if (!ctrl) return;
      const sideSign = idx === 0 ? -1 : 1;
      shoulderPos.set(sideSign * 0.21, -0.16, 0.05).applyAxisAngle(new THREE.Vector3(0, 1, 0), bodyYaw).add(bodyRoot.position);
      playerRig.localToWorld(shoulderPos);
      ctrl.getWorldPosition(handPos);

      const elbowPos = shoulderPos.clone().lerp(handPos, 0.52);
      elbowPos.y -= 0.08;
      elbowPos.x += sideSign * 0.05;

      arm.upperArm.position.copy(shoulderPos);
      arm.upperArm.lookAt(elbowPos);
      arm.upperArm.rotateX(Math.PI / 2);

      arm.foreArm.position.copy(elbowPos);
      arm.foreArm.lookAt(handPos);
      arm.foreArm.rotateX(Math.PI / 2);

      const gp = ctrl.userData?.gp;
      const held = ctrl.userData?.held;
      const gripVal = held ? 0.95 : (gp?.buttons?.[1]?.value || 0);
      const trigVal = held ? 0.45 : (gp?.buttons?.[0]?.value || 0);

      arm.fingers.forEach(f => {
        const curl = f.name === 'index' ? trigVal * 0.85 : (f.name === 'thumb' ? gripVal * 0.55 : gripVal * 0.92);
        f.joints.forEach((j, ji) => { j.rotation.x = curl * (0.75 + ji * 0.25); });
      });
    });

    if (leftArm.wristCtx && leftArm.wristScreenTex) {
      const ctx = leftArm.wristCtx;
      ctx.fillStyle = '#090f1a';
      ctx.fillRect(0, 0, 256, 128);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(`${timeStr}  ${weatherName}`, 10, 20);

      const bars = [
        { label: 'ГОЛ', val: stats.hunger, color: '#f59e0b', y: 32 },
        { label: 'ЭНР', val: stats.energy, color: '#22c55e', y: 54 },
        { label: 'ТЕП', val: stats.warmth, color: '#38bdf8', y: 76 }
      ];
      bars.forEach(b => {
        ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 13px sans-serif';
        ctx.fillText(b.label, 10, b.y + 12);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(46, b.y, 120, 13);
        ctx.fillStyle = b.color; ctx.fillRect(46, b.y, Math.max(2, (b.val / 100) * 120), 13);
      });

      ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 13px sans-serif';
      ctx.fillText(`ФР:${dragLevel}`, 176, 44);
      ctx.fillStyle = '#1e293b'; ctx.fillRect(176, 54, 70, 35);
      const loadColor = tension > 0.8 ? '#ef4444' : (tension > 0.55 ? '#facc15' : '#4ade80');
      ctx.fillStyle = loadColor;
      ctx.fillRect(176, 54, Math.min(70, tension * 70), 35);

      ctx.fillStyle = '#64748b'; ctx.font = '12px sans-serif';
      ctx.fillText(`Баланс: ${stats.money} ₽`, 10, 114);
      leftArm.wristScreenTex.needsUpdate = true;
    }
  }

  return { update, bodyRoot };
}
    if (leftArm.wristCtx && leftArm.wristScreenTex) {
      const ctx = leftArm.wristCtx;
      ctx.fillStyle = '#090f1a';
      ctx.fillRect(0, 0, 256, 128);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(timeStr + '  ' + weatherName, 10, 20);

      const bars = [
        { label: 'ГОЛ', val: stats.hunger, color: '#f59e0b', y: 32 },
        { label: 'ЭНР', val: stats.energy, color: '#22c55e', y: 54 },
        { label: 'ТЕП', val: stats.warmth, color: '#38bdf8', y: 76 }
      ];
      bars.forEach(b => {
        ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 13px sans-serif';
        ctx.fillText(b.label, 10, b.y + 12);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(46, b.y, 120, 13);
        ctx.fillStyle = b.color; ctx.fillRect(46, b.y, Math.max(2, (b.val / 100) * 120), 13);
      });

      ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 13px sans-serif';
      ctx.fillText('ФР:' + dragLevel, 176, 44);
      ctx.fillStyle = '#1e293b'; ctx.fillRect(176, 54, 70, 35);
      const loadColor = tension > 0.8 ? '#ef4444' : (tension > 0.55 ? '#facc15' : '#4ade80');
      ctx.fillStyle = loadColor;
      ctx.fillRect(176, 54, Math.min(70, tension * 70), 35);

      ctx.fillStyle = '#64748b'; ctx.font = '12px sans-serif';
      ctx.fillText('Баланс: ' + stats.money + ' ₽', 10, 114);
      leftArm.wristScreenTex.needsUpdate = true;
    }
  }

  return { update, bodyRoot };
}

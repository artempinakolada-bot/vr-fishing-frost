import * as THREE from 'three';

export function createPhysicsItem(mesh, { halfHeight = 0.05, mass = 1.0, bounciness = 0.15, friction = 7.5 } = {}) {
  mesh.userData.phys = {
    vel: new THREE.Vector3(),
    halfHeight,
    mass,
    bounciness,
    friction,
    grounded: true
  };
  return mesh;
}

export function stepItemPhysics(mesh, dt, onImpact) {
  const p = mesh.userData?.phys;
  if (!p || mesh.userData.held) return;

  p.vel.y -= 9.81 * dt;
  mesh.position.addScaledVector(p.vel, dt);

  if (mesh.position.y <= p.halfHeight) {
    if (!p.grounded && p.vel.y < -1.1 && onImpact) onImpact(Math.min(1, Math.abs(p.vel.y) / 5));
    mesh.position.y = p.halfHeight;
    if (Math.abs(p.vel.y) > 0.45) {
      p.vel.y = -p.vel.y * p.bounciness;
    } else {
      p.vel.y = 0;
      p.grounded = true;
    }
    const damp = Math.max(0, 1 - p.friction * dt);
    p.vel.x *= damp;
    p.vel.z *= damp;
  } else {
    p.grounded = false;
  }
}

function buildPraktikTransducer() {
  const sensor = new THREE.Group();
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.25 });
  const bumperMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.042, 14), rubberMat);
  tailCone.position.y = 0.038;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.055, 16), rubberMat);
  tube.position.y = -0.008;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.022, 16), steelMat);
  cap.position.y = -0.044;
  const bumper = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.018, 16), bumperMat);
  bumper.position.y = -0.048;

  sensor.add(tailCone, tube, cap, bumper);
  return sensor;
}

export function createDetailedSonar(scene) {
  const group = new THREE.Group();

  const uniboxMesh = new THREE.Group();
  const evaMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const uniboxFrame = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.044, 0.25), evaMat);
  const slotPocket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.046, 0.16), new THREE.MeshStandardMaterial({ color: 0x090d16 }));
  slotPocket.position.set(-0.072, 0.002, 0.01);
  uniboxMesh.add(uniboxFrame, slotPocket);
  uniboxMesh.visible = false;
  group.add(uniboxMesh);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.036, 0.22), bodyMat);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.039, 0.195), bezelMat);
  group.add(body, bezel);

  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 256; labelCanvas.height = 64;
  const lCtx = labelCanvas.getContext('2d');
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  const brandPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.028), new THREE.MeshBasicMaterial({ map: labelTex }));
  brandPlate.rotation.x = -Math.PI / 2;
  brandPlate.position.set(0, 0.0205, -0.082);
  group.add(brandPlate);

  const btnMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.8 });
  [-0.03, 0, 0.03].forEach(bx => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 10), btnMat);
    btn.position.set(bx, 0.021, 0.082);
    group.add(btn);
  });

  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 256; screenCanvas.height = 256;
  const ctx = screenCanvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.114, 0.142), new THREE.MeshBasicMaterial({ map: screenTex }));
  screenMesh.rotation.x = -Math.PI / 2;
  screenMesh.position.set(0, 0.0205, -0.002);
  group.add(screenMesh);

  const sensor = buildPraktikTransducer();
  sensor.position.set(0, 0.02, -0.55);
  scene.add(sensor);

  const holderFloat = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.028, 14), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
  holderFloat.visible = false;
  scene.add(holderFloat);

  const cableGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
  const cableLine = new THREE.Line(cableGeo, new THREE.LineBasicMaterial({ color: 0xf97316 }));
  scene.add(cableLine);

  const sensorVel = new THREE.Vector3();
  let sensorInWater = true;

  const history = Array.from({ length: 64 }, () => ({ depth: 3.0, lure: 1.5, fishY: null, fishSize: 0 }));
  let histTimer = 0, lastBrand = '';

  function updateBranding(modelName) {
    if (lastBrand === modelName) return;
    lastBrand = modelName;
    if (modelName === 'Практик 6М') {
      bodyMat.color.setHex(0xf97316); group.scale.set(1, 1, 1);
    } else if (modelName === 'Практик 8') {
      bodyMat.color.setHex(0xea580c); group.scale.set(1.05, 1.05, 1.05);
    } else if (modelName === 'Практик 8 MAX') {
      bodyMat.color.setHex(0xd97706); group.scale.set(1.22, 1.1, 1.25);
    } else {
      bodyMat.color.setHex(0x1e293b); group.scale.set(1.55, 1.2, 1.35);
    }

    lCtx.fillStyle = modelName.includes('Garmin') ? '#0f172a' : '#ea580c';
    lCtx.fillRect(0, 0, 256, 64);
    lCtx.fillStyle = '#ffffff';
    lCtx.font = 'bold 28px sans-serif';
    lCtx.textAlign = 'center';
    lCtx.fillText(modelName.toUpperCase(), 128, 42);
    labelTex.needsUpdate = true;
  }

  function update({
    dt, t, modelName, holePos, holeRadius = 0.09,
    hasUnibox = false, hasHolder = false, onIceHitSound,
    curDepth, effectiveDepth, lureInWater, fishApproaching, biteActive, fishOn, locName, sackWeight, boxCapKg
  }) {
    updateBranding(modelName);
    const isGarmin = modelName.includes('Garmin');
    uniboxMesh.visible = hasUnibox && !isGarmin;
    holderFloat.visible = hasHolder && !isGarmin && sensorInWater;

    const sonarWorld = new THREE.Vector3();
    group.getWorldPosition(sonarWorld);

    if (!isGarmin) {
      const isHeld = !!group.userData.held;
      const distToHole2D = Math.hypot(sensor.position.x - holePos.x, sensor.position.z - holePos.z);

      if (isHeld && hasUnibox) {
        const slotWorld = new THREE.Vector3(-0.072, 0.01, 0.01);
        group.localToWorld(slotWorld);
        sensor.position.copy(slotWorld);
        sensor.rotation.set(Math.PI / 2, 0, 0);
        sensorVel.set(0, 0, 0);
        sensorInWater = false;
      } else {
        const cableLen = 1.15;
        sensorVel.y -= 9.81 * dt;
        sensor.position.addScaledVector(sensorVel, dt);

        const offset = new THREE.Vector3().subVectors(sensor.position, sonarWorld);
        if (offset.length() > cableLen) {
          offset.normalize().multiplyScalar(cableLen);
          const nextPos = sonarWorld.clone().add(offset);
          sensorVel.addScaledVector(new THREE.Vector3().subVectors(nextPos, sensor.position), 18 * dt);
          sensor.position.copy(nextPos);
        }

        if (distToHole2D <= holeRadius && sensor.position.y <= 0.03) {
          sensorInWater = true;
          sensor.position.x += (holePos.x - sensor.position.x) * Math.min(1, 10 * dt);
          sensor.position.z += (holePos.z - sensor.position.z) * Math.min(1, 10 * dt);
          sensor.position.y = hasHolder ? 0.005 : -0.02;
          sensorVel.set(0, 0, 0);
          sensor.rotation.set(0, 0, 0);
          holderFloat.position.set(sensor.position.x, 0.015, sensor.position.z);
        } else {
          sensorInWater = false;
          if (sensor.position.y <= 0.02) {
            if (sensorVel.y < -1.0 && onIceHitSound) onIceHitSound();
            sensor.position.y = 0.02;
            sensorVel.y = 0;
            sensorVel.x *= Math.max(0, 1 - 8 * dt);
            sensorVel.z *= Math.max(0, 1 - 8 * dt);
            sensor.rotation.set(Math.PI / 2, Math.atan2(offset.x, offset.z), 0);
          } else {
            sensor.rotation.set(offset.z * 0.6, 0, -offset.x * 0.6);
          }
        }
      }
    } else {
      sensorInWater = Math.hypot(sonarWorld.x - holePos.x, sonarWorld.z - holePos.z) < 1.8;
      sensor.position.set(holePos.x + 0.04, 0.01, holePos.z + 0.03);
      sensor.rotation.set(0, 0, 0);
    }

    const cAttr = cableLine.geometry.attributes.position;
    const mid = sonarWorld.clone().lerp(sensor.position, 0.5);
    mid.y = Math.max(0.015, mid.y - 0.08);
    cAttr.setXYZ(0, sonarWorld.x, sonarWorld.y, sonarWorld.z);
    cAttr.setXYZ(1, mid.x, mid.y, mid.z);
    cAttr.setXYZ(2, sensor.position.x, sensor.position.y + 0.045, sensor.position.z);
    cAttr.needsUpdate = true;

    histTimer += dt;
    if (histTimer >= 0.06) {
      histTimer = 0;
      history.shift();
      if (!sensorInWater) {
        history.push({ depth: null, lure: null, fishY: null, fishSize: 0 });
      } else {
        const hasFish = fishApproaching || biteActive || !!fishOn;
        const fDepth = hasFish ? Math.min(curDepth - 0.1, effectiveDepth + 0.25 + Math.sin(t * 4) * 0.18) : null;
        history.push({
          depth: curDepth,
          lure: lureInWater ? effectiveDepth : null,
          fishY: fDepth,
          fishSize: fishOn ? 1.0 : (biteActive ? 0.8 : 0.55)
        });
      }
    }

    const maxScale = Math.max(2, Math.ceil(curDepth + 0.5));
    const toY = (d) => 46 + Math.min(1, Math.max(0, d / maxScale)) * 165;

    if (modelName === 'Практик 6М') {
      ctx.fillStyle = '#9ca3af'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#111827'; ctx.font = 'bold 24px monospace';
      ctx.fillText(sensorInWater ? `${curDepth.toFixed(1)}м` : '--- м', 10, 30);
      ctx.font = '13px sans-serif'; ctx.fillText('ПРАКТИК 6М • ПРО', 105, 26);

      if (!sensorInWater) {
        ctx.fillStyle = '#1f2937'; ctx.font = 'bold 15px sans-serif';
        ctx.fillText('ДАТЧИК НЕ В ВОДЕ', 26, 130);
      } else {
        history.forEach((h, idx) => {
          if (h.depth === null) return;
          const x = 8 + idx * 2.9;
          const by = toY(h.depth);
          ctx.fillStyle = '#1f2937'; ctx.fillRect(x, by, 3, 220 - by);
          if (h.lure !== null) { ctx.fillStyle = '#000'; ctx.fillRect(x, toY(h.lure), 3, 3); }
          if (h.fishY !== null) { ctx.fillStyle = '#000'; ctx.fillRect(x, toY(h.fishY) - 2, 3, 6 * h.fishSize); }
        });
      }

      ctx.strokeStyle = '#374151'; ctx.strokeRect(202, 42, 46, 178);
      if (sensorInWater) {
        const curBy = toY(curDepth);
        ctx.fillStyle = '#000'; ctx.fillRect(204, curBy, 42, 220 - curBy);
        if (lureInWater) ctx.fillRect(206, toY(effectiveDepth), 38, 4);
        if (fishApproaching || biteActive || fishOn) ctx.fillRect(206, toY(effectiveDepth + 0.2), 38, 9);
      }
    } else if (isGarmin) {
      ctx.fillStyle = '#040d1a'; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#1e3a5f'; ctx.lineWidth = 1;
      for (let r = 45; r <= 180; r += 45) {
        ctx.beginPath(); ctx.arc(32, 46, r, 0, Math.PI * 0.48); ctx.stroke();
      }
      ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 14px monospace';
      ctx.fillText(`GARMIN LiveScope • ${sensorInWater ? curDepth.toFixed(1) + 'м' : 'НЕТ ЛУНКИ'}`, 10, 22);

      if (sensorInWater) {
        ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(32, toY(curDepth));
        ctx.lineTo(130, toY(curDepth * 0.94) + Math.sin(t) * 2);
        ctx.lineTo(225, toY(curDepth * 0.88));
        ctx.stroke();

        if (lureInWater) {
          const lx = 68 + Math.sin(t * 2.5) * 6;
          const ly = toY(effectiveDepth);
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill();
        }
        if (fishApproaching || biteActive || fishOn) {
          const distOff = fishOn ? 6 : (biteActive ? 14 : 42 + Math.sin(t * 2) * 18);
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.ellipse(68 + distOff, toY(effectiveDepth) + 6, 18, 6, -0.1, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else {
      const isMax = modelName === 'Практик 8 MAX';
      ctx.fillStyle = '#061529'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 22px monospace';
      ctx.fillText(sensorInWater ? `${curDepth.toFixed(1)}м` : '--- м', 10, 28);
      ctx.fillStyle = '#facc15'; ctx.font = 'bold 13px sans-serif';
      ctx.fillText(modelName, 92, 24);

      if (!sensorInWater) {
        ctx.fillStyle = '#f87171'; ctx.font = 'bold 15px sans-serif';
        ctx.fillText('ОПУСТИ ДАТЧИК В ЛУНКУ', 20, 130);
      } else {
        const histWidth = isMax ? 148 : 204;
        const stepX = histWidth / history.length;
        history.forEach((h, idx) => {
          if (h.depth === null) return;
          const x = 6 + idx * stepX;
          const by = toY(h.depth);
          ctx.fillStyle = '#ef4444'; ctx.fillRect(x, by, stepX + 0.5, 6);
          ctx.fillStyle = '#f59e0b'; ctx.fillRect(x, by + 6, stepX + 0.5, 220 - by - 6);
          if (h.lure !== null) { ctx.fillStyle = '#facc15'; ctx.fillRect(x, toY(h.lure), stepX + 0.5, 3); }
          if (h.fishY !== null) {
            ctx.fillStyle = h.fishSize > 0.7 ? '#ef4444' : '#22c55e';
            ctx.fillRect(x, toY(h.fishY) - 2, stepX + 0.5, 7 * h.fishSize);
          }
        });

        if (isMax) {
          ctx.strokeStyle = '#38bdf8'; ctx.strokeRect(160, 42, 46, 178);
          ctx.fillStyle = '#ef4444'; ctx.fillRect(162, 198, 42, 20);
          if (lureInWater && curDepth - effectiveDepth < 2.0) {
            const zy = 200 - ((curDepth - effectiveDepth) / 2.0) * 150;
            ctx.fillStyle = '#facc15'; ctx.fillRect(164, zy, 38, 4);
          }
          if (fishApproaching || biteActive || fishOn) {
            ctx.fillStyle = '#ef4444'; ctx.fillRect(164, 175, 38, 12);
          }
        }
      }

      ctx.strokeStyle = '#1e3a5f'; ctx.strokeRect(212, 42, 36, 178);
      if (sensorInWater) {
        ctx.fillStyle = '#ef4444'; ctx.fillRect(214, toY(curDepth), 32, 220 - toY(curDepth));
        if (lureInWater) { ctx.fillStyle = '#facc15'; ctx.fillRect(216, toY(effectiveDepth), 28, 4); }
      }
    }

    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(0, 224, 256, 32);
    ctx.fillStyle = '#4ade80'; ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`${locName} • Садок: ${sackWeight.toFixed(1)}/${boxCapKg}кг`, 8, 244);
    screenTex.needsUpdate = true;
  }

  createPhysicsItem(group, { halfHeight: 0.022, mass: 0.45 });
  return { group, sensor, update };
            }

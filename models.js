import * as THREE from 'three';

function createCorkTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c69359';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3200; i++) {
        ctx.fillStyle = Math.random() > 0.45 ? 'rgba(92, 54, 18, 0.35)' : 'rgba(235, 198, 148, 0.3)';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 6, 1 + Math.random() * 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

function createVibeScaleTexture(baseHex, bellyHex) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.45, '#' + baseHex.toString(16).padStart(6, '0'));
    grad.addColorStop(0.85, '#' + bellyHex.toString(16).padStart(6, '0'));
    grad.addColorStop(1, '#ffffff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.5;
    for (let y = 20; y < 220; y += 14) {
        for (let x = 0; x < 512; x += 18) {
            ctx.beginPath();
            ctx.arc(x + (y % 28 === 0 ? 9 : 0), y, 8, -Math.PI * 0.4, Math.PI * 0.4);
            ctx.stroke();
        }
    }

    ctx.strokeStyle = 'rgba(220, 38, 38, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(110, 128, 42, -0.7, 0.7);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 8;
    return tex;
}

export function createIceRodMesh(type = 'vibe') {
    const rod = new THREE.Group();
    const corkTex = createCorkTexture();

    const corkMat = new THREE.MeshStandardMaterial({ map: corkTex, bumpMap: corkTex, bumpScale: 0.002, roughness: 0.82 });
    const evaMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75 });
    const blankMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.25, metalness: 0.55 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.9 });

    if (type === 'balalaika') {
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.1 });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.031, 0.022, 32), bodyMat);
        body.rotation.z = Math.PI / 2;
        rod.add(body);

        const spoolRim = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.003, 10, 28), evaMat);
        spoolRim.rotation.y = Math.PI / 2;
        spoolRim.position.x = -0.011;
        rod.add(spoolRim);

        const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.028, 16), metalMat);
        nut.rotation.z = Math.PI / 2;
        rod.add(nut);

        const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0028, 0.25, 12), blankMat);
        whip.rotation.x = -Math.PI / 2;
        whip.position.set(0, 0.006, -0.14);
        rod.add(whip);

        const nod = new THREE.Mesh(
            new THREE.BoxGeometry(0.0022, 0.0005, 0.075),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.4 })
        );
        nod.position.set(0, 0.006, -0.295);
        rod.add(nod);

        const tipBead = new THREE.Mesh(
            new THREE.SphereGeometry(0.0034, 12, 12),
            new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, roughness: 0.3 })
        );
        tipBead.position.set(0, 0.006, -0.332);
        rod.add(tipBead);
        rod.userData = { nodMesh: nod, tipMesh: tipBead };
    } else {
        const handlePts = new Array(
            new THREE.Vector2(0.008, -0.08),
            new THREE.Vector2(0.016, -0.075),
            new THREE.Vector2(0.014, -0.03),
            new THREE.Vector2(0.0155, 0.02),
            new THREE.Vector2(0.013, 0.075),
            new THREE.Vector2(0.007, 0.08)
        );
        const handleGeo = new THREE.LatheGeometry(handlePts, 24);
        handleGeo.rotateX(Math.PI / 2);
        rod.add(new THREE.Mesh(handleGeo, corkMat));

        const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0155, 0.048, 20), evaMat);
        seat.rotation.x = Math.PI / 2;
        seat.position.z = -0.018;
        rod.add(seat);

        const lockRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.012, 20), metalMat);
        lockRing.rotation.x = Math.PI / 2;
        lockRing.position.z = -0.042;
        rod.add(lockRing);

        const reelFoot = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.028, 0.022), metalMat);
        reelFoot.position.set(0, -0.024, -0.018);
        rod.add(reelFoot);

        const spoolGroup = new THREE.Group();
        spoolGroup.position.set(0, -0.042, -0.018);
        const outerFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.018, 28), metalMat);
        outerFlange.rotation.z = Math.PI / 2;
        spoolGroup.add(outerFlange);

        const lineCore = new THREE.Mesh(
            new THREE.CylinderGeometry(0.026, 0.026, 0.014, 24),
            new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
        );
        lineCore.rotation.z = Math.PI / 2;
        spoolGroup.add(lineCore);

        const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.036, 0.008), metalMat);
        crankArm.position.set(-0.012, 0.01, 0);
        spoolGroup.add(crankArm);

        const crankKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.018, 12), evaMat);
        crankKnob.rotation.z = Math.PI / 2;
        crankKnob.position.set(-0.02, 0.024, 0);
        spoolGroup.add(crankKnob);
        rod.add(spoolGroup);
        rod.userData = { spoolGroup };

        const blank = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0048, 0.52, 16), blankMat);
        blank.rotation.x = -Math.PI / 2;
        blank.position.set(0, 0, -0.34);
        rod.add(blank);

        for (let i = 1; i <= 4; i++) {
            const rz = -0.16 - i * 0.11;
            const rad = 0.0055 - i * 0.0008;
            const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.0008, 10, 18), metalMat);
            ring.position.set(0, -0.0065, rz);
            rod.add(ring);

            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.006, 0.004), metalMat);
            leg.position.set(0, -0.003, rz);
            rod.add(leg);
        }
    }

    return rod;
}
export function createVibeMesh(colorHex = 0x0284c7, bellyHex = 0xf97316) {
    const vibe = new THREE.Group();
    const scaleTex = createVibeScaleTexture(colorHex, bellyHex);

    const bodyPts = new Array(
        new THREE.Vector2(0.001, -0.046),
        new THREE.Vector2(0.011, -0.032),
        new THREE.Vector2(0.0165, -0.012),
        new THREE.Vector2(0.015, 0.012),
        new THREE.Vector2(0.0085, 0.032),
        new THREE.Vector2(0.002, 0.046)
    );
    const bodyGeo = new THREE.LatheGeometry(bodyPts, 24);
    bodyGeo.rotateX(Math.PI / 2);
    bodyGeo.scale(0.46, 1.0, 1.0);

    const bodyMat = new THREE.MeshPhysicalMaterial({
        map: scaleTex,
        roughness: 0.16,
        metalness: 0.65,
        clearcoat: 1.0,
        clearcoatRoughness: 0.12
    });
    vibe.add(new THREE.Mesh(bodyGeo, bodyMat));

    const finMat = new THREE.MeshPhysicalMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.78,
        roughness: 0.3
    });
    const dorsalFin = new THREE.Mesh(new THREE.ConeGeometry(0.0065, 0.017, 4), finMat);
    dorsalFin.rotation.x = -0.5;
    dorsalFin.scale.set(0.25, 1, 1);
    dorsalFin.position.set(0, 0.015, 0.008);
    vibe.add(dorsalFin);

    const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.022, 4), finMat);
    tailFin.rotation.x = Math.PI / 2;
    tailFin.scale.set(0.2, 1, 1);
    tailFin.position.set(0, 0.001, 0.048);
    vibe.add(tailFin);

    const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.15 });
    const topLoop = new THREE.Mesh(new THREE.TorusGeometry(0.0032, 0.0007, 8, 16), metalMat);
    topLoop.rotation.y = Math.PI / 2;
    topLoop.position.set(0, 0.0165, -0.008);
    vibe.add(topLoop);

    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.1, metalness: 0.2 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });
    new Array(-1, 1).forEach((side) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 12, 12), eyeMat);
        eye.position.set(side * 0.0056, 0.0035, -0.031);
        vibe.add(eye);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0019, 10, 10), pupilMat);
        pupil.position.set(side * 0.0076, 0.0035, -0.031);
        vibe.add(pupil);
    });

    new Array(-0.006, 0.044).forEach((hz, idx) => {
        const hookGroup = new THREE.Group();
        hookGroup.position.set(0, idx === 0 ? -0.0155 : -0.002, hz);
        for (let k = 0; k < 3; k++) {
            const prong = new THREE.Mesh(
                new THREE.TorusGeometry(0.0048, 0.0006, 8, 14, Math.PI * 1.15),
                metalMat
            );
            prong.rotation.y = (k * Math.PI * 2) / 3;
            prong.rotation.z = Math.PI;
            hookGroup.add(prong);
        }
        vibe.add(hookGroup);
    });

    return vibe;
}

export function createBalancerMesh(colorHex = 0x22c55e) {
    const bal = new THREE.Group();
    const scaleTex = createVibeScaleTexture(colorHex, 0xfef08a);

    const bodyPts = new Array(
        new THREE.Vector2(0.001, -0.036),
        new THREE.Vector2(0.01, -0.02),
        new THREE.Vector2(0.013, 0.0),
        new THREE.Vector2(0.008, 0.022),
        new THREE.Vector2(0.003, 0.034)
    );
    const bodyGeo = new THREE.LatheGeometry(bodyPts, 20);
    bodyGeo.rotateX(Math.PI / 2);
    bodyGeo.scale(0.55, 0.9, 1.0);

    bal.add(new THREE.Mesh(bodyGeo, new THREE.MeshPhysicalMaterial({ map: scaleTex, roughness: 0.2, metalness: 0.65, clearcoat: 0.9 })));

    const tailMat = new THREE.MeshPhysicalMaterial({ color: 0xef4444, transparent: true, opacity: 0.72, roughness: 0.15 });
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.015, 0.016), tailMat);
    tail.position.set(0, 0.002, 0.036);
    bal.add(tail);

    const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });
    const topLoop = new THREE.Mesh(new THREE.TorusGeometry(0.003, 0.0007, 8, 12), metalMat);
    topLoop.rotation.y = Math.PI / 2;
    topLoop.position.set(0, 0.0125, 0);
    bal.add(topLoop);

    const dropBead = new THREE.Mesh(new THREE.SphereGeometry(0.0038, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    dropBead.position.set(0, -0.016, 0);
    bal.add(dropBead);

    return bal;
}

export function createScoopMesh() {
    const scoop = new THREE.Group();

    const foamMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65, metalness: 0.05 });
    const redMetalMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.65, side: THREE.DoubleSide });
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide });

    const handlePts = new Array(
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.015, 0.012),
        new THREE.Vector2(0.0155, 0.15),
        new THREE.Vector2(0.0185, 0.175),
        new THREE.Vector2(0.006, 0.185)
    );
    const handleGeo = new THREE.LatheGeometry(handlePts, 20);
    scoop.add(new THREE.Mesh(handleGeo, foamMat));

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.21, 12), redMetalMat);
    shaft.position.y = -0.105;
    scoop.add(shaft);

    const bowl = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 24, 14, 0, Math.PI * 2, Math.PI * 0.68, Math.PI * 0.32),
        redMetalMat
    );
    bowl.position.set(0, -0.21, 0);
    bowl.rotation.x = 0.22;
    scoop.add(bowl);

    for (let ring = 0; ring < 2; ring++) {
        const count = ring === 0 ? 6 : 10;
        const rDist = ring === 0 ? 0.015 : 0.031;
        for (let k = 0; k < count; k++) {
            const ang = (k / count) * Math.PI * 2;
            const hole = new THREE.Mesh(new THREE.CircleGeometry(0.0032, 10), holeMat);
            hole.rotation.x = -Math.PI / 2 + 0.22;
            hole.position.set(Math.cos(ang) * rDist, -0.252 + ring * 0.004, Math.sin(ang) * rDist);
            scoop.add(hole);
        }
    }

    scoop.userData.grabOffset = new THREE.Vector3(0, 0.09, 0);
    return scoop;
}

export function createIceAugerMesh() {
    const auger = new THREE.Group();

    const shaftMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.6 });
    const spiralMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.4, metalness: 0.55 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.12 });

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.35, 16), shaftMat);
    shaft.position.y = 0.68;
    auger.add(shaft);

    const spiralPoints = new Array();
    const turns = 4.5;
    const steps = 72;
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const angle = t * turns * Math.PI * 2;
        const r = 0.062;
        spiralPoints.push(new THREE.Vector3(Math.cos(angle) * r, 0.08 + t * 0.58, Math.sin(angle) * r));
    }
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPoints);
    const spiralGeo = new THREE.TubeGeometry(spiralCurve, 72, 0.013, 10, false);
    auger.add(new THREE.Mesh(spiralGeo, spiralMat));

    new Array(-1, 1).forEach((side) => {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.006, 0.028), bladeMat);
        blade.position.set(side * 0.036, 0.015, side * 0.012);
        blade.rotation.z = side * -0.22;
        auger.add(blade);
    });

    const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.06, 14), gripMat);
    lock.position.y = 0.82;
    auger.add(lock);

    const upperBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.024), shaftMat);
    upperBar.position.set(0.11, 1.34, 0);
    auger.add(upperBar);

    const handleTop = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 16), gripMat);
    handleTop.position.set(0.22, 1.42, 0);
    auger.add(handleTop);

    const handleMid = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 16), gripMat);
    handleMid.position.set(-0.12, 1.12, 0);
    auger.add(handleMid);

    const midArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.024, 0.024), shaftMat);
    midArm.position.set(-0.06, 1.12, 0);
    auger.add(midArm);

    auger.userData.grabOffset = new THREE.Vector3(0.22, 1.38, 0);
    return auger;
}

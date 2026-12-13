import * as THREE from 'three';

export function createIceRodMesh(type = 'vibe') {
    const rod = new THREE.Group();

    const corkMat = new THREE.MeshStandardMaterial({ color: 0xc2935b, roughness: 0.85 });
    const evaMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
    const blankMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.4 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.85 });

    if (type === 'balalaika') {
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45 });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.022, 24), bodyMat);
        body.rotation.z = Math.PI / 2;
        rod.add(body);

        const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.026, 12), evaMat);
        nut.rotation.z = Math.PI / 2;
        rod.add(nut);

        const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0028, 0.24, 10), blankMat);
        whip.rotation.x = -Math.PI / 2;
        whip.position.set(0, 0.006, -0.14);
        rod.add(whip);

        const nod = new THREE.Mesh(
            new THREE.BoxGeometry(0.002, 0.0006, 0.065),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
        );
        nod.position.set(0, 0.006, -0.29);
        rod.add(nod);

        const tipBead = new THREE.Mesh(
            new THREE.SphereGeometry(0.0032, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0xef4444 })
        );
        tipBead.position.set(0, 0.006, -0.322);
        rod.add(tipBead);
        rod.userData = { nodMesh: nod, tipMesh: tipBead };
    } else {
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.16, 16), corkMat);
        handle.rotation.x = Math.PI / 2;
        rod.add(handle);

        const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.045, 16), evaMat);
        seat.rotation.x = Math.PI / 2;
        seat.position.z = -0.02;
        rod.add(seat);

        const reelFoot = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.026, 0.02), metalMat);
        reelFoot.position.set(0, -0.022, -0.02);
        rod.add(reelFoot);

        const reelSpool = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 20), metalMat);
        reelSpool.rotation.z = Math.PI / 2;
        reelSpool.position.set(0, -0.036, -0.02);
        rod.add(reelSpool);

        const blank = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0045, 0.48, 12), blankMat);
        blank.rotation.x = -Math.PI / 2;
        blank.position.set(0, 0, -0.32);
        rod.add(blank);

        for (let i = 1; i <= 3; i++) {
            const rz = -0.18 - i * 0.12;
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.005 - i * 0.0008, 0.0008, 8, 14), metalMat);
            ring.position.set(0, -0.006, rz);
            rod.add(ring);
        }
    }

    return rod;
}

export function createVibeMesh(colorHex = 0x38bdf8, bellyHex = 0xf97316) {
    const vibe = new THREE.Group();

    const bodyGeo = new THREE.SphereGeometry(0.016, 20, 16);
    bodyGeo.scale(0.45, 0.95, 2.7);
    const body = new THREE.Mesh(
        bodyGeo,
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.22, metalness: 0.65 })
    );
    vibe.add(body);

    const bellyGeo = new THREE.SphereGeometry(0.014, 16, 12);
    bellyGeo.scale(0.42, 0.55, 2.3);
    const belly = new THREE.Mesh(
        bellyGeo,
        new THREE.MeshStandardMaterial({ color: bellyHex, roughness: 0.3, metalness: 0.4 })
    );
    belly.position.set(0, -0.006, 0);
    vibe.add(belly);

    const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });
    const topLoop = new THREE.Mesh(new THREE.TorusGeometry(0.0032, 0.0007, 8, 14), metalMat);
    topLoop.rotation.y = Math.PI / 2;
    topLoop.position.set(0, 0.016, -0.005);
    vibe.add(topLoop);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });
    new Array(-1, 1).forEach((side) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 10, 10), eyeMat);
        eye.position.set(side * 0.0065, 0.003, -0.028);
        vibe.add(eye);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 8, 8), pupilMat);
        pupil.position.set(side * 0.0085, 0.003, -0.028);
        vibe.add(pupil);
    });

    new Array(-0.005, 0.042).forEach((hz, idx) => {
        const hookGroup = new THREE.Group();
        hookGroup.position.set(0, idx === 0 ? -0.015 : -0.002, hz);
        for (let k = 0; k < 3; k++) {
            const prong = new THREE.Mesh(
                new THREE.TorusGeometry(0.0045, 0.0006, 6, 12, Math.PI * 1.15),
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

    const bodyGeo = new THREE.SphereGeometry(0.013, 18, 14);
    bodyGeo.scale(0.55, 0.85, 2.4);
    const body = new THREE.Mesh(
        bodyGeo,
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.25, metalness: 0.6 })
    );
    bal.add(body);

    const tailMat = new THREE.MeshPhysicalMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.68,
        roughness: 0.2
    });
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.016), tailMat);
    tail.position.set(0, 0.002, 0.034);
    bal.add(tail);

    const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });
    const topLoop = new THREE.Mesh(new THREE.TorusGeometry(0.003, 0.0007, 8, 12), metalMat);
    topLoop.rotation.y = Math.PI / 2;
    topLoop.position.set(0, 0.012, 0);
    bal.add(topLoop);

    const dropBead = new THREE.Mesh(
        new THREE.SphereGeometry(0.0038, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    dropBead.position.set(0, -0.016, 0);
    bal.add(dropBead);

    return bal;
}

export function createIceAugerMesh() {
    const auger = new THREE.Group();

    const shaftMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.5 });
    const spiralMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.45, metalness: 0.45 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.15 });

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.35, 14), shaftMat);
    shaft.position.y = 0.68;
    auger.add(shaft);

    const spiralPoints = new Array();
    const turns = 4.5;
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const angle = t * turns * Math.PI * 2;
        const r = 0.062;
        spiralPoints.push(new THREE.Vector3(Math.cos(angle) * r, 0.08 + t * 0.58, Math.sin(angle) * r));
    }
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPoints);
    const spiralGeo = new THREE.TubeGeometry(spiralCurve, 64, 0.012, 8, false);
    auger.add(new THREE.Mesh(spiralGeo, spiralMat));

    new Array(-1, 1).forEach((side) => {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.006, 0.028), bladeMat);
        blade.position.set(side * 0.036, 0.015, side * 0.012);
        blade.rotation.z = side * -0.22;
        auger.add(blade);
    });

    const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.06, 12), gripMat);
    lock.position.y = 0.82;
    auger.add(lock);

    const upperBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.024), shaftMat);
    upperBar.position.set(0.11, 1.34, 0);
    auger.add(upperBar);

    const handleTop = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 14), gripMat);
    handleTop.position.set(0.22, 1.42, 0);
    auger.add(handleTop);

    const handleMid = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 14), gripMat);
    handleMid.position.set(-0.12, 1.12, 0);
    auger.add(handleMid);

    const midArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.024, 0.024), shaftMat);
    midArm.position.set(-0.06, 1.12, 0);
    auger.add(midArm);

    return auger;
}


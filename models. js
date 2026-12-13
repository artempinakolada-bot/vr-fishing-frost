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

addCabinSign(parent, text, x, y, z) {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 128;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#291506';
        ctx.fillRect(0, 0, 512, 128);
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 8;
        ctx.strokeRect(6, 6, 500, 116);
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 34px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(text, 256, 76);

        const board = new THREE.Mesh(
            new THREE.PlaneGeometry(2.5, 0.62),
            new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })
        );
        board.position.set(x, y, z);
        parent.add(board);
    }

    buildLocationStand(loc) {
        const stand = new THREE.Group();
        stand.position.set(-2.5, 1.5, -loc.bankDist - 3.5);

        const postMat = new THREE.MeshStandardMaterial({ map: this.woodTex, color: 0x5c3a21 });
        const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 10), postMat);
        postL.position.set(-1.1, 1.1, 0);
        stand.add(postL);

        const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 10), postMat);
        postR.position.set(1.1, 1.1, 0);
        stand.add(postR);

        const board = new THREE.Mesh(
            new THREE.BoxGeometry(2.35, 1.45, 0.1),
            new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
        );
        board.position.set(0, 1.45, 0);
        stand.add(board);

        LOCATIONS.forEach((item, idx) => {
            const row = Math.floor(idx / 2);
            const col = idx % 2;
            const bx = col === 0 ? -0.55 : 0.55;
            const by = 1.85 - row * 0.42;

            const isActive = idx === this.currentLocIndex;
            const btnCanvas = document.createElement('canvas');
            btnCanvas.width = 256;
            btnCanvas.height = 64;
            const ctx = btnCanvas.getContext('2d');

            ctx.fillStyle = isActive ? '#0284c7' : '#1e293b';
            ctx.fillRect(0, 0, 256, 64);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 22px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(item.name, 128, 40);

            const btnMesh = new THREE.Mesh(
                new THREE.BoxGeometry(0.98, 0.32, 0.04),
                new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(btnCanvas) })
            );
            btnMesh.position.set(bx, by, 0.06);
            btnMesh.userData = { locIndex: idx };
            stand.add(btnMesh);
            this.standButtons.push(btnMesh);
        });

        this.worldGroup.add(stand);
    }

    interactWorld(raycaster, handPositions = new Array()) {
        if (raycaster) {
            const standHits = raycaster.intersectObjects(this.standButtons, false);
            if (standHits.at(0)) {
                this.buildLocation(standHits.at(0).object.userData.locIndex);
                return true;
            }
            const doorLeaves = this.doors.map((d) => d.leaf);
            const doorHits = raycaster.intersectObjects(doorLeaves, false);
            if (doorHits.at(0)) {
                this.toggleDoor(doorHits.at(0).object.userData.doorObj);
                return true;
            }
        }

        const wp = new THREE.Vector3();
        for (const btn of this.standButtons) {
            btn.getWorldPosition(wp);
            for (const hp of handPositions) {
                if (hp && hp.distanceTo(wp) < 0.14) {
                    this.buildLocation(btn.userData.locIndex);
                    return true;
                }
            }
        }

        for (const doorObj of this.doors) {
            doorObj.leaf.getWorldPosition(wp);
            for (const hp of handPositions) {
                if (hp && hp.distanceTo(wp) < 0.45) {
                    this.toggleDoor(doorObj);
                    return true;
                }
            }
        }
        return false;
    }

    toggleDoor(doorObj) {
        doorObj.isOpen = !doorObj.isOpen;
        doorObj.targetAngle = doorObj.isOpen ? -Math.PI * 0.54 : 0;
        doorObj.collider.active = !doorObj.isOpen;
        playDoorSound(doorObj.isOpen);
    }

    resolveCollisions(playerPos, radius = 0.36) {
        this.colliders.forEach((box) => {
            if (!box.active) return;
            const closestX = Math.max(box.minX, Math.min(playerPos.x, box.maxX));
            const closestZ = Math.max(box.minZ, Math.min(playerPos.z, box.maxZ));
            const dx = playerPos.x - closestX;
            const dz = playerPos.z - closestZ;
            const distSq = dx * dx + dz * dz;

            if (distSq < radius * radius) {
                const dist = Math.sqrt(distSq) || 0.001;
                const push = radius - dist;
                playerPos.x += (dx / dist) * push;
                playerPos.z += (dz / dist) * push;
            }
        });
    }

    update(dt) {
        this.doors.forEach((d) => {
            d.currentAngle += (d.targetAngle - d.currentAngle) * Math.min(1, dt * 6);
            d.pivot.rotation.y = d.currentAngle;
        });

        this.timeOfDay = (this.timeOfDay + dt * this.timeSpeed) % 24;
        const sunAngle = ((this.timeOfDay - 6) / 24) * Math.PI * 2;
        const sunHeight = Math.sin(sunAngle);

        this.sunLight.position.set(Math.cos(sunAngle) * 50, Math.max(4, sunHeight * 55), -30);
        const dayFactor = Math.max(0.15, Math.min(1, sunHeight + 0.35));
        this.sunLight.intensity = dayFactor * 1.35;
        this.hemiLight.intensity = 0.35 + dayFactor * 0.65;

        this.scene.background = new THREE.Color().setHSL(0.58, 0.45, 0.12 + dayFactor * 0.62);
    }

    getTimeString() {
        const hrs = Math.floor(this.timeOfDay);
        const mins = Math.floor((this.timeOfDay - hrs) * 60);
        return String(hrs).padStart(2, '0') + ':' + String(mins).padStart(2, '0');
    }
}

export function createWorld(scene, onLocationChange) {
    return new GameWorld(scene, onLocationChange);
}

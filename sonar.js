import * as THREE from 'three';

export class SonarDevice {
    constructor(scene) {
        this.scene = scene;
        this.isOn = true;
        this.modes = new Array('ПРО', 'ЗУМ', 'ЭХОВИЗОР');
        this.modeIndex = 0;

        this.buttons = new Array();
        this.lastPressTime = 0;

        this.canvas = document.createElement('canvas');
        this.canvas.width = 512;
        this.canvas.height = 512;
        this.ctx = this.canvas.getContext('2d');

        this.texture = new THREE.CanvasTexture(this.canvas);
        this.texture.minFilter = THREE.LinearFilter;
        this.texture.magFilter = THREE.LinearFilter;

        this.mesh = this.buildMesh();
        this.group = this.mesh;
        this.scene.add(this.mesh);

        this.buildCableAndSensor();
    }

    buildMesh() {
        const root = new THREE.Group();

        const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4, metalness: 0.15 });
        const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
        const uniboxMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75 });

        this.unibox = new THREE.Group();
        const boxBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.19), uniboxMat);
        boxBase.position.set(0, -0.085, 0.01);
        const boxBack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.025), uniboxMat);
        boxBack.position.set(0, -0.015, -0.075);
        boxBack.rotation.x = -0.35;
        this.unibox.add(boxBase, boxBack);
        this.unibox.visible = false;
        root.add(this.unibox);

        this.headGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.175, 0.036), orangeMat);
        this.headGroup.add(body);

        const bumperTop = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.018, 0.044), rubberMat);
        bumperTop.position.y = 0.088;
        const bumperBot = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.018, 0.044), rubberMat);
        bumperBot.position.y = -0.088;
        const bumperL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.185, 0.044), rubberMat);
        bumperL.position.x = -0.058;
        const bumperR = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.185, 0.044), rubberMat);
        bumperR.position.x = 0.058;
        this.headGroup.add(bumperTop, bumperBot, bumperL, bumperR);

        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.014, 0.024), rubberMat);
        visor.position.set(0, 0.074, 0.022);
        this.headGroup.add(visor);

        const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.116, 0.008), rubberMat);
        bezel.position.set(0, 0.016, 0.018);
        this.headGroup.add(bezel);

        const screen = new THREE.Mesh(
            new THREE.PlaneGeometry(0.088, 0.108),
            new THREE.MeshBasicMaterial({ map: this.texture })
        );
        screen.position.set(0, 0.016, 0.0225);
        this.headGroup.add(screen);

        const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.025, 12), rubberMat);
        plug.position.set(0, -0.102, 0);
        this.headGroup.add(plug);

        this.addPhysicalButton(this.headGroup, {
            id: 'power',
            x: -0.028,
            y: -0.06,
            color: 0xdc2626,
            onPress: () => this.togglePower()
        });

        this.addPhysicalButton(this.headGroup, {
            id: 'mode',
            x: 0.028,
            y: -0.06,
            color: 0x2563eb,
            onPress: () => this.cycleMode()
        });

        root.add(this.headGroup);
        return root;
    }

    buildCableAndSensor() {
        this.sensorGroup = new THREE.Group();

        const floatMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.022, 0.022, 0.045, 16),
            new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 })
        );
        floatMesh.position.y = 0.015;
        this.sensorGroup.add(floatMesh);

        const probeBody = new THREE.Mesh(
            new THREE.CylinderGeometry(0.014, 0.015, 0.085, 16),
            new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.25 })
        );
        probeBody.position.y = -0.045;
        this.sensorGroup.add(probeBody);

        this.scene.add(this.sensorGroup);

        const cablePts = new Array(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
        this.cableGeo = new THREE.BufferGeometry().setFromPoints(cablePts);
        this.cableLine = new THREE.Line(
            this.cableGeo,
            new THREE.LineBasicMaterial({ color: 0xf97316, linewidth: 2 })
        );
        this.scene.add(this.cableLine);
    }

    addPhysicalButton(parent, cfg) {
        const btnMat = new THREE.MeshStandardMaterial({
            color: cfg.color,
            roughness: 0.35,
            emissive: cfg.color,
            emissiveIntensity: 0.25
        });

        const btnMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.01, 16), btnMat);
        btnMesh.rotation.x = Math.PI / 2;
        btnMesh.position.set(cfg.x, cfg.y, 0.021);

        btnMesh.userData = {
            id: cfg.id,
            baseZ: 0.021,
            pressDepth: 0,
            onPress: cfg.onPress
        };

        parent.add(btnMesh);
        this.buttons.push(btnMesh);
    }

    togglePower() {
        this.isOn = !this.isOn;
        if (!this.isOn) {
            this.ctx.fillStyle = '#030712';
            this.ctx.fillRect(0, 0, 512, 512);
            this.texture.needsUpdate = true;
        }
    }

    cycleMode() {
        if (!this.isOn) return;
        this.modeIndex = (this.modeIndex + 1) % this.modes.length;
    }

    triggerButton(btnMesh) {
        const now = performance.now();
        if (now - this.lastPressTime < 320) return;
        this.lastPressTime = now;

        btnMesh.userData.pressDepth = 1.0;
        if (btnMesh.userData.onPress) {
            btnMesh.userData.onPress();
        }
    }

    checkTouchInteraction(fingerWorldPositions = new Array()) {
        const btnWorldPos = new THREE.Vector3();
        this.buttons.forEach((btn) => {
            btn.getWorldPosition(btnWorldPos);
            fingerWorldPositions.forEach((fingerPos) => {
                if (fingerPos && fingerPos.distanceTo(btnWorldPos) < 0.032) {
                    this.triggerButton(btn);
                }
            });
        });
    }

    raycastButtons(raycaster) {
        if (!raycaster) return false;
        const hits = raycaster.intersectObjects(this.buttons, false);
        const firstHit = hits.at(0);
        if (firstHit) {
            this.triggerButton(firstHit.object);
            return true;
        }
        return false;
    }
        renderScreen(params = {}) {
        if (!this.isOn) return;
        const ctx = this.ctx;
        const w = 512;
        const h = 512;
        const modeName = this.modes.at(this.modeIndex);

        ctx.fillStyle = '#04121c';
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(0, 0, w, 58);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 26px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText((params.modelName || 'ПРАКТИК 8') + ' • ' + modeName, 14, 38);

        const depth = params.curDepth || 4.5;
        ctx.textAlign = 'right';
        ctx.fillText(depth.toFixed(1) + ' м', w - 14, 38);

        ctx.strokeStyle = '#1e3a5f';
        ctx.lineWidth = 2;
        for (let i = 1; i <= 4; i++) {
            const y = 58 + ((h - 96) * i) / 4;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
        }

        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, h - 38, w, 38);

        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(params.locName || 'Водоём', 14, h - 12);

        if (params.lureInWater) {
            const lureRatio = Math.min(1, Math.max(0, (params.effectiveDepth || 2.0) / depth));
            const lurePixelY = 68 + lureRatio * (h - 115);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(w * 0.44, lurePixelY, 56, 7);
        }

        if (params.fishApproaching || params.biteActive || params.fishOn) {
            const fDepth = params.fishApproaching ? params.fishApproaching.depth : (params.effectiveDepth || depth * 0.6);
            const fRatio = Math.min(1, Math.max(0, fDepth / depth));
            const fy = 68 + fRatio * (h - 115);
            const t = params.t || 0;
            const fx = w * 0.5 + Math.sin(t * 2.5) * 90;

            ctx.fillStyle = params.biteActive || params.fishOn ? '#ef4444' : (modeName === 'ЭХОВИЗОР' ? '#22c55e' : '#38bdf8');
            ctx.beginPath();
            ctx.arc(fx, fy, modeName === 'ЗУМ' ? 16 : 12, 0, Math.PI * 2);
            ctx.fill();
        }

        this.texture.needsUpdate = true;
    }

    update(params = {}) {
        const dt = params.dt || 0.016;
        this.buttons.forEach((btn) => {
            if (btn.userData.pressDepth > 0) {
                btn.userData.pressDepth = Math.max(0, btn.userData.pressDepth - dt * 5);
            }
            btn.position.z = btn.userData.baseZ - btn.userData.pressDepth * 0.0035;
        });

        if (this.unibox && this.headGroup) {
            const useBox = !!params.hasUnibox && !this.mesh.userData.held;
            this.unibox.visible = useBox;
            this.headGroup.rotation.x = useBox ? -0.58 : 0;
        }

        const headWorld = new THREE.Vector3();
        this.mesh.getWorldPosition(headWorld);
        const holePos = params.holePos || new THREE.Vector3(0, 0, -0.65);

        if (!this.mesh.userData.held && headWorld.distanceTo(holePos) < 1.35) {
            this.sensorGroup.position.set(holePos.x, 0.008, holePos.z);
        } else {
            this.sensorGroup.position.set(headWorld.x + 0.06, Math.max(0.03, headWorld.y - 0.14), headWorld.z);
        }

        const cAttr = this.cableGeo.attributes.position;
        const p0 = new THREE.Vector3(headWorld.x, headWorld.y - 0.09, headWorld.z);
        const p3 = new THREE.Vector3(this.sensorGroup.position.x, this.sensorGroup.position.y + 0.02, this.sensorGroup.position.z);
        const midX = (p0.x + p3.x) * 0.5;
        const midZ = (p0.z + p3.z) * 0.5;
        cAttr.setXYZ(0, p0.x, p0.y, p0.z);
        cAttr.setXYZ(1, midX, Math.max(0.005, p0.y * 0.45), midZ);
        cAttr.setXYZ(2, midX, 0.015, midZ);
        cAttr.setXYZ(3, p3.x, p3.y, p3.z);
        cAttr.needsUpdate = true;

        this.renderScreen(params);
    }
}

export function createDetailedSonar(scene) {
    return new SonarDevice(scene);
}

export function createPhysicsItem(mesh, opts = {}) {
    mesh.userData.physics = {
        halfHeight: opts.halfHeight || 0.1,
        mass: opts.mass || 1.0,
        vel: new THREE.Vector3()
    };
    return mesh;
}

export function stepItemPhysics(mesh, dt, onHit) {
    const p = mesh.userData.physics;
    if (!p || mesh.userData.held) return;
    if (mesh.position.y > p.halfHeight + 0.002) {
        p.vel.y -= 9.8 * dt;
        mesh.position.addScaledVector(p.vel, dt);
        if (mesh.position.y <= p.halfHeight) {
            const impact = Math.abs(p.vel.y);
            mesh.position.y = p.halfHeight;
            p.vel.set(0, 0, 0);
            if (impact > 0.6 && onHit) {
                onHit(impact);
            }
        }
    }
}


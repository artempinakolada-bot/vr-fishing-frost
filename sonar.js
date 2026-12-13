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
    }

    buildMesh() {
        const root = new THREE.Group();

        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45, metalness: 0.15 });
        const bezelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 });

        const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.17, 0.032), bodyMat);
        root.add(caseMesh);

        const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.115, 0.006), bezelMat);
        bezel.position.set(0, 0.018, 0.016);
        root.add(bezel);

        const screen = new THREE.Mesh(
            new THREE.PlaneGeometry(0.086, 0.106),
            new THREE.MeshBasicMaterial({ map: this.texture })
        );
        screen.position.set(0, 0.018, 0.0195);
        root.add(screen);

        this.addPhysicalButton(root, {
            id: 'power',
            x: -0.026,
            y: -0.058,
            color: 0xdc2626,
            onPress: () => this.togglePower()
        });

        this.addPhysicalButton(root, {
            id: 'mode',
            x: 0.026,
            y: -0.058,
            color: 0x2563eb,
            onPress: () => this.cycleMode()
        });

        return root;
    }

    addPhysicalButton(parent, cfg) {
        const btnMat = new THREE.MeshStandardMaterial({
            color: cfg.color,
            roughness: 0.35,
            emissive: cfg.color,
            emissiveIntensity: 0.2
        });

        const btnMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.008, 16), btnMat);
        btnMesh.rotation.x = Math.PI / 2;
        btnMesh.position.set(cfg.x, cfg.y, 0.018);

        btnMesh.userData = {
            id: cfg.id,
            baseZ: 0.018,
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
                if (fingerPos && fingerPos.distanceTo(btnWorldPos) < 0.028) {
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
    if (!p) return;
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


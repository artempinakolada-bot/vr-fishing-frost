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
        this.renderScreen({ depth: 4.5, fishList: new Array(), lureY: 3.2 });
    }

    buildMesh() {
        const root = new THREE.Group();

        const bodyMat = new THREE.MeshStandardMaterial({
            color: 0xea580c,
            roughness: 0.45,
            metalness: 0.15
        });
        const bezelMat = new THREE.MeshStandardMaterial({
            color: 0x111827,
            roughness: 0.6
        });

        const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.17, 0.032), bodyMat);
        root.add(caseMesh);

        const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.115, 0.006), bezelMat);
        bezel.position.set(0, 0.018, 0.016);
        root.add(bezel);

        const screenMat = new THREE.MeshBasicMaterial({ map: this.texture });
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.086, 0.106), screenMat);
        screen.position.set(0, 0.018, 0.0195);
        root.add(screen);

        this.addPhysicalButton(root, {
            id: 'power',
            label: 'PWR',
            x: -0.026,
            y: -0.058,
            color: 0xdc2626,
            onPress: () => this.togglePower()
        });

        this.addPhysicalButton(root, {
            id: 'mode',
            label: 'MODE',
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

        const btnMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.014, 0.015, 0.008, 16),
            btnMat
        );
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

    checkTouchInteraction(fingerWorldPositions) {
        const btnWorldPos = new THREE.Vector3();
        this.buttons.forEach((btn) => {
            btn.getWorldPosition(btnWorldPos);
            fingerWorldPositions.forEach((fingerPos) => {
                if (fingerPos && fingerPos.distanceTo(btnWorldPos) < 0.025) {
                    this.triggerButton(btn);
                }
            });
        });
    }

    raycastButtons(raycaster) {
        const hits = raycaster.intersectObjects(this.buttons, false);
        const firstHit = hits.at(0);
        if (firstHit) {
            this.triggerButton(firstHit.object);
            return true;
        }
        return false;
    }

    renderScreen(data = {}) {
        if (!this.isOn) return;
        const ctx = this.ctx;
        const w = 512;
        const h = 512;
        const modeName = this.modes.at(this.modeIndex);

        ctx.fillStyle = '#04121c';
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(0, 0, w, 56);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('ПРАКТИК 8 • ' + modeName, 16, 38);

        const depth = data.depth || 4.5;
        ctx.textAlign = 'right';
        ctx.fillText(depth.toFixed(1) + ' м', w - 16, 38);

        ctx.strokeStyle = '#1e3a5f';
        ctx.lineWidth = 2;
        for (let i = 1; i <= 4; i++) {
            const y = 56 + ((h - 90) * i) / 4;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
        }

        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, h - 34, w, 34);

        const lureRatio = Math.min(1, Math.max(0, (data.lureY || 2.5) / depth));
        const lurePixelY = 66 + lureRatio * (h - 110);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(w * 0.45, lurePixelY, 52, 6);

        if (data.fishList) {
            data.fishList.forEach((fish, idx) => {
                const fRatio = Math.min(1, Math.max(0, fish.depth / depth));
                const fy = 66 + fRatio * (h - 110);
                const fx = 90 + ((idx * 110) % 320);

                ctx.fillStyle = modeName === 'ЭХОВИЗОР' ? '#22c55e' : '#ef4444';
                ctx.beginPath();
                ctx.arc(fx, fy, modeName === 'ЗУМ' ? 14 : 10, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        this.texture.needsUpdate = true;
    }

    update(dt, data = {}) {
        this.buttons.forEach((btn) => {
            if (btn.userData.pressDepth > 0) {
                btn.userData.pressDepth = Math.max(0, btn.userData.pressDepth - dt * 5);
            }
            btn.position.z = btn.userData.baseZ - btn.userData.pressDepth * 0.0035;
        });

        this.renderScreen(data);
    }
}

export function createSonar(scene) {
    return new SonarDevice(scene);
}


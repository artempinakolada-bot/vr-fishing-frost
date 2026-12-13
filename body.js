import * as THREE from 'three';

export class PlayerBody {
    constructor(scene, renderer, camera) {
        this.scene = scene;
        this.renderer = renderer;
        this.camera = camera;
        this.hands = { left: null, right: null };
        this.controllers = { left: null, right: null };
        this.watchCanvas = null;
        this.watchCtx = null;
        this.watchTexture = null;
        this.lastWatchUpdate = 0;

        this.initControllers();
    }

    initControllers() {
        for (let i = 0; i < 2; i++) {
            const controller = this.renderer.xr.getController(i);
            const grip = this.renderer.xr.getControllerGrip(i);

            controller.addEventListener('connected', (event) => {
                const handedness = event.data.handedness;
                if (handedness === 'left' || handedness === 'right') {
                    this.controllers[handedness] = controller;
                    const handMesh = this.buildHandMesh(handedness);
                    grip.add(handMesh);
                    this.hands[handedness] = handMesh;
                }
            });

            controller.addEventListener('disconnected', () => {
                grip.clear();
            });

            this.scene.add(controller);
            this.scene.add(grip);
        }
    }

    buildHandMesh(handedness) {
        const isLeft = handedness === 'left';
        const root = new THREE.Group();

        const gloveMat = new THREE.MeshStandardMaterial({
            color: 0x262b30,
            roughness: 0.85,
            metalness: 0.1
        });
        const cuffMat = new THREE.MeshStandardMaterial({
            color: 0x16191c,
            roughness: 0.9
        });
        const palmPadMat = new THREE.MeshStandardMaterial({
            color: 0x111315,
            roughness: 0.7
        });

        const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.09, 14), cuffMat);
        wrist.rotation.x = Math.PI / 2;
        wrist.position.set(0, -0.01, 0.055);
        root.add(wrist);

        const palm = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.026, 0.085), gloveMat);
        palm.position.set(0, -0.005, -0.02);
        root.add(palm);

        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.006, 0.072), palmPadMat);
        pad.position.set(0, -0.017, -0.02);
        root.add(pad);

        const fingers = new Array();
        const fingerSpecs = new Array(
            { name: 'index', x: isLeft ? 0.027 : -0.027, len: 0.058, rad: 0.0085 },
            { name: 'middle', x: isLeft ? 0.009 : -0.009, len: 0.064, rad: 0.009 },
            { name: 'ring', x: isLeft ? -0.009 : 0.009, len: 0.059, rad: 0.0085 },
            { name: 'pinky', x: isLeft ? -0.026 : 0.026, len: 0.048, rad: 0.0075 }
        );

        fingerSpecs.forEach((spec) => {
            const basePivot = new THREE.Group();
            basePivot.position.set(spec.x, -0.004, -0.06);

            const prox = new THREE.Mesh(
                new THREE.CapsuleGeometry(spec.rad, spec.len * 0.45, 6, 8),
                gloveMat
            );
            prox.rotation.x = Math.PI / 2;
            prox.position.set(0, 0, -spec.len * 0.25);
            basePivot.add(prox);

            const midPivot = new THREE.Group();
            midPivot.position.set(0, 0, -spec.len * 0.5);

            const dist = new THREE.Mesh(
                new THREE.CapsuleGeometry(spec.rad * 0.88, spec.len * 0.42, 6, 8),
                gloveMat
            );
            dist.rotation.x = Math.PI / 2;
            dist.position.set(0, 0, -spec.len * 0.24);
            midPivot.add(dist);

            basePivot.add(midPivot);
            root.add(basePivot);
            fingers.push({ name: spec.name, basePivot, midPivot });
        });

        const thumbPivot = new THREE.Group();
        thumbPivot.position.set(isLeft ? 0.04 : -0.04, -0.012, -0.018);
        thumbPivot.rotation.y = isLeft ? -0.55 : 0.55;
        thumbPivot.rotation.z = isLeft ? -0.35 : 0.35;

        const thumbMesh = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.0095, 0.042, 6, 8),
            gloveMat
        );
        thumbMesh.rotation.x = Math.PI / 2;
        thumbMesh.position.set(0, 0, -0.022);
        thumbPivot.add(thumbMesh);
        root.add(thumbPivot);

        if (isLeft) {
            const watchGroup = this.buildSmartWatch();
            watchGroup.position.set(0, 0.036, 0.042);
            watchGroup.rotation.x = -0.22;
            root.add(watchGroup);
        }

        root.userData = { handedness, fingers, thumbPivot, isLeft };
        return root;
    }
    buildSmartWatch() {
        const group = new THREE.Group();

        const caseMat = new THREE.MeshStandardMaterial({
            color: 0x181b1f,
            roughness: 0.35,
            metalness: 0.75
        });
        const watchCase = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.01, 0.052), caseMat);
        group.add(watchCase);

        this.watchCanvas = document.createElement('canvas');
        this.watchCanvas.width = 512;
        this.watchCanvas.height = 512;
        this.watchCtx = this.watchCanvas.getContext('2d');

        this.watchTexture = new THREE.CanvasTexture(this.watchCanvas);
        this.watchTexture.anisotropy = 8;
        this.watchTexture.minFilter = THREE.LinearFilter;
        this.watchTexture.magFilter = THREE.LinearFilter;

        const screenMat = new THREE.MeshBasicMaterial({ map: this.watchTexture });
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.038, 0.046), screenMat);
        screen.rotation.x = -Math.PI / 2;
        screen.position.y = 0.0055;
        group.add(screen);

        this.drawWatchFace({ timeStr: '09:30', temp: -12, energy: 88, warmth: 92, depth: 4.2 });
        return group;
    }

    drawWatchFace(stats) {
        if (!this.watchCtx) return;
        const ctx = this.watchCtx;
        const w = 512;
        const h = 512;

        ctx.fillStyle = '#070b10';
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = '#1e3a5f';
        ctx.lineWidth = 8;
        ctx.strokeRect(10, 10, w - 20, h - 20);

        ctx.fillStyle = '#7dd3fc';
        ctx.font = 'bold 34px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('FROST WATCH', 32, 58);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 84px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(stats.timeStr || '08:45', w / 2, 150);

        const tempVal = stats.temp !== undefined ? stats.temp : -14;
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 42px sans-serif';
        ctx.fillText(tempVal + '°C   |   ' + (stats.depth || 0).toFixed(1) + ' м', w / 2, 212);

        this.drawBar(ctx, 36, 255, 440, 36, stats.energy ?? 85, '#22c55e', 'ЭНЕРГИЯ');
        this.drawBar(ctx, 36, 335, 440, 36, stats.warmth ?? 90, '#f97316', 'ТЕПЛО');
        this.drawBar(ctx, 36, 415, 440, 36, stats.fishWeightPct ?? 40, '#eab308', 'САДОК');

        this.watchTexture.needsUpdate = true;
    }

    drawBar(ctx, x, y, width, height, pct, color, label) {
        const clamped = Math.max(0, Math.min(100, pct));
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x, y, width, height);

        ctx.fillStyle = color;
        ctx.fillRect(x, y, (width * clamped) / 100, height);

        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, width, height);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(label + ': ' + Math.round(clamped) + '%', x + 12, y + 26);
    }

    update(dt, stats = {}) {
        const session = this.renderer.xr.getSession();
        if (session) {
            for (const source of session.inputSources) {
                const handMesh = this.hands[source.handedness];
                if (!handMesh || !source.gamepad) continue;

                const buttons = source.gamepad.buttons;
                const triggerBtn = buttons.at(0);
                const gripBtn = buttons.at(1);
                const triggerVal = triggerBtn ? triggerBtn.value : 0;
                const gripVal = gripBtn ? gripBtn.value : 0;

                const { fingers, thumbPivot, isLeft } = handMesh.userData;

                fingers.forEach((f) => {
                    const curl = f.name === 'index' ? triggerVal : gripVal;
                    f.basePivot.rotation.x = -curl * 1.15;
                    f.midPivot.rotation.x = -curl * 1.25;
                });

                const thumbCurl = Math.max(triggerVal, gripVal);
                thumbPivot.rotation.x = -thumbCurl * 0.75;
                thumbPivot.rotation.y = (isLeft ? -0.55 : 0.55) + (isLeft ? thumbCurl * 0.35 : -thumbCurl * 0.35);
            }
        }

        const now = performance.now();
        if (now - this.lastWatchUpdate > 500) {
            this.lastWatchUpdate = now;
            this.drawWatchFace(stats);
        }
    }
}

export function createBody(scene, renderer, camera) {
    return new PlayerBody(scene, renderer, camera);
}

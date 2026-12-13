import * as THREE from 'three';

export class PlayerBody {
    constructor(scene, playerRig, camera, controllers = new Array()) {
        this.scene = scene;
        this.playerRig = playerRig;
        this.camera = camera;
        this.controllers = controllers;
        this.hands = { left: null, right: null };
        this.watchCanvas = null;
        this.watchCtx = null;
        this.watchTexture = null;
        this.lastWatchUpdate = 0;

        this.bindControllers();
    }

    bindControllers() {
        this.controllers.forEach((ctrl, idx) => {
            ctrl.addEventListener('connected', (event) => {
                const handedness = event.data.handedness || (idx === 0 ? 'left' : 'right');
                if (this.hands[handedness]) {
                    ctrl.remove(this.hands[handedness]);
                }
                const handMesh = this.buildHandMesh(handedness);
                ctrl.add(handMesh);
                this.hands[handedness] = handMesh;
                ctrl.userData.handedness = handedness;
            });

            ctrl.addEventListener('disconnected', () => {
                const h = ctrl.userData.handedness;
                if (h && this.hands[h]) {
                    ctrl.remove(this.hands[h]);
                    this.hands[h] = null;
                }
            });
        });
    }

    buildHandMesh(handedness) {
        const isLeft = handedness === 'left';
        const root = new THREE.Group();

        const gloveMat = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.85, metalness: 0.1 });
        const cuffMat = new THREE.MeshStandardMaterial({ color: 0x16191c, roughness: 0.9 });
        const palmPadMat = new THREE.MeshStandardMaterial({ color: 0x111315, roughness: 0.7 });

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

        let indexTip = null;
        fingerSpecs.forEach((spec) => {
            const basePivot = new THREE.Group();
            basePivot.position.set(spec.x, -0.004, -0.06);

            const prox = new THREE.Mesh(new THREE.CapsuleGeometry(spec.rad, spec.len * 0.45, 6, 8), gloveMat);
            prox.rotation.x = Math.PI / 2;
            prox.position.set(0, 0, -spec.len * 0.25);
            basePivot.add(prox);

            const midPivot = new THREE.Group();
            midPivot.position.set(0, 0, -spec.len * 0.5);

            const dist = new THREE.Mesh(new THREE.CapsuleGeometry(spec.rad * 0.88, spec.len * 0.42, 6, 8), gloveMat);
            dist.rotation.x = Math.PI / 2;
            dist.position.set(0, 0, -spec.len * 0.24);
            midPivot.add(dist);

            if (spec.name === 'index') {
                indexTip = new THREE.Object3D();
                indexTip.position.set(0, 0, -spec.len * 0.48);
                midPivot.add(indexTip);
            }

            basePivot.add(midPivot);
            root.add(basePivot);
            fingers.push({ name: spec.name, basePivot, midPivot });
        });

        const thumbPivot = new THREE.Group();
        thumbPivot.position.set(isLeft ? 0.04 : -0.04, -0.012, -0.018);
        thumbPivot.rotation.y = isLeft ? -0.55 : 0.55;
        thumbPivot.rotation.z = isLeft ? -0.35 : 0.35;

        const thumbMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.042, 6, 8), gloveMat);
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

        root.userData = { handedness, fingers, thumbPivot, isLeft, indexTip };
        return root;
    }

    buildSmartWatch() {
        const group = new THREE.Group();
        const caseMat = new THREE.MeshStandardMaterial({ color: 0x181b1f, roughness: 0.35, metalness: 0.75 });
        group.add(new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.01, 0.052), caseMat));

        this.watchCanvas = document.createElement('canvas');
        this.watchCanvas.width = 512;
        this.watchCanvas.height = 512;
        this.watchCtx = this.watchCanvas.getContext('2d');

        this.watchTexture = new THREE.CanvasTexture(this.watchCanvas);
        this.watchTexture.anisotropy = 8;
        this.watchTexture.minFilter = THREE.LinearFilter;
        this.watchTexture.magFilter = THREE.LinearFilter;

        const screen = new THREE.Mesh(
            new THREE.PlaneGeometry(0.038, 0.046),
            new THREE.MeshBasicMaterial({ map: this.watchTexture })
        );
        screen.rotation.x = -Math.PI / 2;
        screen.position.y = 0.0055;
        group.add(screen);

        this.drawWatchFace({});
        return group;
    }

    drawWatchFace(params = {}) {
        if (!this.watchCtx) return;
        const ctx = this.watchCtx;
        const stats = params.stats || params;
        const w = 512;
        const h = 512;

        ctx.fillStyle = '#070b10';
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = '#1e3a5f';
        ctx.lineWidth = 8;
        ctx.strokeRect(10, 10, w - 20, h - 20);

        ctx.fillStyle = '#7dd3fc';
        ctx.font = 'bold 30px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(stats.weatherName || 'ЯСНО • -12°C', 28, 54);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 82px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(stats.timeStr || '09:00', w / 2, 145);

        const drag = params.dragLevel !== undefined ? params.dragLevel : 18;
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText('ФРИКЦИОН: ' + drag + ' / 29', w / 2, 200);

        this.drawBar(ctx, 32, 240, 448, 36, stats.energy ?? 95, '#22c55e', 'ЭНЕРГИЯ');
        this.drawBar(ctx, 32, 315, 448, 36, stats.warmth ?? 96, '#f97316', 'ТЕПЛО');
        this.drawBar(ctx, 32, 390, 448, 36, stats.hunger ?? 88, '#eab308', 'СЫТОСТЬ');
        this.drawBar(ctx, 32, 455, 448, 28, (params.tension || 0) * 100, '#ef4444', 'НАГРУЗКА');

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
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(label + ': ' + Math.round(clamped) + '%', x + 12, y + height - 8);
    }

    getFingerTips() {
        const tips = new Array();
        new Array('left', 'right').forEach((side) => {
            const h = this.hands[side];
            if (h && h.userData.indexTip) {
                const v = new THREE.Vector3();
                h.userData.indexTip.getWorldPosition(v);
                tips.push(v);
            }
        });
        return tips;
    }

    update(params = {}) {
        this.controllers.forEach((ctrl) => {
            const h = ctrl.userData.handedness;
            const handMesh = h ? this.hands[h] : null;
            const gp = ctrl.userData.gp;
            if (!handMesh || !gp || !gp.buttons) return;

            const triggerBtn = gp.buttons.at(0);
            const gripBtn = gp.buttons.at(1);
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
        });

        const now = performance.now();
        if (now - this.lastWatchUpdate > 400) {
            this.lastWatchUpdate = now;
            this.drawWatchFace(params);
        }
    }
}

export function createPlayerBody(scene, playerRig, camera, controllers) {
    return new PlayerBody(scene, playerRig, camera, controllers);
}

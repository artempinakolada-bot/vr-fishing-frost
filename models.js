// models.js — Скульптурные 3D-модели уровня РР4: рыбы, приманки, 5 жерлиц, «Буран», палатки и руки
import * as THREE from 'three';

export class ModelFactory {
    constructor(textureGen) {
        this.texGen = textureGen;
    }

    // ==================== 1. АНАТОМИЧЕСКИЕ 3D-МОДЕЛИ РЫБ (УРОВЕНЬ РР4) ====================
    createFishModel(species, weightKg, bottomType = 'sand_gravel') {
        const specs = this._getSpeciesMorphology(species);
        const weightRatio = Math.min(1.0, weightKg / specs.trophyWeight);

        const length = specs.minLen + (specs.maxLen - specs.minLen) * Math.pow(weightRatio, 0.42);
        const heightScale = specs.baseHeight * (1 + weightRatio * specs.humpFactor);
        const widthScale = specs.baseWidth * (1 + weightRatio * 0.35);

        const tex = this.texGen.createFishTexture(species, weightRatio);
        let tint = 0xffffff;
        if (bottomType === 'snags' || bottomType === 'silt_pit') tint = 0xd8d2c5;
        if (bottomType === 'sand_gravel') tint = 0xfffdf7;

        const bodyMat = new THREE.MeshPhysicalMaterial({
            map: tex,
            color: tint,
            roughness: 0.22,
            metalness: 0.08,
            clearcoat: 0.85,
            clearcoatRoughness: 0.15
        });

        const fishRoot = new THREE.Group();
        const segments = 7;
        const spinePivots = [];
        const segLen = length / segments;

        for (let i = 0; i < segments; i++) {
            const t0 = i / segments;
            const t1 = (i + 1) / segments;
            const tMid = (t0 + t1) * 0.5;

            const r0 = this._fishProfileRadius(species, t0);
            const r1 = this._fishProfileRadius(species, t1);

            const segGeo = new THREE.CylinderGeometry(
                Math.max(0.004, r1 * heightScale),
                Math.max(0.004, r0 * heightScale),
                segLen * 1.15,
                16,
                1,
                false
            );
            segGeo.rotateX(Math.PI / 2);
            segGeo.scale(widthScale / heightScale, 1, 1);

            if (species === 'perch' || species === 'bream' || species === 'silver_bream') {
                const humpOffset = Math.sin(tMid * Math.PI) * heightScale * 0.22 * weightRatio;
                segGeo.translate(0, humpOffset, 0);
            }

            const segMesh = new THREE.Mesh(segGeo, bodyMat);
            segMesh.castShadow = true;
            segMesh.receiveShadow = true;

            const pivot = new THREE.Group();
            if (i === 0) {
                pivot.position.set(0, 0, length * 0.42);
            } else {
                pivot.position.set(0, 0, -segLen);
                spinePivots[i - 1].add(pivot);
            }
            segMesh.position.set(0, 0, -segLen * 0.5);
            pivot.add(segMesh);
            spinePivots.push(pivot);

            if (i === 0) this._attachFishHeadDetails(pivot, species, heightScale, widthScale, segLen);
            if (i === 1 || i === 2) this._attachDorsalAndPectoralFins(pivot, species, heightScale, widthScale, segLen, i);
            if (species === 'burbot' && i >= 2 && i <= 5) this._attachBurbotRibbonFin(pivot, heightScale, segLen);
            if (i === segments - 1) this._attachTailFin(pivot, species, heightScale, segLen);
        }

        fishRoot.add(spinePivots[0]);
        fishRoot.userData = {
            species,
            weightKg,
            length,
            spinePivots,
            bodyMat,
            freezeProgress: 0,
            phase: Math.random() * Math.PI * 2
        };

        return fishRoot;
    }

    _getSpeciesMorphology(species) {
        const table = {
            perch:         { minLen: 0.14, maxLen: 0.48, baseHeight: 0.042, baseWidth: 0.026, humpFactor: 0.45, trophyWeight: 1.5, finColor: 0xd84315 },
            roach:         { minLen: 0.13, maxLen: 0.38, baseHeight: 0.036, baseWidth: 0.020, humpFactor: 0.25, trophyWeight: 0.8, finColor: 0xff6d00 },
            bream:         { minLen: 0.22, maxLen: 0.65, baseHeight: 0.075, baseWidth: 0.024, humpFactor: 0.55, trophyWeight: 4.0, finColor: 0x455a64 },
            silver_bream:  { minLen: 0.15, maxLen: 0.36, baseHeight: 0.052, baseWidth: 0.018, humpFactor: 0.35, trophyWeight: 0.9, finColor: 0x78909c },
            ruffe:         { minLen: 0.09, maxLen: 0.19, baseHeight: 0.024, baseWidth: 0.016, humpFactor: 0.20, trophyWeight: 0.18, finColor: 0x8d6e63 },
            pike:          { minLen: 0.35, maxLen: 1.15, baseHeight: 0.058, baseWidth: 0.045, humpFactor: 0.15, trophyWeight: 10.0, finColor: 0xbf360c },
            zander:        { minLen: 0.32, maxLen: 0.92, baseHeight: 0.055, baseWidth: 0.042, humpFactor: 0.20, trophyWeight: 7.0, finColor: 0x546e7a },
            bersh:         { minLen: 0.22, maxLen: 0.48, baseHeight: 0.038, baseWidth: 0.028, humpFactor: 0.20, trophyWeight: 1.4, finColor: 0x607d8b },
            burbot:        { minLen: 0.34, maxLen: 0.95, baseHeight: 0.046, baseWidth: 0.048, humpFactor: 0.12, trophyWeight: 6.0, finColor: 0x4e342e },
            chub:          { minLen: 0.20, maxLen: 0.52, baseHeight: 0.044, baseWidth: 0.034, humpFactor: 0.18, trophyWeight: 2.2, finColor: 0xe64a19 },
            rainbow_trout: { minLen: 0.34, maxLen: 0.68, baseHeight: 0.058, baseWidth: 0.036, humpFactor: 0.25, trophyWeight: 3.5, finColor: 0xec407a },
            amber_trout:   { minLen: 0.34, maxLen: 0.65, baseHeight: 0.058, baseWidth: 0.036, humpFactor: 0.25, trophyWeight: 3.2, finColor: 0xffb300 },
            whitefish:     { minLen: 0.24, maxLen: 0.52, baseHeight: 0.042, baseWidth: 0.026, humpFactor: 0.22, trophyWeight: 2.0, finColor: 0x90a4ae },
            peled:         { minLen: 0.22, maxLen: 0.46, baseHeight: 0.045, baseWidth: 0.025, humpFactor: 0.25, trophyWeight: 1.6, finColor: 0x78909c }
        };
        return table[species] || table.perch;
    }
        _fishProfileRadius(species, t) {
        if (species === 'pike' || species === 'zander' || species === 'burbot') {
            if (t < 0.18) return 0.25 + (t / 0.18) * 0.72;
            if (t < 0.65) return 0.97 - ((t - 0.18) / 0.47) * 0.25;
            return Math.max(0.16, 0.72 * (1 - (t - 0.65) / 0.38));
        }
        if (t < 0.15) return 0.22 + (t / 0.15) * 0.78;
        if (t < 0.50) return 1.0 + Math.sin(((t - 0.15) / 0.35) * Math.PI) * 0.15;
        return Math.max(0.15, 1.0 * Math.pow(1 - (t - 0.50) / 0.52, 1.15));
    }

    _attachFishHeadDetails(pivot, species, hScale, wScale, segLen) {
        const irisColor = (species === 'roach' || species === 'perch') ? 0xff6f00 : (species === 'zander' ? 0xcfd8dc : 0xd4af37);
        const eyeGeo = new THREE.SphereGeometry(hScale * 0.16, 10, 10);
        const irisMat = new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.15, metalness: 0.3 });
        const pupilGeo = new THREE.SphereGeometry(hScale * 0.09, 8, 8);
        const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050505 });

        for (const side of [-1, 1]) {
            const eye = new THREE.Mesh(eyeGeo, irisMat);
            eye.position.set(side * wScale * 0.72, hScale * 0.18, -segLen * 0.28);
            const pupil = new THREE.Mesh(pupilGeo, pupilMat);
            pupil.position.set(side * wScale * 0.09, 0, 0);
            eye.add(pupil);
            pivot.add(eye);
        }

        if (species === 'burbot') {
            const barbel = new THREE.Mesh(
                new THREE.CylinderGeometry(0.002, 0.004, hScale * 0.45, 6),
                new THREE.MeshStandardMaterial({ color: 0xc7bca8 })
            );
            barbel.position.set(0, -hScale * 0.45, -segLen * 0.15);
            barbel.rotation.x = 0.25;
            pivot.add(barbel);
        }
    }

    _attachDorsalAndPectoralFins(pivot, species, hScale, wScale, segLen, segIdx) {
        const specs = this._getSpeciesMorphology(species);
        const finMat = new THREE.MeshPhysicalMaterial({
            color: specs.finColor,
            transparent: true,
            opacity: 0.78,
            roughness: 0.35,
            side: THREE.DoubleSide
        });

        if (segIdx === 1) {
            const pecGeo = new THREE.ConeGeometry(hScale * 0.28, hScale * 0.75, 4);
            pecGeo.scale(0.15, 1, 1);
            for (const side of [-1, 1]) {
                const fin = new THREE.Mesh(pecGeo, finMat);
                fin.position.set(side * wScale * 0.9, -hScale * 0.35, -segLen * 0.4);
                fin.rotation.set(-0.7, side * 0.4, side * 0.55);
                pivot.add(fin);
            }
        }

        if (segIdx === 2 && species !== 'burbot') {
            const dorsalShape = new THREE.Shape();
            dorsalShape.moveTo(0, 0);
            dorsalShape.lineTo(-segLen * 1.4, 0);
            dorsalShape.lineTo(-segLen * 1.1, hScale * 0.75);
            dorsalShape.lineTo(-segLen * 0.2, hScale * 0.85);
            dorsalShape.closePath();

            const dorsalGeo = new THREE.ShapeGeometry(dorsalShape);
            dorsalGeo.rotateY(Math.PI / 2);
            const dorsal = new THREE.Mesh(dorsalGeo, finMat);
            dorsal.position.set(0, hScale * 0.85, 0);
            pivot.add(dorsal);
        }
    }

    _attachBurbotRibbonFin(pivot, hScale, segLen) {
        const finMat = new THREE.MeshStandardMaterial({ color: 0x3e3222, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
        const topFin = new THREE.Mesh(new THREE.PlaneGeometry(segLen * 1.05, hScale * 0.38), finMat);
        topFin.rotation.y = Math.PI / 2;
        topFin.position.set(0, hScale * 0.82, -segLen * 0.5);

        const botFin = new THREE.Mesh(new THREE.PlaneGeometry(segLen * 1.05, hScale * 0.32), finMat);
        botFin.rotation.y = Math.PI / 2;
        botFin.position.set(0, -hScale * 0.78, -segLen * 0.5);
        pivot.add(topFin, botFin);
    }

    _attachTailFin(pivot, species, hScale, segLen) {
        const specs = this._getSpeciesMorphology(species);
        const finMat = new THREE.MeshPhysicalMaterial({
            color: specs.finColor,
            transparent: true,
            opacity: 0.82,
            roughness: 0.35,
            side: THREE.DoubleSide
        });

        const tailShape = new THREE.Shape();
        tailShape.moveTo(0, 0);
        if (species === 'burbot') {
            tailShape.quadraticCurveTo(-segLen * 1.1, hScale * 0.65, -segLen * 1.3, 0);
            tailShape.quadraticCurveTo(-segLen * 1.1, -hScale * 0.65, 0, 0);
        } else {
            tailShape.lineTo(-segLen * 1.25, hScale * 0.95);
            tailShape.lineTo(-segLen * 0.85, 0);
            tailShape.lineTo(-segLen * 1.25, -hScale * 0.95);
            tailShape.closePath();
        }

        const tailGeo = new THREE.ShapeGeometry(tailShape);
        tailGeo.rotateY(Math.PI / 2);
        const tailMesh = new THREE.Mesh(tailGeo, finMat);
        tailMesh.position.set(0, 0, -segLen * 0.85);
        pivot.add(tailMesh);
    }

    // ==================== 2. СКУЛЬПТУРНЫЕ 3D-ПРИМАНКИ С ШАРНИРНЫМИ КРЮЧКАМИ ====================
    createLureModel(item) {
        const root = new THREE.Group();
        const hookPivots = [];

        if (item.category === 'mormyshka') {
            this._buildMormyshkaGeometry(root, item);
            root.userData = { item, hookPivots };
            return root;
        }

        const len = (item.length || 70) / 1000;
        const bodyMat = new THREE.MeshPhysicalMaterial({
            color: item.color || 0x90caf9,
            roughness: item.subType === 'vib' ? 0.25 : 0.18,
            metalness: item.subType === 'spoon' ? 0.85 : 0.22,
            clearcoat: 0.9
        });

        const bodyGeo = new THREE.SphereGeometry(len * 0.16, 18, 12);
        bodyGeo.scale(0.55, 1.05, 3.1);
        const pos = bodyGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const normZ = pos.getZ(i) / (len * 0.5);
            if (normZ < 0) {
                pos.setY(i, pos.getY(i) * (1 + normZ * 0.48));
                pos.setX(i, pos.getX(i) * (1 + normZ * 0.45));
            } else if (item.subType === 'vib') {
                pos.setY(i, pos.getY(i) * (1 - normZ * 0.22));
            }
        }
        bodyGeo.computeVertexNormals();

        const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
        bodyMesh.castShadow = true;
        root.add(bodyMesh);

        if (item.stripeColor) {
            const backGeo = bodyGeo.clone();
            backGeo.scale(1.02, 0.55, 0.98);
            backGeo.translate(0, len * 0.065, 0);
            root.add(new THREE.Mesh(backGeo, new THREE.MeshStandardMaterial({ color: item.stripeColor, roughness: 0.3 })));
        }

        const eyeGeo = new THREE.SphereGeometry(len * 0.032, 8, 8);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffeb3b });
        const pupilMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        for (const side of [-1, 1]) {
            const eye = new THREE.Mesh(eyeGeo, eyeMat);
            eye.position.set(side * len * 0.075, len * 0.03, len * 0.32);
            const pupil = new THREE.Mesh(new THREE.SphereGeometry(len * 0.018, 6, 6), pupilMat);
            pupil.position.set(side * len * 0.02, 0, 0);
            eye.add(pupil);
            root.add(eye);
        }

        if (item.subType === 'balancer') {
            const tailMat = new THREE.MeshPhysicalMaterial({ color: 0xff1744, transparent: true, opacity: 0.78, roughness: 0.15 });
            const tailFin = new THREE.Mesh(new THREE.BoxGeometry(len * 0.28, len * 0.16, len * 0.22), tailMat);
            tailFin.position.set(0, len * 0.02, -len * 0.48);
            root.add(tailFin);

            const hookMat = new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.9, roughness: 0.2 });
            const frontHook = new THREE.Mesh(new THREE.TorusGeometry(len * 0.07, 0.0008, 6, 12, Math.PI * 1.15), hookMat);
            frontHook.rotation.y = Math.PI / 2;
            frontHook.position.set(0, len * 0.05, len * 0.48);
            const backHook = frontHook.clone();
            backHook.position.set(0, len * 0.05, -len * 0.56);
            root.add(frontHook, backHook);
        }

        const bellyHook = this._createArticulatedTrebleHook(len * 0.13);
        bellyHook.position.set(0, -len * 0.14, len * 0.06);
        root.add(bellyHook);
        hookPivots.push(bellyHook);

        if (item.subType === 'vib' || item.subType === 'burbot_knocker') {
            const tailHook = this._createArticulatedTrebleHook(len * 0.13);
            tailHook.position.set(0, -len * 0.04, -len * 0.46);
            root.add(tailHook);
            hookPivots.push(tailHook);
        }

        root.userData = { item, hookPivots };
        return root;
    }

    _createArticulatedTrebleHook(size) {
        const pivot = new THREE.Group();
        const metalMat = new THREE.MeshStandardMaterial({ color: 0x212121, metalness: 0.92, roughness: 0.18 });

        const ring = new THREE.Mesh(new THREE.TorusGeometry(size * 0.22, 0.0006, 6, 12), metalMat);
        ring.position.y = -size * 0.15;
        const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, size * 0.85, 6), metalMat);
        shank.position.y = -size * 0.55;
        pivot.add(ring, shank);

        for (let i = 0; i < 3; i++) {
            const branch = new THREE.Group();
            branch.rotation.y = (i * Math.PI * 2) / 3;
            const bend = new THREE.Mesh(new THREE.TorusGeometry(size * 0.35, 0.0006, 6, 10, Math.PI * 1.1), metalMat);
            bend.position.set(size * 0.35, -size * 0.95, 0);
            bend.rotation.z = Math.PI;
            branch.add(bend);
            pivot.add(branch);
        }
        return pivot;
    }

    // Детальная геометрия спортивных мормышек и безмотылок (капля, дробинка, чертик, гвоздешарик)
    _buildMormyshkaGeometry(root, item) {
        const d = (item.diameter || 2.5) / 1000;
        const bodyMat = new THREE.MeshStandardMaterial({
            color: item.color || 0x222222,
            metalness: 0.88,
            roughness: 0.22
        });
        const hookMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.92, roughness: 0.15 });

        if (item.shape === 'devil') {
            const body = new THREE.Mesh(new THREE.ConeGeometry(d * 0.55, d * 2.8, 12), bodyMat);
            body.rotation.x = Math.PI;
            root.add(body);

            const treble = this._createArticulatedTrebleHook(d * 0.9);
            treble.position.y = -d * 1.3;
            root.add(treble);
            return;
        }

        if (item.shape === 'nail') {
            const nail = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.35, d * 0.28, d * 2.6, 10), bodyMat);
            nail.rotation.x = 0.35;
            root.add(nail);

            const bead = new THREE.Mesh(
                new THREE.BoxGeometry(d * 0.85, d * 0.85, d * 0.85),
                new THREE.MeshStandardMaterial({ color: item.beadColor || 0xffeb3b, metalness: 0.6, roughness: 0.2 })
            );
            bead.position.set(0, -d * 0.9, d * 0.6);
            root.add(bead);
        } else {
            const drop = new THREE.Mesh(new THREE.SphereGeometry(d * 0.55, 14, 12), bodyMat);
            drop.scale.set(0.85, 1.35, 0.95);
            root.add(drop);
        }

        const hookCurve = new THREE.TorusGeometry(d * 0.55, 0.00035, 6, 12, Math.PI * 1.25);
        const hook = new THREE.Mesh(hookCurve, hookMat);
        hook.position.set(0, -d * 0.55, d * 0.55);
        hook.rotation.y = Math.PI / 2;
        root.add(hook);
    }

    // ==================== 3. ВСЕ 5 МОДЕЛЕЙ ЖЕРЛИЦ ====================
    createTipUpModel(tipupType) {
        const group = new THREE.Group();
        const springMat = new THREE.MeshStandardMaterial({ color: 0xb0bec5, metalness: 0.85, roughness: 0.25 });
        const flagMat = new THREE.MeshStandardMaterial({ color: 0xff5722, roughness: 0.6, side: THREE.DoubleSide });

        const springPivot = new THREE.Group();
        const springWire = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.36, 0.002), springMat);
        springWire.position.y = 0.18;
        const flagCloth = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.065), flagMat);
        flagCloth.position.set(0.045, 0.32, 0);
        springPivot.add(springWire, flagCloth);

        let spoolMesh = null;

        if (tipupType === 'vitsa') {
            // 1. Самодельная «Вица» из ивового прута с развилкой
            const barkMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.92 });
            const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.011, 0.55, 7), barkMat);
            branch.position.set(0, 0.22, -0.14);
            branch.rotation.x = 0.42;

            const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.09, 6), barkMat);
            forkL.position.set(-0.02, 0.47, -0.02);
            forkL.rotation.z = 0.35;
            const forkR = forkL.clone();
            forkR.position.x = 0.02;
            forkR.rotation.z = -0.35;

            group.add(branch, forkL, forkR);
            group.userData = { tipupType, springPivot: null, spoolMesh: null, isTriggered: false };
            return group;
        }

        if (tipupType === 'belarus') {
            // 2. «Белорусская» жерлица (черный диск, красная прямая стойка, синяя катушка сбоку)
            const base = new THREE.Mesh(
                new THREE.CylinderGeometry(0.105, 0.11, 0.012, 24),
                new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.7 })
            );
            base.position.y = 0.006;

            const post = new THREE.Mesh(
                new THREE.BoxGeometry(0.022, 0.24, 0.022),
                new THREE.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.5 })
            );
            post.position.set(0, 0.12, -0.04);

            spoolMesh = new THREE.Mesh(
                new THREE.CylinderGeometry(0.045, 0.045, 0.018, 18),
                new THREE.MeshStandardMaterial({ color: 0x1565c0, roughness: 0.45 })
            );
            spoolMesh.rotation.z = Math.PI / 2;
            spoolMesh.position.set(0.024, 0.18, -0.04);

            springPivot.position.set(-0.015, 0.04, -0.04);
            group.add(base, post, spoolMesh, springPivot);
        } else if (tipupType === 'shchukovka') {
            // 4. Безкатушечная «Щуковка» (бирюзовый диск, стойка, оранжевое овальное мотовило)
            const base = new THREE.Mesh(
                new THREE.CylinderGeometry(0.11, 0.115, 0.014, 24),
                new THREE.MeshStandardMaterial({ color: 0x00acc1, roughness: 0.55 })
            );
            base.position.y = 0.007;

            const post = new THREE.Mesh(
                new THREE.BoxGeometry(0.026, 0.19, 0.016),
                new THREE.MeshStandardMaterial({ color: 0x00838f, roughness: 0.55 })
            );
            post.position.set(0, 0.10, -0.05);

            const winderGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.016, 16);
            winderGeo.scale(1.9, 1, 1);
            spoolMesh = new THREE.Mesh(winderGeo, new THREE.MeshStandardMaterial({ color: 0xff6d00, roughness: 0.45 }));
            spoolMesh.rotation.x = Math.PI / 2;
            spoolMesh.position.set(0, 0.19, -0.035);

            springPivot.position.set(0, 0.02, -0.06);
            group.add(base, post, spoolMesh, springPivot);
        } else {
            // 3 и 5. Классическая синяя дисковая и спортивная термо-жерлица
            const diskColor = tipupType === 'sport_thermo' ? 0x263238 : 0x0277bd;
            const base = new THREE.Mesh(
                new THREE.CylinderGeometry(0.115, 0.12, 0.015, 24),
                new THREE.MeshStandardMaterial({ color: diskColor, roughness: 0.65 })
            );
            base.position.y = 0.008;

            const arm = new THREE.Mesh(
                new THREE.CylinderGeometry(0.008, 0.01, 0.18, 8),
                new THREE.MeshStandardMaterial({ color: 0x37474f, metalness: 0.7 })
            );
            arm.position.set(0, 0.08, -0.03);
            arm.rotation.x = -0.35;

            spoolMesh = new THREE.Mesh(
                new THREE.CylinderGeometry(0.044, 0.044, 0.016, 18),
                new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.5 })
            );
            spoolMesh.rotation.z = Math.PI / 2;
            spoolMesh.position.set(0.018, 0.15, -0.05);

            springPivot.position.set(0, 0.015, -0.07);
            group.add(base, arm, spoolMesh, springPivot);
        }

        springPivot.rotation.x = -1.15;
        group.castShadow = true;
        group.userData = { tipupType, springPivot, spoolMesh, isTriggered: false };
        return group;
    }


    // ==================== 4. СНЕГОХОД «БУРАН» СБ-640 (ОДНА ЛЫЖА + ДВЕ ГУСЕНИЦЫ) ====================
    createBuranSnowmobile() {
        const buran = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd84315, roughness: 0.35, metalness: 0.15 });
        const blackMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.85 });
        const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xe1f5fe, transparent: true, opacity: 0.45, roughness: 0.1 });

        for (const side of [-0.26, 0.26]) {
            const track = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 2.05), blackMat);
            track.position.set(side, 0.16, -0.35);
            track.castShadow = true;
            buran.add(track);
        }

        const hood = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 1.35), bodyMat);
        hood.position.set(0, 0.52, 0.42);
        hood.castShadow = true;

        const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.04), glassMat);
        windshield.position.set(0, 0.92, -0.05);
        windshield.rotation.x = -0.38;

        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.34, 1.15), blackMat);
        seat.position.set(0, 0.56, -0.78);

        const frontSki = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 1.15), blackMat);
        frontSki.position.set(0, 0.05, 1.32);

        const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.78, 8), blackMat);
        handlebar.rotation.z = Math.PI / 2;
        handlebar.position.set(0, 0.88, -0.12);

        buran.add(hood, windshield, seat, frontSki, handlebar);
        buran.userData = { frontSki, handlebar };
        return buran;
    }

    // ==================== 5. ПАЛАТКА-КУБ, ПЕЧЬ-ПОШЕХОНКА, РАСКЛАДУШКА И ЛУНКА ====================
    createTentCubeModel(hasStove = false, hasBed = false) {
        const tent = new THREE.Group();
        const wallMat = new THREE.MeshStandardMaterial({ color: 0xe3f2fd, roughness: 0.75, side: THREE.DoubleSide });
        const blueTrimMat = new THREE.MeshStandardMaterial({ color: 0x0277bd, roughness: 0.7, side: THREE.DoubleSide });

        const bottomSkirt = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.75, 2.2), blueTrimMat);
        bottomSkirt.position.y = 0.38;
        const upperWalls = new THREE.Mesh(new THREE.BoxGeometry(2.16, 1.25, 2.16), wallMat);
        upperWalls.position.y = 1.38;
        tent.add(bottomSkirt, upperWalls);

        if (hasStove) {
            const stove = new THREE.Mesh(
                new THREE.BoxGeometry(0.32, 0.36, 0.52),
                new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.85, roughness: 0.35 })
            );
            stove.position.set(-0.68, 0.32, -0.65);
            const pipe = new THREE.Mesh(
                new THREE.CylinderGeometry(0.04, 0.04, 1.9, 10),
                new THREE.MeshStandardMaterial({ color: 0x90a4ae, metalness: 0.9, roughness: 0.25 })
            );
            pipe.position.set(-0.68, 1.35, -0.65);

            const fireLight = new THREE.PointLight(0xff7043, 0, 5.5);
            fireLight.position.set(-0.5, 0.5, -0.5);
            tent.add(stove, pipe, fireLight);
            tent.userData.fireLight = fireLight;
        }

        if (hasBed) {
            const bed = new THREE.Mesh(
                new THREE.BoxGeometry(0.72, 0.36, 1.85),
                new THREE.MeshStandardMaterial({ color: 0x2e4a36, roughness: 0.85 })
            );
            bed.position.set(0.66, 0.22, -0.08);
            tent.add(bed);
        }

        return tent;
    }

    createIceHoleModel(radius = 0.065) {
        const hole = new THREE.Group();

        const waterDisk = new THREE.Mesh(
            new THREE.CircleGeometry(radius, 24),
            new THREE.MeshStandardMaterial({ color: 0x07131c, roughness: 0.15, metalness: 0.3 })
        );
        waterDisk.rotation.x = -Math.PI / 2;
        waterDisk.position.y = 0.004;

        const slushRing = new THREE.Mesh(
            new THREE.TorusGeometry(radius + 0.045, 0.032, 8, 24),
            new THREE.MeshStandardMaterial({ color: 0xeaf4fc, roughness: 0.92 })
        );
        slushRing.rotation.x = Math.PI / 2;
        slushRing.position.y = 0.015;

        const freezeCrust = new THREE.Mesh(
            new THREE.CircleGeometry(radius * 0.98, 24),
            new THREE.MeshPhysicalMaterial({ color: 0xd0e8f8, transparent: true, opacity: 0.0, roughness: 0.25 })
        );
        freezeCrust.rotation.x = -Math.PI / 2;
        freezeCrust.position.y = 0.006;

        hole.add(waterDisk, slushRing, freezeCrust);
        hole.userData = { freezeCrust, radius };
        return hole;
    }

    createFirstPersonHand(isRight = true, suitColor = 0xe65100) {
        const handGroup = new THREE.Group();
        const sleeveMat = new THREE.MeshStandardMaterial({ color: suitColor, roughness: 0.78 });
        const gloveMat = new THREE.MeshStandardMaterial({ color: 0x212121, roughness: 0.88 });
        const skinMat = new THREE.MeshStandardMaterial({ color: 0xebb894, roughness: 0.55 });

        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.32, 12), sleeveMat);
        sleeve.rotation.x = Math.PI / 2;
        sleeve.position.set(0, 0, 0.18);

        const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.026, 0.085), gloveMat);
        palm.position.set(0, 0, -0.01);

        const fingers = [];
        for (let f = 0; f < 4; f++) {
            const fingerPivot = new THREE.Group();
            fingerPivot.position.set((-0.026 + f * 0.017) * (isRight ? 1 : -1), 0, -0.052);
            const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0075, 0.042, 8), skinMat);
            tip.rotation.x = Math.PI / 2;
            tip.position.z = -0.02;
            fingerPivot.add(tip);
            palm.add(fingerPivot);
            fingers.push(fingerPivot);
        }

        handGroup.add(sleeve, palm);
        handGroup.userData = { sleeveMat, fingers, skinMat };
        return handGroup;
    }
}

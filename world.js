import * as THREE from 'three';

export const LOCATIONS = new Array(
    { id: 'toshnya', name: 'Река Тошня', maxDepth: 4.5, iceColor: 0xdbeafe, shoreShape: 'river', bankDist: 18, cliffHeight: 4, spinFish: new Array('Окунь', 'Щука', 'Судак'), mormFish: new Array('Плотва', 'Окунь', 'Ерш', 'Лещ') },
    { id: 'katromskoe', name: 'Катромское оз.', maxDepth: 6.0, iceColor: 0xe0f2fe, shoreShape: 'oval', bankDist: 28, cliffHeight: 6, spinFish: new Array('Окунь', 'Щука', 'Налим'), mormFish: new Array('Плотва', 'Подлещик', 'Окунь', 'Карась') },
    { id: 'nikolo', name: 'Николо-Катромское', maxDepth: 7.5, iceColor: 0xdbeafe, shoreShape: 'bay', bankDist: 34, cliffHeight: 8, spinFish: new Array('Щука', 'Судак', 'Окунь'), mormFish: new Array('Лещ', 'Плотва', 'Густера', 'Ерш') },
    { id: 'beloe', name: 'Белое озеро', maxDepth: 11.0, iceColor: 0xf0f9ff, shoreShape: 'wide', bankDist: 50, cliffHeight: 7, spinFish: new Array('Судак', 'Щука', 'Берш', 'Налим'), mormFish: new Array('Синец', 'Лещ', 'Плотва', 'Окунь') },
    { id: 'ladoga', name: 'Ладожский плёс', maxDepth: 16.0, iceColor: 0xe0f2fe, shoreShape: 'open', bankDist: 66, cliffHeight: 16, spinFish: new Array('Судак', 'Щука', 'Окунь', 'Палия'), mormFish: new Array('Сиг', 'Корюшка', 'Плотва', 'Окунь') },
    { id: 'rybinka', name: 'Рыбинское вдхр.', maxDepth: 14.0, iceColor: 0xdbeafe, shoreShape: 'strait', bankDist: 58, cliffHeight: 12, spinFish: new Array('Судак', 'Берш', 'Щука', 'Налим'), mormFish: new Array('Лещ', 'Плотва', 'Синец', 'Окунь') }
);

export function getDepthAt(locIdx, x = 0, z = 0) {
    const loc = LOCATIONS.at(locIdx) || LOCATIONS.at(0);
    const distFromShore = Math.max(2, z + loc.bankDist);
    const ratio = Math.min(1, distFromShore / (loc.bankDist * 1.35));
    const holeVar = Math.sin(x * 0.15) * 0.4 + Math.cos(z * 0.15) * 0.4;
    return Math.max(1.4, loc.maxDepth * ratio + holeVar);
}

function createWoodTextures() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#7c4a21';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 4500; i++) {
        const y = Math.random() * 1024;
        const x = Math.random() * 1024;
        const len = 40 + Math.random() * 180;
        ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(45, 22, 6, 0.25)' : 'rgba(168, 112, 58, 0.22)';
        ctx.lineWidth = 1 + Math.random() * 2.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y + (Math.random() - 0.5) * 4);
        ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
}

function createSnowTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 18000; i++) {
        const x = Math.random() * 1024;
        const y = Math.random() * 1024;
        ctx.fillStyle = Math.random() > 0.4 ? '#ffffff' : '#cbd5e1';
        ctx.fillRect(x, y, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(24, 24);
    tex.anisotropy = 8;
    return tex;
}

function playDoorSound(isOpening) {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(isOpening ? 95 : 130, now);
        osc.frequency.exponentialRampToValueAtTime(isOpening ? 165 : 75, now + 0.35);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.4);
    } catch (e) {}
}

export class GameWorld {
    constructor(scene, onLocationChange) {
        this.scene = scene;
        this.onLocationChange = onLocationChange;
        this.currentLocIndex = 0;
        this.worldGroup = new THREE.Group();
        this.scene.add(this.worldGroup);

        this.woodTex = createWoodTextures();
        this.snowTex = createSnowTexture();

        this.colliders = new Array();
        this.doors = new Array();
        this.buildings = new Array();
        this.standButtons = new Array();
        this.fishSchools = new Array();
        this.snags = new Array();
        this.buran = null;

        this.timeOfDay = 9.0;
        this.timeSpeed = 1 / 120;

        this.setupLights();
        this.buildLocation(0);
    }

    setupLights() {
        this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.95);
        this.scene.add(this.hemiLight);

        this.sunLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
        this.sunLight.position.set(35, 50, -25);
        this.scene.add(this.sunLight);
    }

    buildLocation(index) {
        this.currentLocIndex = index;
        this.worldGroup.clear();
        this.colliders = new Array();
        this.doors = new Array();
        this.buildings = new Array();
        this.standButtons = new Array();
        this.fishSchools = new Array();
        this.snags = new Array();

        const loc = LOCATIONS.at(index);
        this.buildTerrainAndIce(loc);
        this.buildVillageBuildings(loc);
        this.buildBuran(loc);
        this.buildLocationStand(loc);
        this.spawnFishSchools(loc);

        if (this.onLocationChange) {
            this.onLocationChange(loc);
        }
    }

    spawnFishSchools(loc) {
        for (let i = 0; i < 8; i++) {
            this.fishSchools.push({
                x: (Math.random() - 0.5) * 32,
                z: -loc.bankDist + 8 + Math.random() * 35,
                depth: 1.5 + Math.random() * (loc.maxDepth - 1.8),
                feedTimer: 0
            });
        }
        for (let j = 0; j < 5; j++) {
            this.snags.push({
                x: (Math.random() - 0.5) * 36,
                z: -loc.bankDist + 10 + Math.random() * 35,
                radius: 0.45
            });
        }
    }

    buildTerrainAndIce(loc) {
        const iceMat = new THREE.MeshStandardMaterial({ color: loc.iceColor, roughness: 0.35, metalness: 0.12 });
        const ice = new THREE.Mesh(new THREE.CircleGeometry(150, 72), iceMat);
        ice.rotation.x = -Math.PI / 2;
        this.worldGroup.add(ice);

        const terrainGeo = new THREE.PlaneGeometry(260, 260, 96, 96);
        terrainGeo.rotateX(-Math.PI / 2);
        const posAttr = terrainGeo.attributes.position;

        for (let i = 0; i < posAttr.count; i++) {
            const x = posAttr.getX(i);
            const z = posAttr.getZ(i);
            let h = -0.35;

            const bankEdge = -loc.bankDist + Math.sin(x * 0.06) * 3.5;
            if (z < bankEdge) {
                const distIn = bankEdge - z;
                h = Math.min(1.5, distIn * 0.32);
                if (distIn > 22) {
                    const ridge = Math.sin(x * 0.08) * Math.cos(z * 0.07) * 0.5 + 0.5;
                    h += (distIn - 22) * 0.25 * ridge * (loc.cliffHeight / 6);
                }
            }

            if (loc.shoreShape === 'river' || loc.shoreShape === 'strait') {
                const farEdge = loc.bankDist + Math.cos(x * 0.05) * 4.0;
                if (z > farEdge) {
                    const distFar = z - farEdge;
                    const cliff = Math.min(loc.cliffHeight, distFar * 0.65);
                    const noise = Math.sin(x * 0.14) * 1.4 + Math.cos(z * 0.12) * 1.1;
                    h = Math.max(h, cliff + noise);
                }
            }

            if ((loc.shoreShape === 'bay' || loc.shoreShape === 'oval') && Math.abs(x) > 36) {
                const sideDist = Math.abs(x) - 36;
                h = Math.max(h, Math.min(loc.cliffHeight * 0.85, sideDist * 0.38));
            }

            posAttr.setY(i, h);
        }

        terrainGeo.computeVertexNormals();
        const snowMat = new THREE.MeshStandardMaterial({ map: this.snowTex, roughness: 0.92, metalness: 0.02 });
        this.worldGroup.add(new THREE.Mesh(terrainGeo, snowMat));

        const bz = -loc.bankDist;
        const pines = new Array(
            [-26, bz - 9], [-18, bz - 16], [19, bz - 11],
            [27, bz - 19], [-11, bz - 24], [14, bz - 25], [-32, bz - 15], [33, bz - 14]
        );
        pines.forEach((p) => this.addDetailedPine(p.at(0), 1.45, p.at(1)));
    }
    addDetailedPine(x, y, z) {
        const tree = new THREE.Group();
        const barkMat = new THREE.MeshStandardMaterial({ map: this.woodTex, color: 0x5c3a21, roughness: 0.9 });
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 3.2, 10), barkMat);
        trunk.position.y = 1.6;
        tree.add(trunk);

        const pineMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.85 });
        const snowCapMat = new THREE.MeshStandardMaterial({ map: this.snowTex, roughness: 0.9 });

        for (let i = 0; i < 4; i++) {
            const r = 1.65 - i * 0.32;
            const cone = new THREE.Mesh(new THREE.ConeGeometry(r, 1.9, 10), pineMat);
            cone.position.y = 2.3 + i * 1.1;
            tree.add(cone);

            const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, 0.65, 10), snowCapMat);
            cap.position.y = 2.95 + i * 1.1;
            tree.add(cap);
        }
        tree.position.set(x, y, z);
        this.worldGroup.add(tree);
    }

    buildBuran(loc) {
        const group = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.3 });
        const blackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });

        const hood = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.52, 1.55), bodyMat);
        hood.position.set(0, 0.42, 0);
        group.add(hood);

        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.85), blackMat);
        seat.position.set(0, 0.72, 0.35);
        group.add(seat);

        const steerPivot = new THREE.Group();
        steerPivot.position.set(0, 0.85, -0.25);
        const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.04, 0.04), blackMat);
        steerPivot.add(handleBar);
        group.add(steerPivot);

        const ski = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 1.1), blackMat);
        ski.position.set(0, 0.05, -0.85);
        group.add(ski);

        group.position.set(4.5, 0.05, -loc.bankDist + 2.5);
        this.worldGroup.add(group);
        this.buran = { group, steerPivot };
    }

    buildVillageBuildings(loc) {
        const baseZ = -loc.bankDist - 10.5;

        this.buildLogCabin({
            x: -8.2, y: 1.5, z: baseZ, w: 5.6, d: 4.8, h: 2.8,
            tint: 0xd97706, roofColor: 0x334155, title: 'СНАСТИ И ЭХОЛОТЫ', style: 'tackle'
        });

        this.buildLogCabin({
            x: -2.0, y: 1.5, z: baseZ - 1.5, w: 4.8, d: 4.4, h: 2.9,
            tint: 0xb45309, roofColor: 0x7f1d1d, title: 'РЫБНЫЙ РЫНОК', style: 'market'
        });

        this.buildLogCabin({
            x: 4.2, y: 1.5, z: baseZ - 1.5, w: 4.8, d: 4.4, h: 2.9,
            tint: 0xa16207, roofColor: 0x1e3a8a, title: 'ПРОКАТ БУРАНА', style: 'rental'
        });

        this.buildLogCabin({
            x: 10.5, y: 1.5, z: baseZ, w: 6.2, d: 5.2, h: 2.9,
            tint: 0x92400e, roofColor: 0x1e293b, title: 'КАФЕ «У ЛУНКИ»', style: 'cafe'
        });
    }

    buildLogCabin(cfg) {
        const cabin = new THREE.Group();
        cabin.position.set(cfg.x, cfg.y, cfg.z);

        const logMat = new THREE.MeshStandardMaterial({
            map: this.woodTex, bumpMap: this.woodTex, bumpScale: 0.03, color: cfg.tint, roughness: 0.78
        });
        const floorMat = new THREE.MeshStandardMaterial({ map: this.woodTex, color: 0x57534e, roughness: 0.85 });
        const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 });

        const foundation = new THREE.Mesh(new THREE.BoxGeometry(cfg.w + 0.5, 0.35, cfg.d + 0.9), stoneMat);
        foundation.position.set(0, 0.1, 0.2);
        cabin.add(foundation);

        const floor = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, 0.14, cfg.d), floorMat);
        floor.position.y = 0.28;
        cabin.add(floor);

        const logRadius = 0.14;
        const rows = Math.floor(cfg.h / (logRadius * 1.85));
        const doorW = 1.15;
        const doorH = 2.05;

        for (let r = 0; r < rows; r++) {
            const ly = 0.38 + r * logRadius * 1.85;

            const backLog = new THREE.Mesh(new THREE.CylinderGeometry(logRadius, logRadius, cfg.w + 0.7, 12), logMat);
            backLog.rotation.z = Math.PI / 2;
            backLog.position.set(0, ly, -cfg.d / 2);
            cabin.add(backLog);

            const leftLog = new THREE.Mesh(new THREE.CylinderGeometry(logRadius, logRadius, cfg.d + 0.7, 12), logMat);
            leftLog.rotation.x = Math.PI / 2;
            leftLog.position.set(-cfg.w / 2, ly, 0);
            cabin.add(leftLog);

            const rightLog = new THREE.Mesh(new THREE.CylinderGeometry(logRadius, logRadius, cfg.d + 0.7, 12), logMat);
            rightLog.rotation.x = Math.PI / 2;
            rightLog.position.set(cfg.w / 2, ly, 0);
            cabin.add(rightLog);

            if (ly > doorH + 0.28) {
                const frontFull = new THREE.Mesh(new THREE.CylinderGeometry(logRadius, logRadius, cfg.w + 0.7, 12), logMat);
                frontFull.rotation.z = Math.PI / 2;
                frontFull.position.set(0, ly, cfg.d / 2);
                cabin.add(frontFull);
            } else {
                const segLen = (cfg.w + 0.7 - doorW) / 2;
                const fLeft = new THREE.Mesh(new THREE.CylinderGeometry(logRadius, logRadius, segLen, 12), logMat);
                fLeft.rotation.z = Math.PI / 2;
                fLeft.position.set(-(doorW / 2 + segLen / 2), ly, cfg.d / 2);
                cabin.add(fLeft);

                const fRight = new THREE.Mesh(new THREE.CylinderGeometry(logRadius, logRadius, segLen, 12), logMat);
                fRight.rotation.z = Math.PI / 2;
                fRight.position.set(doorW / 2 + segLen / 2, ly, cfg.d / 2);
                cabin.add(fRight);
            }
        }

        const roofMat = new THREE.MeshStandardMaterial({ color: cfg.roofColor, roughness: 0.75 });
        const slopeW = cfg.w * 0.68;
        const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.16, cfg.d + 1.1), roofMat);
        roofLeft.position.set(-cfg.w * 0.27, cfg.h + 0.85, 0.1);
        roofLeft.rotation.z = 0.52;
        cabin.add(roofLeft);

        const roofRight = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.16, cfg.d + 1.1), roofMat);
        roofRight.position.set(cfg.w * 0.27, cfg.h + 0.85, 0.1);
        roofRight.rotation.z = -0.52;
        cabin.add(roofRight);

        const snowRoof = new THREE.Mesh(
            new THREE.BoxGeometry(cfg.w + 0.6, 0.12, cfg.d + 0.9),
            new THREE.MeshStandardMaterial({ map: this.snowTex })
        );
        snowRoof.position.set(0, cfg.h + 1.25, 0.1);
        cabin.add(snowRoof);

        this.addInteractiveDoor(cabin, cfg, doorW, doorH);
        this.addDetailedInterior(cabin, cfg);
        this.addCabinSign(cabin, cfg.title, 0, cfg.h + 0.35, cfg.d / 2 + 0.35);

        const lamp = new THREE.PointLight(0xffedd5, 1.5, 10);
        lamp.position.set(0, cfg.h - 0.2, 0);
        cabin.add(lamp);

        this.worldGroup.add(cabin);
    }

    addInteractiveDoor(cabin, cfg, doorW, doorH) {
        const doorPivot = new THREE.Group();
        doorPivot.position.set(-doorW / 2, 0.32, cfg.d / 2);

        const doorMat = new THREE.MeshStandardMaterial({ map: this.woodTex, color: 0x78350f, roughness: 0.7 });
        const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.04, doorH, 0.09), doorMat);
        doorLeaf.position.set(doorW / 2, doorH / 2, 0);
        doorPivot.add(doorLeaf);

        const handle = new THREE.Mesh(
            new THREE.SphereGeometry(0.055, 10, 10),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.2 })
        );
        handle.position.set(doorW - 0.16, doorH * 0.48, 0.08);
        doorPivot.add(handle);

        cabin.add(doorPivot);

        const doorCollider = {
            minX: cfg.x - doorW / 2,
            maxX: cfg.x + doorW / 2,
            minZ: cfg.z + cfg.d / 2 - 0.25,
            maxZ: cfg.z + cfg.d / 2 + 0.25,
            active: true
        };
        this.colliders.push(doorCollider);

        const doorObj = {
            pivot: doorPivot,
            leaf: doorLeaf,
            isOpen: false,
            targetAngle: 0,
            currentAngle: 0,
            collider: doorCollider
        };
        doorLeaf.userData = { doorObj };
        this.doors.push(doorObj);
    }

    addDetailedInterior(cabin, cfg) {
        const woodMat = new THREE.MeshStandardMaterial({ map: this.woodTex, color: 0x854d0e, roughness: 0.72 });
        const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.75 });
        const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45 });

        const sideW = (cfg.w - 1.15) / 2;
        const t = 0.28;
        this.colliders.push({ minX: cfg.x - cfg.w / 2, maxX: cfg.x + cfg.w / 2, minZ: cfg.z - cfg.d / 2 - t, maxZ: cfg.z - cfg.d / 2 + t, active: true });
        this.colliders.push({ minX: cfg.x - cfg.w / 2 - t, maxX: cfg.x - cfg.w / 2 + t, minZ: cfg.z - cfg.d / 2, maxZ: cfg.z + cfg.d / 2, active: true });
        this.colliders.push({ minX: cfg.x + cfg.w / 2 - t, maxX: cfg.x + cfg.w / 2 + t, minZ: cfg.z - cfg.d / 2, maxZ: cfg.z + cfg.d / 2, active: true });
        this.colliders.push({ minX: cfg.x - cfg.w / 2, maxX: cfg.x - cfg.w / 2 + sideW, minZ: cfg.z + cfg.d / 2 - t, maxZ: cfg.z + cfg.d / 2 + t, active: true });
        this.colliders.push({ minX: cfg.x + cfg.w / 2 - sideW, maxX: cfg.x + cfg.w / 2, minZ: cfg.z + cfg.d / 2 - t, maxZ: cfg.z + cfg.d / 2 + t, active: true });

        const counterZ = -cfg.d / 2 + 1.15;
        const counter = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.62, 0.95, 0.65), woodMat);
        counter.position.set(0, 0.8, counterZ);
        cabin.add(counter);

        this.colliders.push({
            minX: cfg.x - cfg.w * 0.31,
            maxX: cfg.x + cfg.w * 0.31,
            minZ: cfg.z + counterZ - 0.35,
            maxZ: cfg.z + counterZ + 0.35,
            active: true
        });

        const counterWorld = new THREE.Vector3(cfg.x, cfg.y + 1.1, cfg.z + counterZ + 0.45);
        const buildingMarker = new THREE.Object3D();
        buildingMarker.userData = {
            type: cfg.style,
            counterWorld: counterWorld
        };
        this.buildings.push(buildingMarker);

        if (cfg.style === 'tackle') {
            const showcase = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.58, 0.35, 0.55), glassMat);
            showcase.position.set(0, 1.42, counterZ);
            cabin.add(showcase);

            for (let i = 0; i < 6; i++) {
                const lure = new THREE.Mesh(
                    new THREE.BoxGeometry(0.14, 0.04, 0.04),
                    new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xfacc15 : 0x38bdf8, metalness: 0.7 })
                );
                lure.position.set(-1.1 + i * 0.42, 1.32, counterZ);
                cabin.add(lure);
            }

            const rodRack = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.8, cfg.d * 0.55), woodMat);
            rodRack.position.set(-cfg.w / 2 + 0.35, 1.2, -0.2);
            cabin.add(rodRack);
        } else if (cfg.style === 'cafe') {
            const samovar = new THREE.Mesh(
                new THREE.CylinderGeometry(0.16, 0.22, 0.55, 14),
                new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.15 })
            );
            samovar.position.set(-0.4, 1.55, counterZ);
            cabin.add(samovar);

            const stove = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 1.0, 14), ironMat);
            stove.position.set(cfg.w / 2 - 0.8, 0.82, -cfg.d / 2 + 0.85);
            cabin.add(stove);

            const fireGlow = new THREE.Mesh(
                new THREE.BoxGeometry(0.25, 0.2, 0.05),
                new THREE.MeshBasicMaterial({ color: 0xf97316 })
            );
            fireGlow.position.set(cfg.w / 2 - 0.8, 0.75, -cfg.d / 2 + 1.25);
            cabin.add(fireGlow);
        } else if (cfg.style === 'market') {
            const scales = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.28, 0.35), ironMat);
            scales.position.set(0.3, 1.4, counterZ);
            cabin.add(scales);
        }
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

    update(dt, playerPos, rigPos, groundbaitPoint) {
        this.doors.forEach((d) => {
            d.currentAngle += (d.targetAngle - d.currentAngle) * Math.min(1, dt * 6);
            d.pivot.rotation.y = d.currentAngle;
        });

        if (rigPos) {
            this.resolveCollisions(rigPos, 0.36);
            const loc = LOCATIONS.at(this.currentLocIndex);
            const bankEdge = -loc.bankDist;
            if (rigPos.z < bankEdge - 1.5) {
                rigPos.y = Math.min(1.5, (bankEdge - rigPos.z) * 0.32);
            } else {
                rigPos.y = 0;
            }
        }

        this.timeOfDay = (this.timeOfDay + dt * this.timeSpeed) % 24;
        const sunAngle = ((this.timeOfDay - 6) / 24) * Math.PI * 2;
        const sunHeight = Math.sin(sunAngle);

        this.sunLight.position.set(Math.cos(sunAngle) * 50, Math.max(4, sunHeight * 55), -30);
        const dayFactor = Math.max(0.15, Math.min(1, sunHeight + 0.35));
        this.sunLight.intensity = dayFactor * 1.35;
        this.hemiLight.intensity = 0.35 + dayFactor * 0.65;
        this.scene.background = new THREE.Color().setHSL(0.58, 0.45, 0.12 + dayFactor * 0.62);

        const isMiddaySlump = this.timeOfDay >= 12.5 && this.timeOfDay <= 15.5;
        return {
            timeStr: this.getTimeString(),
            isMiddaySlump,
            fishSchools: this.fishSchools,
            snags: this.snags,
            weather: {
                name: 'ЯСНО • -12°C',
                wind: 1.8,
                biteMult: isMiddaySlump ? 0.65 : 1.15
            }
        };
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





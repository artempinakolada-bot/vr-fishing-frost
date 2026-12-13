import * as THREE from 'three';

export const LOCATIONS = new Array(
    { id: 'toshnya', name: 'Река Тошня', maxDepth: 5.5, iceColor: 0xdbeafe, size: 220, bankDist: 22, spinFish: new Array('Окунь', 'Щука', 'Судак'), mormFish: new Array('Плотва', 'Окунь', 'Ерш', 'Лещ') },
    { id: 'katromskoe', name: 'Катромское оз.', maxDepth: 7.0, iceColor: 0xe0f2fe, size: 260, bankDist: 34, spinFish: new Array('Окунь', 'Щука', 'Налим'), mormFish: new Array('Плотва', 'Подлещик', 'Окунь', 'Карась') },
    { id: 'nikolo', name: 'Николо-Катромское', maxDepth: 8.5, iceColor: 0xdbeafe, size: 280, bankDist: 38, spinFish: new Array('Щука', 'Судак', 'Окунь'), mormFish: new Array('Лещ', 'Плотва', 'Густера', 'Ерш') },
    { id: 'beloe', name: 'Белое озеро', maxDepth: 12.0, iceColor: 0xf0f9ff, size: 420, bankDist: 65, spinFish: new Array('Судак', 'Щука', 'Берш', 'Налим'), mormFish: new Array('Синец', 'Лещ', 'Плотва', 'Окунь') },
    { id: 'ladoga', name: 'Ладожский плёс', maxDepth: 18.0, iceColor: 0xe0f2fe, size: 480, bankDist: 80, spinFish: new Array('Судак', 'Щука', 'Окунь', 'Палия'), mormFish: new Array('Сиг', 'Корюшка', 'Плотва', 'Окунь') },
    { id: 'rybinka', name: 'Рыбинское вдхр.', maxDepth: 15.0, iceColor: 0xdbeafe, size: 460, bankDist: 75, spinFish: new Array('Судак', 'Берш', 'Щука', 'Налим'), mormFish: new Array('Лещ', 'Плотва', 'Синец', 'Окунь') }
);

export function getWaterMaskAndDepth(locIdx, x, z) {
    const loc = LOCATIONS.at(locIdx) || LOCATIONS.at(0);
    if (loc.id === 'toshnya') {
        const riverCenterX = Math.sin(z * 0.045) * 26 + Math.cos(z * 0.02) * 12;
        const distRiver = Math.abs(x - riverCenterX);
        const bayDist = Math.hypot(x - (riverCenterX + 18), z - 12);
        if (bayDist < 14) return { isWater: true, depth: Math.max(1.2, 2.6 - bayDist * 0.1), zone: 'red' };
        if (distRiver < 16 && Math.abs(z) < 105) {
            const norm = 1 - distRiver / 16;
            const holePit = Math.sin(z * 0.09) > 0.3 ? 1.6 : 0;
            return { isWater: true, depth: Math.max(1.1, norm * 3.8 + holePit), zone: norm > 0.6 ? 'blue' : 'yellow' };
        }
        return { isWater: false, depth: 0, zone: 'land' };
    }
    if (loc.id === 'katromskoe') {
        const rx = 34;
        const rz = 78;
        const d = (x * x) / (rx * rx) + ((z - 25) * (z - 25)) / (rz * rz);
        if (d <= 1.0) {
            if (z > 65) return { isWater: true, depth: 1.4, zone: 'yellow' };
            const pit1 = Math.hypot(x + 4, z - 5) < 22 ? 2.4 : 0;
            const pit2 = Math.hypot(x - 6, z - 42) < 18 ? 2.2 : 0;
            return { isWater: true, depth: Math.max(1.5, (1 - d) * 4.5 + pit1 + pit2), zone: 'blue' };
        }
        return { isWater: false, depth: 0, zone: 'land' };
    }
    if (loc.id === 'nikolo') {
        const d = (x * x) / (58 * 58) + ((z - 28) * (z - 28)) / (68 * 68);
        if (d <= 1.0) {
            const channelX = z < 20 ? -10 + (20 - z) * 0.4 : 16;
            const distChannel = Math.abs(x - channelX);
            if (x < -12 && z > 10) return { isWater: true, depth: 1.3, zone: 'yellow' };
            const inDeep = distChannel < 18 && z > -25 && z < 75;
            return { isWater: true, depth: inDeep ? 6.8 + Math.sin(z * 0.1) * 1.2 : 2.5, zone: inDeep ? 'blue' : 'red' };
        }
        return { isWater: false, depth: 0, zone: 'land' };
    }
    if (loc.id === 'beloe') {
        const d = (x * x) / (135 * 135) + ((z - 85) * (z - 85)) / (115 * 115);
        if (d <= 1.0) {
            const edge = 1 - d;
            if (edge < 0.14) return { isWater: true, depth: 1.8, zone: 'yellow' };
            if (edge < 0.28) return { isWater: true, depth: 4.5, zone: 'red' };
            return { isWater: true, depth: Math.min(12.0, 6.5 + edge * 6.5), zone: 'blue' };
        }
        return { isWater: false, depth: 0, zone: 'land' };
    }
    const maxR = loc.bankDist * 1.4;
    const dist = Math.hypot(x, z - maxR * 0.55);
    if (dist <= maxR) {
        const ratio = 1 - dist / maxR;
        return { isWater: true, depth: Math.max(1.5, ratio * loc.maxDepth), zone: ratio > 0.4 ? 'blue' : 'red' };
    }
    return { isWater: false, depth: 0, zone: 'land' };
}

export function getDepthAt(locIdx, x = 0, z = 0) {
    const info = getWaterMaskAndDepth(locIdx, x, z);
    return info.isWater ? info.depth : 1.5;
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
        ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(45, 22, 6, 0.25)' : 'rgba(168, 112, 58, 0.22)';
        ctx.lineWidth = 1 + Math.random() * 2.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 40 + Math.random() * 180, y + (Math.random() - 0.5) * 4);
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
        ctx.fillStyle = Math.random() > 0.4 ? '#ffffff' : '#cbd5e1';
        ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(32, 32);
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
        this.sunLight.position.set(45, 65, -35);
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
        this.buildTerrainAndVegetation(loc);
        this.buildVillageBuildings(loc);
        this.buildBuran(loc);
        this.buildLocationStand(loc);
        this.spawnFishSchools(loc);

        if (this.onLocationChange) {
            this.onLocationChange(loc);
        }
    }

    spawnFishSchools(loc) {
        for (let i = 0; i < 16; i++) {
            const rx = (Math.random() - 0.5) * (loc.size * 0.55);
            const rz = -15 + Math.random() * (loc.size * 0.55);
            const info = getWaterMaskAndDepth(this.currentLocIndex, rx, rz);
            if (info.isWater) {
                this.fishSchools.push({
                    x: rx,
                    z: rz,
                    depth: Math.max(1.2, info.depth * (0.4 + Math.random() * 0.5)),
                    feedTimer: 0
                });
            }
        }
        for (let j = 0; j < 8; j++) {
            const sx = (Math.random() - 0.5) * 60;
            const sz = 5 + Math.random() * 60;
            this.snags.push({ x: sx, z: sz, radius: 0.5 });
        }
    }

    buildTerrainAndVegetation(loc) {
        const iceMat = new THREE.MeshStandardMaterial({ color: loc.iceColor, roughness: 0.32, metalness: 0.14 });
        const ice = new THREE.Mesh(new THREE.PlaneGeometry(loc.size * 1.4, loc.size * 1.4), iceMat);
        ice.rotation.x = -Math.PI / 2;
        this.worldGroup.add(ice);

        const segs = 128;
        const terrainGeo = new THREE.PlaneGeometry(loc.size, loc.size, segs, segs);
        terrainGeo.rotateX(-Math.PI / 2);
        const posAttr = terrainGeo.attributes.position;

        for (let i = 0; i < posAttr.count; i++) {
            const x = posAttr.getX(i);
            const z = posAttr.getZ(i);
            const info = getWaterMaskAndDepth(this.currentLocIndex, x, z);

            if (info.isWater) {
                posAttr.setY(i, -0.25);
            } else {
                const basePlateau = z < -14 && Math.abs(x) < 24 ? 1.35 : 1.1;
                const hills = (Math.sin(x * 0.04) * Math.cos(z * 0.04) + 1) * 2.2;
                const mountain = z < -45 || Math.abs(x) > loc.size * 0.34 ? (Math.abs(z + 45) * 0.14) : 0;
                posAttr.setY(i, basePlateau + hills * 0.45 + mountain);
            }
        }

        terrainGeo.computeVertexNormals();
        const snowMat = new THREE.MeshStandardMaterial({ map: this.snowTex, roughness: 0.92, metalness: 0.02 });
        this.worldGroup.add(new THREE.Mesh(terrainGeo, snowMat));

        const reedMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });
        const reedTopMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });

        for (let r = 0; r < 140; r++) {
            const rx = (Math.random() - 0.5) * (loc.size * 0.72);
            const rz = -25 + Math.random() * (loc.size * 0.72);
            const info = getWaterMaskAndDepth(this.currentLocIndex, rx, rz);
            if (info.isWater && info.zone === 'yellow' && Math.hypot(rx, rz) > 6) {
                this.addReedCluster(rx, 0, rz, reedMat, reedTopMat);
            }
        }

        for (let t = 0; t < 75; t++) {
            const tx = (Math.random() - 0.5) * (loc.size * 0.82);
            const tz = -loc.size * 0.45 + Math.random() * (loc.size * 0.85);
            if (Math.abs(tx) < 22 && tz > -36 && tz < -10) continue;
            const info = getWaterMaskAndDepth(this.currentLocIndex, tx, tz);
            if (!info.isWater) {
                if (t % 3 === 0) {
                    this.addBirchTree(tx, 1.25, tz);
                } else {
                    this.addDetailedPine(tx, 1.25, tz);
                }
            }
        }
    }

    addReedCluster(x, y, z, stalkMat, headMat) {
        const cluster = new THREE.Group();
        for (let i = 0; i < 6; i++) {
            const h = 0.75 + Math.random() * 0.45;
            const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, h, 5), stalkMat);
            stalk.position.set((Math.random() - 0.5) * 0.35, h / 2, (Math.random() - 0.5) * 0.35);
            stalk.rotation.z = (Math.random() - 0.5) * 0.22;
            cluster.add(stalk);

            const head = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 6), headMat);
            head.position.set(stalk.position.x, h - 0.05, stalk.position.z);
            cluster.add(head);
        }
        cluster.position.set(x, y, z);
        this.worldGroup.add(cluster);
    }

    addBirchTree(x, y, z) {
        const tree = new THREE.Group();
        const barkMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 5.2, 8), barkMat);
        trunk.position.y = 2.6;
        tree.add(trunk);

        const branchMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
        for (let b = 0; b < 5; b++) {
            const br = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 1.4, 6), branchMat);
            br.position.set(0, 2.5 + b * 0.55, 0);
            br.rotation.z = (b % 2 === 0 ? 1 : -1) * 0.65;
            br.rotation.y = b * 1.2;
            tree.add(br);
        }
        tree.position.set(x, y, z);
        this.worldGroup.add(tree);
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

        group.position.set(5.5, 0.05, -13.5);
        this.worldGroup.add(group);
        this.buran = { group, steerPivot };
    }

    buildVillageBuildings(loc) {
        this.buildLogCabin({
            x: -10.5, y: 1.35, z: -22.5, rotY: 0.28, w: 6.2, d: 5.2, h: 2.9,
            tint: 0xd97706, roofColor: 0x334155, title: 'СНАСТИ И ЭХОЛОТЫ', style: 'tackle'
        });

        this.buildLogCabin({
            x: -3.2, y: 1.35, z: -25.5, rotY: 0.08, w: 5.2, d: 4.6, h: 2.9,
            tint: 0xb45309, roofColor: 0x7f1d1d, title: 'РЫБНЫЙ РЫНОК', style: 'market'
        });

        this.buildLogCabin({
            x: 3.6, y: 1.35, z: -25.5, rotY: -0.08, w: 5.2, d: 4.6, h: 2.9,
            tint: 0xa16207, roofColor: 0x1e3a8a, title: 'ПРОКАТ БУРАНА', style: 'rental'
        });

        this.buildLogCabin({
            x: 11.0, y: 1.35, z: -22.5, rotY: -0.28, w: 6.6, d: 5.4, h: 3.0,
            tint: 0x92400e, roofColor: 0x1e293b, title: 'КАФЕ «У ЛУНКИ»', style: 'cafe'
        });
    }

    buildLogCabin(cfg) {
        const cabin = new THREE.Group();
        cabin.position.set(cfg.x, cfg.y, cfg.z);
        cabin.rotation.y = cfg.rotY || 0;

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
        const doorW = 1.25;
        const doorH = 2.1;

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
        this.addRichInterior(cabin, cfg);
        this.addCabinSign(cabin, cfg.title, 0, cfg.h + 0.35, cfg.d / 2 + 0.35);

        const lamp = new THREE.PointLight(0xffedd5, 1.8, 12);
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

        const doorObj = {
            pivot: doorPivot,
            leaf: doorLeaf,
            isOpen: false,
            targetAngle: 0,
            currentAngle: 0
        };
        doorLeaf.userData = { doorObj };
        this.doors.push(doorObj);
    }
    addRichInterior(cabin, cfg) {
        const woodMat = new THREE.MeshStandardMaterial({ map: this.woodTex, color: 0x854d0e, roughness: 0.72 });
        const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.75 });
        const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.38 });

        const counterZ = -cfg.d / 2 + 1.15;
        const counter = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.68, 0.95, 0.72), woodMat);
        counter.position.set(0, 0.8, counterZ);
        cabin.add(counter);

        const counterWorld = new THREE.Vector3(0, 1.1, counterZ + 0.55);
        cabin.localToWorld(counterWorld);
        const buildingMarker = new THREE.Object3D();
        buildingMarker.userData = { type: cfg.style, counterWorld };
        this.buildings.push(buildingMarker);

        for (let s = 0; s < 3; s++) {
            const shelf = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.72, 0.06, 0.35), woodMat);
            shelf.position.set(0, 1.1 + s * 0.55, -cfg.d / 2 + 0.28);
            cabin.add(shelf);
        }

        if (cfg.style === 'tackle') {
            const showcase = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.64, 0.36, 0.64), glassMat);
            showcase.position.set(0, 1.44, counterZ);
            cabin.add(showcase);

            const lureColors = new Array(0xef4444, 0x38bdf8, 0xfacc15, 0x22c55e, 0xa855f7, 0xf97316, 0xec4899, 0x14b8a6);
            for (let i = 0; i < 8; i++) {
                const vibeBody = new THREE.Mesh(
                    new THREE.SphereGeometry(0.025, 12, 10),
                    new THREE.MeshStandardMaterial({ color: lureColors.at(i), metalness: 0.75, roughness: 0.2 })
                );
                vibeBody.scale.set(0.5, 0.9, 2.4);
                vibeBody.position.set(-1.4 + i * 0.4, 1.35, counterZ);
                cabin.add(vibeBody);
            }

            for (let r = 0; r < 6; r++) {
                const rodStick = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.006, 0.014, 1.45, 8),
                    new THREE.MeshStandardMaterial({ color: 0x0f172a })
                );
                rodStick.position.set(-cfg.w / 2 + 0.32, 1.15, -1.4 + r * 0.45);
                rodStick.rotation.z = -0.18;
                cabin.add(rodStick);
            }

            for (let b = 0; b < 5; b++) {
                const baitBox = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.11, 0.11, 0.18, 12),
                    new THREE.MeshStandardMaterial({ color: b % 2 === 0 ? 0xf59e0b : 0x16a34a })
                );
                baitBox.position.set(-1.2 + b * 0.6, 1.75, -cfg.d / 2 + 0.28);
                cabin.add(baitBox);
            }
        } else if (cfg.style === 'cafe') {
            const samovar = new THREE.Mesh(
                new THREE.CylinderGeometry(0.18, 0.24, 0.62, 16),
                new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.15 })
            );
            samovar.position.set(-1.1, 1.58, counterZ);
            cabin.add(samovar);

            const bread = new THREE.Mesh(
                new THREE.SphereGeometry(0.16, 14, 10),
                new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 })
            );
            bread.scale.set(1.4, 0.65, 1.0);
            bread.position.set(-0.35, 1.34, counterZ);
            cabin.add(bread);

            for (let c = 0; c < 4; c++) {
                const can = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.075, 0.075, 0.12, 14),
                    new THREE.MeshStandardMaterial({ color: c % 2 === 0 ? 0xdc2626 : 0x2563eb, metalness: 0.6 })
                );
                can.position.set(0.25 + c * 0.22, 1.34, counterZ);
                cabin.add(can);
            }

            const thermos = new THREE.Mesh(
                new THREE.CylinderGeometry(0.065, 0.065, 0.34, 14),
                new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
            );
            thermos.position.set(1.35, 1.44, counterZ);
            cabin.add(thermos);

            const stove = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.44, 1.05, 14), ironMat);
            stove.position.set(cfg.w / 2 - 0.85, 0.82, -cfg.d / 2 + 0.85);
            cabin.add(stove);

            const fireGlow = new THREE.Mesh(
                new THREE.BoxGeometry(0.28, 0.22, 0.05),
                new THREE.MeshBasicMaterial({ color: 0xf97316 })
            );
            fireGlow.position.set(cfg.w / 2 - 0.85, 0.78, -cfg.d / 2 + 1.28);
            cabin.add(fireGlow);
        } else if (cfg.style === 'market') {
            for (let f = 0; f < 4; f++) {
                const crate = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.28, 0.45), woodMat);
                crate.position.set(-1.1 + f * 0.75, 1.42, counterZ);
                cabin.add(crate);
            }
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
        stand.position.set(-3.2, 1.35, -14.5);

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
                if (hp && hp.distanceTo(wp) < 0.16) {
                    this.buildLocation(btn.userData.locIndex);
                    return true;
                }
            }
        }

        for (const doorObj of this.doors) {
            doorObj.leaf.getWorldPosition(wp);
            for (const hp of handPositions) {
                if (hp && hp.distanceTo(wp) < 0.5) {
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
        playDoorSound(doorObj.isOpen);
    }

    update(dt, playerPos, rigPos, groundbaitPoint) {
        this.doors.forEach((d) => {
            d.currentAngle += (d.targetAngle - d.currentAngle) * Math.min(1, dt * 6);
            d.pivot.rotation.y = d.currentAngle;
        });

        if (rigPos) {
            const info = getWaterMaskAndDepth(this.currentLocIndex, rigPos.x, rigPos.z);
            if (!info.isWater) {
                rigPos.y = rigPos.z < -14 ? 1.35 : 1.1;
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

// world.js — 4 огромных водоема (включая реку Тошню по карте и фото), все магазины, дома, двери и 7 типов погоды
import * as THREE from 'three';

export const LOCATIONS_DATA = {
    tihiy_ples: {
        id: 'tihiy_ples',
        name: 'Озеро «Тихий Плес» (Стартовый водоем)',
        ticketPrice: 0,
        size: 3000,
        hasCurrent: false,
        species: ['perch', 'roach', 'bream', 'silver_bream', 'ruffe', 'pike'],
        desc: 'Уютное лесное озеро с тростниковыми заливами, коряжником и ямами до 9 м. На берегу: Сельмаг, Кофейня, Продуктовый, Почта, Чучельная и ваш Дом.'
    },
    toshnya: {
        id: 'toshnya',
        name: 'Река Тошня (Вологодская область, д. Назарово)',
        ticketPrice: 350,
        size: 7000,
        hasCurrent: true,
        species: ['perch', 'roach', 'bream', 'silver_bream', 'ruffe', 'pike', 'burbot', 'chub'],
        desc: 'Извилистая вологодская река: от стариц и крутых меандров мимо Назарово к заводи с островом и кольцом протоки. Водится русловой налим, лещ и щука.'
    },
    knyazhy_yar: {
        id: 'knyazhy_yar',
        name: 'Форелево-сиговый комплекс «Княжий Яр» (Платник)',
        ticketPrice: 1500,
        size: 1800,
        hasCurrent: false,
        species: ['rainbow_trout', 'amber_trout', 'whitefish', 'peled', 'perch', 'pike'],
        desc: 'Платная база с форелевым и сиговым прудами, аэраторами, ежедневным зарыблением в 09:00 и бутиком снастей.'
    },
    kamennaya_luda: {
        id: 'kamennaya_luda',
        name: 'Водохранилище «Каменная Луда» (10x10 км)',
        ticketPrice: 800,
        size: 10000,
        hasCurrent: true,
        species: ['zander', 'bersh', 'bream', 'perch', 'pike', 'burbot'],
        desc: 'Огромное ледяное море с каменными грядами, затопленным руслом и ямами до 19 м. На берегу: Супермаркет «ТРОФЕЙ» и прокат снегоходов «Буран».'
    }
};

export const WEATHER_TYPES = [
    { id: 'clear_frost', name: 'Ясный звонкий мороз', tempBase: -21, pressureBase: 768, windBase: 1.5, iceState: 'clear_black', fogDensity: 0.0012 },
    { id: 'cloudy_mild', name: 'Мягкий пасмурный день', tempBase: -8, pressureBase: 754, windBase: 3.0, iceState: 'snow_packed', fogDensity: 0.0018 },
    { id: 'snowfall', name: 'Тихий крупный снегопад', tempBase: -7, pressureBase: 746, windBase: 2.0, iceState: 'fresh_snow', fogDensity: 0.0055 },
    { id: 'windy_drift', name: 'Поземок и ветер «Сиверко»', tempBase: -16, pressureBase: 759, windBase: 9.5, iceState: 'wind_crust', fogDensity: 0.0028 },
    { id: 'blizzard', name: 'Зимняя вьюга / Метель', tempBase: -14, pressureBase: 738, windBase: 14.0, iceState: 'deep_drifts', fogDensity: 0.0110 },
    { id: 'thaw_slush', name: 'Оттепель (Слуд на льду)', tempBase: 1, pressureBase: 742, windBase: 4.5, iceState: 'wet_slush', fogDensity: 0.0032 },
    { id: 'starry_night', name: 'Морозная звездная ночь', tempBase: -24, pressureBase: 764, windBase: 1.2, iceState: 'glass_ice', fogDensity: 0.0015 }
];

export class WinterWorld {
    constructor(scene, textureGen, soundEngine) {
        this.scene = scene;
        this.texGen = textureGen;
        this.sound = soundEngine;

        this.currentLocId = 'tihiy_ples';
        this.timeOfDay = 8.5;
        this.timeScale = 1 / 120; // 1 игровой час = 2 минуты реального времени
        this.dayCount = 1;

        this.weatherIndex = 1;
        this.weather = {
            ...WEATHER_TYPES[1],
            temperature: -8,
            pressure: 754,
            windSpeed: 3.0,
            windDir: new THREE.Vector2(0.8, 0.5).normalize()
        };
        this.weatherTimer = 0;

        this.worldGroup = new THREE.Group();
        this.scene.add(this.worldGroup);

        this.doors = [];
        this.colliders = [];
        this.interactables = [];
        this.buildingPads = [];
        this.interiorLights = [];
        this.willowBushes = [];
        this.woodTrees = [];

        this._initLighting();
        this._buildSnowParticles();
        this.loadLocation('tihiy_ples');
    }

    _initLighting() {
        this.scene.fog = new THREE.FogExp2(0xd5e4f0, 0.0018);

        this.hemiLight = new THREE.HemisphereLight(0xdbeeff, 0x3b4d5e, 0.8);
        this.scene.add(this.hemiLight);

        this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
        this.sunLight.position.set(220, 140, -180);
        this.sunLight.castShadow = true;
        this.sunLight.shadow.mapSize.width = 2048;
        this.sunLight.shadow.mapSize.height = 2048;
        this.sunLight.shadow.camera.near = 10;
        this.sunLight.shadow.camera.far = 500;
        const d = 120;
        this.sunLight.shadow.camera.left = -d;
        this.sunLight.shadow.camera.right = d;
        this.sunLight.shadow.camera.top = d;
        this.sunLight.shadow.camera.bottom = -d;
        this.sunLight.shadow.bias = -0.0005;
        this.scene.add(this.sunLight);
    }

    loadLocation(locId) {
        this.currentLocId = locId;
        while (this.worldGroup.children.length > 0) {
            this.worldGroup.remove(this.worldGroup.children[0]);
        }
        this.doors = [];
        this.colliders = [];
        this.interactables = [];
        this.buildingPads = [];
        this.interiorLights = [];
        this.willowBushes = [];
        this.woodTrees = [];

        if (locId === 'toshnya') {
            this._buildToshnyaLocation();
        } else if (locId === 'knyazhy_yar') {
            this._buildKnyazhyYarLocation();
        } else if (locId === 'kamennaya_luda') {
            this._buildKamennayaLudaLocation();
        } else {
            this._buildTihiyPlesLocation();
        }
    }

    getTerrainHeight(x, z) {
        for (const pad of this.buildingPads) {
            if (Math.abs(x - pad.x) <= pad.hw && Math.abs(z - pad.z) <= pad.hd) {
                return pad.y;
            }
        }
        if (this.currentLocId === 'toshnya') {
            return this._getToshnyaTerrainY(x, z);
        }
        if (z > 0) return 0;
        const shoreDist = Math.abs(z);
        if (shoreDist < 12) return 0.15 + (shoreDist / 12) * 0.45;
        return 0.6 + Math.sin(x * 0.015) * Math.cos(z * 0.015) * 2.2 + (shoreDist - 12) * 0.04;
    }

    _getToshnyaTerrainY(x, z) {
        const islandDist = Math.hypot((x + 55) / 36, (z - 45) / 54);
        if (islandDist < 1.0) {
            return (1.0 - islandDist) * 1.4 + 0.15;
        }
        const coveDist = Math.hypot((x - 10) / 125, (z - 45) / 95);
        if (coveDist < 1.0) return 0;

        const riverCenterX = Math.sin(z * 0.008) * 160 + Math.cos(z * 0.0035) * 90;
        const riverHalfWidth = 38 + Math.sin(z * 0.01) * 10;
        if (z >= 100 && Math.abs(x - riverCenterX) < riverHalfWidth) {
            return 0;
        }

        const distFromWater = z < 100 ? Math.max(0, (coveDist - 1.0) * 95) : Math.max(0, Math.abs(x - riverCenterX) - riverHalfWidth);
        const bankRise = Math.min(4.2, distFromWater * 0.14);
        const hills = Math.sin(x * 0.02) * Math.cos(z * 0.02) * 0.8;
        return 0.18 + bankRise + Math.max(0, hills);
    }

    getDepthAt(x, z) {
        if (this.getTerrainHeight(x, z) > 0.02) return 0;

        if (this.currentLocId === 'toshnya') {
            if (x < -15 && z > -40 && z < 125) {
                return Number((1.1 + Math.abs(Math.sin(x * 0.05 + z * 0.05)) * 0.7).toFixed(2));
            }
            const pitDist = Math.hypot(x - 42, z - 55);
            if (pitDist < 48) {
                return Number((4.5 + Math.cos((pitDist / 48) * (Math.PI * 0.5)) * 3.3).toFixed(2));
            }
            const coveDist = Math.hypot((x - 10) / 125, (z - 45) / 95);
            if (coveDist < 1.0) {
                return Number((1.0 + (1.0 - coveDist) * 3.8).toFixed(2));
            }
            const bendFactor = Math.abs(Math.cos(z * 0.008));
            return Number((2.1 + bendFactor * 5.8).toFixed(2));
        }

        const shoreDist = Math.max(0, z);
        let depth = Math.min(5.2, shoreDist * 0.04);
        const channelX = Math.sin(z * 0.004) * 280;
        const chDist = Math.abs(x - channelX);
        if (chDist < 130 && z > 100) {
            depth += Math.cos((chDist / 130) * (Math.PI * 0.5)) * (this.currentLocId === 'kamennaya_luda' ? 12.5 : 4.2);
        }
        return Math.max(0.8, Number(depth.toFixed(2)));
    }

    getBottomTypeAt(x, z) {
        const depth = this.getDepthAt(x, z);
        if (this.currentLocId === 'toshnya') {
            if (Math.hypot(x + 55, z - 45) < 52) return 'snags';
            if (depth >= 6.2) return 'silt_pit';
            if (depth >= 3.0) return 'sand_gravel';
            return 'weeds_silt';
        }
        if (depth >= 10) return 'stone_reef';
        if (depth >= 4.5) return 'sand_gravel';
        return 'weeds_silt';
    }

    getCurrentSpeedAt(x, z) {
        const loc = LOCATIONS_DATA[this.currentLocId];
        if (!loc.hasCurrent) return 0;
        if (this.currentLocId === 'toshnya') {
            const coveDist = Math.hypot((x - 10) / 125, (z - 45) / 95);
            if (coveDist < 0.85) return 0.04;
            return 0.35 + Math.abs(Math.sin(z * 0.01)) * 0.25;
        }
        return 0.18;
    }

    _buildTihiyPlesLocation() {
        this._createIceAndShoreMeshes(3000, 1200);
        this._buildPlayerCabin(-36, -18);

        this._buildBuilding({
            x: -14, z: -18, w: 8.5, d: 7.5, h: 3.4,
            wallColor: '#5d4037', signText: 'СЕЛЬМАГ «У ПРИЧАЛА»',
            interactType: 'shop_selmag',
            prompt: '[E] Поговорить с Дядей Колей и открыть витрину Сельмага',
            npcStyle: { coatColor: 0x3e4a3d, hatColor: 0x4e342e, name: 'Дядя Коля' }
        });

        this._buildBuilding({
            x: 2, z: -18, w: 7.5, d: 6.5, h: 3.3,
            wallColor: '#795548', signText: 'КОФЕЙНЯ «ГОРЯЧИЙ ЧАЙНИК»',
            interactType: 'shop_cafe',
            prompt: '[E] Заказать горячий кофе/чай в термос и пирожки у Алины',
            npcStyle: { coatColor: 0xd84315, hatColor: 0xffffff, name: 'Бариста Алина' }
        });

        this._buildBuilding({
            x: 17, z: -18, w: 8.0, d: 7.0, h: 3.3,
            wallColor: '#455a64', signText: 'ПРОДУКТЫ И ХЛЕБ',
            interactType: 'shop_grocery',
            prompt: '[E] Купить продукты для готовки на печи и костре',
            npcStyle: { coatColor: 0x5c6bc0, hatColor: 0xeeeeee, name: 'Продавец Галина' }
        });

        this._buildBuilding({
            x: 34, z: -20, w: 8.0, d: 7.0, h: 3.4,
            wallColor: '#4e342e', signText: 'ЧУЧЕЛЬНАЯ МАСТЕРСКАЯ',
            interactType: 'taxidermy',
            prompt: '[E] Сдать трофейную рыбу на изготовление чучела',
            npcStyle: { coatColor: 0x6d4c41, hatColor: 0x263238, name: 'Мастер Борис' }
        });

        this._buildPostAndBulletin(0, -8);
        this._populateShoreVegetation(3000, 1200);
    }

    _buildToshnyaLocation() {
        this._createIceAndShoreMeshes(4000, 4000);

        this._buildBuilding({
            x: 78, z: -48, w: 8.5, d: 7.5, h: 3.4,
            wallColor: '#5d4037', signText: 'ЛАВКА ЕГЕРЯ СТЕПАНЫЧА',
            interactType: 'shop_eger',
            prompt: '[E] Снасти на налима, тюлька и живец у Егеря Степаныча',
            npcStyle: { coatColor: 0x33691e, hatColor: 0x3e2723, name: 'Егерь Степаныч' }
        });

        this._buildBuilding({
            x: 94, z: -48, w: 9.5, d: 8.0, h: 3.6,
            wallColor: '#37474f', signText: 'ТАЙГА-ИНСТРУМЕНТ И БЫТ',
            interactType: 'shop_tools',
            prompt: '[E] Шуруповерты, фонари, печи, поленья, нож, топор и раскладушки',
            npcStyle: { coatColor: 0x1565c0, hatColor: 0x212121, name: 'Мастер Геннадий Иванович' }
        });

        this._buildSnowmobileGarage(65, -25);
        this._buildDecorativeHouse(-35, -135, 0x3e2723);
        this._buildDecorativeHouse(65, -130, 0x6d4c41);
        this._buildDecorativeHouse(125, -95, 0x455a64);
        this._populateToshnyaIslandAndBanks();
    }

    _buildKnyazhyYarLocation() {
        this._createIceAndShoreMeshes(1800, 1400);

        this._buildBuilding({
            x: -10, z: -18, w: 12.0, d: 9.0, h: 3.8,
            wallColor: '#8d6e63', signText: 'БУТИК «КНЯЖИЙ ЯР» (ФОРЕЛЬ / СИГ)',
            interactType: 'shop_trout',
            prompt: '[E] Форелевые вибы, паста и сиговые снасти у Артема',
            npcStyle: { coatColor: 0x0277bd, hatColor: 0x212121, name: 'Спортсмен Артем' }
        });

        this._buildBuilding({
            x: 12, z: -18, w: 7.5, d: 6.5, h: 3.3,
            wallColor: '#795548', signText: 'КОФЕЙНЯ У ПРУДА',
            interactType: 'shop_cafe',
            prompt: '[E] Согреться горячим кофе и выпечкой',
            npcStyle: { coatColor: 0xd84315, hatColor: 0xffffff, name: 'Бариста Алина' }
        });

        this._populateShoreVegetation(1800, 1400);
    }

    _buildKamennayaLudaLocation() {
        this._createIceAndShoreMeshes(10000, 6000);

        this._buildBuilding({
            x: -15, z: -24, w: 16.0, d: 12.0, h: 4.2,
            wallColor: '#263238', signText: 'РЫБОЛОВНЫЙ СУПЕРМАРКЕТ «ТРОФЕЙ»',
            interactType: 'shop_supermarket',
            prompt: '[E] Войти в Супермаркет «ТРОФЕЙ» (полный каталог, Praktik 8 МАКС, Panoptix)',
            npcStyle: { coatColor: 0x00695c, hatColor: 0x263238, name: 'Консультант Денис' }
        });

        this._buildSnowmobileGarage(16, -20);
        this._populateShoreVegetation(8000, 4000);
    }

    _createIceAndShoreMeshes(width, depth) {
        const iceTex = this.texGen.createIceTextures();
        const iceGeo = new THREE.PlaneGeometry(width, depth, 80, 80);
        iceGeo.rotateX(-Math.PI / 2);

        this.iceMaterial = new THREE.MeshStandardMaterial({
            map: iceTex.map,
            normalMap: iceTex.normalMap,
            normalScale: new THREE.Vector2(0.85, 0.85),
            roughness: 0.35,
            metalness: 0.1
        });
        const iceMesh = new THREE.Mesh(iceGeo, this.iceMaterial);
        iceMesh.position.set(0, 0, depth * 0.45);
        iceMesh.receiveShadow = true;
        this.worldGroup.add(iceMesh);

        const shoreD = 1200;
        const shoreGeo = new THREE.PlaneGeometry(width, shoreD, 120, 80);
        shoreGeo.rotateX(-Math.PI / 2);
        const pos = shoreGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const vx = pos.getX(i);
            const vz = pos.getZ(i) - shoreD * 0.35;
            pos.setY(i, this.getTerrainHeight(vx, vz));
        }
        shoreGeo.computeVertexNormals();

        const shoreMesh = new THREE.Mesh(shoreGeo, new THREE.MeshStandardMaterial({ color: 0xeef5fc, roughness: 0.88, metalness: 0.02 }));
        shoreMesh.position.set(0, 0, -shoreD * 0.35);
        shoreMesh.receiveShadow = true;
        this.worldGroup.add(shoreMesh);
    }

    _buildBuilding({ x, z, w, d, h, wallColor, signText, interactType, prompt, npcStyle }) {
        const baseY = this.getTerrainHeight(x, z);
        this.buildingPads.push({ x, z, hw: w * 0.65, hd: d * 0.65, y: baseY });

        const group = new THREE.Group();
        group.position.set(x, baseY, z);

        const woodTex = this.texGen.createWoodTextures(wallColor, 10);
        const wallMat = new THREE.MeshStandardMaterial({ map: woodTex.map, normalMap: woodTex.normalMap, roughness: 0.78 });
        const floorMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.85 });

        const foundation = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.85, d + 1.8), floorMat);
        foundation.position.set(0, -0.25, 0.8);
        foundation.receiveShadow = true;
        group.add(foundation);

        this._addWall(group, 0, h / 2, -d / 2, w, h, 0.28, wallMat, x, z);
        this._addWall(group, -w / 2, h / 2, 0, 0.28, h, d, wallMat, x, z);
        this._addWall(group, w / 2, h / 2, 0, 0.28, h, d, wallMat, x, z);

        const doorW = 1.4;
        const sideW = (w - doorW) / 2;
        this._addWall(group, -(doorW / 2 + sideW / 2), h / 2, d / 2, sideW, h, 0.28, wallMat, x, z);
        this._addWall(group, (doorW / 2 + sideW / 2), h / 2, d / 2, sideW, h, 0.28, wallMat, x, z);
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW, h - 2.25, 0.28), wallMat);
        lintel.position.set(0, 2.25 + (h - 2.25) / 2, d / 2);
        group.add(lintel);

        this._createPhysicalDoor(group, x - doorW / 2, z + d / 2, -doorW / 2, d / 2, doorW - 0.04, 2.2, 0x3e2723);

        const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.35, d + 0.9), new THREE.MeshStandardMaterial({ color: 0xf2f7fc, roughness: 0.85 }));
        roof.position.set(0, h + 0.15, 0);
        roof.castShadow = true;
        group.add(roof);

        const signTex = this._makeSignTexture(signText, '#263238', '#ffd54f');
        const sign = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w - 0.5, 5.2), 0.6, 0.1), new THREE.MeshStandardMaterial({ map: signTex }));
        sign.position.set(0, 2.85, d / 2 + 0.18);
        group.add(sign);

        const counter = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 1.05, 0.85), floorMat);
        counter.position.set(0, 0.68, -d * 0.22);
        counter.castShadow = true;
        group.add(counter);

        if (npcStyle) {
            const npc = this._createShopkeeperNPC(npcStyle);
            npc.position.set(0, 0.18, -d * 0.36);
            group.add(npc);
        }

        const light = new THREE.PointLight(0xffca7a, 2.4, Math.max(w, d) * 1.4);
        light.position.set(0, h - 0.5, 0);
        group.add(light);
        this.interiorLights.push(light);

        this.worldGroup.add(group);

        this.interactables.push({
            type: interactType,
            position: new THREE.Vector3(x, baseY + 1.2, z - d * 0.1),
            radius: 3.2,
            prompt,
            bounds: { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }
        });
    }

    _buildPlayerCabin(x, z) {
        this._buildBuilding({
            x, z, w: 8.5, d: 7.5, h: 3.4,
            wallColor: '#6d4c41', signText: 'ДОМ РЫБАКА (БАЗА)',
            interactType: 'player_cabin',
            prompt: '[E] Верстак трофеев (сушка голов, медальоны) / Отдых',
            npcStyle: null
        });

        const baseY = this.getTerrainHeight(x + 6, z + 1);
        const smoker = new THREE.Mesh(
            new THREE.BoxGeometry(0.9, 0.8, 0.6),
            new THREE.MeshStandardMaterial({ color: 0x212121, metalness: 0.7, roughness: 0.4 })
        );
        smoker.position.set(x + 6, baseY + 0.4, z + 1);
        smoker.castShadow = true;
        this.worldGroup.add(smoker);

        this.interactables.push({
            type: 'home_smoker',
            position: new THREE.Vector3(x + 6, baseY + 0.8, z + 1),
            radius: 2.5,
            prompt: '[E] Коптильня и засолка рыбы (увеличивает цену улова в 2.5 раза)'
        });
    }

    _buildPostAndBulletin(x, z) {
        const baseY = this.getTerrainHeight(x, z);
        const group = new THREE.Group();
        group.position.set(x, baseY, z);

        const woodMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.85 });
        const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 0.18), woodMat);
        postL.position.set(-1.5, 1.3, 0);
        const postR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 0.18), woodMat);
        postR.position.set(1.5, 1.3, 0);
        const board = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.4, 0.1), new THREE.MeshStandardMaterial({ color: 0x8d6e63 }));
        board.position.set(0, 1.55, 0);
        const signTex = this._makeSignTexture('ПОЧТА / БАРАХОЛКА / ТУРНИРЫ', '#263238', '#80deea');
        const sign = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.4, 0.08), new THREE.MeshStandardMaterial({ map: signTex }));
        sign.position.set(0, 2.4, 0.06);

        group.add(postL, postR, board, sign);
        this.worldGroup.add(group);

        this.interactables.push({
            type: 'bulletin_board',
            position: new THREE.Vector3(x, baseY + 1.3, z),
            radius: 3.0,
            prompt: '[E] Доска объявлений (редкие снасти, б/у товары и запись на турниры)'
        });
    }

    _buildSnowmobileGarage(x, z) {
        const baseY = this.getTerrainHeight(x, z);
        const group = new THREE.Group();
        group.position.set(x, baseY, z);

        const signTex = this._makeSignTexture('ПРОКАТ СНЕГОХОДОВ «БУРАН»', '#bf360c', '#ffffff');
        const sign = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.6, 0.12), new THREE.MeshStandardMaterial({ map: signTex }));
        sign.position.set(0, 2.6, 0);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.8, 8), new THREE.MeshStandardMaterial({ color: 0x37474f }));
        post.position.set(0, 1.4, 0);
        group.add(sign, post);
        this.worldGroup.add(group);

        this.interactables.push({
            type: 'snowmobile_rent',
            position: new THREE.Vector3(x, baseY + 1.2, z),
            radius: 3.5,
            prompt: '[E] Арендовать снегоход «Буран» (с санями-волокушами)'
        });
    }

    _buildDecorativeHouse(x, z, colorHex) {
        const baseY = this.getTerrainHeight(x, z);
        this.buildingPads.push({ x, z, hw: 5, hd: 5, y: baseY });
        const house = new THREE.Group();
        house.position.set(x, baseY, z);
        const body = new THREE.Mesh(new THREE.BoxGeometry(8, 3.6, 7), new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 }));
        body.position.y = 1.6;
        body.castShadow = true;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 2.2, 4), new THREE.MeshStandardMaterial({ color: 0xeef5fc }));
        roof.position.y = 4.5;
        roof.rotation.y = Math.PI / 4;
        house.add(body, roof);
        this.worldGroup.add(house);
    }

    _createShopkeeperNPC({ coatColor, hatColor }) {
        const npc = new THREE.Group();
        const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.85 });
        const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.6 });
        const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.9 });

        const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.55, 6, 12), coatMat);
        torso.position.y = 1.15;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), skinMat);
        head.position.y = 1.68;
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.14, 12), hatMat);
        hat.position.y = 1.78;

        npc.add(torso, head, hat);
        return npc;
    }

    _addWall(group, lx, ly, lz, w, h, d, mat, wx, wz) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        mesh.position.set(lx, ly, lz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);

        this.colliders.push({
            minX: wx + lx - w / 2 - 0.35,
            maxX: wx + lx + w / 2 + 0.35,
            minZ: wz + lz - d / 2 - 0.35,
            maxZ: wz + lz + d / 2 + 0.35
        });
    }

    _createPhysicalDoor(group, worldHingeX, worldHingeZ, localHingeX, localHingeZ, width, height, colorHex) {
        const pivot = new THREE.Group();
        pivot.position.set(localHingeX, 0.18, localHingeZ);

        const panel = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.08), new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.65 }));
        panel.position.set(width / 2, height / 2, 0);
        panel.castShadow = true;
        pivot.add(panel);
        group.add(pivot);

        this.doors.push({ pivot, hingePos: new THREE.Vector3(worldHingeX, 0, worldHingeZ), width, angle: 0, angularVel: 0, wasOpen: false });
    }

    _makeSignTexture(text, bg, fg) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 96;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 512, 96);
        ctx.strokeStyle = fg;
        ctx.lineWidth = 5;
        ctx.strokeRect(5, 5, 502, 86);
        ctx.fillStyle = fg;
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 256, 48);
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }

    _populateShoreVegetation(width, depth) {
        const willowMat = new THREE.MeshStandardMaterial({ color: 0x6d4c3d, roughness: 0.9 });
        for (let i = 0; i < 45; i++) {
            const wx = (Math.random() - 0.5) * 320;
            const wz = -2 - Math.random() * 14;
            const wy = this.getTerrainHeight(wx, wz);
            const bush = new THREE.Group();
            for (let b = 0; b < 5; b++) {
                const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.022, 1.6, 5), willowMat);
                twig.position.set((Math.random() - 0.5) * 0.4, 0.65, (Math.random() - 0.5) * 0.4);
                twig.rotation.set((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5);
                bush.add(twig);
            }
            bush.position.set(wx, wy - 0.1, wz);
            this.worldGroup.add(bush);
            this.willowBushes.push(new THREE.Vector3(wx, wy, wz));
        }

        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b281e });
        const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e3829, roughness: 0.9 });
        for (let t = 0; t < 140; t++) {
            const tx = (Math.random() - 0.5) * 800;
            const tz = -38 - Math.random() * 240;
            if (Math.abs(tx) < 60 && tz > -65) continue;
            const ty = this.getTerrainHeight(tx, tz);

            const tree = new THREE.Group();
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 3.2, 6), trunkMat);
            trunk.position.y = 1.4;
            tree.add(trunk);
            for (let tier = 0; tier < 4; tier++) {
                const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3 - tier * 0.42, 3.2, 7), pineMat);
                cone.position.y = 3.0 + tier * 1.85;
                cone.castShadow = true;
                tree.add(cone);
            }
            tree.position.set(tx, ty - 0.25, tz);
            this.worldGroup.add(tree);
            this.woodTrees.push(new THREE.Vector3(tx, ty, tz));
        }
    }

    _populateToshnyaIslandAndBanks() {
        const dryReedMat = new THREE.MeshStandardMaterial({ color: 0xb88b58, roughness: 0.92 });
        const willowMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });

        for (let i = 0; i < 65; i++) {
            const angle = Math.random() * Math.PI * 2;
            const r = Math.random() * 34;
            const wx = -55 + Math.cos(angle) * r;
            const wz = 45 + Math.sin(angle) * (r * 1.45);
            const wy = this.getTerrainHeight(wx, wz);

            const bush = new THREE.Group();
            for (let b = 0; b < 6; b++) {
                const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.025, 1.9, 5), willowMat);
                twig.position.set((Math.random() - 0.5) * 0.5, 0.8, (Math.random() - 0.5) * 0.5);
                twig.rotation.set((Math.random() - 0.5) * 0.45, 0, (Math.random() - 0.5) * 0.45);
                bush.add(twig);
            }
            bush.position.set(wx, wy - 0.15, wz);
            this.worldGroup.add(bush);
            this.willowBushes.push(new THREE.Vector3(wx, wy, wz));
        }

        const reedInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.015, 0.028, 1.3, 5), dryReedMat, 500);
        const dummy = new THREE.Object3D();
        for (let i = 0; i < 500; i++) {
const a = -Math.PI * 0.85 + Math.random() * Math.PI * 1.1;
const rx = 10 + Math.cos(a) * (126 + Math.random() * 8);
const rz = 45 + Math.sin(a) * (96 + Math.random() * 8);
const ry = this.getTerrainHeight(rx, rz);
dummy.position.set(rx, ry + 0.5, rz);
dummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI, (Math.random() - 0.5) * 0.25);
dummy.updateMatrix();
reedInst.setMatrixAt(i, dummy.matrix);
}
this.worldGroup.add(reedInst);
}
_buildSnowParticles() {
const count = 4500;
const geo = new THREE.BufferGeometry();
const positions = new Float32Array(count * 3);
this.snowVelocities = new Float32Array(count);
for (let i = 0; i < count; i++) {
positions[i * 3] = (Math.random() - 0.5) * 160;
positions[i * 3 + 1] = Math.random() * 26;
positions[i * 3 + 2] = (Math.random() - 0.5) * 160;
this.snowVelocities[i] = 0.6 + Math.random() * 1.4;
}
geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
this.snowParticles = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.085, transparent: true, opacity: 0.6 }));
this.scene.add(this.snowParticles);
}
setWeatherById(weatherId) {
const idx = WEATHER_TYPES.findIndex(w => w.id === weatherId);
if (idx >= 0) {
this.weatherIndex = idx;
const w = WEATHER_TYPES[idx];
this.weather = { ...w, temperature: w.tempBase, pressure: w.pressureBase, windSpeed: w.windBase, windDir: this.weather.windDir };
this._applyIceStructureByWeather(w.iceState);
}
}
    _applyIceStructureByWeather(iceState) {
if (!this.iceMaterial) return;
if (iceState === 'clear_black' || iceState === 'glass_ice') {
this.iceMaterial.color.setHex(0x88b4cc);
this.iceMaterial.roughness = 0.14;
this.iceMaterial.metalness = 0.22;
} else if (iceState === 'wet_slush') {
this.iceMaterial.color.setHex(0x9cb3c4);
this.iceMaterial.roughness = 0.22;
this.iceMaterial.metalness = 0.15;
} else {
this.iceMaterial.color.setHex(0xeef5fc);
this.iceMaterial.roughness = 0.82;
this.iceMaterial.metalness = 0.03;
}
}
update(dt, playerPos) {
const prevHour = this.timeOfDay;
this.timeOfDay = (this.timeOfDay + dt * this.timeScale) % 24;
if (this.timeOfDay < prevHour) this.dayCount++;
this.weatherTimer += dt * this.timeScale;
if (this.weatherTimer >= 6.0) {
this.weatherTimer = 0;
const nextIdx = (this.weatherIndex + 1 + Math.floor(Math.random() * 2)) % WEATHER_TYPES.length;
this.setWeatherById(WEATHER_TYPES[nextIdx].id);
}
this._updateDynamicLighting();
for (const door of this.doors) {
const centerX = door.hingePos.x + Math.cos(door.angle) * (door.width * 0.5);
const centerZ = door.hingePos.z - Math.sin(door.angle) * (door.width * 0.5);
const dist = Math.hypot(playerPos.x - centerX, playerPos.z - centerZ);
if (dist < 1.15) {
const pushDir = playerPos.z > door.hingePos.z ? 1 : -1;
door.angularVel += (pushDir * (Math.PI * 0.48) - door.angle) * 18 * dt;
if (!door.wasOpen) {
door.wasOpen = true;
this.sound.playDoor(true);
}
} else {
door.angularVel += (0 - door.angle) * 7.5 * dt;
if (door.wasOpen && Math.abs(door.angle) < 0.08) {
door.wasOpen = false;
this.sound.playDoor(false);
}
}
door.angularVel *= Math.pow(0.08, dt);
door.angle += door.angularVel * dt;
door.pivot.rotation.y = door.angle;
}
if (this.snowParticles) {
const pos = this.snowParticles.geometry.attributes.position;
const isSnow = this.weather.id === 'snowfall' || this.weather.id === 'blizzard';
this.snowParticles.material.opacity = this.weather.id === 'blizzard' ? 0.9 : (isSnow ? 0.75 : 0.18);
for (let i = 0; i < pos.count; i++) {
let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
y -= this.snowVelocities[i] * (isSnow ? 2.1 : 0.45) * dt;
x += this.weather.windDir.x * this.weather.windSpeed * 0.65 * dt;
z += this.weather.windDir.y * this.weather.windSpeed * 0.65 * dt;
if (y < 0) y = 25;
if (x - playerPos.x > 80) x -= 160;
if (x - playerPos.x < -80) x += 160;
if (z - playerPos.z > 80) z -= 160;
if (z - playerPos.z < -80) z += 160;
pos.setXYZ(i, x, y, z);
}
pos.needsUpdate = true;
}
}
    _updateDynamicLighting() {
const h = this.timeOfDay;
const sunAngle = ((h - 6) / 24) * Math.PI * 2;
this.sunLight.position.set(Math.cos(sunAngle) * 200, Math.max(-35, Math.sin(sunAngle) * 160), -140);
const isNight = h < 6.5 || h > 19.0;
const isTwilight = (h >= 6.5 && h < 8.0) || (h >= 17.0 && h <= 19.0);
let skyColor, sunColor, sunInt, hemiInt;
if (isNight) {
skyColor = new THREE.Color(0x091322);
sunColor = new THREE.Color(0x4a6fa5);
sunInt = 0.22;
hemiInt = 0.26;
} else if (isTwilight) {
skyColor = new THREE.Color(0xc97b63);
sunColor = new THREE.Color(0xff9e5e);
sunInt = 0.82;
hemiInt = 0.52;
} else if (this.weather.id === 'cloudy_mild' || this.weather.id === 'snowfall' || this.weather.id === 'blizzard') {
skyColor = new THREE.Color(0x9fb0be);
sunColor = new THREE.Color(0xdce6f0);
sunInt = 0.55;
hemiInt = 0.85;
} else {
skyColor = new THREE.Color(0xc8e0f4);
sunColor = new THREE.Color(0xfff4dc);
sunInt = 1.45;
hemiInt = 0.78;
}
this.scene.background = skyColor;
this.scene.fog.color.copy(skyColor);
this.scene.fog.density = this.weather.fogDensity;
this.sunLight.color.copy(sunColor);
this.sunLight.intensity = sunInt;
this.hemiLight.intensity = hemiInt;
}
getPlayerShelterState(playerPos, placedTents) {
for (const item of this.interactables) {
if (item.bounds) {
const b = item.bounds;
if (playerPos.x >= b.minX && playerPos.x <= b.maxX && playerPos.z >= b.minZ && playerPos.z <= b.maxZ) {
return { isIndoors: true, isTent: false, hasStove: true };
}
}
}
for (const tent of placedTents) {
if (Math.hypot(playerPos.x - tent.x, playerPos.z - tent.z) <= tent.size * 0.65) {
return { isIndoors: false, isTent: true, hasStove: tent.hasStove };
}
}
return { isIndoors: false, isTent: false, hasStove: false };
}
}

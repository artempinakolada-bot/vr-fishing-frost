// main.js — Главное ядро игры: 3D-сцена, ПК и WebXR (Meta Quest 3S), бег руками, «Буран» и связка всех модулей
import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { SoundEngine } from './audio.js';
import { TextureGenerator } from './textures.js';
import { STARTER_LOADOUT, ITEMS_CATALOG } from './catalog.js';
import { WinterWorld } from './world.js';
import { ModelFactory } from './models.js';
import { FishingEngine } from './fishing.js';
import { GadgetDisplaySystem, FishermanPhone } from './gadgets.js';
import { SurvivalSystem } from './survival.js';
import { UIManager } from './ui.js';

class IceFishingSimulator {
    constructor() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 1800);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.xr.enabled = true;
        document.body.appendChild(this.renderer.domElement);
        document.body.appendChild(VRButton.createButton(this.renderer));

        // Инициализация всех подсистем
        this.sound = new SoundEngine();
        this.texGen = new TextureGenerator();
        this.world = new WinterWorld(this.scene, this.texGen, this.sound);
        this.models = new ModelFactory(this.texGen);
        this.fishing = new FishingEngine(this.scene, this.world, this.models, this.sound, ITEMS_CATALOG);
        this.phone = new FishermanPhone(this.world);
        this.ui = new UIManager(this);
        this.survival = new SurvivalSystem(this.scene, this.world, this.models, this.sound, (m) => this.ui.notify(m));

        // Стартовое состояние игрока (5 000 ₽, советский набор, баклажка 5л и «Практик 6М»)
        this.money = STARTER_LOADOUT.money;
        this.inventory = JSON.parse(JSON.stringify(STARTER_LOADOUT.inventory));
        this.equipment = {
            equippedRod: STARTER_LOADOUT.equippedRod,
            equippedReel: STARTER_LOADOUT.equippedReel,
            equippedLine: STARTER_LOADOUT.equippedLine,
            equippedLeader: null,
            equippedLure: STARTER_LOADOUT.equippedLure,
            equippedSuit: STARTER_LOADOUT.equippedSuit,
            equippedAuger: STARTER_LOADOUT.equippedAuger,
            equippedSonar: STARTER_LOADOUT.equippedSonar
        };

        // Позиция и физика тела игрока
        this.player = {
            position: new THREE.Vector3(0, 1.72, -4),
            yaw: 0,
            pitch: -0.15,
            velocity: new THREE.Vector3(),
            isSeatedOnBox: false,
            isDrivingBuran: false,
            buranMesh: null,
            buranSpeed: 0,
            buranSteer: 0
        };

        this.keys = {};
        this.lastMouseY = 0;
        this.handDeltaY = 0;
        this.stepDistance = 0;

        // Электронные приборы
        this.gadgets = new GadgetDisplaySystem(
            document.getElementById('gadget-canvas'),
            document.getElementById('gadget-title'),
            document.getElementById('gadget-sub')
        );
        this.gadgets.setDevice('sonar_6'); // Стартовый Практик 6М

        // Насадим стартового мотыля в подарок на первую рыбалку
        this.addInventoryItem('bait_bloodworm', 1);
        this.fishing.tackle.baitOnHook = 'Мотыль';
        this.fishing.tackle.baitFreshness = 1.0;

        this._setupFirstPersonHandsAndRod();
        this._setupVRControllers();
        this._bindTactileCallbacks();
        this._bindControls();

        this.clock = new THREE.Clock();
        this.renderer.setAnimationLoop(() => this._gameLoop());
    }

    // ==================== 1. РУКИ ОТ ПЕРВОГО ЛИЦА И ГНУЩИЙСЯ ХЛЫСТ УДОЧКИ ====================
    _setupFirstPersonHandsAndRod() {
        this.rigGroup = new THREE.Group();
        this.scene.add(this.rigGroup);
        this.rigGroup.add(this.camera);

        this.rightHand = this.models.createFirstPersonHand(true, 0x3e4a3d);
        this.rightHand.position.set(0.24, -0.26, -0.42);
        this.camera.add(this.rightHand);

        this.leftHand = this.models.createFirstPersonHand(false, 0x3e4a3d);
        this.leftHand.position.set(-0.26, -0.32, -0.45);
        this.camera.add(this.leftHand);

        // 3D-удильник в правой руке с сегментированным хлыстом, который гнется под нагрузкой!
        this.rodGroup = new THREE.Group();
        const handle = new THREE.Mesh(
            new THREE.CylinderGeometry(0.014, 0.018, 0.16, 10),
            new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.85 })
        );
        handle.rotation.x = Math.PI / 2;
        this.rodGroup.add(handle);

        this.rodSegments = [];
        let prevPivot = this.rodGroup;
        for (let s = 0; s < 5; s++) {
            const segPivot = new THREE.Group();
            segPivot.position.set(0, 0, s === 0 ? -0.08 : -0.11);
            const segMesh = new THREE.Mesh(
                new THREE.CylinderGeometry(0.0018 - s * 0.00025, 0.0032 - s * 0.0003, 0.11, 8),
                new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.35 })
            );
            segMesh.rotation.x = Math.PI / 2;
            segMesh.position.z = -0.055;
            segPivot.add(segMesh);
            prevPivot.add(segPivot);
            this.rodSegments.push(segPivot);
            prevPivot = segPivot;
        }
        this.rightHand.add(this.rodGroup);
    }

    // ==================== 2. WEBXR (META QUEST 3S) И БЕГ РУКАМИ (ARM SWINGER) ====================
    _setupVRControllers() {
        this.vrCtrl0 = this.renderer.xr.getController(0);
        this.vrCtrl1 = this.renderer.xr.getController(1);
        this.rigGroup.add(this.vrCtrl0, this.vrCtrl1);

        this.prevVrPos0 = new THREE.Vector3();
        this.prevVrPos1 = new THREE.Vector3();

        this.vrCtrl0.addEventListener('selectstart', () => {
            if (this.fishing.tackle.hookedFish) {
                this.fishing.strike(this.getEquippedItem('equippedLine'), this.getEquippedItem('equippedLeader'));
            } else {
                this.fishing.toggleFreeFall();
            }
        });

        this.vrCtrl1.addEventListener('selectstart', () => {
            this.fishing.strike(this.getEquippedItem('equippedLine'), this.getEquippedItem('equippedLeader'));
        });
    }

    _bindTactileCallbacks() {
        // Вибрация контроллеров Meta Quest 3S при треске виба, работе фрикциона и скольжении лески по пальцам
        const pulseHaptics = (intensity, durationMs = 35) => {
            const session = this.renderer.xr.getSession();
            if (!session) return;
            for (const src of session.inputSources) {
                if (src.gamepad && src.gamepad.hapticActuators && src.gamepad.hapticActuators[0]) {
                    src.gamepad.hapticActuators[0].pulse(Math.min(1, intensity), durationMs);
                }
            }
        };

        this.fishing.tactileCallbacks.onVibRattle = (power) => pulseHaptics(power * 0.45, 22);
        this.fishing.tactileCallbacks.onDragSlip = (tension) => pulseHaptics(tension * 0.85, 45);
        this.fishing.tactileCallbacks.onLineFingerSlip = (intensity) => pulseHaptics(intensity, 55);
        this.fishing.tactileCallbacks.onNotify = (msg) => this.ui.notify(msg);
        this.fishing.tactileCallbacks.onCatchLanded = (fish) => {
            this.ui.notify(`УЛОВ НА ЛЬДУ: ${fish.species} — ${fish.weightKg.toFixed(2)} кг! Не забудьте убрать в ящик или канну, чтобы не замерзла и не упрыгала в лунку!`);
        };
    }
      _bindControls() {
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            if (this.ui.isOpen) {
                if (e.code === 'Escape') this.ui.closeModal();
                return;
            }

            if (e.code === 'KeyI') this.ui.openTackleBox();
            if (e.code === 'KeyP') this.ui.openSmartphone();
            if (e.code === 'KeyH') this.ui.openGuideManual();
            if (e.code === 'KeyG') this.survival.toggleGloves();
            if (e.code === 'KeyT') this.survival.drinkFromThermos();
            if (e.code === 'KeyF') this.fishing.toggleFreeFall();
            if (e.code === 'KeyB') this._tryDrillHole();
            if (e.code === 'KeyC') this.fishing.clearHoleWithScoop(this.fishing.tackle.activeHole);
            if (e.code === 'KeyV') this._tryCraftWillowVitsa();
            if (e.code === 'KeyE') this._interactWithNearest();
            if (e.code === 'KeyZ') this.gadgets.cycleBeamFreq();
            if (e.code === 'KeyX') this.gadgets.cycleCameraLight();
            if (e.code === 'KeyU') this._tryUseUnhooker();
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        this.renderer.domElement.addEventListener('click', () => {
            if (!this.ui.isOpen && !this.renderer.xr.isPresenting) {
                this.renderer.domElement.requestPointerLock?.();
                this.sound.unlock();
            }
        });

        window.addEventListener('mousemove', (e) => {
            if (document.pointerLockElement !== this.renderer.domElement || this.ui.isOpen) return;

            if (this.keys['Space']) {
                // Зажат пробел: движение мыши вверх-вниз играет приманкой в лунке!
                this.handDeltaY += -e.movementY * 0.0022;
            } else {
                this.player.yaw -= e.movementX * 0.0022;
                this.player.pitch = Math.max(-1.35, Math.min(1.25, this.player.pitch - e.movementY * 0.0022));
            }
        });

        window.addEventListener('mousedown', (e) => {
            if (this.ui.isOpen) return;
            if (e.button === 0) {
                this.fishing.strike(this.getEquippedItem('equippedLine'), this.getEquippedItem('equippedLeader'));
            }
        });

        window.addEventListener('wheel', (e) => {
            if (this.ui.isOpen) return;
            if (this.keys['ShiftLeft']) {
                // Настройка фрикциона катушки
                const reel = this.getEquippedItem('equippedReel');
                const maxD = reel ? reel.dragMax : 2.0;
                this.fishing.tackle.dragSetting = Math.max(0.3, Math.min(maxD, this.fishing.tackle.dragSetting - Math.sign(e.deltaY) * 0.25));
                this.ui.notify(`Фрикцион настроен на ${this.fishing.tackle.dragSetting.toFixed(2)} кг`);
            } else {
                // Намотка / стравливание лески
                this.fishing.reelLine(Math.sign(e.deltaY) * 0.25, this.getEquippedItem('equippedReel'));
            }
        });
    }

    getEquippedItem(slotName) {
        const id = this.equipment[slotName];
        return id ? ITEMS_CATALOG.find(i => i.id === id) : null;
    }

    addInventoryItem(itemId, count = 1, customData = null) {
        const existing = this.inventory.find(i => i.itemId === itemId && !customData);
        if (existing) {
            existing.count += count;
        } else {
            this.inventory.push({ itemId, count, customData });
        }
    }

    removeInventoryItem(itemId, count = 1) {
        const idx = this.inventory.findIndex(i => i.itemId === itemId && i.count >= count);
        if (idx >= 0) {
            this.inventory[idx].count -= count;
            if (this.inventory[idx].count <= 0) this.inventory.splice(idx, 1);
            return true;
        }
        return false;
    }

    buyItem(item) {
        if (this.money < item.price) return false;
        this.money -= item.price;
        this.addInventoryItem(item.id, item.count || 1);
        this.ui.notify(`Куплено: ${item.name}`);
        return true;
    }

    useOrEquipItem(item, entry) {
        if (item.category === 'rod_heavy' || item.category === 'rod_morm') this.equipment.equippedRod = item.id;
        else if (item.category === 'reel') this.equipment.equippedReel = item.id;
        else if (item.category === 'line') this.equipment.equippedLine = item.id;
        else if (item.category === 'leader') this.equipment.equippedLeader = item.id;
        else if (item.category === 'lure_heavy' || item.category === 'mormyshka') this.equipment.equippedLure = item.id;
        else if (item.category === 'suit') {
            this.equipment.equippedSuit = item.id;
            const color = item.id === 'suit_arctic_45' ? 0xe65100 : 0x3e4a3d;
            this.rightHand.userData.sleeveMat.color.setHex(color);
            this.leftHand.userData.sleeveMat.color.setHex(color);
        } else if (item.category === 'auger') this.equipment.equippedAuger = item.id;
        else if (item.category === 'sonar') {
            this.equipment.equippedSonar = item.id;
            this.gadgets.setDevice(item.id === 'sonar_praktik_8_max' ? 'sonar_8max' : 'sonar_6');
        } else if (item.id === 'gadget_camera') {
            this.gadgets.setDevice('camera');
        } else if (item.id === 'gadget_panoptix') {
            this.gadgets.setDevice('panoptix');
        } else if (item.category === 'bait') {
            this.fishing.tackle.baitOnHook = item.name;
            this.fishing.tackle.baitFreshness = 1.0;
            this.removeInventoryItem(item.id, 1);
        } else if (item.category === 'groundbait') {
            if (this.fishing.tackle.activeHole) {
                this.fishing.feedHole(this.fishing.tackle.activeHole, item, true);
                this.removeInventoryItem(item.id, 1);
            }
        } else if (item.category === 'tipup') {
            if (this.fishing.tackle.activeHole && this.fishing.placeTipUp(this.fishing.tackle.activeHole, item)) {
                this.removeInventoryItem(item.id, 1);
            }
        } else if (item.category === 'tent') {
            const hasStove = this.inventory.some(i => i.itemId === 'stove_wood_poshehonka');
            const hasBed = this.inventory.some(i => i.itemId === 'camp_bed_winter');
            this.survival.placeTentAt(this.player.position.x + 1.5, this.player.position.z + 1.5, item, hasStove, hasBed);
        } else if (item.category === 'fuel') {
            if (this.survival.addFirewoodToNearestTent(this.player.position, item.burnMinutes || 160)) {
                this.removeInventoryItem(item.id, 1);
            }
        } else if (item.category === 'consumable' && item.restoreSharpness) {
            this.fishing.augerSharpness = 1.0;
            this.removeInventoryItem(item.id, 1);
            this.ui.notify('Ножи ледобура заменены на новые!');
        } else if (item.category === 'food_ready') {
            this.survival.state.hunger = Math.min(100, this.survival.state.hunger + (item.hungerRestore || 30));
            this.survival.state.warmth = Math.min(100, this.survival.state.warmth + (item.warmthRestore || 10));
            this.removeInventoryItem(item.id, 1);
            this.ui.notify(`Вы съели: ${item.name}`);
        }
        this.ui.notify(`Выбрано: ${item.name}`);
    }

    // ==================== 3. ВЗАИМОДЕЙСТВИЕ С МИРОМ, ПЕРЕЕЗД И «БУРАН» ====================
    _tryDrillHole() {
        const auger = this.getEquippedItem('equippedAuger');
        if (!auger) return;
        const hasDrill = this.inventory.some(i => i.itemId === 'drill_brushless');
        const holeX = this.player.position.x - Math.sin(this.player.yaw) * 0.75;
        const holeZ = this.player.position.z - Math.cos(this.player.yaw) * 0.75;
        this.fishing.drillHoleAt(holeX, holeZ, auger, hasDrill, this.survival.state);
    }

    _tryCraftWillowVitsa() {
        this.survival.craftWillowVitsa(
            this.player.position,
            this.inventory,
            (id, c) => this.addInventoryItem(id, c),
            (id, c) => this.removeInventoryItem(id, c)
        );
    }

    _tryUseUnhooker() {
        if (!this.fishing.tackle.isSnagged) return;
        const hasUnhooker = this.inventory.some(i => i.itemId === 'unhooker_lead');
        if (hasUnhooker) {
            this.fishing.tackle.isSnagged = false;
            this.fishing.tackle.rodBend = 0.1;
            this.ui.notify('Глубинный отцеп сработал! Приманка освобождена из коряги.');
        } else {
            this.ui.notify('У вас нет отцепа! Можно только оборвать леску или сдать назад.');
        }
    }

    _interactWithNearest() {
        // 1. Проверка подбора пойманной рыбы со льда в ящик/канну
        for (let i = this.fishing.landedFish.length - 1; i >= 0; i--) {
            const lf = this.fishing.landedFish[i];
            if (Math.hypot(this.player.position.x - lf.x, this.player.position.z - lf.z) < 1.8) {
                this.scene.remove(lf.mesh);
                this.fishing.landedFish.splice(i, 1);
                this.addInventoryItem('caught_fish', 1, {
                    name: `Пойманная рыба: ${lf.species} (${lf.weightKg.toFixed(2)} кг)`,
                    species: lf.species,
                    weightKg: lf.weightKg,
                    category: 'fish_catch'
                });
                this.ui.notify(`Вы убрали рыбу (${lf.species}, ${lf.weightKg.toFixed(2)} кг) в ящик/канну.`);
                return;
            }
        }

        // 2. Проверка открытия Книги рецептов у печи-пошехонки в палатке
        const nearStoveTent = this.survival.placedTents.find(
            t => t.hasStove && t.fuelMinutes > 0 && Math.hypot(this.player.position.x - t.x, this.player.position.z - t.z) < 2.2
        );
        if (nearStoveTent && this.inventory.some(i => i.itemId === 'cookware_pot')) {
            this.ui.openCookingBook();
            return;
        }

        // 3. Взаимодействие с магазинами, почтой, кофейней, домом и прокатом «Бурана»
        for (const inter of this.world.interactables) {
            if (this.player.position.distanceTo(inter.position) <= inter.radius) {
                if (inter.type.startsWith('shop_')) {
                    this.ui.openShop(inter.type);
                } else if (inter.type === 'bulletin_board') {
                    this.ui.openBulletinAndTravel();
                } else if (inter.type === 'player_cabin') {
                    this._handleCabinWorkbench();
                } else if (inter.type === 'home_smoker') {
                    this._handleHomeSmoker();
                } else if (inter.type === 'taxidermy') {
                    this._handleTaxidermyOrder();
                } else if (inter.type === 'snowmobile_rent') {
                    this._toggleBuranRent();
                }
                return;
            }
        }
    }

    _handleCabinWorkbench() {
        const headEntry = this.inventory.find(i => i.itemId === 'fish_head_raw');
        if (headEntry && headEntry.customData) {
            if (this.survival.craftHeadPlaque(headEntry.customData, this.inventory, (id, c) => this.removeInventoryItem(id, c))) {
                this.inventory = this.inventory.filter(i => i !== headEntry);
            }
        } else {
            this.ui.notify(`Трофеев на стенах дома: ${this.survival.wallTrophies.length}. Разделайте крупную рыбу ножом, чтобы получить голову для медальона.`);
        }
    }

    _handleHomeSmoker() {
        const catches = this.inventory.filter(i => i.itemId === 'caught_fish' && i.customData).map(i => i.customData);
        const earned = this.survival.smokeCatchBatch(catches);
        if (earned > 0) {
            this.money += earned;
            this.inventory = this.inventory.filter(i => i.itemId !== 'caught_fish');
        }
    }

    _handleTaxidermyOrder() {
        const trophyEntry = this.inventory.find(i => i.itemId === 'caught_fish' && i.customData && i.customData.weightKg >= 1.2);
        if (!trophyEntry) {
            this.ui.notify('Принесите целую крупную рыбу (от 1.2 кг) для изготовления чучела.');
            return;
        }
        if (this.survival.orderFullTaxidermy(trophyEntry.customData, this.money, (cost) => { this.money -= cost; })) {
            this.inventory = this.inventory.filter(i => i !== trophyEntry);
        }
    }

    _toggleBuranRent() {
        if (this.player.isDrivingBuran) {
            this.player.isDrivingBuran = false;
            this.ui.notify('Вы слезли со снегохода «Буран».');
            return;
        }
        if (!this.player.buranMesh) {
            if (this.money < 600) {
                this.ui.notify('Аренда снегохода «Буран» стоит 600 ₽.');
                return;
            }
            this.money -= 600;
            this.player.buranMesh = this.models.createBuranSnowmobile();
            this.player.buranMesh.position.set(this.player.position.x + 2, 0.05, this.player.position.z + 2);
            this.scene.add(this.player.buranMesh);
        }
        this.player.isDrivingBuran = true;
        this.ui.notify('Вы завели снегоход «Буран»! Управление: W/S — газ/тормоз, A/D — руль, E — слезть.');
    }

    travelToLocation(locId) {
        this.world.loadLocation(locId);
        this.fishing.holes = [];
        this.fishing.tipUps = [];
        this.fishing.tackle.activeHole = null;
        this.fishing.tackle.lineOut = 0;
        this.fishing.tackle.lureDepth = 0;
        this.survival.placedTents = [];
        this.player.isDrivingBuran = false;
        this.player.buranMesh = null;

        // Точка появления на каждом водоеме
        if (locId === 'toshnya') {
            this.player.position.set(25, 1.72, 35); // Прямо на льду заводи Тошни перед островом!
        } else {
            this.player.position.set(0, 1.72, -4);
        }
        this.ui.notify(`Вы прибыли на локацию: ${locId}`);
    }

    // ==================== 4. ГЛАВНЫЙ ИГРОВОЙ ЦИКЛ (ФИЗИКА ДВИЖЕНИЯ, VR, ИЗГИБ ХЛЫСТА) ====================
    _gameLoop() {
        const dt = Math.min(0.05, this.clock.getDelta());

        // Обновление мира, дверей, погоды и освещения
        this.world.update(dt, this.player.position);

        // Вычисление бега руками в VR (Arm Swinger)
        let vrArmSwingSpeed = 0;
        if (this.renderer.xr.isPresenting) {
            const d0 = this.vrCtrl0.position.distanceTo(this.prevVrPos0);
            const d1 = this.vrCtrl1.position.distanceTo(this.prevVrPos1);
            this.prevVrPos0.copy(this.vrCtrl0.position);
            this.prevVrPos1.copy(this.vrCtrl1.position);
            vrArmSwingSpeed = ((d0 + d1) / dt) * 1.4;
            this.handDeltaY = (this.vrCtrl0.position.y - this.prevVrPos0.y);
        }

        // Движение игрока или вождение снегохода «Буран»
        let isRunning = false;
        if (!this.ui.isOpen) {
            if (this.player.isDrivingBuran && this.player.buranMesh) {
                const throttle = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0);
                const steer = (this.keys['KeyA'] ? 1 : 0) - (this.keys['KeyD'] ? 1 : 0);
                this.player.buranSpeed += throttle * 9.5 * dt;
                this.player.buranSpeed *= Math.pow(0.25, dt);
                this.player.yaw += steer * 1.15 * dt * Math.min(1, Math.abs(this.player.buranSpeed) * 0.25);

                this.player.position.x -= Math.sin(this.player.yaw) * this.player.buranSpeed * dt;
                this.player.position.z -= Math.cos(this.player.yaw) * this.player.buranSpeed * dt;

                const groundY = this.world.getTerrainHeight(this.player.position.x, this.player.position.z);
                this.player.buranMesh.position.set(this.player.position.x, groundY + 0.04, this.player.position.z);
                this.player.buranMesh.rotation.y = this.player.yaw + Math.PI;
                if (this.player.buranMesh.userData.frontSki) {
                    this.player.buranMesh.userData.frontSki.rotation.y = steer * 0.35;
                }
            } else {
                const fwd = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0);
                const side = (this.keys['KeyD'] ? 1 : 0) - (this.keys['KeyA'] ? 1 : 0);
                isRunning = (this.keys['ShiftLeft'] && fwd > 0) || vrArmSwingSpeed > 1.8;

                // Замедление в глубоком снегу / слуде при оттепели
                const isDeepSnow = this.world.weather.iceState === 'deep_drifts' || this.world.weather.iceState === 'wet_slush';
                const snowPenalty = isDeepSnow ? 0.68 : 1.0;
                const speed = (isRunning && this.survival.state.stamina > 5 ? 5.2 : 2.6) * snowPenalty;

                const moveX = (-Math.sin(this.player.yaw) * fwd + Math.cos(this.player.yaw) * side);
                const moveZ = (-Math.cos(this.player.yaw) * fwd - Math.sin(this.player.yaw) * side);
                const moveLen = Math.hypot(moveX, moveZ);

                if (moveLen > 0.01) {
                    const nextX = this.player.position.x + (moveX / moveLen) * speed * dt;
                    const nextZ = this.player.position.z + (moveZ / moveLen) * speed * dt;

}
}
}
}
const terrainY = this.world.getTerrainHeight(this.player.position.x, this.player.position.z);
this.player.position.y = terrainY + 1.72;
this.rigGroup.position.copy(this.player.position);
if (!this.renderer.xr.isPresenting) {
this.camera.rotation.order = 'YXZ';
this.camera.rotation.y = this.player.yaw;
this.camera.rotation.x = this.player.pitch;
}
// Обновление рыбалки, изгиба хлыста и приборов
const rod = this.getEquippedItem('equippedRod');
const lure = this.getEquippedItem('equippedLure');
const line = this.getEquippedItem('equippedLine');
const reel = this.getEquippedItem('equippedReel');
const leader = this.getEquippedItem('equippedLeader');
const suit = this.getEquippedItem('equippedSuit');
this.fishing.updateTacklePhysics(dt, this.handDeltaY, this.player.position, rod, lure, line, null);
this.fishing.updateFishBehavior(dt, Math.abs(this.handDeltaY) / dt, lure, line, rod);
if (this.fishing.tackle.hookedFish) {
this.fishing.updateFight(dt, Boolean(this.keys['Mouse0'] || this.keys['KeyR']), line, reel, this.inventory.some(i => i.itemId === 'gaff_telescopic'));
}
this.fishing.updateWorldFishing(dt, this.world.weather.temperature, this.survival.placedTents);
// Анимация физического изгиба сегментов хлыста удочки
const bend = this.fishing.tackle.rodBend;
for (let s = 0; s < this.rodSegments.length; s++) {
this.rodSegments[s].rotation.x = -bend * (0.14 + s * 0.06);
}
this.rightHand.position.y = -0.26 + this.handDeltaY * 1.5;
this.handDeltaY *= Math.pow(0.01, dt);
this.survival.update(dt, this.player.position, suit, isRunning, this.world.weather.windSpeed > 6);
this.gadgets.render(dt, this.fishing.tackle.activeHole, this.fishing.tackle, this.fishing.submergedFishes, this.world);
this.ui.updateHUD();
this.renderer.render(this.scene, this.camera);
}
}
window.addEventListener('DOMContentLoaded', () => {
window.game = new IceFishingSimulator();
});

// fishing.js — Физика снастей, отклонение крючков, лунки, жерлицы, тактильная отдача и ИИ рыб
import * as THREE from 'three';

export class FishingEngine {
    constructor(scene, world, models, sound, catalogItems) {
        this.scene = scene;
        this.world = world;
        this.models = models;
        this.sound = sound;
        this.catalog = catalogItems;

        this.holes = [];           // Все просверленные лунки на водоеме
        this.tipUps = [];          // Все установленные жерлицы (до 10 шт)
        this.landedFish = [];      // Рыбы, лежащие на льду (прыгают, ползут как змеи и коченеют)
        this.submergedFishes = []; // Виртуальная популяция рыб под активной лункой

        // Состояние активной снасти в руках
        this.tackle = {
            activeHole: null,
            lineOut: 0,           // Сколько метров лески спущено (м)
            isFreeFalling: false, // Однократное нажатие сброса -> сползает до дна с автостопом
            lureDepth: 0,         // Текущая глубина приманки (м)
            lurePos: new THREE.Vector3(),
            lureVelY: 0,
            rodBend: 0,           // Изгиб хлыста / кивка (0..1)
            hookSwingAngle: 0,    // Физическое отклонение шарнирных тройников
            hookSwingVel: 0,
            vibResonance: 0,      // Интенсивность «треска» виба в руку (0..1)
            dragSetting: 2.5,     // Настройка фрикциона (кг)
            lineTension: 0,       // Текущее натяжение лески (0..1, >1 = обрыв)
            isSnagged: false,     // Глухой зацеп за корягу
            hookedFish: null,     // Подсеченная рыба в процессе вываживания
            baitOnHook: null,     // Насаженная наживка (мотыль, тюлька, кусочек рыбы)
            baitFreshness: 0      // 0..1 (рыба может обсосать мотыля)
        };

        this.augerSharpness = 0.55; // Стартовые подсевшие ножи дедовского бура
        this.tactileCallbacks = {
            onVibRattle: null,
            onDragSlip: null,
            onLineFingerSlip: null,
            onCatchLanded: null,
            onNotify: null
        };
    }

    // ==================== 1. БУРЕНИЕ, ЗАМЕРЗАНИЕ И ПРИКОРМКА ЛУНОК ====================
    drillHoleAt(x, z, augerItem, hasBrushlessDrill = false, playerState) {
        const depth = this.world.getDepthAt(x, z);
        if (depth <= 0.2) {
            this._notify('Здесь берег или слишком мелко для бурения.');
            return null;
        }

        for (const h of this.holes) {
            if (Math.hypot(h.x - x, h.z - z) < 0.45) {
                this._notify('Слишком близко к соседней лунке.');
                return h;
            }
        }

        const staminaCost = hasBrushlessDrill ? 3 : (16 / (augerItem.drillSpeed * (0.4 + this.augerSharpness * 0.6)));
        if (playerState.stamina < staminaCost) {
            this._notify('Не хватает сил пробурить лунку! Отдохните или перекусите.');
            return null;
        }

        playerState.stamina = Math.max(0, playerState.stamina - staminaCost);
        this.sound.playAugerTurn(hasBrushlessDrill ? 1.0 : this.augerSharpness);

        const wear = depth < 1.5 ? 0.035 : 0.014;
        this.augerSharpness = Math.max(0.15, this.augerSharpness - wear);

        const radius = augerItem.holeRadius || 0.065;
        const holeMesh = this.models.createIceHoleModel(radius);
        holeMesh.position.set(x, 0, z);
        this.scene.add(holeMesh);

        const holeObj = {
            id: `hole_${Date.now()}_${Math.random()}`,
            x,
            z,
            depth,
            radius,
            maxFishWeight: augerItem.maxFishWeight || 3.8,
            bottomType: this.world.getBottomTypeAt(x, z),
            currentSpeed: this.world.getCurrentSpeedAt(x, z),
            freezeLevel: 0,
            groundbaitPower: 0,
            groundbaitSpecies: [],
            mesh: holeMesh,
            hasTipUp: false
        };

        this.holes.push(holeObj);
        this.tackle.activeHole = holeObj;
        this._populateFishesUnderHole(holeObj);
        this._notify(`Лунка Ø${Math.round(radius * 2000)} мм готова. Глубина: ${depth.toFixed(1)} м.`);
        return holeObj;
    }

    clearHoleWithScoop(hole) {
        if (!hole) return;
        hole.freezeLevel = 0;
        if (hole.mesh && hole.mesh.userData.freezeCrust) {
            hole.mesh.userData.freezeCrust.material.opacity = 0;
        }
        this.sound.playFootstep('snow', -5);
        this._notify('Лунка очищена от ледяной корки и шуги.');
    }

    feedHole(hole, groundbaitItem, isMixedWithWater = false) {
        if (!hole) return;
        const mult = isMixedWithWater ? 2.2 : 1.0;
        hole.groundbaitPower = Math.min(4.0, hole.groundbaitPower + groundbaitItem.power * mult);
        hole.groundbaitSpecies = groundbaitItem.targetSpecies || ['roach', 'bream'];
        this._populateFishesUnderHole(hole);
        this._notify(isMixedWithWater
            ? `Закормлено увлажненной смесью «${groundbaitItem.name}» кормушкой у дна!`
            : `Высыпана сухая прикормка в лунку.`);
    }
      // ==================== 2. УПРАВЛЕНИЕ СНАСТЬЮ, СБРОС И ФИЗИКА ПРИМАНКИ ====================
    toggleFreeFall() {
        if (!this.tackle.activeHole) {
            this._notify('Подойдите к пробуренной лунке.');
            return;
        }
        if (this.tackle.hookedFish) return;

        if (!this.tackle.isFreeFalling) {
            if (this.tackle.lureDepth >= this.tackle.activeHole.depth) {
                this._notify('Приманка уже лежит на дне. Подмотайте колесиком.');
                return;
            }
            this.tackle.isFreeFalling = true;
            this._notify('Шпуля расцеплена: приманка спускается ко дну...');
        } else {
            this.tackle.isFreeFalling = false;
            this._notify(`Сброс остановлен на горизонте ${this.tackle.lureDepth.toFixed(2)} м.`);
        }
    }

    reelLine(deltaMeters, reelItem) {
        if (this.tackle.isSnagged) {
            this.tackle.lineTension = Math.min(1.15, this.tackle.lineTension + Math.abs(deltaMeters) * 0.6);
            return;
        }

        const ratio = reelItem ? (reelItem.gearRatio || 1.0) : 1.0;
        const actualDelta = deltaMeters * ratio;

        if (this.tackle.hookedFish) {
            if (actualDelta < 0) {
                const pull = Math.abs(actualDelta);
                this.tackle.lineOut = Math.max(0, this.tackle.lineOut - pull * 0.7);
                this.tackle.lineTension += pull * 0.35;
            }
            return;
        }

        this.tackle.isFreeFalling = false;
        this.tackle.lineOut = Math.max(0, Math.min(40, this.tackle.lineOut + actualDelta));
        if (this.tackle.activeHole) {
            this.tackle.lureDepth = Math.min(this.tackle.activeHole.depth, this.tackle.lineOut);
        } else {
            this.tackle.lureDepth = 0;
        }
    }

    updateTacklePhysics(dt, handDeltaY, playerPos, rodItem, lureItem, lineItem, lureMesh) {
        const hole = this.tackle.activeHole;

        // Проверка отхода игрока от лунки с опущенной снастью
        if (hole && this.tackle.lineOut > 0.1 && !this.tackle.hookedFish) {
            const distFromHole = Math.hypot(playerPos.x - hole.x, playerPos.z - hole.z);
            if (distFromHole > this.tackle.lineOut + 0.4) {
                this.tackle.lureDepth = 0;
                this.tackle.isFreeFalling = false;
                this.tackle.activeHole = null;
                this.tackle.rodBend = 0.25;
                this.sound.playFootstep('snow', -10);
                this._notify('Вы отошли от лунки: приманка вылетела из воды и волочится за вами по снегу!');
                return;
            }
        }

        if (!hole || !lureItem) {
            this.tackle.rodBend *= Math.pow(0.05, dt);
            return;
        }

        // Свободный спуск до дна после одного нажатия курка
        if (this.tackle.isFreeFalling) {
            const weightG = lureItem.weight || 0.4;
            const lineDrag = (lineItem ? lineItem.diameter : 0.12) * 1.4;
            const sinkSpeed = Math.min(1.4, Math.max(0.18, (0.22 + Math.sqrt(weightG) * 0.18) - lineDrag));

            this.tackle.lureDepth += sinkSpeed * dt;
            this.tackle.lineOut = this.tackle.lureDepth;

            if (this.tackle.lureDepth >= hole.depth) {
                this.tackle.lureDepth = hole.depth;
                this.tackle.lineOut = hole.depth;
                this.tackle.isFreeFalling = false;
                this.tackle.rodBend = 0.02;
                this._notify(`Приманка достигла дна (${hole.depth.toFixed(2)} м). Шпуля зафиксирована.`);
            }
        }

        // Игра приманкой от движения руки вверх-вниз (handDeltaY)
        const handVelY = handDeltaY / Math.max(0.008, dt);
        if (this.tackle.lureDepth > 0.05 && !this.tackle.hookedFish) {
            this.tackle.lureDepth = Math.max(0.05, Math.min(hole.depth, this.tackle.lureDepth - handDeltaY * 0.85));

            const lureWeight = lureItem.weight || 0.4;
            const rodStiff = rodItem ? (rodItem.stiffness || 0.5) : 0.5;
            const staticLoad = Math.min(0.45, (lureWeight / 35) * (1.2 - rodStiff * 0.5));
            const dynamicLoad = Math.max(0, handVelY * 0.18) * (lureItem.category === 'lure_heavy' ? 1.0 : 0.35);
            const targetBend = this.tackle.lureDepth >= hole.depth - 0.01 ? 0.02 : Math.min(0.95, staticLoad + dynamicLoad);
            this.tackle.rodBend += (targetBend - this.tackle.rodBend) * 14 * dt;

            if (lureItem.subType === 'vib' && handVelY > 0.28 && handVelY < 1.6) {
                const sens = rodItem ? (rodItem.sensitivity || 0.7) : 0.7;
                this.tackle.vibResonance = Math.min(1.0, (handVelY * 0.75) * sens);
                if (Math.random() < (lureItem.rattleFreq || 20) * dt * 0.5) {
                    this.sound.playVibRattle(this.tackle.vibResonance);
                    if (this.tactileCallbacks.onVibRattle) this.tactileCallbacks.onVibRattle(this.tackle.vibResonance);
                }
            } else {
                this.tackle.vibResonance *= Math.pow(0.02, dt);
            }

            // Физическое отклонение шарнирных тройников в воде
            const targetHookAngle = Math.max(-0.85, Math.min(0.85, -handVelY * 0.55));
            this.tackle.hookSwingVel += (targetHookAngle - this.tackle.hookSwingAngle) * 28 * dt;
            this.tackle.hookSwingVel *= Math.pow(0.06, dt);
            this.tackle.hookSwingAngle += this.tackle.hookSwingVel * dt;

            if (lureMesh && lureMesh.userData.hookPivots) {
                for (const hp of lureMesh.userData.hookPivots) {
                    hp.rotation.x = this.tackle.hookSwingAngle;
                }
            }

            if (hole.bottomType === 'snags' && this.tackle.lureDepth >= hole.depth - 0.12 && Math.abs(handVelY) > 0.4) {
                if (Math.random() < 0.008 * dt) {
                    this.tackle.isSnagged = true;
                    this.tackle.rodBend = 0.85;
                    this._notify('ГЛУХОЙ ЗАЦЕП ЗА КОРЯГУ! Не рвите леску — используйте отцеп или ослабьте натяжение.');
                }
            }
        }
    }
    // ==================== 3. ИИ РЫБ, ЧЕСТНЫЙ КЛЕВ (ПОГОДА / ВРЕМЯ / ГЛУХОЗИМЬЕ) ====================
    _populateFishesUnderHole(hole) {
        this.submergedFishes = [];
        const locData = this.world.getLocationData();
        const allowedSpecies = locData.species || ['perch', 'roach'];
        const hour = this.world.timeOfDay;
        const isNight = hour < 6.5 || hour > 19.0;
        const weatherId = this.world.weather.id;

        // Определяем базовую активность (от пулеметного клева до глухозимья)
        let activityFactor = 1.0;
        if (weatherId === 'windy_drift') activityFactor = 0.55;
        if (weatherId === 'blizzard' && !isNight) activityFactor = 0.35;
        if (hole.groundbaitPower > 0) activityFactor += hole.groundbaitPower * 0.35;

        const fishCount = Math.max(2, Math.floor((3 + Math.random() * 6) * activityFactor));

        for (let i = 0; i < fishCount; i++) {
            const species = this._pickSpeciesForCondition(allowedSpecies, hole, isNight, weatherId);
            if (!species) continue;

            const weightKg = this._generateRealisticWeight(species, hole.depth);
            const preferredDepth = this._getPreferredDepthForSpecies(species, hole.depth);

            this.submergedFishes.push({
                id: `fish_${Date.now()}_${i}`,
                species,
                weightKg,
                depth: preferredDepth,
                distFromLure: 1.5 + Math.random() * 4.5, // Расстояние до приманки (м)
                interest: 0.2 + Math.random() * 0.4,
                tactic: this._assignFightTactic(species, weightKg),
                isBiting: false,
                biteTimer: 0
            });
        }
    }

    _pickSpeciesForCondition(allowed, hole, isNight, weatherId) {
        const candidates = [];
        for (const sp of allowed) {
            if (sp === 'burbot') {
                // Налим берет ТОЛЬКО ночью/в сумерки, на дне и любит плохую погоду
                if (isNight && hole.depth >= 2.5) {
                    candidates.push(sp, sp);
                    if (weatherId === 'blizzard' || weatherId === 'snowfall') candidates.push(sp, sp);
                }
            } else if (sp === 'zander' || sp === 'bersh') {
                if (hole.depth >= 4.0) candidates.push(sp, sp);
            } else if (sp === 'bream' || sp === 'silver_bream') {
                if (hole.depth >= 3.5) candidates.push(sp, sp);
            } else if (sp === 'pike') {
                if (!isNight && (hole.bottomType === 'weeds_silt' || hole.bottomType === 'snags' || hole.depth >= 3.0)) {
                    candidates.push(sp);
                }
            } else if (sp === 'rainbow_trout' || sp === 'amber_trout' || sp === 'whitefish' || sp === 'peled') {
                candidates.push(sp, sp);
            } else {
                // Окунь, плотва, ерш, голавль
                if (!isNight || sp === 'ruffe') candidates.push(sp, sp);
            }
        }
        if (candidates.length === 0) return null;
        return candidates[Math.floor(Math.random() * candidates.length)];
    }

    _generateRealisticWeight(species, depth) {
        const r = Math.pow(Math.random(), 2.2); // Чаще попадается стандарт, реже — крупный трофей
        const depthBonus = Math.min(1.4, 0.8 + depth * 0.06);
        const ranges = {
            perch: [0.035, 1.65],
            roach: [0.045, 0.85],
            bream: [0.18, 4.2],
            silver_bream: [0.09, 0.95],
            ruffe: [0.015, 0.16],
            pike: [0.45, 11.5],
            zander: [0.40, 7.8],
            bersh: [0.22, 1.3],
            burbot: [0.45, 6.8],
            chub: [0.18, 2.1],
            rainbow_trout: [0.85, 3.4],
            amber_trout: [0.85, 3.1],
            whitefish: [0.25, 1.9],
            peled: [0.22, 1.5]
        };
        const [minW, maxW] = ranges[species] || [0.05, 1.0];
        return Number((minW + (maxW - minW) * r * depthBonus).toFixed(3));
    }

    _getPreferredDepthForSpecies(species, maxDepth) {
        if (species === 'burbot' || species === 'bream' || species === 'ruffe') return maxDepth - 0.05;
        if (species === 'whitefish' || species === 'peled' || species === 'rainbow_trout') {
            return Math.max(0.8, maxDepth * (0.45 + Math.random() * 0.35)); // Ходят вполводы
        }
        return Math.max(0.6, maxDepth - 0.15 - Math.random() * 0.8);
    }

    _assignFightTactic(species, weightKg) {
        if (species === 'rainbow_trout' || species === 'amber_trout' || (species === 'pike' && weightKg > 2.5)) {
            return 'fast_run'; // Бешеный размот с визгом фрикциона
        }
        if (species === 'burbot' || (species === 'bream' && weightKg > 1.8)) {
            return 'dead_weight'; // Встать колом на дне / упереться в бровку
        }
        if (species === 'zander' || (species === 'perch' && weightKg > 0.45)) {
            return 'head_shake'; // Злые резкие толчки головой
        }
        return 'lift_burst'; // Спокойный подъем и рывок под самой лункой
    }

    // Обновление подхода рыб к приманке и генерация поклевки
    updateFishBehavior(dt, handActivity, lureItem, lineItem, rodItem) {
        const hole = this.tackle.activeHole;
        if (!hole || this.tackle.lureDepth < 0.3 || this.tackle.hookedFish || !lureItem) return;

        const lureQuality = lureItem.catchMult || 1.0;
        const lineVisibility = lineItem ? (lineItem.visibility || 0.2) : 0.2;
        const baitBonus = this.tackle.baitOnHook ? 1.35 : (lureItem.isBezmotylka || lureItem.category === 'lure_heavy' ? 1.15 : 0.45);

        for (const fish of this.submergedFishes) {
            const verticalDiff = Math.abs(fish.depth - this.tackle.lureDepth);
            if (verticalDiff > 1.8) continue;

            // Реакция на игру рукой: налим любит стук по дну, окунь/судак — игру вибом/балансиром, лещ — плавный подъем
            let playMatch = 0.6;
            if (fish.species === 'burbot' && lureItem.isBurbotLure && this.tackle.lureDepth >= hole.depth - 0.15) {
                playMatch = 1.6;
            } else if ((fish.species === 'zander' || fish.species === 'pike') && lureItem.category === 'lure_heavy') {
                playMatch = handActivity > 0.1 ? 1.45 : 0.9;
            } else if (lureItem.category === 'mormyshka') {
                playMatch = 1.25;
            }

            // Осторожный лещ и плотва пугаются толстой лески 0.20 мм!
            const linePenalty = (fish.species === 'bream' || fish.species === 'roach' || fish.species === 'whitefish')
                ? Math.max(0.15, 1.25 - lineVisibility * 2.1)
                : 1.0;

            const attractSpeed = 0.35 * lureQuality * baitBonus * playMatch * linePenalty;

            if (fish.distFromLure > 0.15) {
                fish.distFromLure = Math.max(0.1, fish.distFromLure - attractSpeed * dt);
            } else if (!fish.isBiting) {
                // Рыба подошла вплотную к приманке — шанс поклевки
                const biteChance = 0.22 * lureQuality * baitBonus * linePenalty * dt;
                if (Math.random() < biteChance) {
                    fish.isBiting = true;
                    fish.biteTimer = 1.4 + Math.random() * 1.2; // Окно на подсечку (сек)

                    // Характер поклевки на хлысте / кивке
                    if (fish.species === 'bream' || fish.species === 'roach') {
                        this.tackle.rodBend = -0.35; // Классический «подъем» кивка вверх!
                    } else if (fish.species === 'burbot') {
                        this.tackle.rodBend = 0.45;  // Тяжелый глухой «прижим»
                    } else {
                        this.tackle.rodBend = 0.78;  // Резкий удар вниз («отдай удочку»)
                    }
                    this.sound.playVibRattle(0.9);
                }
            } else {
                fish.biteTimer -= dt;
                if (fish.biteTimer <= 0) {
                    fish.isBiting = false;
                    fish.distFromLure = 0.8 + Math.random() * 1.5;
                    this.tackle.rodBend = 0.15;
                    if (this.tackle.baitOnHook) {
                        this.tackle.baitFreshness -= 0.45;
                        if (this.tackle.baitFreshness <= 0) {
                            this.tackle.baitOnHook = null;
                            this._notify('Рыба обсосала наживку с крючка!');
                        }
                    }
                }
            }
        }
    }


    // ==================== 4. ПОДСЕЧКА, ВЫВАЖИВАНИЕ И 5 ЖЕРЛИЦ ====================
    // Подсечка (ЛКМ или резкий рывок рукой вверх)
    strike(lineItem, leaderItem) {
        if (this.tackle.isSnagged) {
            this._notify('Снасть в глухом зацепе! Используйте отцеп.');
            return false;
        }

        const bitingFish = this.submergedFishes.find(f => f.isBiting);
        if (!bitingFish) return false;

        // Проверка на срез щукой без стального/титанового поводка!
        if (bitingFish.species === 'pike' && (!leaderItem || !leaderItem.biteProof)) {
            if (Math.random() < 0.68) {
                this.sound.playLineSnap();
                this._notify('Щука перекусила леску! Ставьте стальной или титановый поводок.');
                this.tackle.lineOut = 0;
                this.tackle.lureDepth = 0;
                return false;
            }
        }

        this.tackle.hookedFish = {
            ...bitingFish,
            stamina: 1.0,
            fightTimer: 0,
            isResting: false
        };
        this.tackle.lineTension = 0.45;
        this._notify(`ПОДСЕЧКА! На крючке сопротивляется рыба...`);
        return true;
    }

    // Симуляция борьбы с рыбой (работа фрикциона, скольжение лески по пальцам и завод в лунку)
    updateFight(dt, isPulling, lineItem, reelItem, hasGaff = false) {
        const fish = this.tackle.hookedFish;
        const hole = this.tackle.activeHole;
        if (!fish || !hole) return;

        fish.fightTimer += dt;
        const maxLoad = lineItem ? (lineItem.breakLoad || 1.5) : 1.5;

        // Смена тактики поведения рыбы прямо во время вываживания
        let fishForce = fish.weightKg * 0.65 * fish.stamina;
        if (fish.tactic === 'fast_run') {
            fishForce *= 1.45;
        } else if (fish.tactic === 'dead_weight') {
            // Встала колом на дне и не двигается
            fishForce *= (Math.sin(fish.fightTimer * 1.5) > 0.3) ? 1.35 : 0.4;
        } else if (fish.tactic === 'head_shake') {
            fishForce *= 0.8 + Math.abs(Math.sin(fish.fightTimer * 12)) * 0.7;
        } else if (fish.tactic === 'lift_burst' && this.tackle.lineOut < 1.8) {
            // Взрывной рывок под самой лункой при виде света!
            fishForce *= 1.65;
        }

        const pullForce = isPulling ? (maxLoad * 0.55) : 0;
        const totalForce = fishForce + pullForce;
        this.tackle.lineTension = Math.min(1.15, totalForce / maxLoad);
        this.tackle.rodBend = Math.min(0.98, this.tackle.lineTension);

        // Работа фрикциона или скольжение лески по пальцам при рывке рыбы
        if (totalForce > this.tackle.dragSetting && reelItem) {
            // Фрикцион сдает леску со щелчками, спасая от обрыва!
            const slip = (totalForce - this.tackle.dragSetting) * 0.35 * dt;
            this.tackle.lineOut += slip;
            this.tackle.lineTension *= 0.88;
            this.sound.playDragClick(this.tackle.lineTension);
            if (this.tactileCallbacks.onDragSlip) this.tactileCallbacks.onDragSlip(this.tackle.lineTension);
        } else if (!reelItem && fishForce > maxLoad * 0.75) {
            // Ловля руками за леску (мормышка / жерлица): леска со свистом проскальзывает сквозь пальцы
            this.tackle.lineOut += 0.45 * dt;
            this.sound.playLineSlip(0.85);
            if (this.tactileCallbacks.onLineFingerSlip) this.tactileCallbacks.onLineFingerSlip(0.85);
        }

        // Проверка обрыва лески
        if (this.tackle.lineTension >= 1.0) {
            this.sound.playLineSnap();
            this._notify(`ОБРЫВ ЛЕСКИ! Рыба была слишком тяжелой для снасти (нагрузка > ${maxLoad} кг).`);
            this.tackle.hookedFish = null;
            this.tackle.lineOut = 0;
            this.tackle.lureDepth = 0;
            return;
        }

        // Усталость рыбы
        fish.stamina = Math.max(0.25, fish.stamina - 0.06 * dt);
        if (isPulling && fishForce < maxLoad * 0.7) {
            this.tackle.lineOut = Math.max(0, this.tackle.lineOut - 0.85 * dt);
        }

        // Завод рыбы в лунку (lineOut <= 0.15 м)
        if (this.tackle.lineOut <= 0.15) {
            if (fish.weightKg > hole.maxFishWeight && !hasGaff) {
                this._notify(`Рыба уперлась в край лунки Ø${Math.round(hole.radius * 2000)} мм! Нужен багор [G] или лунка большего диаметра!`);
                this.tackle.lineOut = 0.6;
                return;
            }
            this._landFishOnIce(fish, hole);
        }
    }

    _landFishOnIce(fish, hole) {
        this.tackle.hookedFish = null;
        this.tackle.lineOut = 0;
        this.tackle.lureDepth = 0;
        this.tackle.rodBend = 0;

        // Удаляем пойманную рыбу из-под лунки
        this.submergedFishes = this.submergedFishes.filter(f => f.id !== fish.id);

        // Создаем 3D-модель пойманной рыбы на льду рядом с лункой
        const fishMesh = this.models.createFishModel(fish.species, fish.weightKg, hole.bottomType);
        fishMesh.position.set(hole.x + 0.35, 0.04, hole.z + 0.25);
        fishMesh.rotation.z = Math.PI / 2; // Лежит на боку на снегу
        this.scene.add(fishMesh);

        const landedObj = {
            ...fish,
            mesh: fishMesh,
            x: hole.x + 0.35,
            z: hole.z + 0.25,
            isAlive: true,
            freezeTimer: 0,
            jumpTimer: 0.4
        };
        this.landedFish.push(landedObj);

        if (this.tactileCallbacks.onCatchLanded) {
            this.tactileCallbacks.onCatchLanded(landedObj);
        }
    }

    // Установка одной из 5 жерлиц на лунку
    placeTipUp(hole, tipupItem, liveBaitType = 'roach', depthDrop = 0.3) {
        if (!hole || hole.hasTipUp) {
            this._notify('Выберите свободную пробуренную лунку для жерлицы.');
            return null;
        }
        const mesh = this.models.createTipUpModel(tipupItem.tipupType);
        mesh.position.set(hole.x, 0, hole.z);
        this.scene.add(mesh);

        hole.hasTipUp = true;
        const tipUpObj = {
            id: `tipup_${Date.now()}_${Math.random()}`,
            hole,
            item: tipupItem,
            liveBaitType,
            setDepth: Math.max(0.5, hole.depth - depthDrop),
            mesh,
            isTriggered: false,
            lineUnspooled: 0,
            hookedFish: null,
            biteDelay: 25 + Math.random() * 90
        };
        this.tipUps.push(tipUpObj);
        this._notify(`Жерлица «${tipupItem.name}» установлена и взведена (спуск ${tipUpObj.setDepth.toFixed(1)} м).`);
        return tipUpObj;
    }

    // Обновление замерзания лунок, жерлиц и живой анимации рыб на льду (включая «змеиный» ползок и побег в лунку!)
    updateWorldFishing(dt, tempCelsius, placedTents) {
        // 1. Замерзание открытых лунок
        for (const hole of this.holes) {
            let shelterMult = 1.0;
            for (const t of placedTents) {
                if (Math.hypot(hole.x - t.x, hole.z - t.z) <= t.size * 0.65) {
                    shelterMult = t.hasStove ? 0.0 : 0.25;
                }
            }
            if (tempCelsius < -2 && shelterMult > 0) {
                const rate = (Math.abs(tempCelsius) * 0.00045) * shelterMult;
                hole.freezeLevel = Math.min(1.0, hole.freezeLevel + rate * dt);
                if (hole.mesh && hole.mesh.userData.freezeCrust) {
                    hole.mesh.userData.freezeCrust.material.opacity = hole.freezeLevel * 0.85;
                }
            }
        }

        // 2. Симуляция жерлиц и отстрел флажков
        for (const tu of this.tipUps) {
            if (!tu.isTriggered) {
                tu.biteDelay -= dt;
                if (tu.biteDelay <= 0) {
                    tu.isTriggered = true;
                    tu.mesh.userData.isTriggered = true;
                    // Анимация отстрела флажка вертикально вверх!
                    if (tu.mesh.userData.springPivot) {
                        tu.mesh.userData.springPivot.rotation.x = 0;
                    }
                    this.sound.playTipUpFlag();
                    const sp = this.world.timeOfDay > 19 || this.world.timeOfDay < 6.5 ? 'burbot' : 'pike';
                    tu.hookedFish = {
                        species: sp,
                        weightKg: this._generateRealisticWeight(sp, tu.hole.depth),
                        tactic: 'fast_run',
                        stamina: 1.0,
                        fightTimer: 0
                    };
                    this._notify('СРАБОТКА ЖЕРЛИЦЫ! Выстрелил оранжевый флажок!');
                }
            } else if (tu.hookedFish) {
                // Вращение катушки жерлицы при размотке лески рыбой
                tu.lineUnspooled = Math.min(25, tu.lineUnspooled + 0.65 * dt);
                if (tu.mesh.userData.spoolMesh) {
                    tu.mesh.userData.spoolMesh.rotation.x += 6.0 * dt;
                }
            }
        }

        // 3. Живая анимация пойманных рыб на льду (прыжки, «змеиный» ползок налима/щуки, замерзание и побег в лунку)
        for (let i = this.landedFish.length - 1; i >= 0; i--) {
            const lf = this.landedFish[i];
            if (!lf.isAlive) continue;

            // Окоченение на морозе
            if (tempCelsius < -2) {
                lf.freezeTimer += Math.abs(tempCelsius) * 0.0008 * dt;
                if (lf.freezeTimer >= 1.0) {
                    lf.isAlive = false;
                    lf.mesh.userData.bodyMat.clearcoat = 0.05; // Пропадает мокрый блеск — рыба окоченела
                    lf.mesh.userData.bodyMat.roughness = 0.85;
                    continue;
                }
            }

            const pivots = lf.mesh.userData.spinePivots;
            lf.jumpTimer -= dt;

            // «Змеиный» ползок для налима и щуки по снегу
            if (lf.species === 'burbot' || lf.species === 'pike') {
const t = performance.now() * 0.008 + lf.mesh.userData.phase;
for (let s = 1; s < pivots.length; s++) {
pivots[s].rotation.y = Math.sin(t - s * 0.85) * 0.32 * (1 - lf.freezeTimer);
}
if (lf.jumpTimer <= 0) {
lf.jumpTimer = 1.2 + Math.random() * 1.5;
lf.x += (Math.random() - 0.5) * 0.22;
lf.z += (Math.random() - 0.5) * 0.22;
lf.mesh.position.set(lf.x, 0.04, lf.z);
}
} else if (lf.jumpTimer <= 0) {
// Прыжки и шлепки хвостом по льду (окунь, плотва, лещ, форель)
lf.jumpTimer = 1.5 + Math.random() * 2.5;
lf.x += (Math.random() - 0.5) * 0.28;
lf.z += (Math.random() - 0.5) * 0.28;
lf.mesh.position.set(lf.x, 0.06, lf.z);
this.sound.playFootstep('snow', -4);
}
// Проверка побега обратно в открытую лунку!
for (const hole of this.holes) {
if (!hole.hasTipUp && hole.freezeLevel < 0.3 && Math.hypot(lf.x - hole.x, lf.z - hole.z) < hole.radius + 0.08) {
this.scene.remove(lf.mesh);
this.landedFish.splice(i, 1);
this._notify(Не убранная в канну рыба (${lf.species}) допрыгала до открытой лунки и ушла обратно под лед!);
break;
}
}
}
}
_notify(msg) {
if (this.tactileCallbacks.onNotify) this.tactileCallbacks.onNotify(msg);
}
}

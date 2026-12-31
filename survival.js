// survival.js — Выживание, терморегуляция, перчатки, крафт виц и прикормки, книга рецептов, трофеи, сани и сон
import * as THREE from 'three';
import { ITEMS_CATALOG, COOKING_RECIPES } from './catalog.js';

export class SurvivalSystem {
    constructor(scene, world, models, sound, notifyFn) {
        this.scene = scene;
        this.world = world;
        this.models = models;
        this.sound = sound;
        this.notify = notifyFn;

        // Биометрия и ресурсы рыболова
        this.state = {
            warmth: 100,        // Тепло организма (0..100%)
            stamina: 100,       // Силы / выносливость (0..100%)
            hunger: 100,        // Сытость (0..100%, падает со временем и при работе)
            fatigue: 15,        // Усталость (0..100%, >55% позволяет уснуть на раскладушке)
            glovesOff: false,   // Сняты ли перчатки (высокая моторика, но пальцы мерзнут быстрее)
            fingerCold: 0,      // Охлаждение голых пальцев (0..100%)
            thermosCharges: 0,  // Порций горячего чая/кофе в термосе (0..4)
            sledStrapped: false // Утянуты ли вещи в санях-волокушах резинками
        };

        this.placedTents = [];  // Установленные на льду палатки-кубы и зонты
        this.sledCargo = [];    // Вещи, сложенные в сани-волокуши
        this.dryingHeads = [];  // Рыбьи головы, сохнущие у печи
        this.wallTrophies = []; // Готовые медальоны и чучела на стенах дома
        this.taxidermyOrders = []; // Заказы в чучельной мастерской
    }

    // ==================== 1. ТЕРМОРЕГУЛЯЦИЯ, ПЕРЧАТКИ И ПИТАНИЕ ====================
    update(dt, playerPos, suitItem, isRunning, isSnowingOrWindy) {
        const w = this.world.weather;
        const shelter = this.world.getPlayerShelterState(playerPos, this.placedTents);

        // Расход сытости и накопление усталости
        this.state.hunger = Math.max(0, this.state.hunger - 0.035 * dt);
        this.state.fatigue = Math.min(100, this.state.fatigue + (isRunning ? 0.08 : 0.025) * dt);

        // Восстановление сил зависит от сытости
        const staminaRegen = this.state.hunger > 30 ? 3.5 : 1.1;
        if (!isRunning) {
            this.state.stamina = Math.min(100, this.state.stamina + staminaRegen * dt);
        }

        // Расчет теплообмена (в помещении или в палатке с горящей печью игрок согревается)
        if (shelter.isIndoors || shelter.hasStove) {
            this.state.warmth = Math.min(100, this.state.warmth + 4.5 * dt);
            this.state.fingerCold = Math.max(0, this.state.fingerCold - 8.0 * dt);
        } else {
            const comfort = suitItem ? (suitItem.comfortTemp || -15) : -14;
            const windFactor = shelter.isTent ? 0.1 : (1.0 - (suitItem?.windProof || 0.5));
            const effectiveTemp = w.temperature - w.windSpeed * 0.65 * windFactor;

            if (effectiveTemp < comfort) {
                const coldLoss = Math.abs(effectiveTemp - comfort) * 0.045;
                this.state.warmth = Math.max(0, this.state.warmth - coldLoss * dt);
            } else {
                this.state.warmth = Math.min(100, this.state.warmth + 0.6 * dt);
            }

            // Охлаждение пальцев при снятых перчатках
            if (this.state.glovesOff && w.temperature < -3) {
                this.state.fingerCold = Math.min(100, this.state.fingerCold + Math.abs(w.temperature) * 0.08 * dt);
                if (this.state.fingerCold > 85) {
                    this.notify('Пальцы сильно замерзли! Наденьте перчатки [G] или погрейте руки.');
                }
            } else {
                this.state.fingerCold = Math.max(0, this.state.fingerCold - 3.5 * dt);
            }
        }

        // Горение дров в печах установленных палаток
        for (const tent of this.placedTents) {
            if (tent.hasStove && tent.fuelMinutes > 0) {
                tent.fuelMinutes = Math.max(0, tent.fuelMinutes - dt * (1 / 2)); // 1 реальная сек = 0.5 игровых мин
                if (tent.mesh?.userData?.fireLight) {
                    tent.mesh.userData.fireLight.intensity = tent.fuelMinutes > 0
                        ? 1.8 + Math.sin(performance.now() * 0.015) * 0.35
                        : 0;
                }
                if (tent.fuelMinutes === 0) {
                    this.notify('Дрова в печи-пошехонке прогорели! Подкиньте поленьев.');
                }
            }
        }
    }

    toggleGloves() {
        this.state.glovesOff = !this.state.glovesOff;
        this.notify(this.state.glovesOff
            ? 'Вы сняли перчатки: максимальная чувствительность и скорость насаживания мотыля.'
            : 'Вы надели перчатки: руки защищены от ветра и мороза.');
    }

    drinkFromThermos() {
        if (this.state.thermosCharges <= 0) {
            this.notify('Термос пуст! Заварите чай в котелке на печи или зайдите в кофейню.');
            return false;
        }
        this.state.thermosCharges--;
        this.state.warmth = Math.min(100, this.state.warmth + 35);
        this.state.stamina = Math.min(100, this.state.stamina + 25);
        this.state.fingerCold = Math.max(0, this.state.fingerCold - 40);
        this.notify(`Глоток горячего чая из термоса согрел вас! Осталось порций: ${this.state.thermosCharges}.`);
        return true;
    }

    // ==================== 2. УСТАНОВКА ПАЛАТКИ-КУБА, ПЕЧИ, ПОЛЕНЬЕВ И РАСКЛАДУШКИ ====================
    placeTentAt(x, z, tentItem, hasStove = false, hasBed = false) {
        const tentMesh = this.models.createTentCubeModel(hasStove, hasBed);
        tentMesh.position.set(x, 0, z);
        this.scene.add(tentMesh);

        const tentObj = {
            id: `tent_${Date.now()}`,
            x,
            z,
            size: tentItem.size || 2.2,
            hasStove,
            hasBed,
            fuelMinutes: 0,
            mesh: tentMesh
        };
        this.placedTents.push(tentObj);
        this.notify(`Палатка «${tentItem.name}» установлена на льду!`);
        return tentObj;
    }

    addFirewoodToNearestTent(playerPos, burnMinutes = 160) {
        const tent = this.placedTents.find(t => Math.hypot(playerPos.x - t.x, playerPos.z - t.z) < 3.0 && t.hasStove);
        if (!tent) {
            this.notify('Рядом нет палатки с установленной печью-пошехонкой.');
            return false;
        }
        tent.fuelMinutes += burnMinutes;
        this.notify(`Вы заложили поленья в печь и растопили её (запас горения: ${Math.round(tent.fuelMinutes)} мин).`);
        return true;
    }

// ==================== 3. КРАФТ: ИВОВАЯ ВИЦА, РЕЗКА РЫБЫ, ПРИКОРМКА И ГОТОВКА ====================
    // Срезать ветку ивы ножом на берегу и собрать самодельную жерлицу-вицу
    craftWillowVitsa(playerPos, inventory, addItemFn, removeItemFn) {
        const hasKnife = inventory.some(i => i.itemId === 'knife_hunting' && i.count > 0);
        const hasLine = inventory.some(i => i.category === 'line' && i.count > 0);
        if (!hasKnife) {
            this.notify('Чтобы срезать ивовый прут на вицу, нужен охотничий нож!');
            return false;
        }
        if (!hasLine) {
            this.notify('Для оснастки вицы нужен моток лески в ящике.');
            return false;
        }

        const nearBush = this.world.willowBushes.some(b => Math.hypot(playerPos.x - b.x, playerPos.z - b.z) < 4.5);
        if (!nearBush) {
            this.notify('Подойдите ближе к прибрежному ивняку на берегу или на острове Тошни.');
            return false;
        }

        addItemFn('tipup_vitsa_craft', 1);
        this.notify('Вы срезали упругую ветку ивы с рогулькой и связали самодельную жерлицу-вицу!');
        return true;
    }

    // Разделка пойманной рыбы ножом на филе/кусочки + получение головы для трофейного медальона
    butcherFish(caughtFish, inventory, addItemFn) {
        const hasKnife = inventory.some(i => i.itemId === 'knife_hunting' && i.count > 0);
        if (!hasKnife) {
            this.notify('Для разделки рыбы нужен охотничий нож.');
            return false;
        }

        // Получаем филе / кусочки рыбы для готовки или наживки на налима
        const filletCount = Math.max(1, Math.floor(caughtFish.weightKg * 2));
        addItemFn('fish_fillet', filletCount, { name: `Филе и кусочки рыбы (${caughtFish.species})`, category: 'food_raw' });

        // Если рыба крупная (от 0.8 кг) — остается голова, которую можно засолить и засушить на досочку из сруба!
        if (caughtFish.weightKg >= 0.8) {
            addItemFn('fish_head_raw', 1, {
                name: `Голова трофея: ${caughtFish.species} (${caughtFish.weightKg.toFixed(2)} кг)`,
                species: caughtFish.species,
                weightKg: caughtFish.weightKg,
                category: 'trophy_part'
            });
            this.notify(`Рыба разделана: получено филе (${filletCount} шт) и голова трофея для сушки на досочку!`);
        } else {
            this.notify(`Рыба разделана на свежие кусочки для ухи, жарки и наживки на налима.`);
        }
        return true;
    }

    // Приготовление блюда по Книге рецептов (на печи в палатке или на костре)
    cookRecipe(recipeId, inventory, removeItemFn) {
        const recipe = COOKING_RECIPES.find(r => r.id === recipeId);
        if (!recipe) return false;

        for (const reqId of recipe.ingredients) {
            const found = inventory.find(i => i.itemId === reqId && i.count > 0);
            if (!found) {
                this.notify(`Не хватает ингредиентов для блюда «${recipe.name}»!`);
                return false;
            }
        }

        for (const reqId of recipe.ingredients) {
            removeItemFn(reqId, 1);
        }

        if (recipe.fillsThermos) {
            this.state.thermosCharges = 4;
            this.notify('Вы заварили ароматный чай в котелке и полностью заправили термос (4 порции)!');
        } else {
            this.state.hunger = Math.min(100, this.state.hunger + recipe.hungerRestore);
            this.state.stamina = Math.min(100, this.state.stamina + recipe.staminaRestore);
            this.state.warmth = Math.min(100, this.state.warmth + recipe.warmthRestore);
            this.notify(`Приготовлено блюдо «${recipe.name}»! Сытость, тепло и силы восстановлены.`);
        }
        return true;
    }
    // ==================== 4. ТРОФЕИ ДЛЯ ДОМА, КОПТИЛЬНЯ, САНИ И СОН ПО БУДИЛЬНИКУ ====================
    // Засолка и крепление головы трофея на деревянный медальон из сруба
    craftHeadPlaque(headItem, inventory, removeItemFn) {
        const hasAxe = inventory.some(i => i.itemId === 'axe_forged' && i.count > 0);
        const hasSalt = inventory.some(i => i.itemId === 'food_salt' && i.count > 0);
        if (!hasAxe || !hasSalt) {
            this.notify('Для изготовления медальона из сруба и засолки головы нужны кованый топор и соль!');
            return false;
        }
        removeItemFn('food_salt', 1);
        const plaque = {
            id: `trophy_${Date.now()}`,
            type: 'head_plaque',
            title: `Голова на досочке из сруба: ${headItem.species} (${headItem.weightKg.toFixed(2)} кг)`,
            location: this.world.currentLocId,
            day: this.world.dayCount
        };
        this.wallTrophies.push(plaque);
        this.notify(`Трофей «${plaque.title}» готов и повешен на стену вашего дома!`);
        return plaque;
    }

    // Заказ полноценного чучела в Чучельной мастерской (нужна целая неразделанная рыба!)
    orderFullTaxidermy(fishObj, playerMoney, spendMoneyFn) {
        if (fishObj.weightKg < 1.2) {
            this.notify('Мастер берет на чучела только крупную зачетную и трофейную рыбу (от 1.2 кг).');
            return false;
        }
        const cost = Math.round(2500 + fishObj.weightKg * 1100);
        if (playerMoney < cost) {
            this.notify(`Изготовление чучела стоит ${cost} ₽ — недостаточно средств.`);
            return false;
        }
        spendMoneyFn(cost);
        const fullMount = {
            id: `mount_${Date.now()}`,
            type: 'full_mount',
            title: `Чучело трофея: ${fishObj.species} (${fishObj.weightKg.toFixed(2)} кг)`,
            location: this.world.currentLocId,
            day: this.world.dayCount
        };
        this.wallTrophies.push(fullMount);
        this.notify(`Мастер изготовил глянцевое чучело с табличкой! Оно установлено в вашем доме.`);
        return fullMount;
    }

    // Копчение или засолка улова во дворе дома (увеличивает стоимость рыбы в 2.5 раза)
    smokeCatchBatch(caughtFishes) {
        if (!caughtFishes || caughtFishes.length === 0) {
            this.notify('Нет свежей рыбы для закладки в коптильню.');
            return 0;
        }
        let totalValue = 0;
        for (const f of caughtFishes) {
            totalValue += Math.round(f.weightKg * 320 * 2.5);
        }
        this.notify(`Партия рыбы закопчена на ольховой щепе и продана по цене деликатеса: +${totalValue} ₽!`);
        return totalValue;
    }

    // Укладка и утяжка снаряжения в санях-волокушах резинками
    toggleSledStraps() {
        this.state.sledStrapped = !this.state.sledStrapped;
        this.notify(this.state.sledStrapped
            ? 'Груз в санях-волокушах надежно утянут резинками-стяжками (не вылетит на кочках).'
            : 'Стяжки с саней сняты.');
    }

    // Сон на раскладушке в палатке-кубе по будильнику телефона (с ограничением сна и событиями во сне!)
    sleepUntilAlarm(targetHour, playerPos, fishingEngine) {
        const tent = this.placedTents.find(t => Math.hypot(playerPos.x - t.x, playerPos.z - t.z) < 2.6 && t.hasBed);
        if (!tent) {
            this.notify('Чтобы спать на льду, установите палатку-куб с раскладушкой.');
            return false;
        }
        if (this.state.fatigue < 45) {
            this.notify('Вы выспались и полны сил — уснуть сейчас не получится.');
            return false;
        }

        let hoursToSleep = targetHour - this.world.timeOfDay;
        if (hoursToSleep <= 0) hoursToSleep += 24;
        if (hoursToSleep > 9) {
            this.notify('Слишком долгий сон — поставьте будильник не более чем на 9 часов вперед.');
            return false;
        }

        // Проверяем, хватит ли дров в печи на время сна
        const burnNeeded = hoursToSleep * 60;
        if (tent.hasStove && tent.fuelMinutes < burnNeeded) {
            const actualHours = Math.max(0.5, tent.fuelMinutes / 60);
            this.world.timeOfDay = (this.world.timeOfDay + actualHours) % 24;
            tent.fuelMinutes = 0;
            this.state.fatigue = Math.max(0, this.state.fatigue - actualHours * 11);
            this.state.warmth = Math.max(25, this.state.warmth - 35);
            this.notify('Вы проснулись раньше будильника от холода: дрова в печи прогорели!');
            return true;
        }

        // Перематываем время и симулируем события во сне (поклевки на оставленную удочку и сработки жерлиц)
        this.world.timeOfDay = targetHour % 24;
        if (tent.hasStove) tent.fuelMinutes = Math.max(0, tent.fuelMinutes - burnNeeded);
        this.state.fatigue = 5;
        this.state.stamina = 100;
        this.state.hunger = Math.max(15, this.state.hunger - hoursToSleep * 7);

        let eventsLog = [];
        // 1. Проверка сработок жерлиц за ночь
        for (const tu of fishingEngine.tipUps) {
            if (!tu.isTriggered && Math.random() < 0.55) {
                tu.isTriggered = true;
                tu.mesh.userData.isTriggered = true;
                if (tu.mesh.userData.springPivot) tu.mesh.userData.springPivot.rotation.x = 0;
                const sp = (targetHour < 7 || targetHour > 19) ? 'burbot' : 'pike';
                tu.hookedFish = {
                    species: sp,
                    weightKg: fishingEngine._generateRealisticWeight(sp, tu.hole.depth),
                    tactic: 'dead_weight',
                    stamina: 1.0,
                    fightTimer: 0
                };
                eventsLog.push('выстрелил флажок жерлицы');
            }
        }

        // 2. Проверка ночной поклевки леща на оставленную в палатке удочку
        if (fishingEngine.tackle.activeHole && fishingEngine.tackle.lureDepth > 1.0 && Math.random() < 0.65) {
            eventsLog.push('ночной лещ загнул кивок оставленной в лунке удочки');
        }

        const extra = eventsLog.length > 0 ? ` Пока вы спали: ${eventsLog.join(', ')}!` : '';
        this.notify(`Звонок будильника (${String(Math.floor(targetHour)).padStart(2, '0')}:00). Вы отдохнули.${extra}`);
        return true;
    }
}


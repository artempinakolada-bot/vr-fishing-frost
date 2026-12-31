// gadgets.js — Реалистичные экраны и настройки эхолотов (Практик 6М / 8 МАКС), Подводной камеры и Panoptix LiveScope

export class GadgetDisplaySystem {
    constructor(canvasEl, titleEl, subEl) {
        this.canvas = canvasEl;
        this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
        this.titleEl = titleEl;
        this.subEl = subEl;

        this.activeDevice = 'none'; // 'none', 'sonar_6', 'sonar_8max', 'camera', 'panoptix'

        // Настоящие настройки приборов (переключаются кнопками)
        this.settings = {
            beamFreq: 200,        // 77 кГц (широкий) или 200 кГц (узкий)
            sensitivity: 6,       // Чувствительность 1..10
            zoomMeters: 2,        // Придонный ZOOM: 0 (выкл), 1, 2, 3 м
            blindZone: 0.25,      // Глухая зона у дна (м)
            cameraLight: 'ir',    // 'off', 'ir' (ИК), 'led' (белый свет)
            cameraAngle: 0,       // Поворот кабеля камеры (0..360 град)
            panoptixRange: 18     // Дальность луча Panoptix вперед (м)
        };

        this.historyBuffer = [];  // Буфер прокрутки истории эхолота
        this.savedPoints = [];    // GPS-точки лунок в Практик 8 МАКС
        this.sweepAngle = 0;
    }

    setDevice(deviceType) {
        this.activeDevice = deviceType;
        if (deviceType === 'sonar_6') {
            this.settings.beamFreq = 200; // В Практик 6 доступен только луч 200 кГц
        }
    }

    cycleBeamFreq() {
        if (this.activeDevice !== 'sonar_8max') return;
        this.settings.beamFreq = this.settings.beamFreq === 200 ? 77 : 200;
    }

    adjustSensitivity(delta) {
        const maxS = this.activeDevice === 'sonar_6' ? 6 : 10;
        this.settings.sensitivity = Math.max(1, Math.min(maxS, this.settings.sensitivity + delta));
    }

    cycleZoom() {
        const modes =;
        const idx = (modes.indexOf(this.settings.zoomMeters) + 1) % modes.length;
        this.settings.zoomMeters = modes[idx];
    }

    cycleCameraLight() {
        const modes = ['off', 'ir', 'led'];
        const idx = (modes.indexOf(this.settings.cameraLight) + 1) % modes.length;
        this.settings.cameraLight = modes[idx];
    }

    rotateCamera(degDelta) {
        this.settings.cameraAngle = (this.settings.cameraAngle + degDelta + 360) % 360;
    }

    saveGpsPoint(x, z, depth) {
        if (this.activeDevice !== 'sonar_8max') return false;
        this.savedPoints.push({ x, z, depth, label: `Точка #${this.savedPoints.length + 1}` });
        return true;
    }

    // Главный цикл отрисовки активного экрана прибора
    render(dt, hole, tackle, fishes, world) {
        if (!this.ctx || this.activeDevice === 'none') return;
        const w = this.canvas.width;
        const h = this.canvas.height;

        if (this.activeDevice === 'sonar_6' || this.activeDevice === 'sonar_8max') {
            this._renderSonar(w, h, hole, tackle, fishes);
        } else if (this.activeDevice === 'camera') {
            this._renderUnderwaterCamera(w, h, hole, tackle, fishes, world);
        } else if (this.activeDevice === 'panoptix') {
            this._renderPanoptixLiveScope(dt, w, h, hole, tackle, fishes);
        }
    }

    // ==================== 1. ЭХОЛОТЫ ПРАКТИК 6М И ПРАКТИК 8 МАКС ====================
    _renderSonar(w, h, hole, tackle, fishes) {
        const isColor = this.activeDevice === 'sonar_8max';
        const ctx = this.ctx;

        if (this.titleEl) {
            this.titleEl.textContent = isColor
                ? `ПРАКТИК 8 МАКС | ${this.settings.beamFreq} кГц`
                : `ПРАКТИК 6М | 200 кГц`;
        }
        if (this.subEl) {
            this.subEl.textContent = `ЧУВ:${this.settings.sensitivity} ZOOM:${this.settings.zoomMeters}м`;
        }

        const maxDepth = hole ? Math.max(2, hole.depth + 0.5) : 5.0;
        const flasherW = 34;
        const histW = w - flasherW;

        // Записываем срез текущего кадра в историю эхолота
        const slice = {
            depth: hole ? hole.depth : 0,
            lureDepth: tackle.lureDepth,
            fishes: fishes.map(f => ({
                depth: f.depth,
                dist: f.distFromLure,
                weight: f.weightKg,
                isBiting: f.isBiting
            }))
        };
        this.historyBuffer.push(slice);
        if (this.historyBuffer.length > histW) this.historyBuffer.shift();

        // Фон экрана
        ctx.fillStyle = isColor ? '#05101a' : '#8fa399';
        ctx.fillRect(0, 0, w, h);

        // Отрисовка истории (слева направо)
        const coneRadius = this.settings.beamFreq === 77 ? 2.4 : 0.95;
        for (let x = 0; x < this.historyBuffer.length; x++) {
            const col = this.historyBuffer[x];
            if (col.depth <= 0) continue;

            // Линия дна
            const bottomY = (col.depth / maxDepth) * (h - 14);
            ctx.fillStyle = isColor ? '#ff6d00' : '#1b2620';
            ctx.fillRect(x, bottomY, 1, h - bottomY);

            // Помехи от прикормки и чувствительности
            if (hole && hole.groundbaitPower > 0 && Math.random() < 0.15) {
                ctx.fillStyle = isColor ? 'rgba(0, 229, 255, 0.35)' : 'rgba(20, 35, 25, 0.25)';
                ctx.fillRect(x, bottomY - Math.random() * 25, 1, 2);
            }

            // Полоса вашей мормышки / виба (если хватает чувствительности)
            if (col.lureDepth > 0.1 && this.settings.sensitivity >= 3) {
                const lureY = (col.lureDepth / maxDepth) * (h - 14);
                ctx.fillStyle = isColor ? '#00e676' : '#0f1712';
                ctx.fillRect(x, lureY - 1, 1, 2);
            }

            // Дуги и полосы подходящей рыбы
            for (const f of col.fishes) {
                if (f.dist <= coneRadius) {
                    const fy = (f.depth / maxDepth) * (h - 14);
                    const thickness = f.weight > 1.0 ? 4 : 2;
                    ctx.fillStyle = isColor
                        ? (f.dist < 0.4 ? '#ff1744' : '#ffea00')
                        : '#111915';
                    ctx.fillRect(x, fy - thickness / 2, 1, thickness);
                }
            }
        }

        // Правый столбик ФЛЕШЕРА (мгновенный отклик без задержки)
        ctx.fillStyle = isColor ? '#0a1929' : '#7c9186';
        ctx.fillRect(histW, 0, flasherW, h);
        ctx.strokeStyle = isColor ? '#1e3a5f' : '#2d3b34';
        ctx.strokeRect(histW, 0, flasherW, h);

        if (hole && hole.depth > 0) {
            const bY = (hole.depth / maxDepth) * (h - 14);
            ctx.fillStyle = isColor ? '#ff6d00' : '#1b2620';
            ctx.fillRect(histW + 2, bY, flasherW - 4, h - bY);

            if (tackle.lureDepth > 0.1) {
                const lY = (tackle.lureDepth / maxDepth) * (h - 14);
                ctx.fillStyle = isColor ? '#00e676' : '#000000';
                ctx.fillRect(histW + 4, lY - 1, flasherW - 8, 3);
            }

            for (const f of fishes) {
                if (f.distFromLure <= coneRadius) {
                    const fy = (f.depth / maxDepth) * (h - 14);
                    ctx.fillStyle = isColor ? '#ff1744' : '#000000';
                    ctx.fillRect(histW + 3, fy - 2, flasherW - 6, 4);
                }
            }
        }

        // Цифры глубины
        ctx.fillStyle = isColor ? '#ffffff' : '#0b120e';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(hole ? `${hole.depth.toFixed(1)}м` : '--.-м', 6, 15);
    }

// ==================== 2. ПОДВОДНАЯ ВИДЕОКАМЕРА С ИК-ПОДСВЕТКОЙ ====================
    _renderUnderwaterCamera(w, h, hole, tackle, fishes, world) {
        const ctx = this.ctx;
        const lightMode = this.settings.cameraLight;

        if (this.titleEl) this.titleEl.textContent = `КАМЕРА | СВЕТ: ${lightMode.toUpperCase()}`;
        if (this.subEl) this.subEl.textContent = `УГОЛ ${this.settings.cameraAngle}°`;

        if (!hole) {
            ctx.fillStyle = '#080c10';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#78909c';
            ctx.font = '12px sans-serif';
            ctx.fillText('Опустите камеру в пробуренную лунку', 24, h / 2);
            return;
        }

        const isNight = world.timeOfDay < 6.5 || world.timeOfDay > 19.0;
        const isIR = lightMode === 'ir' || (isNight && lightMode !== 'led');

        // Цветовая палитра воды (зелено-мутная днем, черно-белая контрастная в ИК-режиме)
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        if (isIR) {
            grad.addColorStop(0, '#101414');
            grad.addColorStop(0.75, '#2b3333');
            grad.addColorStop(1, '#1a1f1f');
        } else {
            grad.addColorStop(0, '#0d2b26');
            grad.addColorStop(0.75, '#1d4d42');
            grad.addColorStop(1, '#14332b');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Отрисовка грунта и коряг на дне
        const bottomY = h - 26;
        ctx.fillStyle = isIR ? '#222626' : (hole.bottomType === 'sand_gravel' ? '#4e4839' : '#1b2621');
        ctx.fillRect(0, bottomY, w, 26);

        if (hole.bottomType === 'snags') {
            ctx.strokeStyle = isIR ? '#3c4242' : '#2d241c';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(15, h);
            ctx.lineTo(75, bottomY - 18);
            ctx.lineTo(130, bottomY - 8);
            ctx.stroke();
        }

        // Взвесь планктона и облако прикормки DUNAEV
        ctx.fillStyle = isIR ? 'rgba(220,235,235,0.22)' : 'rgba(180,230,210,0.25)';
        const particleCount = hole.groundbaitPower > 0 ? 45 : 14;
        for (let p = 0; p < particleCount; p++) {
            const px = ((p * 53 + performance.now() * 0.015) % w);
            const py = bottomY - 4 - ((p * 29) % 55);
            ctx.fillRect(px, py, 2, 2);
        }

        // Отрисовка вашей мормышки / виба и отклонения крючков
        if (tackle.lureDepth > 0.2) {
            const relY = Math.min(bottomY - 6, (tackle.lureDepth / hole.depth) * bottomY);
            const cx = w * 0.5;

            // Леска сверху
            ctx.strokeStyle = isIR ? 'rgba(255,255,255,0.35)' : 'rgba(200,255,240,0.4)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cx, 0);
            ctx.lineTo(cx, relY);
            ctx.stroke();

            // Тело приманки
            ctx.fillStyle = isIR ? '#e0e0e0' : '#ffca28';
            ctx.beginPath();
            ctx.ellipse(cx, relY, 11, 5, 0, 0, Math.PI * 2);
            ctx.fill();

            // Отклонение тройников по физике
            const swing = tackle.hookSwingAngle * 10;
            ctx.strokeStyle = isIR ? '#ffffff' : '#cfd8dc';
            ctx.beginPath();
            ctx.moveTo(cx, relY + 4);
            ctx.lineTo(cx + swing, relY + 11);
            ctx.stroke();
        }

        // Отрисовка рыб, подошедших в кадр камеры
        for (const f of fishes) {
            if (f.distFromLure < 1.6) {
                const fy = Math.min(bottomY - 8, (f.depth / hole.depth) * bottomY);
                const fx = w * 0.5 + (f.distFromLure * 65) * (f.id.charCodeAt(f.id.length - 1) % 2 === 0 ? 1 : -1);
                const size = 14 + Math.min(26, f.weightKg * 12);

                ctx.fillStyle = isIR ? '#b0bec5' : '#7cb342';
                ctx.beginPath();
                ctx.ellipse(fx, fy, size, size * 0.36, 0, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Виньетка объектива подводной камеры
        const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.65);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(0,0,0,0.68)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
    }
      // ==================== 3. ПАНОПТИКС (PANOPTIX LIVESCOPE) В РЕАЛЬНОМ ВРЕМЕНИ ====================
    _renderPanoptixLiveScope(dt, w, h, hole, tackle, fishes) {
        const ctx = this.ctx;
        if (this.titleEl) this.titleEl.textContent = `PANOPTIX LIVESCOPE | FORWARD`;
        if (this.subEl) this.subEl.textContent = `ДАЛЬНОСТЬ ${this.settings.panoptixRange}м`;

        // Фирменная темно-синяя палитра Garmin LiveScope
        ctx.fillStyle = '#040c18';
        ctx.fillRect(0, 0, w, h);

        const originX = 18;
        const originY = 12;
        const rangeM = this.settings.panoptixRange;
        const maxD = hole ? Math.max(4, hole.depth + 1.5) : 8;

        // Секторная веерная сетка дистанции и глубины
        ctx.strokeStyle = 'rgba(41, 182, 246, 0.22)';
        ctx.lineWidth = 1;
        for (let r = 1; r <= 4; r++) {
            const rad = (r / 4) * (w - 26);
            ctx.beginPath();
            ctx.arc(originX, originY, rad, 0, Math.PI * 0.45);
            ctx.stroke();
        }

        if (!hole) return;

        // Линия рельефа дна в секторе луча
        const bottomY = originY + (hole.depth / maxD) * (h - 22);
        ctx.strokeStyle = '#ff6d00';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(originX, bottomY);
        ctx.lineTo(w - 6, bottomY - 6);
        ctx.stroke();

        // Отображение вашей приманки под ротатором
        if (tackle.lureDepth > 0.1) {
            const ly = originY + (tackle.lureDepth / maxD) * (h - 22);
            ctx.fillStyle = '#00e676';
            ctx.beginPath();
            ctx.arc(originX + 12, ly, 3.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Отображение рыб в радиусе 18 метров вперед со шлейфами движения!
        this.sweepAngle += dt * 1.8;
        for (let i = 0; i < fishes.length; i++) {
            const f = fishes[i];
            const distPx = originX + Math.min(w - 28, (f.distFromLure / 6.0) * (w - 30));
            const fy = originY + (f.depth / maxD) * (h - 22);
            const size = f.weightKg > 1.5 ? 5.5 : 3.2;

            // Шлейф движения рыбы (желто-оранжевое ядро)
            ctx.fillStyle = 'rgba(255, 145, 0, 0.35)';
            ctx.beginPath();
            ctx.ellipse(distPx + 6, fy, size * 1.8, size * 0.7, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffea00';
            ctx.beginPath();
            ctx.ellipse(distPx, fy, size * 1.3, size * 0.65, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// ==================== 4. СМАРТФОН РЫБОЛОВА (ПОГОДА, БАРОМЕТР, БИОМЕТРИЯ И БУДИЛЬНИК) ====================
export class FishermanPhone {
    constructor(world) {
        this.world = world;
        this.alarmHour = 5.0; // Время будильника по умолчанию (05:00)
    }

    getWeatherForecast() {
        const w = this.world.weather;
        const nextIdx = (this.world.weatherIndex + 1) % 7;
        const pressureTrend = w.pressure > 758 ? 'Высокое (стабильно)' : (w.pressure < 746 ? 'Падает (к метели/выходу налима)' : 'Норма');
        return {
            currentName: w.name,
            temp: `${w.temperature > 0 ? '+' : ''}${w.temperature}°C`,
            pressure: `${w.pressure} мм рт. ст. (${pressureTrend})`,
            wind: `${w.windSpeed.toFixed(1)} м/с`,
            nextIndex: nextIdx
        };
    }

    getBiometricsReport(playerState) {
        return {
            warmth: `${Math.round(playerState.warmth)}%`,
            stamina: `${Math.round(playerState.stamina)}%`,
            hunger: `${Math.round(playerState.hunger)}%`,
            fatigue: `${Math.round(playerState.fatigue)}%`,
            glovesStatus: playerState.glovesOff ? 'СНЯТЫ (пальцы мерзнут быстрее!)' : 'Надеты'
        };
    }
}

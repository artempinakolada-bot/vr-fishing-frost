import * as THREE from 'three';
import {
  MORMYSHKI, VIBS, MONO_LINES, BRAID_LINES, LEADERS, TREBLES,
  BAITS, EQUIPMENT, CAFE_MENU
} from './tackleData.js';

export const PRO_GROUNDBAITS = [
  { id: 'gb_cheap', name: 'Сухари панировочные «База» (1 кг)', quality: 1, radius: 6, schoolBonus: 2, weightMult: 1.0, trophyMult: 1.0, portions: 5, price: 180 },
  { id: 'gb_mid', name: 'Dunaev (Дунаев) Зима Лещ/Плотва Мотыль', quality: 2, radius: 10, schoolBonus: 5, weightMult: 1.15, trophyMult: 1.35, portions: 5, price: 340 },
  { id: 'gb_pro', name: '«Снасти Здрасьте!» Спорт Премиум', quality: 3, radius: 14, schoolBonus: 9, weightMult: 1.32, trophyMult: 2.0, portions: 5, price: 620 }
];

export function createPromptSprite(scene) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set(0.68, 0.13, 1);
  sprite.visible = false;
  scene.add(sprite);

  let lastText = '';
  function show(worldPos, btnHint, actionText) {
    const key = btnHint + '|' + actionText;
    sprite.visible = true;
    sprite.position.set(worldPos.x, worldPos.y + 0.32, worldPos.z);
    if (lastText === key) return;
    lastText = key;

    ctx.clearRect(0, 0, 512, 96);
    ctx.fillStyle = 'rgba(10, 17, 28, 0.88)';
    ctx.beginPath(); ctx.roundRect(12, 12, 488, 72, 16); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('[' + btnHint + ']', 28, 56);

    ctx.fillStyle = '#ffffff';
    ctx.font = '22px sans-serif';
    ctx.fillText(actionText, 145, 56);
    tex.needsUpdate = true;
  }

  function hide() { sprite.visible = false; }
  return { show, hide };
}

export function createVRMenuSystem(scene) {
  const group = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);

  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.62),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  const border = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.65, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
  );
  border.position.z = -0.01;
  group.add(border, panel);
  group.visible = false;
  scene.add(group);

  let mode = null;
  let tab = 0;
  let cursor = 0;

  let cafeOrders = [
    { species: 'Окунь', minKg: 0.35, count: 3, progress: 0, reward: 950 },
    { species: 'Лещ', minKg: 1.20, count: 2, progress: 0, reward: 1650 },
    { species: 'Щука', minKg: 2.00, count: 1, progress: 0, reward: 1900 }
  ];

  function open(newMode, anchorPos, lookAtPos) {
    mode = newMode;
    tab = 0;
    cursor = 0;
    group.visible = true;
    group.position.set(anchorPos.x, Math.max(1.15, anchorPos.y + 0.45), anchorPos.z);
    group.lookAt(lookAtPos.x, group.position.y, lookAtPos.z);
  }

  function close() {
    mode = null;
    group.visible = false;
  }

  function getCurrentList(state) {
    if (mode === 'box') {
      if (tab === 0) {
        return [
          { label: 'Удилище: ' + (state.rodType === 'spin' ? 'Зимний спиннинг (Виб/Раттлин)' : 'Балалайка с кивком (Мормышка)'), action: 'toggleRod' },
          { label: 'Приманка: ' + state.currentLure.name, action: 'nextLure' },
          { label: 'Леска / Шнур: ' + state.currentLine.name + ' (износ ' + Math.round(state.lineWear) + '%)', action: 'nextLine' },
          { label: 'Поводок: ' + (state.currentLeader ? state.currentLeader.name : 'Без поводка (риск среза!)'), action: 'nextLeader' },
          { label: 'Тройник на вибе: ' + state.currentTreble.name, action: 'nextTreble' },
          { label: 'Насадка: ' + (state.currentBait ? state.currentBait.name + ' (' + (state.baitCounts[state.currentBait.id] || 0) + ' шт)' : 'Безмотылка'), action: 'nextBait' }
        ];
      }
      if (tab === 1) {
        return [
          { label: 'Эхолот: ' + state.currentSonar.name + (state.hasEchovisor ? ' [Эховизор куплен]' : ''), action: 'nextSonar' },
          { label: 'Режим Практик 8/MAX: ' + (state.sonarMode === 'echovisor' ? 'ЭХОВИЗОР (боковой)' : 'ПРО + ФЛЕШЕР'), action: 'toggleSonarMode' },
          { label: 'Прикормка: ' + state.currentGroundbait.name + ' (' + (state.gbPortions[state.currentGroundbait.id] || 0) + ' порц.)', action: 'nextGb' },
          { label: 'Поставить / убрать палатку (' + (state.ownedTent ? state.ownedTent.name : 'Не куплена') + ')', action: 'toggleTent' },
          { label: 'Взять зимний отцеп (спасение при зацепе: ' + (state.hasRetriever ? 'Есть' : 'Нет') + ')', action: 'useRetriever' }
        ];
      }
      const fishRows = state.sack.map((f, i) => ({
        label: (i + 1) + '. ' + f.name + ' — ' + f.weight.toFixed(3) + ' кг ' + (f.trophy === 'rare' ? '[РЕДКИЙ ТРОФЕЙ]' : (f.trophy === 'trophy' ? '[ТРОФЕЙ]' : '')),
        action: 'noop'
      }));
      return fishRows.length ? fishRows : [{ label: 'Садок пуст. Поймайте рыбу и снимите с крючка!', action: 'noop' }];
                                                                                 }
        if (mode === 'tackle') {
      if (tab === 0) return VIBS.slice(0, 18).map(v => ({ label: v.name + ' (' + v.weight + 'г)', price: v.price, item: v, cat: 'lure' }));
      if (tab === 1) return MORMYSHKI.slice(0, 18).map(m => ({ label: m.name + ' (' + m.weight + 'г)', price: m.price, item: m, cat: 'lure' }));
      if (tab === 2) return [...MONO_LINES, ...BRAID_LINES, ...LEADERS, ...TREBLES].map(l => ({ label: l.name, price: l.price, item: l, cat: 'tackle' }));
      if (tab === 3) return [...BAITS, ...PRO_GROUNDBAITS].map(b => ({ label: b.name + (b.quality ? ' [Кач. ' + b.quality + '/3]' : ''), price: b.price, item: b, cat: 'bait' }));
      return [
        ...EQUIPMENT.sonars.map(s => ({ label: 'Эхолот ' + s.name, price: s.price, item: s, cat: 'sonar' })),
        { label: 'Датчик «Эховизор» (отдельно для Практик 8/MAX)', price: 8900, item: { id: 'echovisor_sensor' }, cat: 'upgrade' },
        { label: 'Набор «Практик 8 PRO MAX + Эховизор»', price: 34900, item: { id: 'practik_pro_bundle' }, cat: 'bundle' },
        { label: 'Чехол-Унибокс + держатель датчика на лунку', price: 1350, item: { id: 'unibox_kit' }, cat: 'upgrade' },
        ...EQUIPMENT.tents.map(t => ({ label: t.name, price: t.price, item: t, cat: 'tent' })),
        ...EQUIPMENT.augers.map(a => ({ label: a.name, price: a.price, item: a, cat: 'auger' })),
        ...EQUIPMENT.boxes.map(b => ({ label: b.name, price: b.price, item: b, cat: 'box' })),
        ...EQUIPMENT.tools.map(tl => ({ label: tl.name, price: tl.price, item: tl, cat: 'tool' }))
      ];
    }

    if (mode === 'cafe') {
      if (tab === 0) {
        return CAFE_MENU.map(m => ({
          label: m.name + ' (+' + m.hunger + ' Гол, +' + m.energy + ' Энр, +' + m.warmth + ' Теп)',
          price: m.price,
          item: m,
          cat: 'food'
        }));
      }
      return cafeOrders.map((o, idx) => ({
        label: 'Заказ: ' + o.species + ' от ' + o.minKg.toFixed(2) + 'кг (' + o.progress + '/' + o.count + ' шт) — Награда ' + o.reward + ' ₽',
        action: 'deliverOrder',
        orderIdx: idx
      }));
    }

    if (mode === 'market') {
      const total = Math.round(state.sack.reduce((s, f) => s + f.price, 0) * state.currentBox.priceBonus);
      return [
        { label: 'Продать весь улов из садка (' + state.sack.length + ' шт) за +' + total + ' ₽', action: 'sellAll' },
        { label: 'Живцов в кане: ' + state.liveBaitCount + ' шт (используются для жерлиц)', action: 'noop' }
      ];
    }
    return [];
  }

  function render(state) {
    if (!group.visible || !mode) return;
    const titles = {
      box: 'РЫБОЛОВНЫЙ ЯЩИК — ИНВЕНТАРЬ И ОСНАСТКА (РР4)',
      tackle: 'РЫБОЛОВНЫЙ МАГАЗИН — СНАСТИ, ЭХОВИЗОР И ПАЛАТКИ',
      cafe: 'КАФЕ «У ЛУНКИ» — ГОРЯЧАЯ ЕДА И ДОСКА ЗАКАЗОВ',
      market: 'РЫБНЫЙ РЫНОК — ПРИЁМ УЛОВА'
    };
    const tabsByMode = {
      box: ['Оснастка РР4', 'Эхолот / Прикормка', 'Садок (' + state.sack.length + ')'],
      tackle: ['Вибы / Раттлины', 'Мормышки', 'Лески / Поводки', 'Наживки / Прикорм', 'Эхолоты / Палатки'],
      cafe: ['Меню кафе', 'Доска заказов РР4'],
      market: ['Продажа улова']
    };

    ctx.fillStyle = '#09111e';
    ctx.fillRect(0, 0, 768, 512);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 760, 504);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6, 6, 756, 52);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(titles[mode], 20, 38);

    ctx.fillStyle = '#4ade80';
    ctx.textAlign = 'right';
    ctx.fillText(state.money + ' ₽', 745, 38);

    const tabs = tabsByMode[mode] || [];
    ctx.textAlign = 'center';
    tabs.forEach((tName, i) => {
      const w = 740 / tabs.length;
      const x = 14 + i * w;
      ctx.fillStyle = i === tab ? '#0284c7' : '#1e293b';
      ctx.fillRect(x, 66, w - 6, 36);
      ctx.fillStyle = i === tab ? '#ffffff' : '#94a3b8';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(tName, x + (w - 6) / 2, 89);
    });

    const list = getCurrentList(state);
    const maxRows = 8;
    const startIdx = Math.max(0, Math.min(cursor - 3, Math.max(0, list.length - maxRows)));
    ctx.textAlign = 'left';

    for (let r = 0; r < maxRows; r++) {
      const idx = startIdx + r;
      if (idx >= list.length) break;
      const row = list[idx];
      const y = 116 + r * 42;
      const selected = idx === cursor;

      ctx.fillStyle = selected ? '#1d4ed8' : 'rgba(30, 41, 59, 0.7)';
      ctx.fillRect(16, y, 736, 36);
      ctx.fillStyle = selected ? '#ffffff' : '#e2e8f0';
      ctx.font = selected ? 'bold 17px sans-serif' : '16px sans-serif';
      ctx.fillText(row.label, 28, y + 24);

      if (row.price !== undefined) {
        ctx.fillStyle = state.money >= row.price ? '#facc15' : '#f87171';
        ctx.textAlign = 'right';
        ctx.fillText(row.price + ' ₽', 736, y + 24);
        ctx.textAlign = 'left';
      }
    }

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6, 464, 756, 42);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('[Стик Вверх/Вниз] Выбор   •   [Стик Влево/Вправо] Вкладка   •   [Курок] Купить / Выбрать   •   [B / Y] Закрыть', 384, 490);

    tex.needsUpdate = true;
  }

  return {
    group,
    isOpen: () => group.visible,
    getMode: () => mode,
    open,
    close,
    moveCursor: (dir) => { cursor = Math.max(0, cursor + dir); },
    switchTab: (dir, tabCount) => { tab = (tab + dir + tabCount) % tabCount; cursor = 0; },
    getSelectedItem: (state) => {
      const list = getCurrentList(state);
      if (cursor >= list.length) cursor = Math.max(0, list.length - 1);
      return list[cursor] || null;
    },
    cafeOrders,
    render
  };
}
// ==================== 4. СМАРТФОН РЫБОЛОВА (ПОГОДА, БИОМЕТРИЯ, КАРТА ГЛУБИН И БУДИЛЬНИК) ====================
    openSmartphone() {
        this.openModal('Смартфон рыболова');
        const phone = this.game.phone;
        const forecast = phone.getWeatherForecast();
        const bio = phone.getBiometricsReport(this.game.survival.state);

        const makeTab = (label, fn, active = false) => {
            const b = document.createElement('button');
            b.className = `cat-btn ${active ? 'active' : ''}`;
            b.textContent = label;
            b.onclick = () => {
                this.sidebar.querySelectorAll('.cat-btn').forEach(x => x.classList.remove('active'));
                b.classList.add('active');
                fn();
            };
            this.sidebar.appendChild(b);
        };

        const renderWeatherAndBio = () => {
            this.content.innerHTML = `
                <div class="item-card">
                    <h4>Погода и Барометр</h4>
                    <div class="item-specs">
                        Сейчас: <b>${forecast.currentName}</b><br>
                        Температура: <b>${forecast.temp}</b><br>
                        Давление: <b>${forecast.pressure}</b><br>
                        Ветер: <b>${forecast.wind}</b>
                    </div>
                </div>
                <div class="item-card">
                    <h4>Состояние организма</h4>
                    <div class="item-specs">
                        Тепло тела: <b>${bio.warmth}</b><br>
                        Силы (Выносливость): <b>${bio.stamina}</b><br>
                        Сытость: <b>${bio.hunger}</b><br>
                        Усталость: <b>${bio.fatigue}</b><br>
                        Перчатки: <b>${bio.glovesStatus}</b>
                    </div>
                </div>
            `;
        };

        const renderAlarm = () => {
            this.content.innerHTML = `
                <div class="item-card" style="grid-column:1/-1;">
                    <h4>Будильник и сон на раскладушке в палатке-кубе</h4>
                    <div class="item-specs">
                        Установите час пробуждения (если в палатке установлена раскладушка и затоплена печь).
                        Во время сна возможны ночные поклевки леща на оставленную удочку и сработки флажков жерлиц!
                    </div>
                    <div style="display:flex; gap:10px; margin-top:12px; flex-wrap:wrap;">
                        <button class="btn-action" data-h="4">Спать до 04:00 (Утро / Рассвет)</button>
                        <button class="btn-action" data-h="8">Спать до 08:00 (Зарыбление / Окунь)</button>
                        <button class="btn-action" data-h="20">Спать до 20:00 (Ночной Налим / Лещ)</button>
                    </div>
                </div>
            `;
            this.content.querySelectorAll('button').forEach(btn => {
                btn.onclick = () => {
                    const h = Number(btn.dataset.h);
                    if (this.game.survival.sleepUntilAlarm(h, this.game.player.position, this.game.fishing)) {
                        this.closeModal();
                    }
                };
            });
        };

        const renderBathymetryMap = () => {
            const hasMap = this.game.inventory.some(i => i.itemId === 'depth_map_item') ||
                this.game.getEquippedItem('equippedSonar')?.hasGPS;
            if (!hasMap) {
                this.content.innerHTML = `<div class="item-card" style="grid-column:1/-1;"><h4>Карта глубин недоступна</h4><div class="item-specs">Купите «Батиметрическую карту глубин» в магазине или эхолот «Практик 8 МАКС».</div></div>`;
                return;
            }
            this.content.innerHTML = `
                <div class="item-card" style="grid-column:1/-1;">
                    <h4>Батиметрическая карта глубин (${LOCATIONS_DATA[this.game.world.currentLocId].name})</h4>
                    <canvas id="bathy-canvas" width="460" height="280" style="width:100%; border-radius:6px; border:1px solid #355068;"></canvas>
                    <div class="item-specs" style="margin-top:8px;">
                        <span style="color:#ef5350;">■ Мель (0.8–1.8 м)</span> &nbsp;
                        <span style="color:#ffee58;">■ Свал/Бровка (2–3.5 м)</span> &nbsp;
                        <span style="color:#42a5f5;">■ Плес (4–5.5 м)</span> &nbsp;
                        <span style="color:#1565c0;">■ Русловая яма (6–18 м)</span> &nbsp;
                        <span style="color:#00e676;">● Вы</span>
                    </div>
                </div>
            `;
            const c = document.getElementById('bathy-canvas');
            const ctx = c.getContext('2d');
            const p = this.game.player.position;
            const span = 220;
            for (let py = 0; py < c.height; py += 4) {
                for (let px = 0; px < c.width; px += 4) {
                    const wx = p.x + ((px / c.width) - 0.5) * span * 2;
                    const wz = p.z + ((py / c.height) - 0.5) * span * 2;
                    const h = this.game.world.getTerrainHeight(wx, wz);
                    if (h > 0.02) {
                        ctx.fillStyle = '#3b4d3b';
                    } else {
                        const d = this.game.world.getDepthAt(wx, wz);
                        ctx.fillStyle = d < 1.9 ? '#e53935' : (d < 3.6 ? '#fdd835' : (d < 5.8 ? '#29b6f6' : '#0d47a1'));
                    }
                    ctx.fillRect(px, py, 4, 4);
                }
            }
            ctx.fillStyle = '#00e676';
            ctx.beginPath();
            ctx.arc(c.width / 2, c.height / 2, 5, 0, Math.PI * 2);
            ctx.fill();
        };

        makeTab('Погода и Биометрия', renderWeatherAndBio, true);
        makeTab('Батиметрия (Глубины)', renderBathymetryMap, false);
        makeTab('Будильник (Сон)', renderAlarm, false);
        renderWeatherAndBio();
    }

    // ==================== 5. РЫБОЛОВНЫЙ ЯЩИК, ВЕРСТАК ТРОФЕЕВ И СПРАВОЧНИК РУКАМИ ====================
    openTackleBox() {
        this.openModal('Рыболовный ящик, Снасти и Экипировка');

        const renderItems = () => {
            this.content.innerHTML = '';
            for (const entry of this.game.inventory) {
                const item = entry.customData || ITEMS_CATALOG.find(i => i.id === entry.itemId);
                if (!item || entry.count <= 0) continue;

                const card = document.createElement('div');
                card.className = 'item-card';
                card.innerHTML = `
                    <div>
                        <h4>${item.name} (x${entry.count})</h4>
                        <div class="item-specs">${item.desc || ''}</div>
                    </div>
                    <div class="item-footer">
                        <span class="item-price">${item.category}</span>
                        <button class="btn-action">Выбрать / Использовать</button>
                    </div>
                `;
                card.querySelector('button').onclick = () => {
                    this.game.useOrEquipItem(item, entry);
                    renderItems();
                };
                this.content.appendChild(card);
            }
        };

        renderItems();
    }

    openGuideManual() {
        this.openModal('Справочник рыбака — Обучение действиям руками (ПК и VR)');
        const guides = [
            {
                title: '1. Бурение, очистка и замерзание лунок',
                text: 'Нажмите [B] (или прокрутите ледобур руками в VR) для бурения лунки. На морозе открытая лунка постепенно покрывается коркой льда — очищайте её черпаком [C]. Чтобы бур стоял на льду и не примерзал ножами, вкрутите его на пол-оборота.'
            },
            {
                title: '2. Сброс приманки и проводка рукой',
                text: 'Нажмите [F] (курок сброса на катушке DAYO Ice Tiger) — шпуля расцепится, и приманка сама сползет ко дну с автостопом (повторное нажатие остановит вполводы). Двигайте мышью/рукой вверх-вниз для игры мормышкой или потяжки виба.'
            },
            {
                title: '3. Установка и взвод 5 видов жерлиц',
                text: 'Пробурите лунку, выберите жерлицу в ящике (Белорусскую, Щуковку, Дисковую, Спорт или самодельную Вицу из ветки ивы), насадите живца из 5-л бутылки/канны и согните пружину флажка за край катушки.'
            },
            {
                title: '4. Крафт виц, готовка на печи и трофеи',
                text: 'С охотничьим ножом подойдите к ивняку на берегу или острове Тошни, чтобы вырезать вицу. Пойманную рыбу можно убрать в канну/садок, оставить мерзнуть на льду или разделать на филе (с сохранением головы для сушки на медальон из сруба).'
            }
        ];
        for (const g of guides) {
            const card = document.createElement('div');
            card.className = 'item-card';
            card.innerHTML = `<h4>${g.title}</h4><div class="item-specs">${g.text}</div>`;
            this.content.appendChild(card);
        }
    }
}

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

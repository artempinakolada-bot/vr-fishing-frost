// База снастей, снаряжения, прикормок, еды и рыб в стиле РР4 (реальные цены в ₽)

export const MORM_SHAPES = [
  { name: 'Уралка вольфрам', basePrice: 160, w: 0.6 },
  { name: 'Дробинка вольфрам', basePrice: 140, w: 0.45 },
  { name: 'Овсинка вольфрам', basePrice: 150, w: 0.5 },
  { name: 'Чёртик вольфрам', basePrice: 220, w: 0.9, bezmotylka: true },
  { name: 'Коза вольфрам', basePrice: 210, w: 0.85, bezmotylka: true },
  { name: 'Гвоздешарик латунь', basePrice: 240, w: 0.8, bezmotylka: true },
  { name: 'Гвоздекубик хамелеон', basePrice: 260, w: 0.95, bezmotylka: true },
  { name: 'Муравей вольфрам', basePrice: 175, w: 0.7 },
  { name: 'Банан свинцовый', basePrice: 85, w: 1.4 },
  { name: 'Нимфа глубинная', basePrice: 195, w: 2.2 }
];

const MORM_COLORS = [
  { name: 'Золото', hex: 0xfacc15, mult: 1.0 },
  { name: 'Серебро', hex: 0xe2e8f0, mult: 1.0 },
  { name: 'Медь', hex: 0xd97706, mult: 1.05 },
  { name: 'Чёрный никель', hex: 0x1e293b, mult: 1.1 },
  { name: 'Кислота UV', hex: 0x84cc16, mult: 1.15 }
];

// 50 мормышек разных форм, весов и расцветок
export const MORMYSHKI = [];
MORM_SHAPES.forEach((sh, si) => {
  MORM_COLORS.forEach((col, ci) => {
    const weight = +(sh.w * (0.8 + ci * 0.25)).toFixed(2);
    const hook = weight < 0.6 ? 18 : (weight < 1.1 ? 16 : (weight < 1.8 ? 14 : 12));
    MORMYSHKI.push({
      id: `morm_${si}_${ci}`,
      type: 'morm',
      name: `${sh.name} (${col.name})`,
      weight,
      hookSize: hook,
      color: col.hex,
      bezmotylka: !!sh.bezmotylka,
      price: Math.round(sh.basePrice * col.mult + weight * 25)
    });
  });
});

// 50 вибов и раттлинов разных размеров и расцветок
const VIB_MODELS = [
  { name: 'Виб Slim 55мм', len: 55, weight: 10, basePrice: 480, hook: '№8' },
  { name: 'Раттлин Rattle 65мм', len: 65, weight: 15, basePrice: 590, hook: '№6' },
  { name: 'Виб Bay 70мм', len: 70, weight: 18, basePrice: 890, hook: '№6' },
  { name: 'Виб Mad 80мм', len: 80, weight: 24, basePrice: 1350, hook: '№4' },
  { name: 'Виб Narval 85мм', len: 85, weight: 28, basePrice: 780, hook: '№4' },
  { name: 'Раттлин Heavy 90мм', len: 90, weight: 32, basePrice: 1150, hook: '№2' },
  { name: 'Виб Trophy 95мм', len: 95, weight: 36, basePrice: 1690, hook: '№2' },
  { name: 'Виб Deep 105мм', len: 105, weight: 42, basePrice: 1950, hook: '№1/0' },
  { name: 'Раттлин Silent 75мм', len: 75, weight: 20, basePrice: 980, hook: '№4' },
  { name: 'Виб Perch 60мм', len: 60, weight: 12, basePrice: 540, hook: '№8' }
];

const VIB_COLORS = [
  { name: 'Попугай', hex: 0x22c55e, mult: 1.1 },
  { name: 'Клоун', hex: 0xf97316, mult: 1.05 },
  { name: 'Битое стекло', hex: 0x38bdf8, mult: 1.15 },
  { name: 'Натуралка', hex: 0x94a3b8, mult: 1.0 },
  { name: 'Мат Тайгер', hex: 0xa3e635, mult: 1.1 }
];

export const VIBS = [];
VIB_MODELS.forEach((vm, vi) => {
  VIB_COLORS.forEach((vc, ci) => {
    VIBS.push({
      id: `vib_${vi}_${ci}`,
      type: 'vib',
      name: `${vm.name} «${vc.name}»`,
      lengthMm: vm.len,
      weight: vm.weight,
      color: vc.hex,
      defaultTreble: vm.hook,
      price: Math.round(vm.basePrice * vc.mult)
    });
  });
});

// 5 монофильных лесок
export const MONO_LINES = [
  { id: 'mono_008', type: 'line', kind: 'mono', name: 'Леска «Снасти Здрасьте!» 0.08мм', diam: 0.08, maxKg: 0.9, price: 290 },
  { id: 'mono_010', type: 'line', kind: 'mono', name: 'Леска «Снасти Здрасьте!» 0.10мм', diam: 0.10, maxKg: 1.4, price: 320 },
  { id: 'mono_012', type: 'line', kind: 'mono', name: 'Леска «Снасти Здрасьте!» 0.12мм', diam: 0.12, maxKg: 2.1, price: 340 },
  { id: 'mono_016', type: 'line', kind: 'mono', name: 'Леска Bream Master 0.16мм', diam: 0.16, maxKg: 3.6, price: 380 },
  { id: 'mono_025', type: 'line', kind: 'mono', name: 'Леска Pike Winter 0.25мм', diam: 0.25, maxKg: 6.8, price: 450 }
];

// 5 плетёных шнуров PE
export const BRAID_LINES = [
  { id: 'braid_010', type: 'line', kind: 'braid', name: 'Шнур Ice PE 0.10мм', diam: 0.10, maxKg: 5.4, price: 1150 },
  { id: 'braid_013', type: 'line', kind: 'braid', name: 'Шнур Ice PE 0.13мм', diam: 0.13, maxKg: 7.8, price: 1290 },
  { id: 'braid_016', type: 'line', kind: 'braid', name: 'Шнур Zander PE 0.16мм', diam: 0.16, maxKg: 10.5, price: 1450 },
  { id: 'braid_019', type: 'line', kind: 'braid', name: 'Шнур Deep PE 0.19мм', diam: 0.19, maxKg: 13.8, price: 1650 },
  { id: 'braid_023', type: 'line', kind: 'braid', name: 'Шнур Trophy PE 0.23мм', diam: 0.23, maxKg: 17.5, price: 1890 }
];

// 3 вида поводков в популярных диаметрах
export const LEADERS = [
  { id: 'fl_012', kind: 'fluorocarbon', name: 'Флюр «Снасти Здрасьте!» 0.12мм (5 шт)', diam: 0.12, maxKg: 1.5, biteResistant: false, stealth: 0.98, qty: 5, price: 240 },
  { id: 'fl_016', kind: 'fluorocarbon', name: 'Флюр «Снасти Здрасьте!» 0.16мм (5 шт)', diam: 0.16, maxKg: 2.6, biteResistant: false, stealth: 0.95, qty: 5, price: 260 },
  { id: 'fl_030', kind: 'fluorocarbon', name: 'Флюр «Снасти Здрасьте!» 0.30мм (3 шт)', diam: 0.30, maxKg: 6.8, biteResistant: false, stealth: 0.88, qty: 3, price: 320 },
  { id: 'fl_050', kind: 'fluorocarbon', name: 'Флюр «Снасти Здрасьте!» 0.50мм (2 шт)', diam: 0.50, maxKg: 15.5, biteResistant: true, stealth: 0.78, qty: 2, price: 420 },
  { id: 'ti_020', kind: 'titanium', name: 'Титан 0.20мм (2 шт)', diam: 0.20, maxKg: 7.5, biteResistant: true, stealth: 0.85, qty: 2, price: 490 },
  { id: 'ti_025', kind: 'titanium', name: 'Титан 0.25мм (2 шт)', diam: 0.25, maxKg: 11.5, biteResistant: true, stealth: 0.82, qty: 2, price: 540 },
  { id: 'ti_030', kind: 'titanium', name: 'Титан 0.30мм (2 шт)', diam: 0.30, maxKg: 15.5, biteResistant: true, stealth: 0.78, qty: 2, price: 590 },
  { id: 'st_025', kind: 'steel', name: 'Сталь струна 0.25мм (5 шт)', diam: 0.25, maxKg: 8.5, biteResistant: true, stealth: 0.72, qty: 5, price: 180 },
  { id: 'st_030', kind: 'steel', name: 'Сталь 7x7 0.30мм (5 шт)', diam: 0.30, maxKg: 12.5, biteResistant: true, stealth: 0.68, qty: 5, price: 220 },
  { id: 'st_038', kind: 'steel', name: 'Сталь 7x7 0.38мм (5 шт)', diam: 0.38, maxKg: 18.0, biteResistant: true, stealth: 0.62, qty: 5, price: 260 }
];

// Сменные тройники для вибов и жерлиц
export const TREBLES = [
  { id: 'tr_8', size: '№8', name: 'Тройники Owner №8 (6 шт)', maxKg: 4.5, dropBonus: 1.0, qty: 6, price: 340 },
  { id: 'tr_6', size: '№6', name: 'Тройники Owner №6 (6 шт)', maxKg: 7.0, dropBonus: 1.0, qty: 6, price: 360 },
  { id: 'tr_4', size: '№4', name: 'Тройники Owner №4 (5 шт)', maxKg: 10.5, dropBonus: 1.0, qty: 5, price: 390 },
  { id: 'tr_2', size: '№2', name: 'Тройники Усиленные №2 (5 шт)', maxKg: 15.0, dropBonus: 1.0, qty: 5, price: 420 },
  { id: 'tr_6_drop', size: '№6', name: 'Тройники с каплей UV №6 (4 шт)', maxKg: 7.0, dropBonus: 1.22, qty: 4, price: 450 },
  { id: 'tr_4_drop', size: '№4', name: 'Тройники с каплей UV №4 (4 шт)', maxKg: 10.5, dropBonus: 1.22, qty: 4, price: 480 }
];

// Насадки и прикормки
export const BAITS = [
  { id: 'motyl', name: 'Мотыль крупный (30 шт)', qty: 30, price: 120 },
  { id: 'oparysh', name: 'Опарыш белый/красный (40 шт)', qty: 40, price: 90 },
  { id: 'worm', name: 'Червь навозный (25 шт)', qty: 25, price: 110 },
  { id: 'repeynik', name: 'Репейная моль (30 шт)', qty: 30, price: 140 },
  { id: 'mormysh_bait', name: 'Мормыш живой (30 шт)', qty: 30, price: 160 },
  { id: 'fish_cut', name: 'Кусочки рыбы (15 шт)', qty: 15, price: 150 },
  { id: 'live_bait', name: 'Живец карась/плотва (5 шт)', qty: 5, price: 250 }
];

export const GROUNDBAITS = [
  { id: 'gb_bream', name: 'Прикормка Зимний Лещ (1 кг)', portions: 5, target: ['Лещ', 'Подлещик'], price: 240 },
  { id: 'gb_roach', name: 'Прикормка Плотва-Мотыль (1 кг)', portions: 5, target: ['Плотва', 'Уклейка', 'Сиг'], price: 220 },
  { id: 'gb_univ', name: 'Прикормка Универсальная мотыльная', portions: 5, target: ['Лещ', 'Плотва', 'Окунь', 'Подлещик'], price: 260 }
];

// Снаряжение: ледобуры, ящики, палатки, эхолоты, инструменты
export const EQUIPMENT = {
  augers: [
    { id: 'aug_110', name: 'Ледобур Тонар 110 мм', diamMm: 110, maxFishKg: 2.2, energyCost: 11, color: 0x1d4ed8, price: 2600 },
    { id: 'aug_150', name: 'Ледобур Буран 150 мм', diamMm: 150, maxFishKg: 5.5, energyCost: 15, color: 0xdc2626, price: 4300 },
    { id: 'aug_180', name: 'Ледобур Титан 180 мм', diamMm: 180, maxFishKg: 20.0, energyCost: 9, color: 0xcbd5e1, price: 12900 }
  ],
  boxes: [
    { id: 'box_10', name: 'Ящик зимний 10 л', capKg: 8, priceBonus: 1.0, scale: 0.9, price: 1800 },
    { id: 'box_19', name: 'Ящик Спутник 19 л', capKg: 16, priceBonus: 1.12, scale: 1.05, price: 3400 },
    { id: 'box_30', name: 'Термоящик 30 л', capKg: 28, priceBonus: 1.25, scale: 1.22, price: 5900 }
  ],
  tents: [
    { id: 'tent_small', name: 'Палатка-автомат «Восьмёрка»', size: 1.5, warmRate: 1.2, price: 2900 },
    { id: 'tent_cube', name: 'Палатка-куб утеплённая 2.2×2.2м', size: 2.2, warmRate: 2.5, price: 16500 }
  ],
  sonars: [
    { id: 'sonar_6m', name: 'Практик 6М', color: 0xf97316, price: 12500 },
    { id: 'sonar_8', name: 'Практик 8', color: 0x0ea5e9, price: 21900 },
    { id: 'sonar_8max', name: 'Практик 8 MAX', color: 0x22c55e, price: 27900 },
    { id: 'sonar_panoptix', name: 'Garmin Panoptix LiveScope', color: 0x1e293b, price: 165000 }
  ],
  tools: [
    { id: 'skimmer', name: 'Шумовка для льда', price: 350 },
    { id: 'bloodworm_scoop', name: 'Черпак для мотыля', price: 850 },
    { id: 'lure_retriever', name: 'Отцеп зимний (100% спасение)', price: 950 },
    { id: 'tip_up', name: 'Жерлица оснащённая (1 шт)', price: 380 },
    { id: 'livewell_can', name: 'Кан для живца (10 л)', price: 1100 },
    { id: 'feeder_cone', name: 'Кормушка-самосвал', price: 420 },
    { id: 'gaff', name: 'Багор зимний телескопический', price: 690 }
  ]
};
// Меню прибрежного кафе
export const CAFE_MENU = [
  { id: 'tea', name: 'Горячий чай в термосе', hunger: 5, energy: 15, warmth: 45, price: 110 },
  { id: 'coffee', name: 'Кофе с молоком', hunger: 8, energy: 25, warmth: 35, price: 150 },
{ id: 'sandwiches', name: 'Бутерброды с салом и хлебом', hunger: 35, energy: 15, warmth: 10, price: 190 },
{ id: 'ukha', name: 'Горячая уха по-рыбацки', hunger: 65, energy: 35, warmth: 55, price: 340 },
{ id: 'pelmeni', name: 'Пельмени домашние со сметаной', hunger: 80, energy: 45, warmth: 45, price: 390 }
];
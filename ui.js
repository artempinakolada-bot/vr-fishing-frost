// ui.js — Интерфейс магазинов с продавцами, рыболовного ящика, смартфона, карты глубин, кухни и справочника
import { ITEMS_CATALOG, COOKING_RECIPES, generateBulletinOffers } from './catalog.js';
import { LOCATIONS_DATA } from './world.js';

export class UIManager {
    constructor(game) {
        this.game = game;
        this.modal = document.getElementById('modal-window');
        this.modalTitle = document.getElementById('modal-title');
        this.modalBalance = document.getElementById('modal-balance');
        this.sidebar = document.getElementById('modal-sidebar');
        this.content = document.getElementById('modal-content');
        this.notifContainer = document.getElementById('notifications');

        this.isOpen = false;
        this.bulletinOffers = generateBulletinOffers();

        document.getElementById('modal-close')?.addEventListener('click', () => this.closeModal());
    }

    notify(text) {
        if (!this.notifContainer) return;
        const el = document.createElement('div');
        el.className = 'notif-item';
        el.textContent = text;
        this.notifContainer.appendChild(el);
        setTimeout(() => {
            el.style.opacity = '0';
            setTimeout(() => el.remove(), 350);
        }, 4200);
    }

    updateHUD() {
        const w = this.game.world;
        const surv = this.game.survival.state;
        const pos = this.game.player.position;

        const hh = String(Math.floor(w.timeOfDay)).padStart(2, '0');
        const mm = String(Math.floor((w.timeOfDay % 1) * 60)).padStart(2, '0');
        document.getElementById('hud-time').textContent = `День ${w.dayCount}, ${hh}:${mm}`;
        document.getElementById('hud-weather').textContent = w.weather.name;
        document.getElementById('hud-temp').textContent = `${w.weather.temperature > 0 ? '+' : ''}${w.weather.temperature}°C`;
        document.getElementById('hud-pressure').textContent = `${w.weather.pressure} мм`;

        const depth = w.getDepthAt(pos.x, pos.z);
        document.getElementById('hud-depth').textContent = depth > 0 ? `${depth.toFixed(1)} м` : 'Берег';
        document.getElementById('hud-money').textContent = `${this.game.money.toLocaleString('ru-RU')} ₽`;

        document.getElementById('val-warmth').textContent = `${Math.round(surv.warmth)}%`;
        document.getElementById('bar-warmth').style.width = `${surv.warmth}%`;
        document.getElementById('val-stamina').textContent = `${Math.round(surv.stamina)}%`;
        document.getElementById('bar-stamina').style.width = `${surv.stamina}%`;

        const frost = document.getElementById('frost-overlay');
        if (frost) frost.style.opacity = surv.warmth < 45 ? ((45 - surv.warmth) / 45) * 0.85 : 0;

        // Индикатор натяжения лески при вываживании или глухом зацепе
        const tPanel = document.getElementById('tension-panel');
        const tackle = this.game.fishing.tackle;
        if (tackle.hookedFish || tackle.isSnagged) {
            tPanel.style.display = 'flex';
            document.getElementById('tension-fill').style.width = `${Math.min(100, tackle.lineTension * 100)}%`;
            document.getElementById('tactile-status').textContent = tackle.isSnagged
                ? 'ЗАЦЕП ЗА КОРЯГУ! Нажмите [U] чтобы спустить отцеп'
                : `Фрикцион: ${tackle.dragSetting.toFixed(1)} кг | Осталось лески: ${tackle.lineOut.toFixed(1)} м`;
        } else {
            tPanel.style.display = 'none';
        }

        // Инфо о текущей снасти в руках
        const rod = this.game.getEquippedItem('equippedRod');
        const lure = this.game.getEquippedItem('equippedLure');
        const line = this.game.getEquippedItem('equippedLine');
        document.getElementById('active-rod').textContent = rod ? rod.name : 'Руки свободны';
        document.getElementById('active-lure').textContent = lure
            ? `${lure.name} ${tackle.baitOnHook ? `[+ ${tackle.baitOnHook}]` : ''}`
            : 'Приманка: нет';
        document.getElementById('active-line').textContent =
            `Леска: ${line ? line.diameter + ' мм' : '--'} | Спуск: ${tackle.lureDepth.toFixed(2)} м | Перчатки: ${surv.glovesOff ? 'СНЯТЫ' : 'Надеты'}`;
    }

    openModal(title) {
        this.isOpen = true;
        this.modal.style.display = 'flex';
        this.modalTitle.textContent = title;
        this.modalBalance.textContent = `Баланс: ${this.game.money.toLocaleString('ru-RU')} ₽`;
        this.sidebar.innerHTML = '';
        this.content.innerHTML = '';
        if (document.pointerLockElement) document.exitPointerLock();
    }

    closeModal() {
        this.isOpen = false;
        this.modal.style.display = 'none';
    }

    // ==================== 1. МАГАЗИНЫ (СЕЛЬМАГ, СУПЕРМАРКЕТ, ЕГЕРЬ, ИНСТРУМЕНТЫ, ПРОДУКТЫ, КОФЕЙНЯ) ====================
    openShop(shopType) {
        const shopMeta = {
            shop_selmag: {
                title: 'Сельмаг «У Причала» — Продавец: Дядя Коля',
                quote: '«Здорово! Если на меляк за окунем пошел — бери мотыля и мормышку полегче. На 0.20 плотва нынче капризничает.»',
                filter: i => i.shopType === 'selmag' || i.shopType === 'all_fishing'
            },
            shop_supermarket: {
                title: 'Супермаркет «ТРОФЕЙ» — Консультант Денис',
                quote: '«Добро пожаловать! В наличии оригиналы Madness, Narval, спиннинги BAT Ice Flex 77, Практик 8 МАКС и Panoptix LiveScope.»',
                filter: i => i.shopType === 'supermarket' || i.shopType === 'all_fishing'
            },
            shop_eger: {
                title: 'Лавка Егеря Степаныча (р. Тошня, Вологодская обл.)',
                quote: '«Налим с темнотой на бровку у острова выходит. Бери стукалку с фосфором и свежую тюльку, не прогадаешь.»',
                filter: i => i.shopType === 'all_fishing' || i.shopType === 'selmag'
            },
            shop_trout: {
                title: 'Рыболовный Бутик «Княжий Яр» — Спортсмен Артем',
                quote: '«Утренний запуск в 09:00! После запуска форель рвет вибы "битое стекло", а сиг берет на тонкую леску вполводы.»',
                filter: i => i.shopType === 'supermarket' || i.shopType === 'all_fishing'
            },
            shop_tools: {
                title: '«Тайга-Инструмент и Быт» — Мастер Геннадий Иванович',
                quote: '«Для ночевки на Тошне бери печь-пошехонку, вязанку березовых поленьев, раскладушку и котелок. И нож не забудь — вицы резать.»',
                filter: i => i.shopType === 'tools_shop'
            },
            shop_grocery: {
                title: '«Продукты и Хлеб» — Продавец Галина',
                quote: '«Возьмите тушенку, макароны, картошку на уху и соль — на печи в палатке горячее сварите, сразу согреетесь!»',
                filter: i => i.shopType === 'grocery'
            }
        };

        if (shopType === 'shop_cafe') {
            this._openCafeModal();
            return;
        }

        const cfg = shopMeta[shopType] || shopMeta.shop_selmag;
        this.openModal(cfg.title);

        const items = ITEMS_CATALOG.filter(cfg.filter);
        const categories = [...new Set(items.map(i => i.category))];

        const renderCategory = (cat) => {
            this.content.innerHTML = `<div style="grid-column:1/-1; background:rgba(41,182,246,0.12); padding:12px; border-radius:6px; color:#b3e5fc; font-style:italic;">${cfg.quote}</div>`;
            const filtered = cat === 'all' ? items : items.filter(i => i.category === cat);
            for (const item of filtered) {
                const card = document.createElement('div');
                card.className = 'item-card';
                card.innerHTML = `
                    <div>
                        <h4>${item.name}</h4>
                        <div class="item-specs">${item.desc}</div>
                    </div>
                    <div class="item-footer">
                        <span class="item-price">${item.price.toLocaleString('ru-RU')} ₽</span>
                        <button class="btn-action" ${this.game.money < item.price ? 'disabled' : ''}>Купить</button>
                    </div>
                `;
                card.querySelector('button').addEventListener('click', () => {
                    if (this.game.buyItem(item)) renderCategory(cat);
                });
                this.content.appendChild(card);
            }
        };

        const allBtn = document.createElement('button');
        allBtn.className = 'cat-btn active';
        allBtn.textContent = 'Все товары отдела';
        allBtn.onclick = () => renderCategory('all');
        this.sidebar.appendChild(allBtn);

        const catNames = {
            rod_heavy: 'Зимние спиннинги',
            rod_morm: 'Мормышечные удочки',
            reel: 'Катушки и мульты',
            lure_heavy: 'Вибы, Балансиры, Стукалки',
            mormyshka: 'Мормышки и Безмотылки',
            tipup: 'Жерлицы (5 видов)',
            hooks: 'Сменные крючки',
            line: 'Лески и Шнуры',
            leader: 'Поводки',
            auger: 'Ледобуры и Ножи',
            tent: 'Палатки-кубы и зонты',
            stove: 'Печи и теплообменники',
            camp_bed: 'Раскладушки',
            fuel: 'Поленья и топливо',
            power_tool: 'Шуруповерты и Генераторы',
            tool: 'Ножи, Топоры, Багры, Отцепы',
            sonar: 'Эхолоты Практик',
            gadget: 'Камеры и Panoptix',
            suit: 'Комбинезоны',
            bait: 'Насадки и Живец',
            groundbait: 'Прикормки DUNAEV',
            food_raw: 'Продукты для готовки',
            food_ready: 'Готовый перекус'
        };

        for (const c of categories) {
            const btn = document.createElement('button');
            btn.className = 'cat-btn';
            btn.textContent = catNames[c] || c;
            btn.onclick = () => {
              this.sidebar.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
btn.classList.add('active');
renderCategory(c);
};
this.sidebar.appendChild(btn);
}
renderCategory('all');
    }
                     <span class="item-price">${m.price} ₽</span>
                    <button class="btn-action" ${this.game.money < m.price ? 'disabled' : ''}>Заказать</button>
                </div>
            `;
            card.querySelector('button').onclick = () => {
                if (this.game.money < m.price) return;
                this.game.money -= m.price;
                const s = this.game.survival.state;
                s.warmth = Math.min(100, s.warmth + m.warmth);
                s.stamina = Math.min(100, s.stamina + m.stamina);
                s.hunger = Math.min(100, s.hunger + m.hunger);
                if (m.thermos) s.thermosCharges = 4;
                this.notify(`Вы заказали: ${m.name}`);
                this._openCafeModal();
            };
            this.content.appendChild(card);
        }
    }

    // ==================== 2. ДОСКА ОБЪЯВЛЕНИЙ, ТУРНИРЫ И ПЕРЕЕЗД НА ДРУГИЕ ВОДОЕМЫ ====================
    openBulletinAndTravel() {
        this.openModal('Почта / Барахолка редких снастей / Переезд на водоемы');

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

        const renderBulletin = () => {
            this.content.innerHTML = '';
            for (const offer of this.bulletinOffers) {
                const card = document.createElement('div');
                card.className = 'item-card';
                card.innerHTML = `
                    <div>
                        <h4 style="color:#ffd54f;">${offer.title}</h4>
                        <div class="item-specs">Продавец: ${offer.seller}<br>${offer.desc}</div>
                    </div>
                    <div class="item-footer">
                        <span class="item-price">${offer.price.toLocaleString('ru-RU')} ₽</span>
                        <button class="btn-action" ${this.game.money < offer.price ? 'disabled' : ''}>Выкупить на почте</button>
                    </div>
                `;
                card.querySelector('button').onclick = () => {
                    if (this.game.money < offer.price) return;
                    this.game.money -= offer.price;
                    this.game.addInventoryItem(offer.rewardItem.id, 1, offer.rewardItem);
                    this.bulletinOffers = this.bulletinOffers.filter(o => o.id !== offer.id);
                    this.notify(`Посылка получена на почте: ${offer.rewardItem.name}!`);
                    renderBulletin();
                };
                this.content.appendChild(card);
            }
        };

        const renderTravel = () => {
            this.content.innerHTML = '';
            for (const loc of Object.values(LOCATIONS_DATA)) {
                const isCurrent = this.game.world.currentLocId === loc.id;
                const card = document.createElement('div');
                card.className = 'item-card';
                card.innerHTML = `
                    <div>
                        <h4>${loc.name}</h4>
                        <div class="item-specs">${loc.desc}</div>
                    </div>
                    <div class="item-footer">
                        <span class="item-price">${loc.ticketPrice === 0 ? 'Бесплатно' : loc.ticketPrice + ' ₽'}</span>
                        <button class="btn-action" ${isCurrent || this.game.money < loc.ticketPrice ? 'disabled' : ''}>
                            ${isCurrent ? 'Вы здесь' : 'Отправиться'}
                        </button>
                    </div>
                `;
                card.querySelector('button').onclick = () => {
                    if (isCurrent || this.game.money < loc.ticketPrice) return;
                    this.game.money -= loc.ticketPrice;
                    this.game.travelToLocation(loc.id);
                    this.closeModal();
                };
                this.content.appendChild(card);
            }
        };

        makeTab('Барахолка (Редкие лоты)', renderBulletin, true);
        makeTab('Поездка на другие водоемы', renderTravel, false);
        renderBulletin();
    }

    // ==================== 3. КНИГА РЕЦЕПТОВ (КОТЕЛОК НА ПЕЧИ ИЛИ КОСТРЕ) ====================
    openCookingBook() {
        this.openModal('Походная кухня — Книга рецептов (Печь / Костер)');
        for (const rec of COOKING_RECIPES) {
            const card = document.createElement('div');
            card.className = 'item-card';
            card.innerHTML = `
                <div>
                    <h4>${rec.name}</h4>
                    <div class="item-specs">${rec.desc}<br><b>Ингредиенты:</b> ${rec.ingredients.join(', ')}</div>
                </div>
                <div class="item-footer">
                    <span class="item-price">Готовка в котелке</span>
                    <button class="btn-action">Приготовить</button>
                </div>
            `;
            card.querySelector('button').onclick = () => {
                if (this.game.survival.cookRecipe(rec.id, this.game.inventory, (id, cnt) => this.game.removeInventoryItem(id, cnt))) {
                    this.openCookingBook();
                }
            };
            this.content.appendChild(card);
        }
    }

              
  

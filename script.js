(() => {
  const body = document.body;
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CFG = window.SMILED_CONFIG || { sheets: {} };
  const FALLBACK = window.SMILED_FALLBACK || {};
  const KK = window.I18N_KK || {};
  const DYN = window.I18N_DYN;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel) => document.querySelector(sel);

  /* ---------- Сайт всегда открывается сверху ---------- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  window.scrollTo(0, 0);

  /* ---------- Плавная прокрутка к разделам (0,9–2 с) ---------- */
  let scrollAnim = null;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const stopScroll = () => { if (scrollAnim) { cancelAnimationFrame(scrollAnim); scrollAnim = null; } };
  const smoothScrollTo = (targetY) => {
    stopScroll();
    const maxY = root.scrollHeight - window.innerHeight;
    const to = Math.max(0, Math.min(targetY, maxY));
    const from = window.scrollY;
    const dist = to - from;
    if (reduceMotion || Math.abs(dist) < 2) { window.scrollTo(0, to); return; }
    const duration = Math.min(2000, Math.max(900, Math.abs(dist) * 0.35));
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / duration, 1);
      window.scrollTo(0, from + dist * ease(t));
      scrollAnim = t < 1 ? requestAnimationFrame(step) : null;
    };
    scrollAnim = requestAnimationFrame(step);
  };
  ['wheel', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, stopScroll, { passive: true }));

  const headerOffset = () => (window.innerWidth <= 700 ? 64 : 72) + 12;
  const scrollToId = (id, delay = 0) => {
    const target = id === 'top' ? null : document.getElementById(id);
    const y = target ? target.getBoundingClientRect().top + window.scrollY - headerOffset() : 0;
    setTimeout(() => smoothScrollTo(y), delay);
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    if (id !== 'top' && !document.getElementById(id)) return;
    e.preventDefault();
    const fromMenu = a.closest('.nav') && nav.classList.contains('is-open');
    scrollToId(id, fromMenu ? 320 : 0);
  });

  /* ---------- Язык ----------
     По умолчанию — русский: пациенту важно вылечить зубы, а русский понимает
     большинство. Кнопка KZ стоит первой из уважения к государственному языку.
     Если человек сам выбрал язык кнопкой — запоминаем его выбор. */
  let lang = 'ru';
  try { const saved = localStorage.getItem('lang'); if (saved === 'kk' || saved === 'ru') lang = saved; } catch (e) {}
  const d = () => DYN[lang];

  const i18nEls = [...document.querySelectorAll('[data-i18n]')];
  const ruText = new Map(i18nEls.map((el) => [el, el.innerHTML]));
  const ariaEls = [...document.querySelectorAll('[data-i18n-aria]')];
  const ruAria = new Map(ariaEls.map((el) => [el, el.getAttribute('aria-label')]));
  const langBtns = [...document.querySelectorAll('.lang__btn')];
  const langPill = $('.lang__pill');

  const movePill = () => {
    const active = langBtns.find((b) => b.dataset.lang === lang);
    if (!active || !langPill) return;
    langPill.style.width = active.offsetWidth + 'px';
    langPill.style.transform = `translateX(${active.offsetLeft}px)`;
  };

  const applyLang = () => {
    i18nEls.forEach((el) => {
      const kk = KK[el.dataset.i18n];
      el.innerHTML = lang === 'kk' && kk ? kk : ruText.get(el);
    });
    ariaEls.forEach((el) => {
      const kk = KK[el.dataset.i18nAria];
      el.setAttribute('aria-label', lang === 'kk' && kk ? kk : ruAria.get(el));
    });
    root.lang = lang;
    langBtns.forEach((b) => {
      const on = b.dataset.lang === lang;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    movePill();
    burger.setAttribute('aria-label', nav.classList.contains('is-open') ? d().menuClose : d().menuOpen);
    renderAll(false);
  };

  langBtns.forEach((btn) => btn.addEventListener('click', () => {
    if (btn.dataset.lang === lang) return;
    lang = btn.dataset.lang;
    try { localStorage.setItem('lang', lang); } catch (e) {}
    movePill();
    if (reduceMotion) { applyLang(); return; }
    body.classList.add('lang-switching');
    setTimeout(() => {
      applyLang();
      requestAnimationFrame(() => body.classList.remove('lang-switching'));
    }, 280);
  }));
  window.addEventListener('resize', movePill);
  if (document.fonts) document.fonts.ready.then(() => { movePill(); lockPricesHeight(); moveTabClip(false); });

  /* ---------- Шапка: тень при прокрутке, прячется при прокрутке вниз ---------- */
  const header = $('#header');
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 20);
    if (!body.classList.contains('menu-open')) header.classList.toggle('is-hidden', y > lastY && y > 600);
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Меню на телефоне ---------- */
  const burger = $('#burger');
  const nav = $('#nav');
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? d().menuClose : d().menuOpen);
    body.classList.toggle('menu-open', open);
    if (open) header.classList.remove('is-hidden');
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('is-open') && !e.target.closest('.nav, .burger')) setMenu(false);
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 960) setMenu(false); });

  /* ---------- Активный пункт меню ---------- */
  const navLinks = [...document.querySelectorAll('.nav__link')];
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) navLinks.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === '#' + entry.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['services', 'doctors', 'visit', 'faq', 'booking'].forEach((id) => { const s = document.getElementById(id); if (s) navObserver.observe(s); });

  /* ---------- Появление при прокрутке ---------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('is-visible');
      // после появления снимаем классы, чтобы работали собственные ховеры элемента
      const delay = parseFloat(el.style.getPropertyValue('--rd')) || 0;
      setTimeout(() => { el.classList.remove('reveal', 'is-visible'); el.style.removeProperty('--rd'); }, 1000 + delay * 1000);
      revealObserver.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  const observeReveal = (scope = document) => {
    scope.querySelectorAll('.reveal').forEach((el) => {
      const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
      el.style.setProperty('--rd', `${Math.min(sibs.indexOf(el), 6) * 0.07}s`);
      revealObserver.observe(el);
    });
  };

  /* =========================================================
     ДАННЫЕ ИЗ ТАБЛИЦЫ (CSV)
     ========================================================= */
  const parseCSV = (text) => {
    const rows = [];
    let row = [], cell = '', q = false;
    text = String(text || '').replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    const clean = rows.filter((r) => r.some((x) => x.trim() !== ''));
    if (clean.length < 2) return [];
    const head = clean[0].map((h) => h.trim().toLowerCase());
    return clean.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
  };
  // пустая клетка = показывать; прятать только явным «нет»
  const isShown = (v) => !/^(false|нет|жоқ|no|0)$/i.test(String(v || '').trim());
  const toNum = (v) => {
    const digits = String(v || '').replace(/[^\d]/g, '');
    return digits === '' ? null : Number(digits);
  };
  const parseDate = (v) => {
    const s = String(v || '').trim();
    let m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1], 23, 59, 59);
    m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59);
    return null;
  };

  const normalize = {
    services: (rows) => rows
      .filter((r) => isShown(r['показывать']) && (r['услуга_ru'] || r['услуга_kk']) && toNum(r['цена_от']) !== null)
      .map((r, i) => ({
        id: 's' + i,
        cat: (r['категория'] || 'другое').toLowerCase(),
        ru: r['услуга_ru'] || r['услуга_kk'],
        kk: r['услуга_kk'] || r['услуга_ru'],
        price: toNum(r['цена_от'])
      })),
    doctors: (rows) => rows
      .filter((r) => isShown(r['показывать']) && r['имя'])
      .map((r) => ({
        name: r['имя'],
        ru: r['специальность_ru'] || r['специальность_kk'] || '',
        kk: r['специальность_kk'] || r['специальность_ru'] || '',
        exp: toNum(r['стаж_лет']),
        photo: /^https?:\/\/|^img\//.test(r['фото'] || '') ? r['фото'] : ''
      })),
    promos: (rows) => rows
      .filter((r) => isShown(r['показывать']) && (r['текст_ru'] || r['текст_kk']))
      .map((r) => ({ ru: r['текст_ru'] || r['текст_kk'], kk: r['текст_kk'] || r['текст_ru'], until: parseDate(r['до']) }))
      .filter((p) => !p.until || p.until >= new Date())
  };

  const data = { services: [], doctors: [], promos: [] };
  const load = (key, text) => {
    const list = normalize[key](parseCSV(text));
    if (!list.length && key !== 'promos') return false; // пустую или сломанную таблицу не принимаем
    data[key] = list;
    return true;
  };

  // 1) сразу — последние сохранённые данные или запасные, чтобы сайт не ждал сеть
  Object.keys(normalize).forEach((key) => {
    let cached = null;
    try { cached = localStorage.getItem('smiled:' + key); } catch (e) {}
    if (!(cached && load(key, cached))) load(key, FALLBACK[key]);
  });

  // 2) потом — свежие данные из таблицы; если что-то поменялось, тихо обновляем
  const fetchText = (url) => {
    const ctrl = 'AbortController' in window ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), 6000);
    return fetch(url, { signal: ctrl ? ctrl.signal : undefined, cache: 'no-cache' })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .finally(() => clearTimeout(timer));
  };
  Object.entries(CFG.sheets || {}).forEach(([key, url]) => {
    if (!url || !normalize[key]) return;
    fetchText(url).then((text) => {
      let cached = null;
      try { cached = localStorage.getItem('smiled:' + key); } catch (e) {}
      if (text === cached || !load(key, text)) return;
      try { localStorage.setItem('smiled:' + key, text); } catch (e) {}
      if (key === 'services') { renderTabs(); renderPrices(false); lockPricesHeight(); renderSelect(); }
      if (key === 'doctors') renderDoctors(false);
      if (key === 'promos') renderPromo();
    }).catch(() => { /* нет сети или таблица недоступна — остаёмся на текущих данных */ });
  });

  /* ---------- Услуги и цены ---------- */
  const tabsEl = $('#tabs');
  const pricesEl = $('#prices');
  const pricesNote = $('#pricesNote');
  let activeCat = null;
  const cats = () => [...new Set(data.services.map((s) => s.cat))];
  const catLabel = (c) => d().cats[c] || c.charAt(0).toUpperCase() + c.slice(1);
  const fmt = (n) => n.toLocaleString('ru-RU').replace(/ |\s/g, ' ') + ' ₸';
  const arrow = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* Вкладки: под кнопками лежит копия с тёмным оформлением, которую «вырезает»
     clip-path по месту активной вкладки. При переключении вырез плавно
     переезжает — тёмная плашка скользит, а текст в ней сам меняет цвет. */
  const renderTabs = () => {
    const list = cats();
    if (!list.includes(activeCat)) activeCat = list[0] || null;
    const btns = list.map((c) => `<button class="tab" type="button" role="tab" data-cat="${esc(c)}" aria-selected="${c === activeCat}" tabindex="${c === activeCat ? 0 : -1}">${esc(catLabel(c))}</button>`).join('');
    const copies = list.map((c) => `<span class="tab tab--on">${esc(catLabel(c))}</span>`).join('');
    tabsEl.innerHTML = `<div class="tabs__inner">${btns}<div class="tabs__clip" aria-hidden="true">${copies}</div></div>`;
    moveTabClip(false);
  };
  const moveTabClip = (animate = true) => {
    const inner = tabsEl.querySelector('.tabs__inner');
    const clip = tabsEl.querySelector('.tabs__clip');
    const btn = tabsEl.querySelector(`.tab[data-cat="${CSS.escape(activeCat || '')}"]`);
    if (!inner || !clip || !btn) return;
    const l = btn.offsetLeft;
    const r = inner.offsetWidth - (btn.offsetLeft + btn.offsetWidth);
    if (!animate || reduceMotion) clip.style.transition = 'none';
    clip.style.clipPath = `inset(0 ${r}px 0 ${l}px round 999px)`;
    if (!animate || reduceMotion) { void clip.offsetWidth; clip.style.transition = ''; }
  };

  const priceRows = (items) => items.map((s, i) => {
    const inst = CFG.installment || {};
    const monthly = inst.months > 0 && s.price >= (inst.minPrice || 0) ? Math.ceil(s.price / inst.months / 100) * 100 : 0;
    const val = s.price === 0
      ? `<span class="price__val is-free">${esc(d().free)}</span>`
      : `<span class="price__sum"><span class="price__val"><small>${esc(d().from)}</small>${fmt(s.price)}</span>${monthly ? `<span class="price__month">${esc(d().perMonth(fmt(monthly)))}</span>` : ''}</span>`;
    return `<button class="price" type="button" data-id="${s.id}" style="--i:${i}" aria-label="${esc(s[lang])} — ${esc(d().book)}">
      <span class="price__name">${esc(s[lang])}</span>${val}<span class="price__go">${arrow}</span></button>`;
  }).join('');

  const renderPrices = (animate = true) => {
    const items = data.services.filter((s) => s.cat === activeCat);
    pricesEl.classList.toggle('no-anim', !animate);
    pricesEl.innerHTML = items.length ? priceRows(items) : `<p class="prices__empty">${esc(d().empty)}</p>`;
    // пояснение про рассрочку всегда занимает своё место, только гаснет — чтобы ниже ничего не прыгало
    const inst = CFG.installment || {};
    const hasInst = inst.months > 0 && items.some((s) => s.price >= (inst.minPrice || 0) && s.price > 0);
    pricesNote.hidden = !(inst.months > 0);
    pricesNote.textContent = inst.months > 0 ? d().installNote(inst.months) : '';
    pricesNote.classList.toggle('is-off', !hasInst);
  };

  /* Карточка цен держит высоту самой длинной вкладки — при переключении
     страница ниже не дёргается. Пересчитываем при смене языка и размера окна. */
  const lockPricesHeight = () => {
    const probe = pricesEl.cloneNode(false);
    probe.removeAttribute('id');
    Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', left: '-9999px', width: pricesEl.offsetWidth + 'px', minHeight: '0' });
    pricesEl.parentNode.appendChild(probe);
    let max = 0;
    cats().forEach((c) => {
      probe.innerHTML = priceRows(data.services.filter((s) => s.cat === c));
      max = Math.max(max, probe.offsetHeight);
    });
    probe.remove();
    pricesEl.style.minHeight = max ? max + 'px' : '';
  };
  let lockTimer;
  window.addEventListener('resize', () => {
    clearTimeout(lockTimer);
    lockTimer = setTimeout(() => { lockPricesHeight(); moveTabClip(false); }, 150);
  });

  let switching = null;
  const switchCat = (cat) => {
    if (cat === activeCat) return;
    const list = cats();
    const dir = list.indexOf(cat) > list.indexOf(activeCat) ? 1 : -1; // вправо или влево
    activeCat = cat;
    tabsEl.querySelectorAll('button.tab').forEach((t) => {
      const on = t.dataset.cat === cat;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    moveTabClip(true);
    if (reduceMotion) { renderPrices(false); return; }
    // старые строки уезжают в сторону и гаснут, новые приходят с другой стороны
    pricesEl.style.setProperty('--dir', dir);
    pricesEl.classList.add('is-leaving');
    clearTimeout(switching);
    switching = setTimeout(() => {
      pricesEl.classList.remove('is-leaving');
      pricesEl.classList.add('is-entering');
      renderPrices(true);
    }, 190);
  };
  // вкладка прокручивается в центр ленты сама — без рывка всей страницы
  const centerTab = (t) => {
    const left = t.offsetLeft - (tabsEl.clientWidth - t.offsetWidth) / 2;
    tabsEl.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? 'auto' : 'smooth' });
  };
  tabsEl.addEventListener('click', (e) => {
    const t = e.target.closest('button.tab');
    if (!t) return;
    switchCat(t.dataset.cat);
    centerTab(t);
  });
  tabsEl.addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const tabs = [...tabsEl.querySelectorAll('button.tab')];
    const i = tabs.findIndex((t) => t.dataset.cat === activeCat);
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    switchCat(next.dataset.cat);
    next.focus({ preventScroll: true });
    centerTab(next);
  });
  // нажали на услугу — она подставляется в форму записи
  pricesEl.addEventListener('click', (e) => {
    const row = e.target.closest('.price');
    if (!row) return;
    serviceSel.value = row.dataset.id;
    scrollToId('booking');
  });

  /* ---------- Врачи ---------- */
  const doctorsEl = $('#doctorsList');
  const HUES = [168, 192, 150, 206, 178, 140];
  const initials = (name) => name.split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
  const renderDoctors = (withReveal = true) => {
    doctorsEl.innerHTML = data.doctors.map((doc, i) => `
      <li class="doctor${withReveal ? ' reveal' : ''}">
        <div class="doctor__photo" style="--h:${HUES[i % HUES.length]}">
          ${doc.photo ? `<img src="${esc(doc.photo)}" alt="${esc(doc.name)}" width="112" height="112" loading="lazy" decoding="async" />` : `<span aria-hidden="true">${esc(initials(doc.name))}</span>`}
        </div>
        <p class="doctor__name">${esc(doc.name)}</p>
        <p class="doctor__role">${esc(doc[lang])}</p>
        ${doc.exp ? `<p class="doctor__exp">${esc(d().exp(doc.exp))}</p>` : ''}
      </li>`).join('');
    // если фото не загрузилось — показываем инициалы
    doctorsEl.querySelectorAll('img').forEach((img) => img.addEventListener('error', () => {
      const name = img.alt;
      img.replaceWith(Object.assign(document.createElement('span'), { textContent: initials(name) }));
    }));
    if (withReveal) observeReveal(doctorsEl);
  };

  /* ---------- Акция ---------- */
  const promoEl = $('#promo');
  const renderPromo = () => {
    const p = data.promos[0];
    promoEl.hidden = !p;
    if (!p) return;
    $('#promoText').textContent = p[lang];
    const u = p.until;
    $('#promoUntil').textContent = u ? d().until(`${u.getDate()} ${d().months[u.getMonth()]}`) : '';
  };

  /* ---------- Список услуг в форме ---------- */
  const serviceSel = $('#service');
  const anyOption = serviceSel.querySelector('option');
  const renderSelect = () => {
    const keep = serviceSel.value;
    serviceSel.innerHTML = '';
    serviceSel.appendChild(anyOption);
    cats().forEach((c) => {
      const g = document.createElement('optgroup');
      g.label = catLabel(c);
      data.services.filter((s) => s.cat === c).forEach((s) => g.appendChild(new Option(s[lang], s.id)));
      serviceSel.appendChild(g);
    });
    serviceSel.value = [...serviceSel.options].some((o) => o.value === keep) ? keep : '';
  };

  function renderAll(first) {
    renderTabs();
    renderPrices(!first ? false : true);
    lockPricesHeight();
    renderDoctors(first);
    renderPromo();
    renderSelect();
    updateWa();
  }

  /* ---------- Вопросы (аккордеон) ---------- */
  document.querySelectorAll('.acc').forEach((acc) => {
    const head = acc.querySelector('.acc__head');
    head.addEventListener('click', () => {
      const open = !acc.classList.contains('is-open');
      document.querySelectorAll('.acc.is-open').forEach((o) => {
        o.classList.remove('is-open');
        o.querySelector('.acc__head').setAttribute('aria-expanded', 'false');
      });
      acc.classList.toggle('is-open', open);
      head.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- Телефон: маска +7 (___) ___-__-__ ---------- */
  const phone = $('#phone');
  phone.addEventListener('input', () => {
    let v = phone.value.replace(/\D/g, '');
    if (v.startsWith('8')) v = '7' + v.slice(1);
    if (v && !v.startsWith('7')) v = '7' + v;
    v = v.slice(0, 11);
    let out = v ? '+7' : '';
    if (v.length > 1) out += ' (' + v.slice(1, 4);
    if (v.length >= 4) out += ')';
    if (v.length > 4) out += ' ' + v.slice(4, 7);
    if (v.length > 7) out += '-' + v.slice(7, 9);
    if (v.length > 9) out += '-' + v.slice(9, 11);
    phone.value = out;
  });

  /* ---------- Форма → WhatsApp ---------- */
  const form = $('#form');
  const nameInput = $('#name');
  const submitBtn = form.querySelector('button[type="submit"]');
  const setInvalid = (el, bad) => {
    const wrap = el.closest('.field');
    wrap.classList.remove('is-invalid');
    if (bad) { void wrap.offsetWidth; wrap.classList.add('is-invalid'); }
    el.setAttribute('aria-invalid', String(bad));
  };
  [nameInput, phone].forEach((el) => el.addEventListener('input', () => setInvalid(el, false)));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const badName = nameInput.value.trim().length < 2;
    const badPhone = phone.value.replace(/\D/g, '').length !== 11;
    setInvalid(nameInput, badName);
    setInvalid(phone, badPhone);
    if (badName) { nameInput.focus(); return; }
    if (badPhone) { phone.focus(); return; }

    const w = d().wa;
    const svc = data.services.find((s) => s.id === serviceSel.value);
    const time = form.querySelector('input[name="time"]:checked');
    const text = [
      w.hello,
      '',
      `${w.name}: ${nameInput.value.trim()}`,
      `${w.phone}: ${phone.value}`,
      `${w.service}: ${svc ? svc[lang] : w.anyService}`,
      `${w.time}: ${d().times[time ? time.value : 'morning']}`
    ].join('\n');
    const num = String(CFG.whatsapp || '').replace(/\D/g, '');
    const url = `https://wa.me/${num}?text=${encodeURIComponent(text)}`;

    submitBtn.classList.add('is-loading');
    const win = window.open(url, '_blank', 'noopener');
    if (!win) window.location.href = url; // если браузер не дал открыть новую вкладку
    setTimeout(() => { submitBtn.classList.remove('is-loading'); form.classList.add('is-sent'); }, 350);
  });
  $('#formReset').addEventListener('click', () => {
    form.reset();
    form.classList.remove('is-sent');
    nameInput.focus({ preventScroll: true });
  });


  /* =========================================================
     КНОПКА ЗАПИСИ ВНИЗУ ЭКРАНА (телефон)
     Появляется после первого экрана, прячется у формы записи и в подвале,
     чтобы не закрывать их.
     ========================================================= */
  const mbar = $('#mbar');
  const mbarWa = $('#mbarWa');
  function updateWa() {
    const num = String(CFG.whatsapp || '').replace(/\D/g, '');
    mbarWa.href = `https://wa.me/${num}?text=${encodeURIComponent(d().wa.hello)}`;
  }
  const nearEnd = new Set();
  const updateMbar = () => {
    const heroEnd = $('.hero').offsetHeight * 0.6;
    const show = window.innerWidth <= 700 && window.scrollY > heroEnd && !nearEnd.size && !body.classList.contains('menu-open');
    mbar.classList.toggle('is-shown', show);
    body.classList.toggle('mbar-on', show);
  };
  new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? nearEnd.add(e.target) : nearEnd.delete(e.target)));
    updateMbar();
  }, { rootMargin: '0px 0px -15% 0px' }).observe($('#booking'));
  window.addEventListener('scroll', updateMbar, { passive: true });
  window.addEventListener('resize', updateMbar);
  new MutationObserver(updateMbar).observe(body, { attributes: true, attributeFilter: ['class'] });

  /* =========================================================
     ДЕМО-РЕЖИМ: подстройка под клинику на встрече
     Включается адресом с ?demo (один раз — дальше запоминается).
     Настройки хранятся только в этом браузере, другим не видны.
     Тексты панели — только по-русски: она для разработчика, не для пациентов.
     ========================================================= */
  const DEMO_KEY = 'smiled:demo';
  const THEMES = {
    mint: { label: 'Мятный', bg: '#f6faf9', accent: '#0b7a6a' },
    premium: { label: 'Премиум', bg: '#f4efe8', accent: '#7a5c30' },
    warm: { label: 'Тёплый', bg: '#fbf5ef', accent: '#b0502f' }
  };
  const SWATCHES = ['#0b7a6a', '#1f5fbf', '#0e7490', '#6d4bc4', '#c2453a', '#7a5c30', '#2f3b45'];
  let demo = { on: false, theme: 'mint', color: '', name: '' };
  try { Object.assign(demo, JSON.parse(localStorage.getItem(DEMO_KEY) || '{}')); } catch (e) {}
  if (/[?&]demo\b/.test(location.search)) demo.on = true;
  const saveDemo = () => { try { localStorage.setItem(DEMO_KEY, JSON.stringify(demo)); } catch (e) {} };

  // цвет → проверяем, что белый текст на кнопке читается (контраст ≥ 4.5), иначе затемняем
  const hexToRgb = (h) => { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
  const rgbToHex = (c) => '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
  const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const readable = (hex) => {
    let c = hexToRgb(hex);
    for (let i = 0; i < 20 && 1.05 / (lum(c) + 0.05) < 4.5; i++) c = c.map((x) => x * 0.92);
    return rgbToHex(c);
  };

  const brandEls = [...document.querySelectorAll('[data-brand]')];
  const brandHTML = brandEls.map((el) => el.innerHTML);
  const baseTitle = document.title;
  const favicon = document.querySelector('link[rel="icon"]');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  let serifLoaded = false;

  const applyDemo = () => {
    // стиль
    if (demo.theme && demo.theme !== 'mint') root.dataset.theme = demo.theme; else delete root.dataset.theme;
    if (demo.theme === 'premium' && !serifLoaded) {
      serifLoaded = true;
      document.head.appendChild(Object.assign(document.createElement('link'), {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&display=swap'
      }));
    }
    // цвет
    const accent = demo.color ? readable(demo.color) : (THEMES[demo.theme] || THEMES.mint).accent;
    if (demo.color) root.style.setProperty('--accent', accent); else root.style.removeProperty('--accent');
    themeMeta.content = (THEMES[demo.theme] || THEMES.mint).bg;
    // название
    const name = demo.name.trim();
    brandEls.forEach((el, i) => { if (name) el.textContent = name; else el.innerHTML = brandHTML[i]; });
    document.querySelectorAll('[data-brand-plain]').forEach((el) => { el.textContent = name || 'SmilED'; });
    document.querySelectorAll('[data-brand-label]').forEach((el) => el.setAttribute('aria-label', name || 'SmilED'));
    document.querySelectorAll('.logo').forEach((el) => el.classList.toggle('logo--custom', !!name));
    document.querySelectorAll('.logo__letter').forEach((el) => { el.textContent = name ? name.charAt(0).toUpperCase() : ''; });
    document.title = name ? `${name} — стоматология, Астана` : baseTitle;
    // иконка во вкладке — того же цвета и с той же буквой
    const inner = name
      ? `<text x="32" y="44" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="34" fill="#fff">${esc(name.charAt(0).toUpperCase())}</text>`
      : '<path d="M17 19H47M17 19V27M32 19V27M47 19V27" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M17 34H47A15 15 0 0 1 17 34Z" fill="#fff"/>';
    favicon.href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="18" fill="${accent}"/>${inner}</svg>`);
    if (panel) syncPanel();
  };

  let panel = null;
  let fab = null;
  const syncPanel = () => {
    panel.querySelector('#demoName').value = demo.name;
    panel.querySelectorAll('[data-theme-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeBtn === demo.theme)));
    const cur = (demo.color || '').toLowerCase();
    panel.querySelectorAll('[data-color]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === cur)));
    panel.querySelector('[data-color-reset]').setAttribute('aria-pressed', String(!cur));
    panel.querySelector('#demoPicker').value = cur || (THEMES[demo.theme] || THEMES.mint).accent;
  };
  const togglePanel = (open) => {
    const isOpen = open ?? !panel.classList.contains('is-open');
    panel.classList.toggle('is-open', isOpen);
    fab.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) setTimeout(() => panel.querySelector('#demoName').focus({ preventScroll: true }), 50);
  };

  const buildPanel = () => {
    fab = document.createElement('button');
    fab.className = 'demo-fab';
    fab.type = 'button';
    fab.setAttribute('aria-label', 'Настроить демо под клинику');
    fab.setAttribute('aria-expanded', 'false');
    fab.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7H16a6 6 0 0 0 6-6c0-4.4-4.5-8.4-10-8.4Z"/></svg>';
    panel = document.createElement('div');
    panel.className = 'demo';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Демо-настройки');
    panel.innerHTML = `
      <div class="demo__head"><b>Сайт под клинику</b><button type="button" class="demo__close" aria-label="Закрыть">×</button></div>
      <label class="demo__label" for="demoName">Название клиники</label>
      <input class="demo__input" id="demoName" type="text" maxlength="22" placeholder="SmilED" autocomplete="off" />
      <p class="demo__label">Стиль</p>
      <div class="demo__row">${Object.entries(THEMES).map(([k, t]) => `<button type="button" class="demo__theme" data-theme-btn="${k}"><i style="background:${t.bg};box-shadow:inset 0 0 0 8px ${t.bg}, inset 0 0 0 20px ${t.accent}"></i>${t.label}</button>`).join('')}</div>
      <p class="demo__label">Цвет</p>
      <div class="demo__row demo__row--colors">
        <button type="button" class="demo__auto" data-color-reset title="Цвет стиля">Авто</button>
        ${SWATCHES.map((c) => `<button type="button" class="demo__sw" data-color="${c}" style="--c:${c}" aria-label="Цвет ${c}"></button>`).join('')}
        <label class="demo__pick" title="Свой цвет"><input type="color" id="demoPicker" aria-label="Свой цвет" /><span>+</span></label>
      </div>
      <div class="demo__foot">
        <button type="button" class="demo__link" data-reset>Сбросить</button>
        <button type="button" class="demo__link" data-exit>Выйти из демо</button>
      </div>
      <p class="demo__hint">Видно только на этом устройстве. Открыть/закрыть: Shift + D.</p>`;
    document.body.append(fab, panel);

    fab.addEventListener('click', () => togglePanel());
    panel.querySelector('.demo__close').addEventListener('click', () => togglePanel(false));
    panel.querySelector('#demoName').addEventListener('input', (e) => { demo.name = e.target.value; saveDemo(); applyDemo(); });
    panel.addEventListener('click', (e) => {
      const t = e.target.closest('[data-theme-btn]');
      const c = e.target.closest('[data-color]');
      if (t) { demo.theme = t.dataset.themeBtn; demo.color = ''; }
      else if (c) demo.color = c.dataset.color;
      else if (e.target.closest('[data-color-reset]')) demo.color = '';
      else if (e.target.closest('[data-reset]')) demo = { on: true, theme: 'mint', color: '', name: '' };
      else if (e.target.closest('[data-exit]')) {
        demo = { on: false, theme: 'mint', color: '', name: '' };
        saveDemo(); applyDemo(); panel.remove(); fab.remove(); panel = null; fab = null;
        history.replaceState(null, '', location.pathname);
        return;
      } else return;
      saveDemo(); applyDemo();
    });
    panel.querySelector('#demoPicker').addEventListener('input', (e) => { demo.color = e.target.value; saveDemo(); applyDemo(); });
    syncPanel();
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel && panel.classList.contains('is-open')) togglePanel(false);
    if (e.shiftKey && (e.key === 'D' || e.key === 'В') && !/input|textarea|select/i.test(e.target.tagName)) {
      if (!demo.on) { demo.on = true; saveDemo(); }
      if (!panel) buildPanel();
      togglePanel();
    }
  });
  if (demo.on) { saveDemo(); buildPanel(); }
  applyDemo();

  /* ---------- Год в подвале ---------- */
  $('#year').textContent = new Date().getFullYear();

  /* ---------- Старт ---------- */
  // переключатель языка встаёт на место сразу, без проезда при загрузке
  if (langPill) langPill.style.transition = 'none';
  applyLang();
  requestAnimationFrame(() => requestAnimationFrame(() => { if (langPill) langPill.style.transition = ''; }));          // переводы + первая отрисовка данных
  renderAll(true);      // с анимацией появления
  observeReveal();
  onScroll();
  updateMbar();
  requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('is-ready')));
})();

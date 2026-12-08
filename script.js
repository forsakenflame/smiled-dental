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
  if (document.fonts) document.fonts.ready.then(movePill);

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
      if (key === 'services') { renderTabs(); renderPrices(false); renderSelect(); }
      if (key === 'doctors') renderDoctors(false);
      if (key === 'promos') renderPromo();
    }).catch(() => { /* нет сети или таблица недоступна — остаёмся на текущих данных */ });
  });

  /* ---------- Услуги и цены ---------- */
  const tabsEl = $('#tabs');
  const pricesEl = $('#prices');
  let activeCat = null;
  const cats = () => [...new Set(data.services.map((s) => s.cat))];
  const catLabel = (c) => d().cats[c] || c.charAt(0).toUpperCase() + c.slice(1);
  const fmt = (n) => n.toLocaleString('ru-RU').replace(/ |\s/g, ' ') + ' ₸';
  const arrow = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  const renderTabs = () => {
    const list = cats();
    if (!list.includes(activeCat)) activeCat = list[0] || null;
    tabsEl.innerHTML = list.map((c) => `<button class="tab" type="button" role="tab" data-cat="${esc(c)}" aria-selected="${c === activeCat}" tabindex="${c === activeCat ? 0 : -1}">${esc(catLabel(c))}</button>`).join('');
  };

  const renderPrices = (animate = true) => {
    const items = data.services.filter((s) => s.cat === activeCat);
    if (!items.length) { pricesEl.innerHTML = `<p class="prices__empty">${esc(d().empty)}</p>`; return; }
    pricesEl.innerHTML = items.map((s, i) => {
      const val = s.price === 0
        ? `<span class="price__val is-free">${esc(d().free)}</span>`
        : `<span class="price__val"><small>${esc(d().from)}</small>${fmt(s.price)}</span>`;
      return `<button class="price" type="button" data-id="${s.id}" style="--i:${animate ? i : 0}" aria-label="${esc(s[lang])} — ${esc(d().book)}">
        <span class="price__name">${esc(s[lang])}</span>${val}<span class="price__go">${arrow}</span></button>`;
    }).join('');
    if (!animate) pricesEl.querySelectorAll('.price').forEach((p) => { p.style.animation = 'none'; p.style.opacity = 1; p.style.transform = 'none'; });
  };

  const switchCat = (cat) => {
    if (cat === activeCat) return;
    activeCat = cat;
    tabsEl.querySelectorAll('.tab').forEach((t) => {
      const on = t.dataset.cat === cat;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    if (reduceMotion) { renderPrices(false); return; }
    pricesEl.classList.add('is-switching');
    setTimeout(() => { renderPrices(true); pricesEl.classList.remove('is-switching'); }, 180);
  };
  tabsEl.addEventListener('click', (e) => {
    const t = e.target.closest('.tab');
    if (!t) return;
    switchCat(t.dataset.cat);
    t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
  });
  tabsEl.addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const tabs = [...tabsEl.querySelectorAll('.tab')];
    const i = tabs.findIndex((t) => t.dataset.cat === activeCat);
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    switchCat(next.dataset.cat);
    next.focus();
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
    renderDoctors(first);
    renderPromo();
    renderSelect();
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
  requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('is-ready')));
})();

(() => {
  const body = document.body;
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CFG = window.SMILED_CONFIG || { sheets: {} };
  const FALLBACK = window.SMILED_FALLBACK || {};
  // личная страница-макет для клиники: ?for=navident (данные — в clients.js)
  const CLIENT = (() => {
    const m = location.search.match(/[?&]for=([\w-]+)/);
    return (m && (window.SMILED_CLIENTS || {})[m[1].toLowerCase()]) || null;
  })();
  if (CLIENT) {
    if (CLIENT.branches) { FALLBACK.branches = CLIENT.branches; if (CFG.sheets) delete CFG.sheets.branches; }
    if (CLIENT.whatsapp) CFG.whatsapp = CLIENT.whatsapp;
    if (CLIENT.look) root.dataset.look = CLIENT.look;
    if (CLIENT.installment) CFG.installment = CLIENT.installment;   // свой облик страницы (например, тёмный первый экран)
    if (CLIENT.gallery) FALLBACK.gallery = CLIENT.gallery;          // фото клиники, «до/после», документы
    if (CLIENT.sheets) Object.assign(CFG.sheets = CFG.sheets || {}, CLIENT.sheets);
    if (CLIENT.layout) root.dataset.layout = CLIENT.layout;
  }
  const NIGHT = !!CLIENT && CLIENT.look === 'night';
  const KK = window.I18N_KK || {};
  const DYN = window.I18N_DYN;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel) => document.querySelector(sel);

  /* ---------- Своя структура личной страницы (clients.js → layout) ----------
     Делается до сбора переводов: новые блоки и тексты сразу работают на двух языках.
     CLIENT.text: { ключ: [русский, казахский] } — заменяет общие тексты и даёт тексты новым блокам. */
  const CT = (CLIENT && CLIENT.text) || {};
  // русский — прямо в разметку, казахский — в словарь переводов
  Object.keys(CT).forEach((k) => { KK[k] = CT[k][1]; });
  const ru = (k) => (CT[k] ? CT[k][0] : '');
  document.querySelectorAll('[data-i18n]').forEach((el) => { if (CT[el.dataset.i18n]) el.innerHTML = ru(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => { if (CT[el.dataset.i18nAria]) el.setAttribute('aria-label', ru(el.dataset.i18nAria)); });
  if (CLIENT && CLIENT.layout === 'clinic') buildClinicLayout(ru);
  if (CLIENT && CLIENT.layout === 'implant') {
    // «Как это проходит» ведёт к шагам имплантации
    const second = document.querySelector('.hero__actions .btn--ghost');
    if (second) second.setAttribute('href', '#visit');
    // контакты: своя строка «Написать в WhatsApp» (заявки демо идут на CLIENT.whatsapp)
    const contactsList = document.getElementById('contacts');
    if (contactsList && CLIENT.whatsapp && CT['c.wa']) contactsList.insertAdjacentHTML('beforeend', `
            <li><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /><path d="M8.5 9.5c0 3.3 2.7 6 6 6l1.3-1.6-2-1-1 .8a4 4 0 0 1-2.5-2.5l.8-1-1-2-1.6 1.3Z" /></svg>
              <a class="link" id="cWa" href="https://wa.me/${CLIENT.whatsapp}" target="_blank" rel="noopener" data-i18n="c.wa">${ru('c.wa')}</a></li>`);
    // «Снимки до и после»: рисованные рентген-снимки (xray.js) с ползунком-сканером
    const revBlock = document.getElementById('reviews');
    if (revBlock && window.xrayArt && CT['xc.t']) {
      const grip = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg>';
      revBlock.insertAdjacentHTML('beforebegin', `
    <section class="section xcase" id="xcase" aria-labelledby="xcTitle">
      <div class="container">
        <div class="section__head reveal">
          <h2 class="section__title" id="xcTitle" data-i18n="xc.t">${ru('xc.t')}</h2>
          <p class="section__lead"><span class="tag" data-i18n="xc.tag">${ru('xc.tag')}</span> <span data-i18n="xc.p">${ru('xc.p')}</span></p>
        </div>
        <div class="xc reveal" id="xc">
          <div class="xc__tabs" role="group" data-i18n-aria="xc.cases" aria-label="${ru('xc.cases')}">
            ${[1, 2, 3].map((i) => `<button type="button" class="xc__tab" data-case="${i}" aria-pressed="${i === 1}"><span class="xc__n" aria-hidden="true">0${i}</span><span data-i18n="xc.${i}">${ru('xc.' + i)}</span></button>`).join('')}
          </div>
          <div class="xc__view" id="xcView" style="--xp:50">
            <div class="xc__img xc__after" id="xcAfter"></div>
            <div class="xc__img xc__before" id="xcBefore"></div>
            <span class="xc__tag xc__tag--b" aria-hidden="true" data-i18n="xc.before">${ru('xc.before')}</span>
            <span class="xc__tag xc__tag--a" aria-hidden="true" data-i18n="xc.after">${ru('xc.after')}</span>
            <span class="xc__line"><span class="xc__knob" id="xcKnob" role="slider" tabindex="0" data-i18n-aria="xc.drag" aria-label="${ru('xc.drag')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">${grip}</span></span>
          </div>
          <div class="xc__info" id="xcInfo" aria-live="polite"></div>
        </div>
      </div>
    </section>`);
    }
    // отзывы: вместо примеров — настоящий рейтинг клиники в 2ГИС (CLIENT.rating)
    const revSec = document.getElementById('reviews');
    if (revSec && CLIENT.rating) {
      revSec.classList.add('reviews--rate');
      const tag = revSec.querySelector('.section__lead .tag');
      if (tag) tag.remove();
      const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z"/></svg>';
      revSec.querySelector('.section__head').insertAdjacentHTML('afterend', `
        <div class="rate reveal" id="rate">
          <div class="rate__sum">
            <p class="rate__k" data-i18n="rate.k">${ru('rate.k')}</p>
            <div class="rate__big"><b id="rateScore"></b><span class="rate__stars" role="img" data-i18n-aria="rate.stars" aria-label="${ru('rate.stars')}">${star.repeat(5)}</span></div>
            <p class="rate__total"><b id="rateTotal"></b> <span data-i18n="rate.all">${ru('rate.all')}</span></p>
          </div>
          <ul class="rate__list" id="rateList"></ul>
          <p class="rate__src" data-i18n="rate.src">${ru('rate.src')}</p>
        </div>`);
    }
    // значки технологий: КТ-сканер и микроскоп вместо сердца и листка
    const whyIcons = document.querySelectorAll('.why__item svg');
    if (whyIcons[0]) whyIcons[0].innerHTML = '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M12 7.5c-1.200-1-3.500-.9-3.900.9-.3 1.500.2 2.900.6 4.300.3 1.200.4 3.300 1.500 3.300s.9-2.500 1.800-2.500.7 2.500 1.800 2.500 1.200-2.100 1.500-3.300c.4-1.400.9-2.800.6-4.300-.4-1.800-2.700-1.900-3.900-.9Z"/>';
    if (whyIcons[1]) whyIcons[1].innerHTML = '<path d="m9 3 4-1 2.500 8-4 1.200Z"/><path d="M16 6.500a7 7 0 0 1-1.500 12.500"/><path d="M5 21h14M12 21v-3M7 15h7"/>';
    // четвёртый шаг имплантации
    const steps = document.querySelector('.steps');
    if (steps) {
      steps.classList.add('steps--4');
      steps.insertAdjacentHTML('beforeend', `<li class="step reveal"><span class="step__num" aria-hidden="true">4</span><h3 data-i18n="visit.4t">${ru('visit.4t')}</h3><p data-i18n="visit.4p">${ru('visit.4p')}</p></li>`);
      // у каждого шага — сколько он длится; под шагами — шкала всего пути в масштабе
      if (CT['visit.1d']) {
        steps.classList.add('steps--time');
        steps.querySelectorAll('.step').forEach((st, i) => st.querySelector('h3').insertAdjacentHTML('beforebegin', `<span class="step__time" data-i18n="visit.${i + 1}d">${ru('visit.' + (i + 1) + 'd')}</span>`));
        const seg = (i, w) => `<span class="tline__seg tline__seg--${i}" style="--w:${w};--k:${i - 1}"><b>${i}</b>${i === 3 ? `<span class="tline__lbl" data-i18n="visit.3t">${ru('visit.3t')}</span>` : ''}</span>`;
        steps.insertAdjacentHTML('afterend', `
        <div class="tline reveal" id="tline">
          <div class="tline__head"><span data-i18n="tl.t">${ru('tl.t')}</span><b data-i18n="tl.v">${ru('tl.v')}</b></div>
          <div class="tline__bar" aria-hidden="true">${seg(1, 1)}${seg(2, 1)}${seg(3, 5.4)}${seg(4, 1.6)}</div>
          <div class="tline__ends" aria-hidden="true"><span data-i18n="tl.start">${ru('tl.start')}</span><span data-i18n="tl.end">${ru('tl.end')}</span></div>
          <p class="tline__note" data-i18n="tl.n">${ru('tl.n')}</p>
        </div>`);
      }
    }
    // рассрочка 0-0-24 — отдельный блок после цен
    document.getElementById('services').insertAdjacentHTML('afterend', `
    <section class="section credit" id="credit" aria-labelledby="creditTitle">
      <div class="container">
        <div class="credit__card reveal">
          <div class="credit__text">
            <p class="credit__kicker" data-i18n="credit.k">${ru('credit.k')}</p>
            <h2 class="credit__title" id="creditTitle" data-i18n="credit.t">${ru('credit.t')}</h2>
            <p class="credit__lead" data-i18n="credit.p">${ru('credit.p')}</p>
            <a href="#booking" class="btn btn--lg credit__btn" data-i18n="cta">Записаться</a>
          </div>
          <ul class="credit__nums">
            <li><b>0&nbsp;₸</b><span data-i18n="credit.1">${ru('credit.1')}</span></li>
            <li><b>0%</b><span data-i18n="credit.2">${ru('credit.2')}</span></li>
            <li><b>24</b><span data-i18n="credit.3">${ru('credit.3')}</span></li>
          </ul>
          ${CT['calc.k'] ? `<div class="calc" id="calc">
            <p class="calc__k" data-i18n="calc.k">${ru('calc.k')}</p>
            <div class="calc__grid">
              <div class="calc__in">
                <label class="calc__lbl" for="calcSum" data-i18n="calc.sum">${ru('calc.sum')}</label>
                <output class="calc__sum" id="calcSumOut" for="calcSum">450 000 ₸</output>
                <input class="calc__range" id="calcSum" type="range" min="50000" max="3000000" step="10000" value="450000" aria-label="${ru('calc.aria')}" data-i18n-aria="calc.aria" />
                <div class="calc__scale" aria-hidden="true"><span>50 000 ₸</span><span>3 000 000 ₸</span></div>
                <fieldset class="calc__term">
                  <legend class="calc__lbl" data-i18n="calc.term">${ru('calc.term')}</legend>
                  <div class="calc__chips">${[6, 12, 24].map((m) => `<label class="calc__chip"><input type="radio" name="calcTerm" value="${m}"${m === 24 ? ' checked' : ''} /><span><span>${m} <span data-i18n="calc.mo">${ru('calc.mo')}</span></span></span></label>`).join('')}</div>
                </fieldset>
              </div>
              <div class="calc__out">
                <span class="calc__lbl" data-i18n="calc.res">${ru('calc.res')}</span>
                <p class="calc__month" aria-live="polite"><span id="calcMonth">18 800 ₸</span></p>
                <p class="calc__note" data-i18n="calc.note">${ru('calc.note')}</p>
                <a href="#form" class="btn btn--lg calc__go" id="calcGo" data-i18n="calc.go">${ru('calc.go')}</a>
              </div>
            </div>
          </div>` : ''}
        </div>
      </div>
    </section>`);
    // сноски, как на снимке у врача: линия от части зуба к подписи
    const note = (i) => `<span class="xr__note xr__note--${i}"><b data-i18n="xr.${i}t">${ru('xr.' + i + 't')}</b><small data-i18n="xr.${i}p">${ru('xr.' + i + 'p')}</small></span>`;
    document.querySelector('.tooth').insertAdjacentHTML('beforeend', `<svg class="xr__lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path class="xr__line xr__line--1" d="M61 33L67 30H75" vector-effect="non-scaling-stroke"/>
      <path class="xr__line xr__line--2" d="M44 57H25" vector-effect="non-scaling-stroke"/>
      <path class="xr__line xr__line--3" d="M58 69L64 63H75" vector-effect="non-scaling-stroke"/></svg>${note(1)}${note(2)}${note(3)}`);
    // запись: тёмная карточка «первый приём» с формой, под ней — адрес и карта
    const bookingSec = document.getElementById('booking');
    if (bookingSec) {
      bookingSec.classList.add('booking--first');
      bookingSec.querySelector('.booking__inner').insertAdjacentHTML('beforebegin', `
      <div class="container">
        <div class="first" id="first">
          <div class="first__text reveal">
            <p class="credit__kicker" data-i18n="first.k">${ru('first.k')}</p>
            <h2 class="first__title" data-i18n="first.t">${ru('first.t')}</h2>
            <p class="first__lead" data-i18n="first.p">${ru('first.p')}</p>
            <ol class="first__list">${[1, 2, 3, 4].map((i) => `<li><b>0${i}</b><span data-i18n="first.${i}">${ru('first.' + i)}</span></li>`).join('')}</ol>
          </div>
        </div>
      </div>`);
      document.getElementById('first').appendChild(document.getElementById('form'));
    }
    // акция — перед ценами, а не между «почему мы» и шагами
    const promoSec = document.getElementById('promo');
    if (promoSec) document.getElementById('services').before(promoSec);
  }

  /* ---------- Общее для личных страниц ---------- */
  // цены и врачи пока условные — честно помечаем
  ['services.lead', 'doctors.lead'].forEach((k) => {
    const el = document.querySelector(`[data-i18n="${k}"]`);
    if (el && CT.sample) el.insertAdjacentHTML('beforebegin', `<p class="sample-note"><span class="tag" data-i18n="sample">${ru('sample')}</span> <span data-i18n="${k}.s">${ru(k + '.s')}</span></p>`);
  });
  // нижняя панель на телефоне: ещё и звонок в выбранный филиал
  const waBtn = document.getElementById('mbarWa');
  if (waBtn && CT['aria.call']) waBtn.insertAdjacentHTML('beforebegin', `<a class="mbar__wa" id="mbarTel" href="#booking" data-i18n-aria="aria.call" aria-label="${ru('aria.call')}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/></svg></a>`);

  /* ---------- Своя структура «clinic» (NaviDent): как у сайтов клиник ----------
     О клинике с фото → направления → … → «до/после» → лицензия и сертификаты.
     Фото и документы — из листа «Галерея» (или clients.js → gallery). */
  function buildClinicLayout(ru) {
    const T = (k, fallback = '') => ru(k) || fallback;
    const chev = (dir) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
    // меню: как у клиник — о клинике, цены, врачи, работы, отзывы, контакты
    const nav = document.getElementById('nav');
    const cta = nav.querySelector('.nav__cta');
    const old = Object.fromEntries([...nav.querySelectorAll('.nav__link')].map((a) => [a.dataset.i18n, a.innerHTML]));
    nav.querySelectorAll('.nav__link').forEach((a) => a.remove());
    [['about', 'nav.about'], ['services', 'nav.prices'], ['doctors', 'nav.doctors'], ['works', 'nav.works'], ['reviews', 'nav.reviews'], ['booking', 'nav.contacts']]
      .forEach(([id, k]) => cta.insertAdjacentHTML('beforebegin', `<a href="#${id}" class="nav__link" data-i18n="${k}">${T(k, old[k])}</a>`));

    const check = '<svg class="checks__icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="m7.5 12.5 3 3 6-6.5"/></svg>';
    document.querySelector('.why').insertAdjacentHTML('afterend', `
    <section class="section about" id="about" aria-labelledby="aboutTitle">
      <div class="container about__inner">
        <div class="about__media reveal" id="aboutMedia">
          <div class="slides" id="aboutSlides" aria-roledescription="carousel" aria-label="${T('about.photo')}" data-i18n-aria="about.photo">
            <div class="slides__track" id="aboutTrack" aria-live="polite"></div>
            <p class="slides__cap" id="aboutCap"></p>
            <button class="slides__arrow slides__arrow--prev" type="button" aria-label="${T('lb.prev')}" data-i18n-aria="lb.prev">${chev(-1)}</button>
            <button class="slides__arrow slides__arrow--next" type="button" aria-label="${T('lb.next')}" data-i18n-aria="lb.next">${chev(1)}</button>
            <div class="slides__dots" id="aboutDots"></div>
          </div>
        </div>
        <div class="about__text">
          <p class="kicker reveal" data-i18n="about.k">${T('about.k')}</p>
          <h2 class="section__title reveal" id="aboutTitle" data-i18n="about.t">${T('about.t')}</h2>
          <p class="section__lead reveal" data-i18n="about.p">${T('about.p')}</p>
          <ul class="checks">${[1, 2, 3].map((i) => `<li class="reveal">${check}<span data-i18n="about.${i}">${T('about.' + i)}</span></li>`).join('')}</ul>
          <a href="#booking" class="btn btn--ghost about__go reveal" data-i18n="about.go">${T('about.go')}</a>
        </div>
      </div>
    </section>`);

    // цены: слева направления со значками (на телефоне — лента кнопок), справа карточка с ценами выбранного
    const tabs = document.getElementById('tabs');
    tabs.insertAdjacentHTML('beforebegin', `
        <div class="svc reveal">
          <ul class="dirs__list" id="dirsList"></ul>
          <div class="svc__main"><div class="svc__card"><div class="svc__head" id="svcHead"></div></div></div>
        </div>`);
    const svcMain = document.querySelector('.svc__main'), svcCard = document.querySelector('.svc__card');
    tabs.classList.remove('reveal');
    svcMain.prepend(tabs);
    svcCard.append(document.getElementById('prices'));
    svcMain.append(document.getElementById('pricesNote'));

    // акция: пометка «Пример» (кнопки «Записаться» здесь нет — убрана по просьбе пользователя)
    const promoCard = document.querySelector('.promo__card');
    promoCard.querySelector('.promo__text').insertAdjacentHTML('afterbegin', `<span class="tag promo__tag" data-i18n="sample">${T('sample')}</span>`);

    document.getElementById('doctors').insertAdjacentHTML('afterend', `
    <section class="section works" id="works" aria-labelledby="worksTitle" hidden>
      <div class="container">
        <div class="section__head reveal">
          <h2 class="section__title" id="worksTitle" data-i18n="works.t">${T('works.t')}</h2>
          <p class="section__lead" data-i18n="works.p">${T('works.p')}</p>
          <p class="works__note" id="worksNote"><span class="tag" data-i18n="sample">${T('sample')}</span> <span data-i18n="works.note">${T('works.note')}</span></p>
        </div>
        <ul class="works__list" id="worksList"></ul>
      </div>
    </section>`);

    const license = document.querySelector('.footer [data-i18n="footer.license"]');
    document.getElementById('faq').insertAdjacentHTML('beforebegin', `
    <section class="section docs" id="docs" aria-labelledby="docsTitle" hidden>
      <div class="container docs__inner">
        <div class="section__head reveal">
          <h2 class="section__title" id="docsTitle" data-i18n="docs.t">${T('docs.t')}</h2>
          <p class="section__lead" data-i18n="docs.p">${T('docs.p')}</p>
          ${license ? `<p class="docs__license"><svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5c0 4.5 3 8.2 7 10 4-1.8 7-5.5 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/></svg><span data-i18n="footer.license">${license.innerHTML}</span></p>` : ''}
        </div>
        <ul class="docs__list" id="docsList"></ul>
      </div>
    </section>`);
  }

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

  // выбор филиала (включается в демо-режиме, сам код — ниже, после карты)
  let branch = null;
  let renderNet = () => {};
  // 8701… и 701… тоже понимаем: WhatsApp нужен номер, который начинается с 7
  const digits = (v) => { const n = String(v || '').replace(/\D/g, ''); return n.length === 11 && n[0] === '8' ? '7' + n.slice(1) : n.length === 10 ? '7' + n : n; };
  const waNumber = () => digits((branch && branch.whatsapp) || CFG.whatsapp);
  const branchName = () => `${branch.city[lang]}, ${branch[lang]}`;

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
    setMapTitle();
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
  ['about', 'services', 'doctors', 'works', 'reviews', 'visit', 'faq', 'booking'].forEach((id) => { const s = document.getElementById(id); if (s) navObserver.observe(s); });

  /* ---------- Появление при прокрутке ---------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('is-visible');
      // после появления снимаем классы, чтобы работали собственные ховеры элемента
      const delay = parseFloat(el.style.getPropertyValue('--rd')) || 0;
      setTimeout(() => { if (el.classList.contains('step') && el.classList.contains('is-lit')) el.classList.add('quiet'); el.classList.remove('reveal', 'is-visible'); el.style.removeProperty('--rd'); }, 1000 + delay * 1000);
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
  // Заголовки в таблице написаны по-человечески («Цена от, ₸»), а коду нужны короткие имена.
  // Старые имена (услуга_ru, цена_от…) тоже понимаем.
  const colKey = (h) => {
    const s = h.trim().toLowerCase();
    const l = /каз|kk|kz|қаз/.test(s) ? '_kk' : '_ru';
    if (/^категор/.test(s)) return 'категория';
    if (/^услуг/.test(s)) return 'услуга' + l;
    if (/^цена/.test(s)) return 'цена_от';
    if (/^показ/.test(s)) return 'показывать';
    if (/^имя/.test(s)) return 'имя';
    if (/^специальн/.test(s)) return 'специальность' + l;
    if (/^стаж/.test(s)) return 'стаж_лет';
    if (/^фото/.test(s)) return 'фото';
    if (/^текст/.test(s)) return 'текст' + l;
    if (/^(до|действует)/.test(s)) return 'до';
    if (/^город/.test(s)) return 'город' + l;
    if (/^филиал/.test(s)) return 'филиал' + l;
    if (/^адрес/.test(s)) return 'адрес' + l;
    if (/^часы/.test(s)) return 'часы' + l;
    if (/^телефон/.test(s)) return 'телефон';
    if (/^(whats|ватс)/.test(s)) return 'whatsapp';
    if (/^(точка|карта|координат)/.test(s)) return 'точка';
    if (/^2\s*(гис|gis)|^(отзыв|пікір)/.test(s)) return '2гис';
    if (/^(раздел|бөлім)/.test(s)) return 'раздел';
    if (/^(после|кейін)/.test(s)) return 'после';
    if (/^(подпис|жазу)/.test(s)) return 'подпись' + l;
    return s;
  };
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
    const head = clean[0].map(colKey);
    return clean.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
  };
  // пустая клетка = показывать; прятать только явным «нет»
  const isShown = (v) => !/^(false|нет|жоқ|no|0)$/i.test(String(v || '').trim());
  // «18 000», «18,000», «18 000,00 ₸», «от 18000», «25 000 – 30 000» (берём первое), «бесплатно»
  const toNum = (v) => {
    const t = String(v || '').replace(/[\s\u00a0\u202f]/g, '');
    const m = t.match(/\d[\d.,]*/);
    if (!m) return /бесплат|тегін/i.test(t) ? 0 : null;
    return Number(m[0].replace(/[.,]+$/, '').replace(/[.,]\d{1,2}$/, '').replace(/\D/g, ''));
  };
  const parseDate = (v) => {
    const s = String(v || '').trim();
    let m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1], 23, 59, 59);
    m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59);
    return null;
  };

  // Фото врача: art-1…4, img/…, ссылка на картинку или обычная ссылка «Поделиться» из Google Диска.
  // Ссылка Диска ведёт на страницу, а не на картинку, поэтому достаём номер файла и просим уменьшенную копию.
  const driveId = (v) => {
    const m = /^https?:\/\/(?:drive|docs)\.google\.com\/.*?(?:\/d\/|[?&]id=)([\w-]{20,})/.exec(v);
    return m ? m[1] : '';
  };
  const photoSrc = (v, w = 400) => {
    const s = String(v || '').trim();
    const id = driveId(s);
    if (id) return `https://lh3.googleusercontent.com/d/${id}=w${w}`;
    return /^https?:\/\/|^img\/|^art-[\w-]+$/.test(s) ? s : '';
  };

  // Точка на карте: «51.0966, 71.4262» (так копирует Google Карта) или ссылка 2ГИС (там сначала долгота).
  const parsePoint = (v) => {
    let s = String(v || '').trim();
    try { s = decodeURIComponent(s); } catch (e) {}
    const link = /^https?:/.test(s);
    const m = link ? (s.match(/[?&]m=(\d+\.\d+),(\d+\.\d+)/) || s.match(/(\d+\.\d+),(\d+\.\d+)/)) : s.match(/(\d+\.\d+)[\s,;]+(\d+\.\d+)/);
    if (!m) return null;
    let [lat, lon] = link ? [+m[2], +m[1]] : [+m[1], +m[2]];
    if (lat > 56 && lon < 56) [lat, lon] = [lon, lat];   // широта Казахстана — от 40 до 56
    return { lat, lon };
  };
  // Ссылка на карточку в 2ГИС (или просто её номер) → адрес карточки без лишнего, напр. https://2gis.kz/astana/firm/700…
  const gisLink = (v, slug) => {
    const s = String(v || '').trim();
    const m = s.match(/^https?:\/\/(?:www\.)?(2gis\.[a-z]+)\/(?:kk\/|ru\/)?(?:[a-z_-]+\/)*?([a-z_-]+)\/(?:gallery\/)?firm\/(\d{6,})/i);
    if (m) return `https://${m[1]}/${m[2]}/firm/${m[3]}`;
    const id = s.match(/^(\d{6,})$/);
    return id ? `https://2gis.kz/${slug || 'astana'}/firm/${id[1]}` : '';
  };
  const prettyPhone = (v) => {
    const n = digits(v);
    return n.length === 11 ? `+${n[0]} (${n.slice(1, 4)}) ${n.slice(4, 7)}-${n.slice(7, 9)}-${n.slice(9)}` : String(v || '').trim();
  };
  const low = (v) => String(v || '').trim().toLowerCase().replace(/ё/g, 'е');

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
        photo: photoSrc(r['фото']),
        // «Левый берег, Сарыарка»; пусто или «Все» = принимает везде
        places: low(r['филиал_ru']).split(/[,;\n]/).map(low).filter((p) => p && !/^(все|барлы)/.test(p))
      })),
    branches: (rows) => rows
      .filter((r) => isShown(r['показывать']) && (r['филиал_ru'] || r['филиал_kk']) && (r['город_ru'] || r['город_kk']))
      .map((r) => {
        const two = (k) => ({ ru: r[k + '_ru'] || r[k + '_kk'] || '', kk: r[k + '_kk'] || r[k + '_ru'] || '' });
        const name = two('филиал'), city = two('город');
        return { id: low(city.ru) + '/' + low(name.ru), ...name, city, addr: two('адрес'), hours: two('часы'), phone: prettyPhone(r['телефон']), whatsapp: r['whatsapp'] || '', point: parsePoint(r['точка']), gis: r['2гис'] || '' };
      }),
    promos: (rows) => rows
      .filter((r) => isShown(r['показывать']) && (r['текст_ru'] || r['текст_kk']))
      .map((r) => ({ ru: r['текст_ru'] || r['текст_kk'], kk: r['текст_kk'] || r['текст_ru'], until: parseDate(r['до']) }))
      .filter((p) => !p.until || p.until >= new Date()),
    // лист «Галерея»: раздел (клиника / работы / документы), фото (или «до»), после, подпись
    gallery: (rows) => rows
      .filter((r) => isShown(r['показывать']) && photoSrc(r['фото']))
      .map((r) => {
        const k = low(r['раздел']);
        const type = /док|лиценз|сертиф|диплом|құжат/.test(k) ? 'docs' : /работ|^до([^а-яё]|$)|жұмыс/.test(k) ? 'works' : 'clinic';
        return { type, src: photoSrc(r['фото'], 1600), after: photoSrc(r['после'], 1600), ru: r['подпись_ru'] || r['подпись_kk'] || '', kk: r['подпись_kk'] || r['подпись_ru'] || '' };
      })
      .filter((g) => g.type !== 'works' || g.after)
  };

  const data = { services: [], doctors: [], promos: [], branches: [], gallery: [] };
  const load = (key, text) => {
    if (/^\s*</.test(text || '')) return false; // вместо таблицы пришла страница (ошибка или вход в Google)
    const list = normalize[key](parseCSV(text));
    if (!list.length && key !== 'promos' && key !== 'gallery') return false; // пустую или сломанную таблицу не принимаем
    data[key] = list;
    return true;
  };

  // 1) сразу — последние сохранённые данные или запасные, чтобы сайт не ждал сеть
  Object.keys(normalize).forEach((key) => {
    let cached = null;
    try { if (!CFG.local && !(CLIENT && key === 'branches')) cached = localStorage.getItem('smiled:' + key); } catch (e) {}
    if (!(cached && load(key, cached))) load(key, FALLBACK[key]);
  });

  // 2) потом — свежие данные из таблицы; если что-то поменялось, тихо обновляем
  const fetchText = (url) => {
    const ctrl = 'AbortController' in window ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), 10000);
    return fetch(url, { signal: ctrl ? ctrl.signal : undefined, cache: 'no-cache' })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .finally(() => clearTimeout(timer));
  };
  Object.entries(CFG.sheets || {}).forEach(([key, url]) => {
    if (!url || !normalize[key]) return;
    fetchText(url).then((text) => {
      let cached = null;
      try { if (!CFG.local) cached = localStorage.getItem('smiled:' + key); } catch (e) {}
      if (text === cached || !load(key, text)) return;
      try { if (!CFG.local) localStorage.setItem('smiled:' + key, text); } catch (e) {}
      if (key === 'services') { renderTabs(); renderPrices(false); lockPricesHeight(); renderSelect(); renderDirs(); }
      if (key === 'doctors') renderDoctors(false);
      if (key === 'promos') { renderPromo(); renderPrices(false); lockPricesHeight(); }
      if (key === 'branches') { renderNet(true); renderDoctors(false); }
      if (key === 'gallery') renderGallery();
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

  // идёт акция «Бесплатная консультация» — в ценах консультация тоже бесплатная, старая цена зачёркнута
  const byPromo = (s) => !!CT['price.promo'] && s.price > 0 && /^консультац/i.test(s.ru) && !!data.promos[0] && /бесплатн\S*\s+консультац/i.test(data.promos[0].ru);
  const priceRows = (items) => items.map((s, i) => {
    const inst = CFG.installment || {};
    const monthly = inst.months > 0 && s.price >= (inst.minPrice || 0) ? Math.ceil(s.price / inst.months / 100) * 100 : 0;
    const val = byPromo(s)
      ? `<span class="price__sum"><span class="price__val is-free">${esc(d().free)}</span><span class="price__month"><s>${fmt(s.price)}</s> ${esc(tx('price.promo'))}</span></span>`
      : s.price === 0
      ? `<span class="price__val is-free">${esc(d().free)}</span>`
      : `<span class="price__sum"><span class="price__val"><small>${esc(d().from)}</small>${fmt(s.price)}</span>${monthly ? `<span class="price__month">${esc(d().perMonth(fmt(monthly)))}</span>` : ''}</span>`;
    return `<button class="price" type="button" data-id="${s.id}" style="--i:${i}" aria-label="${esc(s[lang])} — ${esc(d().book)}">
      <span class="price__name">${esc(s[lang])}</span>${val}<span class="price__go">${arrow}</span></button>`;
  }).join('');

  /* Своя структура (layout: implant): все направления сразу, карточками.
     Имплантация и хирургия — первыми; первая карточка тёмная и широкая. */
  const CARDS = !!(CLIENT && CLIENT.layout === 'implant');
  const FIRST = ['имплантация', 'хирургия'];
  const CAT_ICON = {
    'имплантация': '<path d="M8 3h8l-1 5H9Z"/><path d="M9.5 8v13M14.5 8v13M9.5 11.5h5M9.5 15h5M9.5 18.5h5"/>',
    'хирургия': '<path d="M14 4 4 14l3 3L17 7"/><path d="m14 4 3 3 3-3-3-3Z"/><path d="M8 18l-3 3"/>',
    'терапия': '<path d="M12 5c-2-2-6-2-7 1-1 2.5 0 6 1 9 .6 2 1 5 2.5 5s1.5-3 2-4.5S11 13 12 13s1 1 1.5 2.5S14 20 15.5 20 17 17 17.6 15c1-3 2-6.5 1-9-1-3-5-3-6.6-1Z"/>',
    'гигиена': '<path d="M12 3s5 5.5 5 10a5 5 0 0 1-10 0c0-4.5 5-10 5-10Z"/><path d="M10 14a2 2 0 0 0 2 2"/>',
    'ортодонтия': '<path d="M3 9c3-2 15-2 18 0M3 15c3 2 15 2 18 0"/><rect x="6" y="10" width="3" height="4" rx="1"/><rect x="10.5" y="10" width="3" height="4" rx="1"/><rect x="15" y="10" width="3" height="4" rx="1"/>',
    'детская': '<circle cx="12" cy="12" r="9"/><path d="M8.5 14a4 4 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>'
  };
  const openCats = new Set();   // что раскрыто на телефоне; сначала — только первая карточка
  let cardsInit = false;
  const renderCards = () => {
    const list = cats().sort((a, b) => {
      const ia = FIRST.indexOf(a), ib = FIRST.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    if (!cardsInit && list.length) { cardsInit = true; openCats.add(list[0]); }
    pricesEl.innerHTML = list.map((c, i) => {
      const items = data.services.filter((x) => x.cat === c);
      const paid = items.map((x) => x.price).filter((n) => n > 0);
      // у главной карточки — цена самой услуги, а не самой дешёвой добавки к ней
      const min = !paid.length ? 0 : i === 0 ? paid[0] : Math.min(...paid);
      // последняя карточка добирает пустые места в ряду: на компьютере (3 колонки) и планшете (2)
      const last = i === list.length - 1 && i > 0;
      const sd = last ? [1, 3, 2][(list.length + 1) % 3] : 1, st = last && (list.length - 1) % 2 ? 2 : 1;
      return `<article class="pcard${i === 0 ? ' pcard--main' : ''}${sd > 1 ? ' pcard--wide' : ''}${st > 1 ? ' pcard--wide-t' : ''}${openCats.has(c) ? ' is-open' : ''}" style="--sd:${sd}">
        <header class="pcard__head">
          <svg class="icon pcard__icon" viewBox="0 0 24 24" aria-hidden="true">${CAT_ICON[c] || CAT_ICON['терапия']}</svg>
          <span class="pcard__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
          <h3 class="pcard__title">${esc(catLabel(c))}</h3>
          ${min ? `<p class="pcard__from">${esc(d().from)} <b>${fmt(min)}</b></p>` : ''}
          <button class="pcard__tog" type="button" data-cat="${esc(c)}" aria-expanded="${openCats.has(c)}" aria-controls="pc${i}" aria-label="${esc(catLabel(c))}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
        </header>
        <div class="pcard__list" id="pc${i}">${priceRows(items)}</div>
      </article>`;
    }).join('');
  };

  if (CARDS) pricesEl.addEventListener('click', (e) => {
    const t = e.target.closest('.pcard__tog');
    if (!t) return;
    const card = t.closest('.pcard'), on = card.classList.toggle('is-open');
    t.setAttribute('aria-expanded', String(on));
    openCats[on ? 'add' : 'delete'](t.dataset.cat);
    const box = card.querySelector('.pcard__list');
    if (on && !reduceMotion && box.animate) box.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  });

  // clinic: шапка карточки цен — значок, название и что входит в направление
  const svcHead = $('#svcHead');
  const renderSvcHead = (animate) => {
    if (!svcHead || !activeCat) return;
    const text = tx('dir.' + activeCat);
    svcHead.innerHTML = `<span class="dir__icon"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${CAT_ICON[activeCat] || CAT_ICON['терапия']}</svg></span>
      <div><h3 class="svc__title">${esc(catLabel(activeCat))}</h3>${text ? `<p class="svc__text">${esc(text)}</p>` : ''}</div>`;
    if (animate && !reduceMotion && svcHead.animate) svcHead.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  };

  const renderPrices = (animate = true) => {
    if (CARDS) {
      tabsEl.hidden = true;
      pricesEl.classList.add('prices--cards', 'no-anim');
      pricesEl.removeAttribute('role');
      renderCards();
      const inst = CFG.installment || {};
      pricesNote.hidden = !(inst.months > 0);
      pricesNote.textContent = CT['install.note'] ? CT['install.note'][lang === 'kk' ? 1 : 0] : inst.months > 0 ? d().installNote(inst.months) : '';
      return;
    }
    const items = data.services.filter((s) => s.cat === activeCat);
    renderSvcHead(animate);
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
    if (CARDS) { pricesEl.style.minHeight = ''; return; }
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
    markDirs();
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
  /* Нарисованные портреты врачей (в таблице в колонке «фото»: art-1 … art-4).
     Это иллюстрации, а не фото: пока у клиники нет снимков, страница не
     выглядит пустой. Форма и халат берут цвет сайта, поэтому подходят к любой теме. */
  const PORTRAITS = {
    1: { skin: '#f0c4a0', hair: '#2a1c16', style: 'long' },
    2: { skin: '#e3b089', hair: '#1d1512', style: 'short', steth: true },
    3: { skin: '#f3cfb2', hair: '#221915', style: 'bob', glasses: true },
    4: { skin: '#ebbd98', hair: '#3b2a20', style: 'bun' }
  };
  const HAIR = {
    long: {
      back: 'M37 56C35 31 49 27 60 27c12 0 26 4 23 29l3 40c-9 5-43 5-52 0Z',
      front: 'M40 54c-2-17 9-24 20-24 13 0 21 7 20 22-7-8-15-12-25-11-7 1-12 6-15 13Z'
    },
    short: {
      back: '',
      front: 'M40 53c-3-17 7-25 20-25 14 0 22 8 20 24-3-7-8-11-14-12-9-1-17 1-22 5-2 2-3 5-4 8Z'
    },
    bob: {
      back: 'M37 57c-2-25 11-29 23-29s25 4 23 29l1 17c-5 4-11 3-14-1H50c-3 4-9 5-14 1Z',
      front: 'M40 51c0-14 8-21 20-21s20 7 20 21c-6-3-12-4-20-4s-14 1-20 4Z'
    },
    bun: {
      back: 'M51 25a9 9 0 1 0 18 0a9 9 0 1 0-18 0Z',
      front: 'M40 55c-2-16 8-23 20-23s22 7 20 23c-4-9-11-14-20-14s-16 5-20 14Z'
    }
  };
  const portrait = (n) => {
    const p = PORTRAITS[n] || PORTRAITS[1];
    const h = HAIR[p.style];
    return `<svg class="pt" viewBox="0 0 120 120" aria-hidden="true">
      <path class="pt-coat" d="M8 122c2-20 20-31 52-31s50 11 52 31Z"/>
      <path class="pt-scrub" d="M47 91l13 17 13-17Z"/>
      <path class="pt-lapel" d="M47 91l13 17-6 14H42Zm26 0-13 17 6 14h12Z"/>
      ${h.back ? `<path d="${h.back}" fill="${p.hair}"/>` : ''}
      <path d="M52 72h16v20c-4 4-12 4-16 0Z" fill="${p.skin}"/>
      <path d="M52 80c5 3 11 3 16 0v-8H52Z" fill="#000" opacity=".09"/>
      <circle cx="40.5" cy="59" r="4.5" fill="${p.skin}"/>
      <circle cx="79.5" cy="59" r="4.5" fill="${p.skin}"/>
      <ellipse cx="60" cy="56" rx="19.5" ry="22.5" fill="${p.skin}"/>
      <path d="${h.front}" fill="${p.hair}"/>
      <g class="pt-eyes" fill="#2a211c"><circle cx="53" cy="59" r="2"/><circle cx="67" cy="59" r="2"/></g>
      <path d="M49 53.5q4-2 7 0M64 53.5q3-2 7 0" stroke="${p.hair}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <circle cx="48.5" cy="66" r="3.4" fill="#e8787a" opacity=".22"/>
      <circle cx="71.5" cy="66" r="3.4" fill="#e8787a" opacity=".22"/>
      <path d="M55 68q5 4.5 10 0" stroke="#9a4e3e" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      ${p.glasses ? '<g stroke="#2a211c" stroke-width="1.4" fill="rgba(255,255,255,.18)"><circle cx="53" cy="59" r="5.6"/><circle cx="67" cy="59" r="5.6"/><path d="M58.6 59h2.8" fill="none"/></g>' : ''}
      ${p.steth ? '<path class="pt-steth" d="M50 92c-6 8-4 18 4 21m16-21c6 8 4 18-4 21" fill="none" stroke-width="2.2" stroke-linecap="round"/><circle class="pt-steth-end" cx="60" cy="114" r="4"/>' : ''}
    </svg>`;
  };
  const avatar = (doc) => {
    const art = /^art-(\d+)$/.exec(doc.photo);
    if (art) return portrait(+art[1]);
    if (doc.photo) return `<img src="${esc(doc.photo)}" alt="${esc(doc.name)}" width="176" height="176" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`;
    return `<span aria-hidden="true">${esc(initials(doc.name))}</span>`;
  };
  /* Врачи по филиалам. Филиалы одного города — кнопка на каждый филиал;
     разные города — кнопка на каждый город. Кнопок нет, если в таблице
     никто из врачей не привязан к филиалу. */
  const filterEl = $('#doctorsFilter');
  let docPick = '';
  const worksAt = (doc, b) => doc.places.some((p) => p === low(b.ru) || p === low(b.kk) || p === low(b.city.ru) || p === low(b.city.kk));
  const renderDoctors = (withReveal = true) => {
    const cities = netCities();
    const all = cities.flatMap((c) => c.branches);
    const many = cities.length > 1;
    const places = new Map(data.doctors.map((doc) => [doc, all.filter((b) => worksAt(doc, b))]));
    // опечатка в названии филиала не прячет врача: такой показывается везде
    const known = new Set(data.branches.flatMap((b) => [b.ru, b.kk, b.city.ru, b.city.kk].map(low)));
    const everywhere = (doc) => !doc.places.some((p) => known.has(p));
    const bound = all.length > 1 && data.doctors.some((doc) => places.get(doc).length);
    const groups = !bound ? [] : (many ? cities.map((c) => ({ id: c.id, label: c[lang], list: c.branches })) : all.map((b) => ({ id: b.id, label: b[lang], list: [b] })))
      .filter((g) => data.doctors.some((doc) => everywhere(doc) || places.get(doc).some((b) => g.list.includes(b))));
    const on = groups.length > 1;   // выбирать не из чего — кнопок нет
    const pick = on ? groups.find((g) => g.id === docPick) : null;
    if (!pick) docPick = '';
    const n = d().net;
    filterEl.hidden = !on;
    filterEl.setAttribute('aria-label', n.docs);
    const focused = filterEl.contains(document.activeElement);
    filterEl.innerHTML = on ? [{ id: '', label: n.any }, ...groups].map((g) => `<label class="chip"><input type="radio" name="docBranch" value="${esc(g.id)}"${g.id === docPick ? ' checked' : ''} /><span>${esc(g.label)}</span></label>`).join('') : '';
    if (focused && on) filterEl.querySelector('input:checked').focus({ preventScroll: true });
    const placeText = (doc) => (everywhere(doc) ? n.all : [...new Set(places.get(doc).map((b) => (many ? b.city : b)[lang]))].join(', '));
    const shown = data.doctors.filter((doc) => !on || everywhere(doc) || places.get(doc).some((b) => !pick || pick.list.includes(b)));
    doctorsEl.innerHTML = shown.map((doc, i) => `
      <li class="doctor${withReveal ? ' reveal' : ''}">
        <div class="doctor__photo" style="--h:${HUES[data.doctors.indexOf(doc) % HUES.length]}">
          ${avatar(doc)}
        </div>
        <p class="doctor__name">${esc(doc.name)}</p>
        <p class="doctor__role">${esc(doc[lang])}</p>
        ${doc.exp ? `<p class="doctor__exp">${esc(d().exp(doc.exp))}</p>` : ''}
        ${on ? `<p class="doctor__place">${esc(placeText(doc))}</p>` : ''}
      </li>`).join('');
    // фото не загрузилось: для Google Диска пробуем второй адрес, потом показываем инициалы
    doctorsEl.querySelectorAll('img').forEach((img) => img.addEventListener('error', () => {
      const g = /^https:\/\/lh3\.googleusercontent\.com\/d\/([\w-]+)=/.exec(img.src);
      if (g) { img.src = `https://drive.google.com/thumbnail?id=${g[1]}&sz=w400`; return; }
      const name = img.alt;
      img.replaceWith(Object.assign(document.createElement('span'), { textContent: initials(name) }));
    }));
    if (withReveal) observeReveal(doctorsEl);
  };
  filterEl.addEventListener('change', (e) => {
    docPick = e.target.value;
    renderDoctors(false);
    doctorsEl.scrollLeft = 0;
    // на телефоне кнопки — лента: выбранная плавно встаёт в середину
    const on = filterEl.querySelector('input:checked').parentNode;
    const box = filterEl.getBoundingClientRect(), r = on.getBoundingClientRect();
    filterEl.scrollTo({ left: filterEl.scrollLeft + r.left - box.left - (box.width - r.width) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
    if (!reduceMotion && doctorsEl.animate) doctorsEl.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    // этот же филиал сразу выбран в записи (город — только если был другой)
    const b = netCities().flatMap((c) => c.branches).find((x) => x.id === docPick || x.city.id === docPick);
    if (b && branch && branch.id !== docPick && branch.city.id !== docPick) { branch = b; renderNet(true); }
  });

  /* ---------- Акция ---------- */
  const promoEl = $('#promo');
  const renderPromo = () => {
    const p = CLIENT && CLIENT.promo === false ? null : data.promos[0];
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

  /* =========================================================
     ГАЛЕРЕЯ (структура «clinic»): фото клиники, направления,
     «до / после», документы и просмотр на весь экран
     ========================================================= */
  const tx = (k) => (lang === 'kk' && KK[k]) || (CT[k] ? CT[k][0] : '');
  const isArt = (s) => /^art-/.test(s || '');
  let artN = 0;

  /* Нарисованные заглушки: комнаты клиники, улыбки «до/после», документы.
     Цвета — от цвета сайта (классы ga-*), поэтому подходят к любой клинике. */
  const plant = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 0l4-30h20l4 30Z" fill="#fff"/><path d="M-10-30h20" stroke="#dfe5ee" stroke-width="3"/>
    <g fill="#6fae96"><ellipse cx="-12" cy="-52" rx="7" ry="20" transform="rotate(-28 -12 -52)"/><ellipse cx="11" cy="-56" rx="7" ry="22" transform="rotate(24 11 -56)"/></g>
    <g fill="#4f927b"><ellipse cx="0" cy="-64" rx="7" ry="26"/><ellipse cx="-4" cy="-44" rx="5" ry="14" transform="rotate(-50 -4 -44)"/></g></g>`;
  const ROOMS = {
    1: () => `<rect width="400" height="300" fill="#f3f6fa"/><rect y="222" width="400" height="78" fill="#e4e9f0"/><path d="M0 222h400" stroke="#d3dae4" stroke-width="2"/>
      <path d="M0 262h400M0 290h400" stroke="#dbe1ea" stroke-width="1.5"/>
      <rect x="112" y="46" width="176" height="96" rx="16" class="ga-soft"/>
      <g transform="translate(200 90)" class="ga-acc"><path d="M-13-22c-9 0-14 7-14 16 0 8 3 13 5 23 1 7 3 12 7 12s4-7 6-12c1-4 2-6 4-6s3 2 4 6c2 5 2 12 6 12s6-5 7-12c2-10 5-15 5-23 0-9-5-16-14-16-4 0-6 2-8 2s-4-2-8-2Z"/></g>
      <rect x="174" y="122" width="52" height="5" rx="2.5" class="ga-mid"/>
      ${[132, 200, 268].map((x) => `<path d="M${x} 0v20" stroke="#c6cfdb" stroke-width="2"/><path d="M${x - 15} 34a15 15 0 0 1 30 0Z" class="ga-deep"/><ellipse cx="${x}" cy="36" rx="9" ry="3" fill="#fff6d8"/>`).join('')}
      <rect x="62" y="158" width="276" height="16" rx="8" fill="#dbe2eb"/>
      <rect x="72" y="170" width="256" height="62" rx="12" fill="#fff"/>
      <rect x="72" y="204" width="256" height="7" class="ga-acc"/>
      <rect x="236" y="126" width="46" height="32" rx="5" fill="#2b3442"/><rect x="240" y="130" width="38" height="24" rx="2" class="ga-mid" opacity=".55"/><rect x="255" y="157" width="8" height="3" fill="#2b3442"/>
      <rect x="110" y="146" width="30" height="12" rx="3" fill="#fff"/><rect x="113" y="140" width="24" height="7" rx="2" class="ga-soft"/>
      ${plant(358, 230, 1.15)}${plant(36, 232, 0.8)}`,
    2: () => `<rect width="400" height="300" fill="#f3f6fa"/><rect y="226" width="400" height="74" fill="#e4e9f0"/><path d="M0 226h400" stroke="#d3dae4" stroke-width="2"/>
      <rect x="30" y="38" width="118" height="124" rx="10" fill="#fff"/><rect x="38" y="46" width="102" height="108" rx="6" fill="#dce8f4"/>
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M38 ${58 + i * 14}h102" stroke="#fff" stroke-width="3" opacity=".8"/>`).join('')}
      <rect x="296" y="140" width="84" height="86" rx="8" fill="#fff"/><rect x="290" y="132" width="96" height="12" rx="6" fill="#dbe2eb"/><path d="M338 152v66" stroke="#e4e9f0" stroke-width="2"/><rect x="328" y="176" width="3" height="16" rx="1.5" fill="#c6cfdb"/><rect x="345" y="176" width="3" height="16" rx="1.5" fill="#c6cfdb"/>
      <path d="M204 0v34q0 10 10 10h46" fill="none" stroke="#c6cfdb" stroke-width="6" stroke-linecap="round"/>
      <path d="M248 52 210 150h110L282 52Z" class="ga-mid" opacity=".18"/>
      <ellipse cx="265" cy="50" rx="24" ry="9" fill="#2b3442"/><ellipse cx="265" cy="54" rx="14" ry="3.5" fill="#fff6d8"/>
      <rect x="176" y="200" width="70" height="26" rx="8" fill="#c9d1dc"/><rect x="200" y="168" width="22" height="36" fill="#d5dce6"/>
      <path d="M96 176q-10 0-10 10t10 10h126q18 0 26-14l34-58q6-11-4-16t-17 6l-30 52H96Z" class="ga-acc"/>
      <rect x="262" y="78" width="30" height="20" rx="10" transform="rotate(-58 277 88)" class="ga-deep"/>
      <path d="M150 150v-28h40" fill="none" stroke="#c6cfdb" stroke-width="4" stroke-linecap="round"/><rect x="132" y="112" width="64" height="8" rx="4" fill="#dbe2eb"/>
      ${plant(40, 228, 0.9)}`,
    3: () => `<rect width="400" height="300" fill="#f3f6fa"/><rect y="226" width="400" height="74" fill="#e4e9f0"/><path d="M0 226h400" stroke="#d3dae4" stroke-width="2"/>
      <rect x="92" y="42" width="78" height="64" rx="6" fill="#fff"/><rect x="99" y="49" width="64" height="50" rx="3" class="ga-soft"/><path d="M99 86q16-18 32-6t32-8v27H99Z" class="ga-mid"/>
      <rect x="184" y="56" width="58" height="50" rx="6" fill="#fff"/><rect x="191" y="63" width="44" height="36" rx="3" fill="#f6efe2"/><circle cx="213" cy="81" r="10" class="ga-mid" opacity=".7"/>
      <rect x="66" y="142" width="218" height="54" rx="18" class="ga-mid"/>
      <rect x="58" y="184" width="234" height="36" rx="14" class="ga-acc"/>
      <rect x="44" y="168" width="28" height="56" rx="13" class="ga-deep"/><rect x="278" y="168" width="28" height="56" rx="13" class="ga-deep"/>
      <path d="M70 224v10M280 224v10" stroke="#9aa6b5" stroke-width="5" stroke-linecap="round"/>
      <rect x="112" y="158" width="44" height="30" rx="10" fill="#fff" opacity=".85" transform="rotate(-8 134 173)"/>
      <ellipse cx="340" cy="204" rx="30" ry="7" fill="#fff"/><path d="M340 210v24" stroke="#c6cfdb" stroke-width="4"/><path d="M322 236h36" stroke="#c6cfdb" stroke-width="4" stroke-linecap="round"/>
      <rect x="328" y="188" width="22" height="14" rx="3" class="ga-soft"/>
      <path d="M368 226V60" stroke="#c6cfdb" stroke-width="3"/><path d="M352 62a16 16 0 0 1 32 0Z" class="ga-deep"/>
      ${plant(24, 228, 1.05)}`
  };
  const roomSVG = (n) => `<svg class="ga" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(ROOMS[n] || ROOMS[1])()}</svg>`;

  // улыбка: один и тот же «снимок», меняются только зубы — как настоящее фото до и после
  const UPPER = [[20, 146], [25, 152], [28, 155], [34, 162], [34, 162], [28, 155], [25, 152], [20, 146]];
  const LOWER = [[18, 142], [20, 146], [21, 149], [22, 151], [22, 151], [21, 149], [20, 146], [18, 142]];
  const toothPath = (x, w, top, bottom, chip = 0) => {
    const r = Math.min(7, w / 3);
    return chip
      ? `M${x} ${top}h${w}v${bottom - top - r}q0 ${r} -${r} ${r}h-${(w - 2 * r) * 0.45}l-${(w - 2 * r) * 0.3} -${chip}l-${(w - 2 * r) * 0.25} ${chip * 0.4}q-${r} 0 -${r} -${r}Z`
      : `M${x} ${top}h${w}v${bottom - top - r}q0 ${r} -${r} ${r}h-${w - 2 * r}q-${r} 0 -${r} -${r}Z`;
  };
  const SMILES = {
    1: { a: { shade: '#e4cf96', neck: '#c9a75e', stains: true }, b: {} },
    2: { a: { missing: 2 }, b: {} },   // слева от середины — в половине «до»
    3: { a: { chips: { 3: 10, 4: 6 }, shade: '#efe4c8', neck: '#d8c08c', gap: true }, b: {} },
    4: { a: { crooked: true }, b: {} }
  };
  const smileSVG = (n, phase) => {
    const o = (SMILES[n] || SMILES[1])[phase] || {};
    const id = 'sm' + (++artN);
    const shade = o.shade || '#fbf9f4';
    const tooth = `fill="url(#${id}t)" stroke="#000" stroke-opacity=".13" stroke-width="1.2"`;
    let x = 93;
    const upper = UPPER.map(([w, b], i) => {
      const x0 = x; x += w;
      if (o.missing === i) return `<path d="M${x0 + 1} 100h${w - 2}v14q-${(w - 2) / 2} 7-${w - 2} 0Z" fill="#d9767a"/>`;
      let tr = '', ww = w, xx = x0, bb = b;
      if (o.crooked) {
        const k = [0, 0, -3, 2, -2, 4, -1, 0][i];
        tr = k ? ` transform="rotate(${k} ${x0 + w / 2} 104)"` : '';
        if (i === 2) { xx += 3; ww -= 4; bb -= 7; }          // зуб «спрятался» назад
        if (i === 5) { xx -= 3; ww += 2; bb += 3; }          // а этот вылез вперёд и налез на соседа
        if (i === 3) { bb += 2; }
      }
      if (o.gap && i === 3) xx -= 2.5;
      if (o.gap && i === 4) xx += 2.5;
      const order = o.crooked && i === 5 ? 1 : 0;
      return `<path data-o="${order}" d="${toothPath(xx, ww, 100, bb, (o.chips || {})[i] || 0)}" ${tooth}${tr}/>`;
    });
    // выступающий зуб рисуем последним — он сверху соседей
    const up = upper.filter((t) => !t.includes('data-o="1"')).join('') + upper.filter((t) => t.includes('data-o="1"')).join('');
    x = 116;
    const lower = LOWER.map(([w, t], i) => {
      const x0 = x; x += w;
      const k = o.crooked ? [0, 2, -3, 0, 4, -2, 1, 0][i] : 0;
      return `<path d="M${x0} 200v-${200 - t - 6}q0-6 6-6h${w - 12}q6 0 6 6v${200 - t - 6}Z" ${tooth} opacity=".92"${k ? ` transform="rotate(${k} ${x0 + w / 2} 190)"` : ''}/>`;
    }).join('');
    const stains = o.stains ? '<g fill="#b89150" opacity=".35"><ellipse cx="176" cy="152" rx="5" ry="3"/><ellipse cx="225" cy="150" rx="4" ry="3"/><ellipse cx="140" cy="146" rx="3" ry="2"/><ellipse cx="262" cy="146" rx="3" ry="2"/></g>' : '';
    return `<svg class="ga" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><clipPath id="${id}c"><path d="M92 128C140 106 176 112 200 116 224 112 260 106 308 128 268 182 132 182 92 128Z"/></clipPath>
      <linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.neck || '#eadcc2'}"/><stop offset=".38" stop-color="${shade}"/><stop offset=".82" stop-color="${shade}"/><stop offset="1" stop-color="#dfe5ea"/></linearGradient>
      <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#2a0f12" stop-opacity=".55"/><stop offset=".3" stop-color="#2a0f12" stop-opacity="0"/><stop offset=".7" stop-color="#2a0f12" stop-opacity="0"/><stop offset="1" stop-color="#2a0f12" stop-opacity=".55"/></linearGradient>
      <radialGradient id="${id}f" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#f6d6bb"/><stop offset="1" stop-color="#dfa985"/></radialGradient></defs>
      <rect width="400" height="260" fill="url(#${id}f)"/>
      <g transform="translate(200 138) scale(1.42) translate(-200 -138)">
      <path d="M68 128C108 94 150 82 182 94Q200 101 218 94C250 82 292 94 332 128 292 206 108 206 68 128Z" fill="#c6716b"/>
      <path d="M68 128C108 94 150 82 182 94Q200 101 218 94C250 82 292 94 332 128 300 118 250 108 200 112 150 108 100 118 68 128Z" fill="#b05d59"/>
      <path d="M120 170q80 26 160 0" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="6" stroke-linecap="round"/>
      <path d="M92 128C140 106 176 112 200 116 224 112 260 106 308 128 268 182 132 182 92 128Z" fill="#3d171b"/>
      <g clip-path="url(#${id}c)">
        <path d="M80 96h240v14q-60-6-120-4t-120 8Z" fill="#df8a8c"/>
        ${lower}${up}${stains}
        <rect x="80" y="96" width="240" height="110" fill="url(#${id}s)"/>
        <ellipse cx="181" cy="128" rx="4" ry="11" fill="#fff" opacity=".45"/><ellipse cx="215" cy="128" rx="4" ry="11" fill="#fff" opacity=".45"/>
      </g></g></svg>`;
  };
  const docSVG = (n) => {
    const id = 'dc' + (++artN);
    const land = n === 1;
    const rows = (y0, k) => Array.from({ length: k }, (_, i) => `<rect x="${land ? 54 : 48}" y="${y0 + i * 16}" width="${(land ? 192 : 204) - (i % 3) * 26}" height="6" rx="3" fill="#d6dce5"/>`).join('');
    return `<svg class="ga" viewBox="0 0 300 400" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f1f4f8"/></linearGradient></defs>
      <rect width="300" height="400" rx="6" fill="url(#${id})"/>
      <rect x="16" y="16" width="268" height="368" rx="4" fill="none" class="ga-stroke" stroke-width="2"/>
      <rect x="22" y="22" width="256" height="356" rx="3" fill="none" class="ga-stroke" stroke-width=".8" opacity=".5"/>
      ${land
        ? `<circle cx="150" cy="78" r="26" class="ga-soft"/><path d="M150 60l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1Z" class="ga-acc"/>
           <rect x="80" y="122" width="140" height="10" rx="5" class="ga-acc"/><rect x="104" y="142" width="92" height="6" rx="3" class="ga-mid"/>${rows(172, 8)}`
        : `<path d="M150 46c-24 0-40 14-40 34h80c0-20-16-34-40-34Z" class="ga-soft"/><rect x="62" y="96" width="176" height="14" rx="7" class="ga-acc"/><rect x="92" y="120" width="116" height="6" rx="3" class="ga-mid"/>
           <rect x="70" y="150" width="160" height="10" rx="5" fill="#2b3442" opacity=".75"/>${rows(180, n === 2 ? 6 : 7)}`}
      <path d="M60 330q14-16 24-2t22-6 18 4" fill="none" stroke="#2b3442" stroke-width="1.6" opacity=".6"/>
      <g transform="rotate(-14 222 322)" opacity=".7"><circle cx="222" cy="322" r="30" fill="none" class="ga-stroke" stroke-width="2.4"/><circle cx="222" cy="322" r="22" fill="none" class="ga-stroke" stroke-width="1"/><path d="M210 322h24M222 310v24" class="ga-stroke" stroke-width="1.4"/></g>
      <text x="150" y="250" text-anchor="middle" transform="rotate(-24 150 250)" class="ga-mark">${esc(tx('sample').toUpperCase())}</text>
    </svg>`;
  };
  const artSVG = (src) => {
    let m = /^art-room-(\d)$/.exec(src); if (m) return roomSVG(+m[1]);
    m = /^art-smile-(\d)([ab])$/.exec(src); if (m) return smileSVG(+m[1], m[2]);
    m = /^art-doc-(\d)$/.exec(src); if (m) return docSVG(+m[1]);
    return roomSVG(1);
  };
  const galleryImg = (src, alt, w = 1600) => (isArt(src)
    ? artSVG(src)
    : `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false" data-w="${w}" />`);
  // Google Диск иногда не отдаёт большую копию — просим «миниатюру» того же файла
  const imgFallback = (scope) => scope.querySelectorAll('img[data-w]').forEach((img) => img.addEventListener('error', () => {
    const g = /^https:\/\/lh3\.googleusercontent\.com\/d\/([\w-]+)=/.exec(img.src);
    if (g) img.src = `https://drive.google.com/thumbnail?id=${g[1]}&sz=w${img.dataset.w}`;
  }, { once: true }));

  /* ---------- Просмотр на весь экран ---------- */
  let lb = null, lbList = [], lbI = 0, lbBack = null;
  const lbBuild = () => {
    lb = document.createElement('div');
    lb.className = 'lb';
    lb.hidden = true;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = `<div class="lb__stage"><figure class="lb__fig"></figure></div>
      <p class="lb__cap"><span class="lb__text"></span><span class="lb__count"></span></p>
      <button class="lb__btn lb__close" type="button"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <button class="lb__btn lb__nav lb__prev" type="button"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button class="lb__btn lb__nav lb__next" type="button"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
    document.body.appendChild(lb);
    lb.querySelector('.lb__close').addEventListener('click', lbClose);
    lb.querySelector('.lb__prev').addEventListener('click', () => lbShow(lbI - 1, -1));
    lb.querySelector('.lb__next').addEventListener('click', () => lbShow(lbI + 1, 1));
    lb.addEventListener('click', (e) => { if (e.target === lb || e.target.classList.contains('lb__stage')) lbClose(); });
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') lbClose();
      else if (e.key === 'ArrowRight') lbShow(lbI + 1, 1);
      else if (e.key === 'ArrowLeft') lbShow(lbI - 1, -1);
      else if (e.key === 'Tab') {   // фокус не уходит из окна
        const f = [...lb.querySelectorAll('button:not([hidden])')];
        const i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    // листание пальцем
    let sx = null, sy = 0;
    const stage = lb.querySelector('.lb__stage');
    stage.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
    stage.addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) lbShow(lbI + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
  };
  const lbLabels = () => {
    lb.setAttribute('aria-label', tx('lb.open'));
    lb.querySelector('.lb__close').setAttribute('aria-label', tx('lb.close'));
    lb.querySelector('.lb__prev').setAttribute('aria-label', tx('lb.prev'));
    lb.querySelector('.lb__next').setAttribute('aria-label', tx('lb.next'));
  };
  function lbShow(i, dir = 0) {
    const n = lbList.length;
    if (!n) return;
    lbI = (i + n) % n;
    const g = lbList[lbI];
    const fig = lb.querySelector('.lb__fig');
    fig.className = 'lb__fig lb__fig--' + g.type;
    fig.innerHTML = galleryImg(g.src, g[lang]).replace(' loading="lazy"', '');
    imgFallback(fig);
    lb.querySelector('.lb__text').innerHTML = `${isArt(g.src) ? `<span class="tag">${esc(tx('sample'))}</span> ` : ''}${esc(g[lang])}`;
    lb.querySelector('.lb__count').textContent = n > 1 ? `${lbI + 1} / ${n}` : '';
    lb.querySelectorAll('.lb__nav').forEach((b) => { b.hidden = n < 2; });
    if (dir && !reduceMotion && fig.animate) fig.animate([{ opacity: 0, transform: `translateX(${dir * 40}px) scale(0.98)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  }
  const lbOpen = (list, i, opener) => {
    if (!lb) lbBuild();
    lbList = list;
    lbBack = opener || null;
    lbLabels();
    lbShow(i);
    // страница под окном не прокручивается и не «прыгает» из-за пропавшей полосы прокрутки
    const bar = window.innerWidth - root.clientWidth;
    root.style.setProperty('--sbw', bar + 'px');
    root.classList.add('lb-lock');
    lb.hidden = false;
    void lb.offsetWidth;
    lb.classList.add('is-open');
    lb.querySelector('.lb__close').focus({ preventScroll: true });
  };
  function lbClose() {
    if (!lb || lb.hidden) return;
    lb.classList.remove('is-open');
    setTimeout(() => {
      lb.hidden = true;
      root.classList.remove('lb-lock');
      if (lbBack) lbBack.focus({ preventScroll: true });
    }, reduceMotion ? 0 : 320);
  }

  /* ---------- О клинике: фото по очереди ---------- */
  const aboutTrack = $('#aboutTrack');
  let slideI = 0, slideTimer = null, slidesSeen = false, slideHold = false;
  const clinicPics = () => data.gallery.filter((g) => g.type === 'clinic');
  const goSlide = (i) => {
    const list = clinicPics();
    if (!aboutTrack || !list.length) return;
    slideI = (i + list.length) % list.length;
    aboutTrack.querySelectorAll('.slide').forEach((s, k) => { s.classList.toggle('is-on', k === slideI); s.setAttribute('aria-hidden', String(k !== slideI)); });
    $('#aboutDots').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-current', String(k === slideI)));
    const g = list[slideI];
    $('#aboutCap').innerHTML = `${isArt(g.src) ? `<span class="tag">${esc(tx('sample'))}</span>` : ''}<span>${esc(g[lang])}</span>`;
    $('#aboutCap').hidden = !g[lang] && !isArt(g.src);
  };
  const slidePlay = () => {
    clearInterval(slideTimer);
    if (reduceMotion || clinicPics().length < 2) return;
    slideTimer = setInterval(() => { if (slidesSeen && !slideHold && !document.hidden) goSlide(slideI + 1); }, 5000);
  };
  const renderAbout = () => {
    if (!aboutTrack) return;
    const list = clinicPics();
    $('#aboutMedia').hidden = !list.length;
    $('#about').classList.toggle('about--solo', !list.length);
    if (slideI >= list.length) slideI = 0;
    aboutTrack.innerHTML = list.map((g, i) => `<figure class="slide${i === slideI ? ' is-on' : ''}" aria-hidden="${i !== slideI}">${galleryImg(g.src, g[lang])}</figure>`).join('');
    imgFallback(aboutTrack);
    $('#aboutDots').innerHTML = list.length > 1 ? list.map((g, i) => `<button type="button" aria-label="${esc(g[lang] || String(i + 1))}" aria-current="${i === slideI}"><span></span></button>`).join('') : '';
    $('#aboutSlides').querySelectorAll('.slides__arrow').forEach((b) => { b.hidden = list.length < 2; });
    goSlide(slideI);
    slidePlay();
  };
  if (aboutTrack) {
    const box = $('#aboutSlides');
    box.querySelector('.slides__arrow--prev').addEventListener('click', () => { goSlide(slideI - 1); slidePlay(); });
    box.querySelector('.slides__arrow--next').addEventListener('click', () => { goSlide(slideI + 1); slidePlay(); });
    $('#aboutDots').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      goSlide([...b.parentNode.children].indexOf(b));
      slidePlay();
    });
    // мышь над фото или фокус внутри — не листаем сами
    box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') slideHold = true; });
    box.addEventListener('pointerleave', () => { slideHold = false; });
    box.addEventListener('focusin', () => { slideHold = true; });
    box.addEventListener('focusout', () => { slideHold = false; });
    new IntersectionObserver((es) => { slidesSeen = es[0].isIntersecting; }, { threshold: 0.3 }).observe(box);
    // свайп — листает, простое нажатие — открывает фото крупно
    let sx = null, sy = 0;
    aboutTrack.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
    aboutTrack.addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { goSlide(slideI + (dx < 0 ? 1 : -1)); slidePlay(); }
      else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) lbOpen(clinicPics(), slideI, box.querySelector('.slides__arrow--next'));
    });
    aboutTrack.addEventListener('pointercancel', () => { sx = null; });
  }

  /* ---------- Направления (clinic): кнопки слева от цен, на компьютере вместо ленты вкладок ---------- */
  const dirsEl = $('#dirsList');
  function markDirs() {
    if (dirsEl) dirsEl.querySelectorAll('.dir__btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === activeCat)));
  }
  function renderDirs() {
    if (!dirsEl) return;
    dirsEl.innerHTML = cats().map((c) => `<li class="dir"><button class="dir__btn" type="button" data-cat="${esc(c)}" aria-pressed="false">
      <span class="dir__icon"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${CAT_ICON[c] || CAT_ICON['терапия']}</svg></span>
      <span class="dir__title">${esc(catLabel(c))}</span>${arrow}</button></li>`).join('');
    markDirs();
  }
  if (dirsEl) dirsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.dir__btn');
    if (b) switchCat(b.dataset.cat);
  });

  /* ---------- До / после: ползунок ---------- */
  const worksEl = $('#worksList');
  let worksShown = false;
  const setP = (view, p) => {
    p = Math.max(0, Math.min(100, p));
    view.style.setProperty('--p', p + '%');
    view.style.setProperty('--pn', p);
    const k = view.querySelector('.ba__knob');
    k.setAttribute('aria-valuenow', String(Math.round(p)));
  };
  // подсказка: ползунок сам качнётся один раз, когда пример появится на экране
  const hintObs = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      hintObs.unobserve(e.target);
      const view = e.target;
      if (reduceMotion || view.dataset.touched) return;
      const keys = [50, 70, 32, 50];
      const seg = 620, start = performance.now() + 500 + (+view.dataset.i || 0) * 180;
      const easeIO = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
      const tick = (now) => {
        if (view.dataset.touched || !view.isConnected) return;
        const t = Math.max(0, now - start);
        const s = Math.min(Math.floor(t / seg), keys.length - 2);
        const f = Math.min(1, (t - s * seg) / seg);
        setP(view, keys[s] + (keys[s + 1] - keys[s]) * easeIO(f));
        if (t < seg * (keys.length - 1)) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 }) : null;
  const renderWorks = () => {
    if (!worksEl) return;
    const list = data.gallery.filter((g) => g.type === 'works');
    $('#works').hidden = !list.length;
    $('#worksNote').hidden = !list.some((g) => isArt(g.src));
    const grip = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg>';
    worksEl.innerHTML = list.map((g, i) => `<li class="ba${worksShown ? '' : ' reveal'}">
      <div class="ba__view" data-i="${i}" style="--p:50%;--pn:50">
        <div class="ba__img ba__after">${galleryImg(g.after, `${g[lang]} — ${tx('works.after')}`)}</div>
        <div class="ba__img ba__before">${galleryImg(g.src, `${g[lang]} — ${tx('works.before')}`)}</div>
        <span class="ba__tag ba__tag--b" aria-hidden="true">${esc(tx('works.before'))}</span>
        <span class="ba__tag ba__tag--a" aria-hidden="true">${esc(tx('works.after'))}</span>
        <span class="ba__line" aria-hidden="false"><span class="ba__knob" role="slider" tabindex="0" aria-label="${esc(tx('works.drag'))}${g[lang] ? ': ' + esc(g[lang]) : ''}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">${grip}</span></span>
      </div>
      ${g[lang] ? `<p class="ba__cap">${esc(g[lang])}</p>` : ''}</li>`).join('');
    imgFallback(worksEl);
    worksEl.querySelectorAll('.ba__view').forEach((v) => hintObs && hintObs.observe(v));
    if (!worksShown) { observeReveal(worksEl); worksShown = true; }
  };
  if (worksEl) {
    let drag = null;
    const at = (view, e) => { const r = view.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
    worksEl.addEventListener('pointerdown', (e) => {
      const view = e.target.closest('.ba__view');
      if (!view || (e.pointerType === 'mouse' && e.button !== 0)) return;
      view.dataset.touched = '1';
      drag = { view, id: e.pointerId, x: e.clientX, y: e.clientY, on: e.pointerType === 'mouse' };
      if (drag.on) { try { view.setPointerCapture(e.pointerId); } catch (err) {} setP(view, at(view, e)); }
    });
    worksEl.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      // на телефоне: тянут вбок — двигаем ползунок, тянут вверх-вниз — страница прокручивается
      if (!drag.on) {
        const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
        if (dx < 6 && dy < 6) return;
        if (dy > dx) { drag = null; return; }
        drag.on = true;
        drag.view.classList.add('is-drag');
        try { drag.view.setPointerCapture(e.pointerId); } catch (err) {}
      }
      e.preventDefault();
      if (Math.abs(e.clientX - drag.x) > 3) drag.view.classList.add('is-drag');
      setP(drag.view, at(drag.view, e));
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { view, on, x } = drag;
      drag = null;
      // короткое нажатие без протягивания — ползунок плавно переезжает в это место
      if (!on && e.type === 'pointerup' && Math.abs(e.clientX - x) < 6) setP(view, at(view, e));
      view.classList.remove('is-drag');
    };
    worksEl.addEventListener('pointerup', end);
    worksEl.addEventListener('pointercancel', end);
    worksEl.addEventListener('keydown', (e) => {
      const k = e.target.closest('.ba__knob');
      if (!k) return;
      const view = k.closest('.ba__view');
      const now = +k.getAttribute('aria-valuenow');
      const to = { ArrowLeft: now - 5, ArrowDown: now - 5, ArrowRight: now + 5, ArrowUp: now + 5, Home: 0, End: 100 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      view.dataset.touched = '1';
      setP(view, to);
    });
  }

  /* ---------- Лицензия и сертификаты ---------- */
  const docsEl = $('#docsList');
  let docsShown = false;
  const docPics = () => data.gallery.filter((g) => g.type === 'docs');
  const renderDocs = () => {
    if (!docsEl) return;
    const list = docPics();
    $('#docs').hidden = !list.length;
    docsEl.innerHTML = list.map((g, i) => `<li class="doc${docsShown ? '' : ' reveal'}"><button class="doc__btn" type="button" data-i="${i}" aria-label="${esc(tx('lb.open'))}: ${esc(g[lang])}">
      <span class="doc__pic">${galleryImg(g.src, g[lang], 800)}</span>
      <span class="doc__cap">${esc(g[lang])}</span></button></li>`).join('');
    imgFallback(docsEl);
    if (!docsShown) { observeReveal(docsEl); docsShown = true; }
  };
  if (docsEl) docsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.doc__btn');
    if (b) lbOpen(docPics(), +b.dataset.i, b);
  });

  function renderGallery() {
    if (!(CLIENT && CLIENT.layout === 'clinic')) return;
    renderAbout();
    renderDirs();
    renderWorks();
    renderDocs();
    if (lb && !lb.hidden) { lbLabels(); lbShow(lbI); }
  }

  function renderAll(first) {
    renderTabs();
    renderPrices(!first ? false : true);
    lockPricesHeight();
    renderDoctors(first);
    renderPromo();
    renderSelect();
    updateWa();
    renderNet();
    renderGallery();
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
    // «701…» — набрали без +7; «7771234567» — вставили целиком без +7
    const bare = v.length === 10 && !phone.value.includes('+');
    if (v && (!v.startsWith('7') || /^7[0-6]/.test(v) || bare)) v = '7' + v;
    v = v.slice(0, 11);
    let out = v ? '+7' : '';
    if (v.length > 1) out += ' (' + v.slice(1, 4);
    if (v.length > 4) out += ')';
    if (v.length > 4) out += ' ' + v.slice(4, 7);
    if (v.length > 7) out += '-' + v.slice(7, 9);
    if (v.length > 9) out += '-' + v.slice(9, 11);
    phone.value = out;
  });

  /* ---------- Калькулятор рассрочки (layout: implant) ----------
     Ползунок суммы и срок → платёж в месяц; «Записаться с этим платежом» добавляет расчёт в заявку. */
  const calcEl = $('#calc');
  let calcPick = null;
  const calcLabel = () => (CT['calc.form'] ? CT['calc.form'][lang === 'kk' ? 1 : 0] : '');
  const calcMo = () => (CT['calc.mo'] ? CT['calc.mo'][lang === 'kk' ? 1 : 0] : '');
  const calcMonthly = (sum, m) => Math.ceil(sum / m / 100) * 100;
  const calcText = () => `${fmt(calcPick.sum)} · ${calcPick.m} ${calcMo()} ≈ ${fmt(calcMonthly(calcPick.sum, calcPick.m))}/${calcMo()}`;
  const formCalcEl = document.createElement('p');
  formCalcEl.className = 'form__branch form__calc';
  formCalcEl.hidden = true;
  const showFormCalc = () => {
    if (!calcPick) { formCalcEl.hidden = true; return; }
    formCalcEl.innerHTML = `<span>${esc(calcLabel())}</span><b>${esc(calcText())}</b>`;
    formCalcEl.hidden = false;
  };
  if (calcEl) {
    $('#formBranch').after(formCalcEl);
    const range = $('#calcSum'), sumOut = $('#calcSumOut'), monthEl = $('#calcMonth');
    const term = () => +(calcEl.querySelector('input[name="calcTerm"]:checked') || { value: 24 }).value;
    let shown = 0, anim = 0;
    const update = () => {
      const sum = +range.value, m = term(), target = calcMonthly(sum, m);
      sumOut.textContent = fmt(sum);
      range.style.setProperty('--f', ((sum - range.min) / (range.max - range.min) * 100).toFixed(2) + '%');
      // платёж «докручивается» до нового значения за 0,3 с
      cancelAnimationFrame(anim);
      const from = shown, t0 = performance.now();
      const step = (now) => {
        const k = reduceMotion ? 1 : Math.min(1, (now - t0) / 300);
        shown = Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3)));
        monthEl.textContent = fmt(k < 1 ? Math.round(shown / 100) * 100 : target);
        if (k < 1) anim = requestAnimationFrame(step); else shown = target;
      };
      anim = requestAnimationFrame(step);
    };
    range.addEventListener('input', update);
    calcEl.querySelectorAll('input[name="calcTerm"]').forEach((r) => r.addEventListener('change', update));
    shown = calcMonthly(+range.value, term());
    update();
    $('#calcGo').addEventListener('click', () => {
      calcPick = { sum: +range.value, m: term() };
      showFormCalc();
      if (!reduceMotion) formCalcEl.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 700, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' });
    });
    // язык сменился — строка в форме тоже
    new MutationObserver(showFormCalc).observe(root, { attributes: true, attributeFilter: ['lang'] });
  }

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
      ...(branch ? [`${d().net.branch}: ${branchName()} (${branch.addr[lang]})`] : []),
      ...(calcPick ? [`${calcLabel()}: ${calcText()}`] : []),
      `${w.service}: ${svc ? svc[lang] : w.anyService}`,
      `${w.time}: ${d().times[time ? time.value : 'morning']}`
    ].join('\n');
    const num = waNumber();
    const url = `https://wa.me/${num}?text=${encodeURIComponent(text)}`;

    submitBtn.classList.add('is-loading');
    // без 'noopener': с ним браузер всегда отвечает «null», и WhatsApp открывался второй раз поверх сайта
    const win = window.open(url, '_blank');
    if (win) win.opener = null;
    else window.location.href = url; // если браузер не дал открыть новую вкладку
    setTimeout(() => { submitBtn.classList.remove('is-loading'); form.classList.add('is-sent'); }, 350);
  });
  $('#formReset').addEventListener('click', () => {
    form.reset();
    // сброс формы снимает и кнопку филиала — возвращаем выбранный
    const fb = branch && document.querySelector(`#formBranch input[value="${CSS.escape(branch.id)}"]`);
    if (fb) fb.checked = true;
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
    const hello = d().wa.hello + (branch ? `\n${d().net.branch}: ${branchName()}` : '');
    mbarWa.href = `https://wa.me/${waNumber()}?text=${encodeURIComponent(hello)}`;
    const cWa = $('#cWa');
    if (cWa) cWa.href = mbarWa.href;
    const tel = $('#mbarTel');
    if (tel) { tel.hidden = !(branch && branch.phone); if (!tel.hidden) tel.href = 'tel:+' + branch.phone.replace(/\D/g, ''); }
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
  const SWATCHES = ['#0b7a6a', '#0c549c', '#1f5fbf', '#0e7490', '#6d4bc4', '#c2453a', '#7a5c30', '#2f3b45'];
  const DEMO_OFF = { on: false, theme: 'mint', color: '', name: '', net: 'one' }; // net: one — один адрес, city — все филиалы первого города из таблицы
  let demo = { ...DEMO_OFF };
  try { Object.assign(demo, JSON.parse(localStorage.getItem(DEMO_KEY) || '{}')); } catch (e) {}
  if (demo.net !== 'one') demo.net = 'city';   // раньше был ещё режим «Разные города»
  if (/[?&]demo\b/.test(location.search)) demo.on = true;
  if (CLIENT) demo = { on: false, theme: CLIENT.theme || 'mint', color: CLIENT.color || '', name: CLIENT.name, net: CLIENT.net || 'city' };
  // на личной странице клиники ничего не запоминаем: обычный демо-сайт остаётся как был
  const saveDemo = () => { if (CLIENT) return; try { localStorage.setItem(DEMO_KEY, JSON.stringify(demo)); } catch (e) {} };

  // цвет → проверяем, что белый текст на кнопке читается (контраст ≥ 4.5), иначе затемняем
  const hexToRgb = (h) => { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
  const rgbToHex = (c) => '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
  const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const readable = (hex) => {
    let c = hexToRgb(hex);
    for (let i = 0; i < 20 && 1.05 / (lum(c) + 0.05) < 4.5; i++) c = c.map((x) => x * 0.92);
    return rgbToHex(c);
  };

  // знак клиники: зуб с дугой (перерисован по мотивам логотипа клиники — для макета)
  const CLIENT_MARK = (stroke) => `<path d="M100 24C82 11 52 9 38 27 22 47 26 81 34 105c6 18 10 36 12 58 2 24 6 44 18 44s16-18 20-36c4-16 8-26 16-26s12 10 16 26c4 18 8 36 20 36s16-20 18-44c2-22 6-40 12-58 8-24 12-58-4-78-14-18-44-16-62-3Z" transform="translate(14 6) scale(0.86)" fill="#fff" stroke="${stroke}" stroke-width="10" stroke-linejoin="round"/><path d="M58 52c-12 8-14 26-10 42" transform="translate(14 6) scale(0.86)" fill="none" stroke="${stroke}" stroke-opacity="0.28" stroke-width="9" stroke-linecap="round"/><path d="M14 150c34 40 120 52 180-24" fill="none" stroke="${stroke}" stroke-width="14" stroke-linecap="round"/>`;
  // Z3: открытый контур зуба, внутри Z и маленькая 3 (по мотивам логотипа клиники)
  const Z3_MARK = (stroke) => `<g transform="translate(14 8) scale(0.86)"><path d="M100 24C82 11 52 9 38 27 22 47 26 81 34 105c6 18 10 36 12 58 2 24 6 44 18 44s16-18 20-36c4-16 8-26 16-26s12 10 16 26c4 18 8 36 20 36s16-20 18-44c2-22 6-40 12-58" fill="none" stroke="${stroke}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M74 80H124L76 132H128" fill="none" stroke="${stroke}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M140 52c4-6 18-6 20 1 2 6-5 9-10 9 6 0 13 3 11 10-2 8-17 8-22 1" fill="none" stroke="${stroke}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const markOf = (stroke) => (CLIENT && CLIENT.mark === 'z3' ? Z3_MARK(stroke) : CLIENT_MARK(stroke));
  const clientMarkSVG = (cls, stroke = CLIENT && CLIENT.mark === 'z3' ? 'currentColor' : 'var(--accent)') => `<svg class="${cls}" viewBox="0 0 210 210" aria-hidden="true">${markOf(stroke)}</svg>`;
  function applyClientBrand(accent) {
    brandEls.forEach((el) => { el.innerHTML = CLIENT.wordmark || esc(CLIENT.name); });
    document.querySelectorAll('.logo').forEach((el) => {
      el.classList.remove('logo--custom'); el.classList.add('logo--client');
      const old = el.querySelector('.logo__mark');
      if (old && !old.classList.contains('logo__mark--client')) old.outerHTML = clientMarkSVG('logo__mark logo__mark--client');
    });
    favicon.href = 'data:image/svg+xml,' + encodeURIComponent(CLIENT.mark === 'z3'
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 210"><rect width="210" height="210" rx="52" fill="${accent}"/>${Z3_MARK('#fff')}</svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 210">${CLIENT_MARK(accent)}</svg>`);
    if (CLIENT.mark) document.querySelectorAll('.logo').forEach((el) => el.classList.add('logo--' + CLIENT.mark));
    const concept = document.querySelector('[data-i18n="footer.concept"]'), note = document.querySelector('[data-i18n="footer.client"]');
    if (concept && note) { concept.hidden = true; note.hidden = false; }
  }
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
    themeMeta.content = NIGHT ? '#08190f' : (THEMES[demo.theme] || THEMES.mint).bg;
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
    if (CLIENT && name === CLIENT.name) applyClientBrand(accent);
    if (panel) syncPanel();
    if (renderNet()) renderDoctors(false);
  };

  let panel = null;
  let fab = null;
  const syncPanel = () => {
    panel.querySelector('#demoName').value = demo.name;
    panel.querySelectorAll('[data-theme-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeBtn === demo.theme)));
    panel.querySelectorAll('[data-net]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.net === demo.net)));
    const cur = (demo.color || '').toLowerCase();
    panel.querySelectorAll('[data-color]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === cur)));
    panel.querySelector('[data-color-reset]').setAttribute('aria-pressed', String(!cur));
    panel.querySelector('#demoPicker').value = cur || (THEMES[demo.theme] || THEMES.mint).accent;
    const hex = panel.querySelector('#demoHex');
    if (document.activeElement !== hex) { hex.value = cur; hex.removeAttribute('aria-invalid'); }
  };
  // «#0C549C», «0c549c», « #0c5 » → '#0c549c'; если это не код цвета — ''
  const parseHex = (v) => {
    const h = v.trim().replace(/^#/, '').toLowerCase();
    if (/^[0-9a-f]{6}$/.test(h)) return '#' + h;
    return /^[0-9a-f]{3}$/.test(h) ? '#' + h.replace(/./g, '$&$&') : '';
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
        <input class="demo__input demo__hex" id="demoHex" type="text" maxlength="9" placeholder="#0c549c" aria-label="Код цвета" autocomplete="off" autocapitalize="off" spellcheck="false" />
      </div>
      <p class="demo__label">Филиалы</p>
      <div class="demo__row">
        <button type="button" class="demo__auto" data-net="one">Один</button>
        <button type="button" class="demo__auto" data-net="city">Несколько</button>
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
      const n = e.target.closest('[data-net]');
      if (t) { demo.theme = t.dataset.themeBtn; demo.color = ''; }
      else if (c) demo.color = c.dataset.color;
      else if (n) demo.net = n.dataset.net;
      else if (e.target.closest('[data-color-reset]')) demo.color = '';
      else if (e.target.closest('[data-reset]')) demo = { ...DEMO_OFF, on: true };
      else if (e.target.closest('[data-exit]')) {
        demo = { ...DEMO_OFF };
        saveDemo(); applyDemo(); panel.remove(); fab.remove(); panel = null; fab = null;
        history.replaceState(null, '', location.pathname);
        return;
      } else return;
      saveDemo(); applyDemo();
    });
    panel.querySelector('#demoPicker').addEventListener('input', (e) => { demo.color = e.target.value; saveDemo(); applyDemo(); });
    // код цвета: полный применяется сразу, короткий (#05a) — по Enter или уходу из поля
    const hex = panel.querySelector('#demoHex');
    const useHex = (final) => {
      const color = parseHex(hex.value);
      const full = hex.value.trim().replace('#', '').length === 6;
      if (final && hex.value.trim() && !color) hex.setAttribute('aria-invalid', 'true'); else hex.removeAttribute('aria-invalid');
      if (color && (full || final)) { demo.color = color; saveDemo(); applyDemo(); }
    };
    hex.addEventListener('focus', () => hex.select());
    hex.addEventListener('input', () => useHex(false));
    hex.addEventListener('change', () => useHex(true));
    hex.addEventListener('keydown', (e) => { if (e.key === 'Enter') useHex(true); });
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

  /* ---------- Карта в блоке «Запись» ---------- */
  const mapEl = $('#map');
  let setMapTitle = () => {};
  let setMapPoint = () => {};
  if (mapEl) {
    const M = CFG.map || {};
    const frame = $('#mapFrame');
    const lat = +M.lat || 51.0966, lon = +M.lon || 71.4262, zoom = +M.zoom || 16;
    const firm = String(M.firm2gis || '').replace(/\D/g, '');
    // карта OpenStreetMap вокруг точки и ссылка на ту же точку в 2ГИС
    const osm = (la, lo, slug = 'astana') => {
      const k = Math.pow(2, 16 - zoom), dx = 0.009 * k, dy = 0.0028 * k;
      const bbox = [lo - dx, la - dy, lo + dx, la + dy].map((n) => n.toFixed(5)).join('%2C');
      src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik`;
      $('#mapOpen').href = slug ? `https://2gis.kz/${slug}?m=${lo}%2C${la}%2F${zoom}` : `https://2gis.kz/geo/${lo}%2C${la}`;
    };
    let src;
    if (firm) {
      // настоящая карта 2ГИС с карточкой клиники
      src = 'https://widgets.2gis.com/widget?type=firmsonmap&options=' +
        encodeURIComponent(JSON.stringify({ pos: { lat, lon, zoom }, opt: { city: 'astana' }, org: firm }));
      $('#mapOpen').href = `https://2gis.kz/astana/firm/${firm}`;
    } else {
      // демо: OpenStreetMap, перекрашенная под цвет сайта, и наш значок по центру
      mapEl.classList.add('map--osm');
      osm(lat, lon);
    }
    let iframe = null;
    setMapTitle = () => { if (iframe) iframe.title = d().mapTitle; };
    let mapStarted = false;
    const loadMap = () => {
      mapStarted = true;
      const old = [...frame.children];
      iframe = document.createElement('iframe');
      iframe.src = src;
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      setMapTitle();
      const fresh = iframe;
      // новая карта проявляется поверх старой, потом старая убирается
      fresh.addEventListener('load', () => {
        // улицы дорисовываются чуть позже самой карты — старую держим ещё мгновение
        setTimeout(() => {
          fresh.classList.add('is-loaded');
          setTimeout(() => old.forEach((f) => f.remove()), 900);
        }, old.length ? 900 : 0);
      });
      frame.appendChild(fresh);
    };
    // другой филиал: новый iframe, а не смена src — чтобы не засорять кнопку «Назад»
    setMapPoint = (b) => {
      if (firm) return;
      const before = src;
      mapEl.hidden = !!b && !b.point;   // в таблице нет точки — чужую карту не показываем
      if (mapEl.hidden) return;
      if (b) osm(b.point.lat, b.point.lon, b.city.slug || ''); else osm(lat, lon);
      if (b && b.gis) $('#mapOpen').href = b.gis;   // есть карточка филиала в 2ГИС — ведём на неё
      if (src === before || !mapStarted) return;
      loadMap();
      if (reduceMotion || !mapEl.classList.contains('is-in')) return;
      const pin = mapEl.querySelector('.map__pin');
      if (pin.animate) pin.animate([{ opacity: 0, transform: 'translate(14px, -14px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.34, 1.56, .64, 1)' });
    };
    if ('IntersectionObserver' in window) {
      const lazy = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) { lazy.disconnect(); loadMap(); }
      }, { rootMargin: '400px 0px' });
      lazy.observe(mapEl);
      const drop = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) { drop.disconnect(); mapEl.classList.add('is-in'); }
      }, { threshold: 0.6 });
      drop.observe(mapEl);
    } else { loadMap(); mapEl.classList.add('is-in'); }

    // Карта неподвижна: метку филиала нельзя сдвинуть или потерять, подробности — кнопкой «Открыть в 2ГИС»
  }

  /* ---------- Выбор города и филиала (демо-режим) ----------
     Филиал меняет адрес, часы, телефон, карту и текст заявки в WhatsApp. */
  const netEl = $('#net');
  const contactsEl = $('#contacts');
  const formBranchEl = $('#formBranch');
  const cPhone = $('#cPhone');
  const basePhone = cPhone.textContent;
  const addrEl = document.querySelector('[data-i18n="c.address"]');
  const hoursEl = document.querySelector('[data-i18n="c.hours"]');
  const chipEl = document.querySelector('[data-i18n="hero.c2"]');
  let netKey = '';

  // строки листа «Филиалы» → города с филиалами (по порядку в таблице)
  function netCities() {
    const mode = demo.net !== 'one' ? demo.net : CFG.network || 'one';
    if (mode === 'one') return [];
    const cities = [];
    data.branches.forEach((b) => {
      const id = low(b.city.ru);
      let c = cities.find((x) => x.id === id);
      if (!c) cities.push(c = { ...(window.SMILED_CITIES || {})[id], id, ...b.city, branches: [] });
      c.branches.push({ ...b, city: c, gis: gisLink(b.gis, c.slug) });
    });
    if (mode === 'city') return cities.slice(0, 1);
    return cities;
  }
  // филиал в форме записи: у Z3 (2–3 филиала) — кнопками прямо в форме, у остальных — строкой
  let fbKey = '';
  const renderFormBranch = (n) => {
    const all = netCities().flatMap((c) => c.branches);
    const pick = !!CLIENT && CLIENT.layout === 'implant' && all.length > 1 && all.length <= 3;
    formBranchEl.classList.toggle('form__branch--pick', pick);
    if (!pick) { fbKey = ''; formBranchEl.innerHTML = `<span>${esc(n.branch)}</span><b>${esc(branchName())}</b>`; return; }
    const byCity = all.every((b) => b.city.branches.length === 1);   // в каждом городе один филиал — хватит названия города
    const key = lang + all.map((b) => b.id).join();
    if (key !== fbKey) {
      fbKey = key;
      formBranchEl.innerHTML = `<span class="form__blbl" id="fbLbl">${esc(n.branch)}</span>
        <span class="chips form__bchips" role="radiogroup" aria-labelledby="fbLbl">${all.map((b) => `<label class="chip"><input type="radio" name="fBranch" value="${esc(b.id)}" /><span>${esc(byCity ? b.city[lang] : `${b.city[lang]}, ${b[lang]}`)}</span></label>`).join('')}</span>
        <small class="form__baddr"></small>`;
    }
    formBranchEl.querySelector(`input[value="${CSS.escape(branch.id)}"]`).checked = true;
    formBranchEl.querySelector('.form__baddr').textContent = [branch.addr[lang], branch.hours[lang]].filter(Boolean).join(' · ');
  };
  formBranchEl.addEventListener('change', (e) => {
    if (e.target.name !== 'fBranch') return;
    const b = netCities().flatMap((c) => c.branches).find((x) => x.id === e.target.value);
    if (b) { pickBranch(b); renderNet(true); }
  });
  // контакты, карта, подсказка в форме — под выбранный филиал (или как было, если филиал один)
  const fillBranch = () => {
    const base = (el) => (lang === 'kk' && KK[el.dataset.i18n]) || ruText.get(el);
    const n = d().net;
    if (branch) {
      const addr = [branch.city[lang], branch.addr[lang]].filter(Boolean).join(', ');
      addrEl.innerHTML = esc(addr) + (demo.net !== 'one' && !branch.gis ? ` <small>${esc(n.fake)}</small>` : '')   // есть карточка в 2ГИС — адрес настоящий;
      hoursEl.textContent = branch.hours[lang];
      renderFormBranch(n);
    } else {
      addrEl.innerHTML = base(addrEl);
      hoursEl.innerHTML = base(hoursEl);
    }
    formBranchEl.hidden = !branch;
    cPhone.textContent = branch ? branch.phone : basePhone;
    // незаполненные в таблице часы и телефон просто не показываем
    hoursEl.closest('li').hidden = !!branch && !branch.hours[lang];
    cPhone.closest('li').hidden = !!branch && !branch.phone;
    cPhone.href = 'tel:+' + cPhone.textContent.replace(/\D/g, '');
    updateWa();
    setMapPoint(branch);
    renderReviewsLink();
  };

  /* ---------- Отзывы в 2ГИС: ссылка на карточку выбранного филиала ---------- */
  const revMore = $('#reviewsMore'), revChips = $('#reviewsBranches'), revLink = $('#reviewsLink');
  let revKey = '';
  const gisLang = (url) => lang === 'kk' ? url.replace(/(2gis\.[a-z]+)\//, '$1/kk/') : url;
  function renderReviewsLink() {
    const list = netCities().flatMap((c) => c.branches).filter((b) => b.gis);
    const solo = gisLink((CFG.map || {}).firm2gis);
    // демо без ссылки: кнопка ведёт просто в 2ГИС, рядом честная пометка «Пример»
    $('#reviewsDemo').hidden = !!(list.length || solo);
    if (!list.length && !solo) { revChips.hidden = true; revLink.href = gisLang('https://2gis.kz/astana'); return; }
    if (!list.length) { revChips.hidden = true; revLink.href = gisLang(solo) + '/tab/reviews'; return; }
    const cur = list.find((b) => branch && b.id === branch.id) || list[0];
    const key = lang + list.map((b) => b.id + b.gis).join();
    if (key !== revKey) {
      revKey = key;
      revChips.setAttribute('aria-label', d().net.branch);
      revChips.innerHTML = list.map((b) => `<label class="chip"><input type="radio" name="revBranch" value="${esc(b.id)}" /><span>${esc(b[lang])}</span></label>`).join('');
    }
    revChips.hidden = list.length < 2;
    revChips.querySelector(`input[value="${CSS.escape(cur.id)}"]`).checked = true;
    revLink.href = gisLang(cur.gis) + '/tab/reviews';
  }
  revChips.addEventListener('change', (e) => {
    const b = netCities().flatMap((c) => c.branches).find((x) => x.id === e.target.value);
    if (!b) return;
    if (netEl.hidden) { branch = b; fillBranch(); } else { pickBranch(b); renderNet(true); }
    const on = e.target.parentNode, box = revChips.getBoundingClientRect(), r = on.getBoundingClientRect();
    revChips.scrollTo({ left: revChips.scrollLeft + r.left - box.left - (box.width - r.width) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
    if (!reduceMotion && revLink.animate) revLink.animate([{ transform: 'scale(0.96)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  });
  /* ---------- Z3: снимки до и после ---------- */
  const xcEl = $('#xc');
  if (xcEl) {
    const IDS = ['implant', 'bridge', 'canal'];
    const view = $('#xcView'), knob = $('#xcKnob'), info = $('#xcInfo');
    let cur = 1, anim = 0, touched = false;
    const L = () => (lang === 'kk' ? 1 : 0);
    const setP = (p) => {
      p = Math.max(0, Math.min(100, p));
      view.style.setProperty('--xp', p.toFixed(2));
      knob.setAttribute('aria-valuenow', String(Math.round(p)));
    };
    // сканер сам проезжает по снимку: «до» уступает место «после»
    const sweep = (from, to, dur, delay = 0) => {
      cancelAnimationFrame(anim);
      if (reduceMotion) { setP(to); return; }
      setP(from);
      const t0 = performance.now() + delay;
      const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const tick = (now) => {
        const k = Math.max(0, Math.min(1, (now - t0) / dur));
        setP(from + (to - from) * easeIO(k));
        if (k < 1) anim = requestAnimationFrame(tick);
      };
      anim = requestAnimationFrame(tick);
    };
    const renderInfo = () => {
      const t = (k) => CT[k][L()];
      info.innerHTML = `<h3 class="xc__title">${t(`xc.${cur}t`)}</h3>
        <dl class="xc__dl">
          <div class="xc__row"><dt>${t('xc.was')}</dt><dd>${t(`xc.${cur}w`)}</dd></div>
          <div class="xc__row"><dt>${t('xc.did')}</dt><dd>${t(`xc.${cur}d`)}</dd></div>
          <div class="xc__row xc__row--time"><dt>${t('xc.time')}</dt><dd>${t(`xc.${cur}s`)}</dd></div>
        </dl>`;
    };
    const show = (i, play) => {
      cur = i;
      $('#xcBefore').innerHTML = window.xrayArt(IDS[i - 1], 'a', 'xa' + i);
      $('#xcAfter').innerHTML = window.xrayArt(IDS[i - 1], 'b', 'xb' + i);
      xcEl.querySelectorAll('.xc__tab').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.case === i)));
      renderInfo();
      if (play) {
        if (!reduceMotion) [view, info].forEach((el) => el.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 380, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }));
        sweep(100, 50, 1000, 120);
      }
    };
    show(1, false);
    setP(reduceMotion ? 50 : 100);
    new MutationObserver(renderInfo).observe(root, { attributes: true, attributeFilter: ['lang'] });
    xcEl.querySelector('.xc__tabs').addEventListener('click', (e) => {
      const b = e.target.closest('.xc__tab');
      if (b && +b.dataset.case !== cur) show(+b.dataset.case, true);
    });
    // раздел показался — сканер один раз проходит по первому снимку
    if (!reduceMotion && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        if (!touched) sweep(100, 50, 1400, 350);
      }, { threshold: 0.55 });
      io.observe(view);
    }
    // перетаскивание: мышью сразу, пальцем — только если тянут вбок (вверх-вниз — прокрутка страницы)
    let drag = null;
    const at = (e) => { const r = view.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
    view.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      touched = true;
      cancelAnimationFrame(anim);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, on: e.pointerType === 'mouse' };
      if (drag.on) { try { view.setPointerCapture(e.pointerId); } catch (err) {} view.classList.add('is-drag'); setP(at(e)); }
    });
    view.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.on) {
        const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
        if (dx < 6 && dy < 6) return;
        if (dy > dx) { drag = null; return; }
        drag.on = true;
        view.classList.add('is-drag');
        try { view.setPointerCapture(e.pointerId); } catch (err) {}
      }
      e.preventDefault();
      setP(at(e));
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { on, x } = drag;
      drag = null;
      view.classList.remove('is-drag');
      // короткое касание без протягивания — сканер плавно переезжает в это место
      if (!on && e.type === 'pointerup' && Math.abs(e.clientX - x) < 6) {
        const from = +view.style.getPropertyValue('--xp');
        sweep(from, Math.max(0, Math.min(100, at(e))), 420);
      }
    };
    view.addEventListener('pointerup', end);
    view.addEventListener('pointercancel', end);
    knob.addEventListener('keydown', (e) => {
      const now = +knob.getAttribute('aria-valuenow');
      const to = { ArrowLeft: now - 5, ArrowDown: now - 5, ArrowRight: now + 5, ArrowUp: now + 5, Home: 0, End: 100 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      touched = true;
      cancelAnimationFrame(anim);
      setP(to);
    });
  }

  /* ---------- Z3: рейтинг в 2ГИС по городам ---------- */
  const rateEl = $('#rate');
  if (rateEl) {
    const R = CLIENT.rating;
    const total = R.reduce((a, r) => a + r.votes, 0);
    const num = (v) => v.toFixed(1).replace('.', ',');
    const votesWord = (n) => {
      if (lang === 'kk') return 'баға';
      const a = n % 10, b = n % 100;
      return a === 1 && b !== 11 ? 'оценка' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'оценки' : 'оценок';
    };
    const L = () => (lang === 'kk' ? 1 : 0);
    const arrow = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" /></svg>';
    const miniStar = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z"/></svg>';
    $('#rateScore').textContent = num(R.reduce((a, r) => a + r.score * r.votes, 0) / total);
    const totalEl = $('#rateTotal');
    let counted = reduceMotion;
    const renderRate = () => {
      totalEl.innerHTML = `<span class="rate__n">${counted ? total : 0}</span> ${votesWord(total)}`;
      $('#rateList').innerHTML = R.map((r) => `
        <li><a class="rate__row" href="${esc(gisLang(r.gis))}/tab/reviews" target="_blank" rel="noopener">
          <span class="rate__place"><b>${esc(r.city[L()])}</b><small>${esc(r.addr[L()])}</small></span>
          <span class="rate__val">${miniStar}<b>${num(r.score)}</b><small>${r.votes} ${votesWord(r.votes)}</small></span>
          <span class="rate__go">${esc(CT['rate.read'][L()])}${arrow}</span>
        </a></li>`).join('');
    };
    renderRate();
    new MutationObserver(renderRate).observe(root, { attributes: true, attributeFilter: ['lang'] });
    // карточка видна — звёзды загораются по очереди, число оценок «набегает»
    const countUp = () => {
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / 1200);
        const n = totalEl.querySelector('.rate__n');
        if (n) n.textContent = Math.round(total * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step); else counted = true;
      };
      requestAnimationFrame(step);
    };
    if (reduceMotion || !('IntersectionObserver' in window)) rateEl.classList.add('is-on');
    else {
      const io = new IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        rateEl.classList.add('is-on');
        setTimeout(countUp, 250);
      }, { threshold: 0.45 });
      io.observe(rateEl);
    }
  }

  const pickBranch = (b) => {
    branch = b;
    fillBranch();
    if (reduceMotion || !contactsEl.animate) return;
    [contactsEl, formBranchEl.querySelector('.form__baddr') || formBranchEl].forEach((el) => el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }));
  };
  const branchCards = (city) => city.branches.map((b, i) => `
    <label class="net__card"><input type="radio" name="netBranch" value="${i}"${branch && branch.id === b.id ? ' checked' : ''} />
      <span><b>${esc(b[lang])}</b><small>${esc(b.hours[lang]).replace(/[\d:]+–[\d:]+/, '<span>$&</span>')}</small></span></label>`).join('');

  renderNet = (force) => {
    const cities = netCities();
    const key = demo.net + lang;
    if (key === netKey && !force) return false;   // цвет или название поменяли — филиалы не трогаем
    const hadNet = !netEl.hidden;
    netKey = key;
    netEl.hidden = !cities.length;
    if (!cities.length) {
      branch = null;
      netEl.innerHTML = '';
      if (hadNet) chipEl.innerHTML = (lang === 'kk' && KK['hero.c2']) || ruText.get(chipEl);
      fillBranch();
      return true;
    }
    // тот же филиал остаётся выбранным при смене языка
    const all = cities.flatMap((c) => c.branches);
    netEl.hidden = all.length < 2;   // филиал один — выбирать нечего, просто показываем его адрес
    branch = all.find((b) => branch && b.id === branch.id) || all[0];
    const n = d().net;
    chipEl.textContent = cities.length > 1 ? n.many(all.length, cities.length) : n.one(all.length, cities[0][lang === 'kk' ? 'inKk' : 'inRu'] || '').trim();
    netEl.classList.toggle('net--solo', CARDS && cities.length > 1 && cities.every((c) => c.branches.length === 1));
    const city = cities.find((c) => c.id === branch.city.id);
    netEl.innerHTML = `<p class="net__title" id="netTitle">${esc(n.title)}</p>
      ${cities.length > 1 ? `<div class="chips net__cities" role="radiogroup" aria-label="${esc(n.city)}">${cities.map((c) => `<label class="chip"><input type="radio" name="netCity" value="${c.id}"${c === city ? ' checked' : ''} /><span>${esc(c[lang])}</span></label>`).join('')}</div>` : ''}
      <div class="net__list" role="radiogroup" aria-labelledby="netTitle">${branchCards(city)}</div>`;
    fillBranch();
    return true;
  };
  netEl.addEventListener('change', (e) => {
    const cities = netCities();
    if (e.target.name === 'netCity') {
      const city = cities.find((c) => c.id === e.target.value);
      pickBranch(city.branches[0]);
      const list = netEl.querySelector('.net__list');
      list.innerHTML = branchCards(city);
      if (!reduceMotion && list.animate) list.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    } else if (e.target.name === 'netBranch') {
      pickBranch(cities.find((c) => c.id === branch.city.id).branches[+e.target.value]);
    }
  });

  /* ---------- Прокрутка: шаги визита и зуб ---------- */
  // шкала пути имплантации: отрезки заполняются по очереди, когда шкала показалась на экране
  const tlineEl = $('#tline');
  if (tlineEl) {
    if (reduceMotion || !('IntersectionObserver' in window)) tlineEl.classList.add('is-on');
    else {
      const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { tlineEl.classList.add('is-on'); io.disconnect(); } }, { threshold: 0.6 });
      io.observe(tlineEl);
    }
  }
  const stepsEl = $('.steps');
  const stepEls = stepsEl ? [...stepsEl.querySelectorAll('.step')] : [];
  const heroEl = $('.hero');
  const heroArt = $('.hero__art');
  let stepMarks = [], stepLen = 1;
  // где на линии стоит кружок каждого шага (0…1)
  const measureSteps = () => {
    if (!stepsEl) return;
    const box = stepsEl.getBoundingClientRect();
    const vertical = getComputedStyle(stepsEl).gridTemplateColumns.split(' ').length < 2;
    stepsEl.classList.toggle('steps--v', vertical);
    // линия идёт от центра первого кружка до центра последнего
    const centers = stepEls.map((st) => {
      const n = st.querySelector('.step__num').getBoundingClientRect();
      return vertical ? n.top + n.height / 2 - box.top : n.left + n.width / 2 - box.left;
    });
    if (!centers.length) return;
    const start = centers[0], end = centers[centers.length - 1];
    stepsEl.style.setProperty('--line-end', `${(vertical ? box.height : box.width) - end}px`);
    stepLen = Math.max(1, end - start);
    stepMarks = centers.map((c) => (c - start) / stepLen);
  };
  let scrollTick = false;
  const onScrollFx = () => {
    scrollTick = false;
    const vh = window.innerHeight;
    if (stepsEl) {
      const box = stepsEl.getBoundingClientRect();
      let p;
      if (stepsEl.classList.contains('steps--v')) p = (vh * 0.72 - box.top - 26) / stepLen;
      else p = (vh * 0.92 - box.top) / (vh * 0.3);   // линия дорисована, когда шаги в верхних ~60% экрана
      p = reduceMotion ? 1 : Math.max(0, Math.min(1, p));
      stepsEl.style.setProperty('--sp', p.toFixed(4));   // не --p: это имя занято слайдером «до/после» (@property)
      stepEls.forEach((st, i) => { const on = p > 0 && p >= stepMarks[i] - 0.001; st.classList.toggle('is-lit', on); if (!on) st.classList.remove('quiet'); });
    }
    // тёмный облик (Z3): зуб при прокрутке не наклоняется и не уплывает
    if (heroArt && !reduceMotion && !NIGHT) {
      const t = Math.max(0, Math.min(1, window.scrollY / (heroEl.offsetHeight || vh)));
      heroArt.style.setProperty('--ts', t.toFixed(4));
    }
  };
  const requestFx = () => { if (!scrollTick) { scrollTick = true; requestAnimationFrame(onScrollFx); } };
  window.addEventListener('scroll', requestFx, { passive: true });
  window.addEventListener('resize', () => { measureSteps(); requestFx(); });
  if (document.fonts) document.fonts.ready.then(() => { measureSteps(); requestFx(); });

  /* ---------- Зуб, который можно крутить ----------
     Сам зуб — настоящая 3D-фигура из tooth.js.
     Тянешь вбок — крутится, отпускаешь — докручивается по инерции и
     встаёт лицом вперёд. Просто нажать — делает оборот. */
  const toothEl = $('.tooth');
  // личная страница NaviDent: вокруг зуба — лента, как на логотипе клиники: широкая, блестящая, с острыми концами,
  // обхватывает зуб спереди и уходит за него; у левого края две тонкие линии-«эхо».
  // Лента — плоское кольцо в наклоне: внешний край и внутренний — два эллипса, между ними заливка.
  let ribUid = 0;
  const RIB_FROM = -46, RIB_TO = 238;   // где концы ленты, градусы: 0 — справа, 90 — спереди, 180 — слева
  const ribbonSVG = (cls, o = {}) => {
    const id = 'rib' + (++ribUid);
    const parts = { rx: 142, ry: 47, w: 21, tilt: -12, x: 200, y: 177, half: 'all', ...o };
    return { parts, html: `<svg class="tooth__ribbon ${cls}" viewBox="0 0 400 400" aria-hidden="true"><defs>
      <linearGradient id="${id}b" gradientUnits="userSpaceOnUse" x1="${-parts.rx}" x2="${parts.rx}" y1="0" y2="0"><stop offset="0" class="rib-navy"/><stop offset=".22" class="rib-deep"/><stop offset=".46" class="rib-base"/><stop offset=".64" class="rib-sky"/><stop offset=".82" class="rib-base"/><stop offset="1" class="rib-deep"/></linearGradient>
      <linearGradient id="${id}g" class="rib-glare" gradientUnits="userSpaceOnUse" x1="-46" x2="46" y1="0" y2="0"><stop offset="0" stop-color="#d3f0ff" stop-opacity="0"/><stop offset=".5" stop-color="#d3f0ff" stop-opacity=".6"/><stop offset="1" stop-color="#d3f0ff" stop-opacity="0"/></linearGradient></defs>
      <g transform="translate(${parts.x} ${parts.y}) rotate(${parts.tilt})"><path class="rib-echo" fill="url(#${id}b)"/><path class="rib-body" fill="url(#${id}b)"/><path class="rib-shine" fill="url(#${id}g)"/><path class="rib-edge"/></g></svg>` };
  };
  // форма куска ленты: from…to — углы, a…b — какая доля ширины (0 — внешний край, 1 — внутренний)
  // передняя половина обрезана ровно по сгибу, задняя чуть заходит под неё — на стыке ни щели, ни чёрточки
  const ribbonPath = (p, phase, from, to, a, b, half) => {
    const N = 120, out = [], inn = [];
    let d = '', pu = 0, pg = 0;
    const flush = () => { if (out.length > 1) d += 'M' + out.join('L') + 'L' + inn.reverse().join('L') + 'Z'; out.length = 0; inn.length = 0; };
    const ang = (u) => (from + (to - from) * u + phase) * Math.PI / 180;
    const inside = (u) => { const sn = Math.sin(ang(u)); return half === 'front' ? sn : half === 'back' ? 0.03 - sn : 1; };
    const add = (u) => {
      const c = Math.cos(ang(u)), sn = Math.sin(ang(u));
      const w = p.w * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.72) * (0.84 + 0.16 * sn);   // к концам сходит на нет, спереди чуть шире
      const pt = (k) => `${((p.rx - w * k) * c).toFixed(2)} ${((p.ry - w * k) * sn).toFixed(2)}`;
      out.push(pt(a)); inn.push(pt(b));
    };
    for (let i = 0; i <= N; i++) {
      const u = i / N, g = inside(u);
      // лента перешла за зуб или вышла из-за него — ставим точку ровно на границе
      if (i && (g >= 0) !== (pg >= 0)) { add(pu + (u - pu) * pg / (pg - g)); if (g < 0) flush(); }
      if (g >= 0) add(u);
      pu = u; pg = g;
    }
    flush();
    return d;
  };
  const paintRibbon = (svg, p, phase) => {
    const set = (sel, d) => svg.querySelector(sel).setAttribute('d', d);
    set('.rib-body', ribbonPath(p, phase, RIB_FROM, RIB_TO, 0, 1, p.half));
    set('.rib-shine', ribbonPath(p, phase, RIB_FROM, RIB_TO, 0, 1, p.half));
    set('.rib-edge', ribbonPath(p, phase, RIB_FROM + 30, RIB_TO - 40, 0.72, 0.86, p.half));
    const thin = { ...p, w: p.w * 0.16 };
    set('.rib-echo', ribbonPath({ ...thin, rx: p.rx - p.w * 1.35, ry: p.ry - p.w * 1.2 }, phase, 118, 226, 0, 1, p.half)
      + ribbonPath({ ...thin, rx: p.rx + p.w * 0.1, ry: p.ry + p.w * 0.42 }, phase, 100, 152, 0, 1, p.half));
  };
  let ribbon = null;   // { nudge(градусы), settle() } — лента поворачивается вместе с зубом
  const startRibbon = (list) => {
    let phase = 0, turn = null, tick = 0, seen = true, nextTurn = 0, held = false;
    const glares = list.map((l) => l.svg.querySelector('.rib-glare'));
    const paint = () => list.forEach((l) => paintRibbon(l.svg, l.parts, phase));
    paint();
    if (reduceMotion) { ribbon = { nudge() {}, settle() {} }; return; }
    const io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const go = (to, ms) => { turn = { from: phase, to, t0: performance.now(), ms }; };
    const loop = (now) => {
      tick = 0;
      if (!seen) return;
      if (!turn && !held && now > nextTurn) go(-360, 3400);
      if (turn) {
        const t = Math.min(1, (now - turn.t0) / turn.ms);
        phase = turn.from + (turn.to - turn.from) * io(t);
        if (t >= 1) { phase = 0; turn = null; nextTurn = now + 6500; }
        paint();
      }
      // блик пробегает по ленте слева направо
      const g = ((now % 4600) / 4600) * 520 - 260;
      glares.forEach((el) => el.setAttribute('gradientTransform', `translate(${g.toFixed(1)} 0) rotate(20)`));
      tick = requestAnimationFrame(loop);
    };
    const wake = () => { if (seen && !tick) tick = requestAnimationFrame(loop); };
    nextTurn = performance.now() + 2600;   // первый оборот — вместе с зубом, сразу после заставки
    new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; wake(); }).observe(toothEl);
    wake();
    ribbon = {
      nudge(deg) { held = true; turn = null; phase -= deg; paint(); },
      // отпустили — лента доезжает до своего места, как на логотипе
      settle() { held = false; phase %= 360; go(phase > 0 ? 0 : -360, 1800); }
    };
  };
  if (CLIENT && toothEl && NIGHT) {
    // тёмный облик: зуб «на сканере» — мягкое свечение, уголки рамки и луч, который проходит сверху вниз
    toothEl.classList.add('tooth--client', 'tooth--scan');
    $('.tooth__float').insertAdjacentHTML('beforebegin', `<span class="scan__glow"></span>
      <svg class="scan__frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 14V0H14M86 0H100V14M100 86V100H86M14 100H0V86" vector-effect="non-scaling-stroke"/></svg>
      <span class="xr__tag">3D · КТ</span>`);
  } else if (CLIENT && toothEl) {
    toothEl.classList.add('tooth--client');
    // дальняя половина — за зубом, ближняя — поверх него
    const back = ribbonSVG('tooth__ribbon--back', { half: 'back' }), front = ribbonSVG('tooth__ribbon--front', { half: 'front' });
    $('.tooth__float').insertAdjacentHTML('beforebegin', back.html);
    $('.tooth__float').insertAdjacentHTML('afterend', front.html);
    startRibbon([{ svg: $('.tooth__ribbon--back'), parts: back.parts }, { svg: $('.tooth__ribbon--front'), parts: front.parts }]);
  }
  const spinEl = $('#toothSpin');
  if (toothEl && spinEl) {
    const canvas = document.createElement('canvas');
    canvas.className = 'tooth__canvas';
    let tooth3d = null;
    spinEl.appendChild(canvas);
    // тёмный облик: зуб-«рентген», линия луча идёт вместе с подсветкой внутри зуба
    let beamEl = null, spinW = 0;
    if (NIGHT) {
      beamEl = document.createElement('span');
      beamEl.className = 'xr__beam';
      spinEl.appendChild(beamEl);
      spinW = spinEl.offsetWidth;
      window.addEventListener('resize', () => { spinW = spinEl.offsetWidth; });
    }
    const onScan = (y, a, dir) => {
      beamEl.classList.toggle('xr__beam--up', dir > 0);
      // холст — 136% ширины зуба, квадратный, центр совпадает с центром зуба
      beamEl.style.transform = `translate3d(0, ${(-y * 0.68 * spinW).toFixed(1)}px, 0)`;
      beamEl.style.opacity = a.toFixed(3);
    };
    try { tooth3d = window.makeTooth ? window.makeTooth(canvas, spinEl.dataset.d, { relief: CLIENT ? 1 : 0, xray: NIGHT, still: reduceMotion, onScan: NIGHT ? onScan : null,
      onReveal: () => toothEl.classList.add('is-scanned'), wait: NIGHT }) : null; } catch (err) {}
    // сканирование зуба начинаем, когда уйдёт заставка (или сразу, если её нет)
    if (tooth3d && tooth3d.start) {
      if (CLIENT && !reduceMotion && document.body.animate) document.addEventListener('intro:done', tooth3d.start, { once: true });
      else tooth3d.start();
    }
    if (!tooth3d && beamEl) beamEl.remove();
    // без анимации или без видеокарты подписи показываем сразу
    if (NIGHT && (!tooth3d || reduceMotion)) toothEl.classList.add('is-scanned');
    let accentRgb = [0.04, 0.48, 0.42];
    if (tooth3d) {
      toothEl.classList.add('tooth--3d');
      const readAccent = () => {
        const m = getComputedStyle(canvas).color.match(/[\d.]+/g);   // у canvas color: var(--accent)
        if (m) accentRgb = m.slice(0, 3).map((v) => v / 255);
      };
      readAccent();
      // цвет клиники поменяли в демо-панели — перекрашиваем тени зуба
      new MutationObserver(() => { readAccent(); render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme'] });
      tooth3d.resize();
      window.addEventListener('resize', tooth3d.resize);
    } else {
      // запасной вариант без видеокарты: стопка тонких слоёв
      canvas.remove();
      const LAYERS = 26;
      const path = spinEl.dataset.d;
      let layersHtml = '';
      for (let i = 0; i < LAYERS; i++) {
        const k = i / (LAYERS - 1) - 0.5;              // −0.5 (зад) … 0.5 (перед)
        const round = Math.cos(Math.PI * k);            // 1 в середине, 0 у краёв
        const scale = 0.94 + 0.06 * round;              // «бочонок»: середина чуть шире
        const tint = (6 + 14 * round).toFixed(1);       // середина темнее — даёт объём
        // слой — обычный блок с картинкой внутри: Safari не умеет ставить сами SVG в 3D
        layersHtml += `<div class="tooth__layer" style="transform:translateZ(calc(var(--d) * ${k.toFixed(3)})) scale(${scale.toFixed(3)})"><svg viewBox="0 0 200 220"><path d="${path}" style="fill:color-mix(in srgb, var(--accent) ${tint}%, #e9efed)"/></svg></div>`;
      }
      spinEl.insertAdjacentHTML('afterbegin', layersHtml);
      const setDepth = () => spinEl.style.setProperty('--d', `${Math.round(spinEl.offsetWidth * 0.24)}px`);
      setDepth();
      window.addEventListener('resize', setDepth);
    }

    // в покое зуб чуть повёрнут — так видно объём
    const REST_X = 5, REST_Y = -20;
    let ry = 0, rx = 0, vy = 0, drag = null, raf = 0, last = 0;
    const render = () => {
      if (tooth3d) tooth3d.draw(rx + REST_X, ry + REST_Y, accentRgb);
      else spinEl.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    };
    const loop = (now) => {
      raf = 0;
      if (drag) return;
      // f — сколько «обычных» кадров (60 в секунду) прошло: на экранах 120 Гц скорость та же
      const f = last ? Math.min(3, (now - last) / 16.67) : 1;
      last = now;
      ry += vy * f;
      vy *= Math.pow(0.955, f);
      rx *= Math.pow(0.88, f);
      if (Math.abs(vy) < 0.35) {
        // встаём лицом вперёд (зуб симметричный — подходит и 0°, и 180°)
        const target = Math.round(ry / 180) * 180;
        vy = 0;
        ry += (target - ry) * (1 - Math.pow(0.91, f));
        if (Math.abs(target - ry) < 0.05 && Math.abs(rx) < 0.05) { ry = target % 360; rx = 0; render(); return; }
      }
      render();
      raf = requestAnimationFrame(loop);
    };
    const kick = (v) => { vy = v; if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };

    spinEl.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      drag = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, touch: e.pointerType !== 'mouse' };
      vy = 0;
      toothEl.classList.add('is-grabbing', 'is-touched');
      try { spinEl.setPointerCapture(e.pointerId); } catch (err) {}
    });
    spinEl.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const now = performance.now();
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      const dt = Math.max(1, now - drag.t);
      ry += dx * 0.55;
      if (ribbon) ribbon.nudge(dx * 0.55);
      if (!drag.touch) rx = Math.max(-22, Math.min(22, rx - dy * 0.3));
      vy = vy * 0.6 + (dx * 0.55 / dt) * 16 * 0.4;   // сглаженная скорость для инерции
      drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
      render();
    });
    const release = () => {
      if (!drag) return;
      const tap = drag.moved < 6;
      drag = null;
      toothEl.classList.remove('is-grabbing');
      kick(tap ? 16 : Math.max(-40, Math.min(40, vy)));
      if (ribbon) ribbon.settle();
    };
    spinEl.addEventListener('pointerup', release);
    spinEl.addEventListener('pointercancel', release);   // браузер забрал жест под прокрутку
    spinEl.addEventListener('dragstart', (e) => e.preventDefault());

    // один оборот после загрузки — чтобы было видно, что зуб объёмный
    // ровно 360°, мягкий разгон и торможение; любое касание зуба прерывает оборот
    const spinOnce = (ms) => {
      const from = ry, t0 = performance.now();
      const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const step = (now) => {
        if (drag || toothEl.classList.contains('is-touched') || raf) return;
        const t = Math.min(1, (now - t0) / ms);
        ry = from + 360 * ease(t);
        render();
        if (t < 1) requestAnimationFrame(step); else { ry = from % 360; render(); }
      };
      requestAnimationFrame(step);
    };
    if (!reduceMotion) setTimeout(() => { if (!toothEl.classList.contains('is-touched') && !drag && !raf) spinOnce(2400); }, CLIENT ? 2600 : 1700);
    render();
  }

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
  measureSteps();
  onScrollFx();
  updateMbar();
  requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('is-ready')));

  /* ---------- Заставка личной страницы: зуб с аурой → улетает в логотип шапки ---------- */
  if (CLIENT && !reduceMotion && document.body.animate) runIntro();
  function runIntro() {
    const hLogo = $('.header .logo');
    if (!hLogo) { document.dispatchEvent(new Event('intro:done')); return; }
    const intro = document.createElement('div');
    intro.className = 'intro';
    intro.setAttribute('aria-hidden', 'true');
    const introRib = NIGHT ? null : ribbonSVG('intro__ribbon', { rx: 190, ry: 78, w: 13, tilt: -5, y: 200 });
    intro.innerHTML = `${NIGHT ? '<span class="intro__scan"></span>' : `<div class="intro__orbits">${introRib.html}</div>`}
      <div class="${hLogo.className} intro__logo">${hLogo.innerHTML}</div>`;
    if (NIGHT) intro.classList.add('intro--night');
    if (introRib) paintRibbon(intro.querySelector('.intro__ribbon'), introRib.parts, 0);
    body.appendChild(intro);
    body.classList.add('is-intro');
    const E = 'cubic-bezier(0.23, 1, 0.32, 1)', IO = 'cubic-bezier(0.65, 0, 0.35, 1)';
    const logo = intro.querySelector('.intro__logo'), orbits = intro.querySelector('.intro__orbits');
    // буквы названия — по одной
    const word = logo.querySelector('.logo__word'), letters = [];
    if (word) {
      const walk = (node) => [...node.childNodes].forEach((c) => {
        if (c.nodeType === 3) {
          const frag = document.createDocumentFragment();
          [...c.textContent].forEach((ch) => { const sp = document.createElement('span'); sp.className = 'intro__ch'; sp.textContent = ch; letters.push(sp); frag.appendChild(sp); });
          c.replaceWith(frag);
        } else walk(c);
      });
      walk(word);
    }
    const k = Math.min(2.4, (Math.min(innerWidth, 560) * 0.62) / hLogo.offsetWidth);
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      body.classList.remove('is-intro');
      document.dispatchEvent(new Event('intro:done'));
      intro.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => intro.remove();
    };
    setTimeout(finish, 2700);   // запасной таймер: сайт не зависнет на заставке
    intro.addEventListener('pointerdown', finish);

    // 1) знак прорисовывается линией, потом заливается; буквы поднимаются по одной; орбиты раскрываются
    logo.animate([{ transform: `scale(${k * 0.94})` }, { transform: `scale(${k})` }], { duration: 1100, easing: E, fill: 'both' });
    logo.querySelectorAll('.logo__mark path').forEach((p, i) => {
      p.setAttribute('pathLength', '1');
      p.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 800, delay: i * 120, easing: E, fill: 'both' });
      if (i === 0) p.animate([{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 500, delay: 450, fill: 'both' });
    });
    letters.forEach((ch, i) => ch.animate([{ opacity: 0, transform: 'translateY(0.35em)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 260 + i * 38, easing: E, fill: 'both' }));
    if (orbits) orbits.animate([{ opacity: 0, transform: 'scale(0.82) rotate(-8deg)' }, { opacity: 1, transform: 'none' }], { duration: 1000, delay: 120, easing: E, fill: 'both' });
    // тёмный облик: луч сканера один раз проходит по экрану сверху вниз
    const scan = intro.querySelector('.intro__scan');
    if (scan) scan.animate([{ transform: 'translateY(-12vh)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { transform: 'translateY(104vh)', opacity: 0 }], { duration: 1250, delay: 80, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'both' });

    // 2) перелёт: логотип — в шапку, орбиты — вокруг зуба на первом экране
    setTimeout(() => {
      if (done) return;
      intro.classList.add('is-flying');
      const shift = (el, target) => {
        const a = el.getBoundingClientRect(), b = target.getBoundingClientRect();
        return [b.left + b.width / 2 - (a.left + a.width / 2), b.top + b.height / 2 - (a.top + a.height / 2), b.width / a.width];
      };
      const [lx, ly] = shift(logo, hLogo);
      logo.animate([{ transform: `scale(${k})` }, { transform: `translate(${lx}px, ${ly}px) scale(1)` }], { duration: 850, easing: IO, fill: 'forwards' });
      const target = $('.tooth__ribbon--back');
      if (target && orbits) {
        const [ox, oy, os] = shift(orbits, target);
        orbits.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.7 }, { transform: `translate(${ox}px, ${oy}px) scale(${os})`, opacity: 0 }], { duration: 900, easing: IO, fill: 'forwards' });
      }
      setTimeout(finish, 880);
    }, 1150);
  }
})();

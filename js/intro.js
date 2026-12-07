// Экран загрузки и появление первого блока:
// 1) розовый ползунок + быстро меняющиеся картинки;
// 2) шапка, цифры, стрелка и описание плавно выезжают, заголовок «печатается»;
// 3) бейдж залетает сверху на пружине, качается и встаёт на место; на десктопе после этого следует за мышкой.
(function () {
  var root = document.documentElement;
  var hero = document.querySelector('.hero');
  var loader = document.querySelector('.loader');
  if (!hero) { root.classList.remove('is-intro'); return; }
  function endIntro() { root.classList.remove('is-intro'); }
  // Если человек начал прокручивать раньше времени, сразу снимаем защиту
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, endIntro, { once: true, passive: true }); });
  setTimeout(endIntro, 14000);   // страховка

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
  window.scrollTo(0, 0);

  /* ---------- настройки (можно менять) ---------- */
  var LOADER_MIN_MS = 2600;      // как долго минимум идёт «загрузка»
  var PICTURE_MS = 70;           // как быстро меняются картинки
  var TYPE_MS = 60;              // скорость печати одной буквы
  var HOVER_SHARE = 0.15;        // на сколько бейдж смещается к мышке (доля расстояния до курсора)
  var HOVER_MAX_DEG = 10;        // предел наклона бейджа при наведении

  /* ---------- заголовок: подготовка к «печати» ---------- */
  var lines = Array.prototype.slice.call(hero.querySelectorAll('.hero__title-line'));
  var texts = lines.map(function (l) { return l.textContent; });
  if (!reduce) lines.forEach(function (l) { l.textContent = ''; });

  function typeTitle(done, onHalf) {
    var li = 0, ci = 0, typed = 0, total = texts.join('').length, halfFired = false;
    function step() {
      if (li >= lines.length) { if (done) done(); return; }
      var full = texts[li];
      if (ci < full.length) {
        ci++; typed++;
        lines[li].textContent = full.slice(0, ci);
        if (onHalf && !halfFired && typed >= total / 2) { halfFired = true; onHalf(); }
        setTimeout(step, TYPE_MS + Math.random() * 30 - 10);
      } else { li++; ci = 0; setTimeout(step, 120); }
    }
    step();
  }

  /* ---------- бейдж ---------- */
  var wrap = hero.querySelector('.hero__badge-wrap');
  var fly = { y: 0, r: 0 };
  var hov = { r: 0, v: 0, target: 0, on: false, raf: 0, last: 0 };
  var restCx = 0, pivotY = 0, armLen = 1;

  // Когда бейдж наклоняется, кончик ленты у верхнего края может выглянуть. Поэтому при наклоне слегка поднимаем его вверх.
  function applyBadge() {
    var rot = fly.r + hov.r;
    var lift = Math.abs(rot) * 1.5 * (wrap.offsetHeight / 1141);
    wrap.style.translate = '0 ' + (fly.y - lift).toFixed(2) + 'px';
    wrap.style.rotate = rot.toFixed(3) + 'deg';
  }

  var RIBBON_X = 55.3;   // где лента пересекает верх экрана, % ширины блока бейджа (измерено по картинке)
  function measureRest() {
    // положение бейджа без наклона и сдвига. Точка подвеса: там, где лента уходит за верхний край экрана.
    var tr = wrap.style.translate, ro = wrap.style.rotate;
    wrap.style.translate = '0 0'; wrap.style.rotate = '0deg';
    var r = wrap.getBoundingClientRect();
    pivotY = hero.getBoundingClientRect().top - r.top;
    // transform-origin считается от места блока до сдвига translateX(-50%), поэтому учитываем этот сдвиг
    var shiftPct = 0;
    try { shiftPct = new DOMMatrix(getComputedStyle(wrap).transform).e / r.width * 100; } catch (e) {}
    wrap.style.transformOrigin = (RIBBON_X + shiftPct).toFixed(2) + '% ' + pivotY.toFixed(1) + 'px';
    restCx = r.left + r.width * RIBBON_X / 100;
    armLen = Math.max(1, r.height / 2 - pivotY);   // от точки подвеса до середины бейджа
    wrap.style.translate = tr; wrap.style.rotate = ro;
  }

  function flyBadge(done) {
    measureRest();
    var rect = wrap.getBoundingClientRect();
    var y0 = -(rect.bottom + 24);                  // начинаем целиком над экраном
    fly.y = y0; fly.r = 0; applyBadge();           // сначала прячем бейдж над экраном, и только потом показываем (иначе мелькнёт на месте)
    var A = rect.height * 0.025;                   // размах мягкого «отскока»
    var T1 = 0.95;                                 // время падения, сек (скорость появления)
    var R = -16;                                   // начальный наклон, градусы
    var t0 = performance.now();
    wrap.style.opacity = '1';
    function frame(now) {
      var t = (now - t0) / 1000, y, r;
      if (t < T1) { var u = t / T1; y = y0 * (1 - u * u * (3 - 2 * u)); }   // плавный разгон и мягкая посадка без удара
      else { var t2 = t - T1; y = Math.min(0, -A * Math.exp(-5 * t2) * Math.sin(2 * Math.PI * t2 / 0.55)); }  // отскок вверх: вниз бейдж не уходит, чтобы не показать кончик ленты
      r = R * Math.exp(-1.0 * t) * Math.cos(2 * Math.PI * t / 1.7);
      if (t > 5.2) { fly.y = 0; fly.r = 0; applyBadge(); if (done) done(); return; }
      fly.y = y; fly.r = r; applyBadge();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // следование за мышкой (только там, где есть мышь, и не в мобильной раскладке)
  function hoverEnabled() {
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches && !window.matchMedia('(max-width: 599px)').matches;
  }
  function hoverLoop(now) {
    var dt = Math.min(0.05, (now - hov.last) / 1000 || 0.016); hov.last = now;
    var a = -60 * (hov.r - hov.target) - 9 * hov.v;  // мягкая пружинка с лёгким покачиванием
    hov.v += a * dt; hov.r += hov.v * dt;
    applyBadge();
    if (Math.abs(hov.r - hov.target) < 0.01 && Math.abs(hov.v) < 0.01) { hov.r = hov.target; hov.v = 0; applyBadge(); hov.raf = 0; return; }
    hov.raf = requestAnimationFrame(hoverLoop);
  }
  function kick() { if (!hov.raf) { hov.last = performance.now(); hov.raf = requestAnimationFrame(hoverLoop); } }
  function enableHover() {
    hov.on = true; measureRest();
    window.addEventListener('resize', function () { measureRest(); });
    hero.addEventListener('mousemove', function (e) {
      if (!hoverEnabled()) { hov.target = 0; kick(); return; }
      if (e.clientX < window.innerWidth / 2) { hov.target = 0; kick(); return; }   // реагируем только в правой половине экрана
      var dx = (e.clientX - restCx) * HOVER_SHARE;       // на сколько px сдвинуть середину бейджа
      var deg = -Math.atan2(dx, armLen) * 180 / Math.PI; // бейдж висит на ленте, поэтому сдвиг = наклон
      hov.target = Math.max(-HOVER_MAX_DEG, Math.min(HOVER_MAX_DEG, deg)); kick();
    });
    hero.addEventListener('mouseleave', function () { hov.target = 0; kick(); });
  }

  /* ---------- запуск первого блока ---------- */
  var started = false;
  function startHero() {
    if (started) return; started = true;
    var mobile = window.matchMedia('(max-width: 599px), (min-width: 600px) and (max-aspect-ratio: 1/1)').matches;
    function afterBadge() { if (hoverEnabled()) enableHover(); }
    setTimeout(function () {
      hero.classList.add('is-in');        // шапка сверху, цифры и стрелка снизу: одновременно с началом печати
      if (mobile) {
        flyBadge(afterBadge);             // мобилка: бейдж летит вместе с печатью заголовка
        setTimeout(endIntro, 3500);
        typeTitle(null, function () { hero.classList.add('is-about'); });   // описание проявляется примерно с середины печати
      } else {
        typeTitle(function () {           // десктоп: когда заголовок напечатан, одновременно описание и бейдж
          setTimeout(function () { hero.classList.add('is-about'); flyBadge(afterBadge); endIntro(); }, 150);
        });
      }
    }, 250);
  }

  function showEverythingNow() {
    lines.forEach(function (l, i) { l.textContent = texts[i]; });
    hero.classList.add('is-in', 'is-about');
    if (wrap) wrap.style.opacity = '1';
    root.classList.remove('is-loading');
    endIntro();
    if (loader) loader.parentNode.removeChild(loader);
    if (hoverEnabled()) enableHover();
  }

  if (reduce || !loader) { showEverythingNow(); return; }

  /* ---------- экран загрузки ---------- */
  var pics = Array.prototype.slice.call(loader.querySelectorAll('.loader__pic img'));
  var fill = loader.querySelector('.loader__fill');
  var pi = 0;
  pics[0].classList.add('is-on');
  var picTimer = setInterval(function () {
    pics[pi].classList.remove('is-on'); pi = (pi + 1) % pics.length; pics[pi].classList.add('is-on');
  }, PICTURE_MS);

  var loaded = false, finished = false, t0 = performance.now();
  Promise.all([
    new Promise(function (res) { if (document.readyState === 'complete') res(); else window.addEventListener('load', res); }),
    document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()
  ]).then(function () { loaded = true; });

  function finishLoader() {
    if (finished) return; finished = true;
    clearInterval(picTimer);
    fill.style.transform = 'scaleX(1)';
    setTimeout(function () {
      loader.classList.add('is-done');
      root.classList.remove('is-loading');
      window.scrollTo(0, 0);
      setTimeout(startHero, 250);
      setTimeout(function () { if (loader.parentNode) loader.parentNode.removeChild(loader); }, 900);
    }, 250);
  }
  function tick(now) {
    if (finished) return;
    var tp = Math.min(1, (now - t0) / LOADER_MIN_MS);
    var p = tp * tp * (3 - 2 * tp);                    // плавный разгон и торможение
    if (!loaded) p = Math.min(p, 0.9);                 // пока страница реально не загрузилась, до конца не доходим
    fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    if (p >= 1) finishLoader(); else requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  setTimeout(finishLoader, 12000);                     // страховка: экран загрузки не может зависнуть
})();

// Блок 12: блок 11 уезжает вверх и открывает пустой фон, потом печатается текст «как в заголовке первого экрана»,
// после этого плашки Telegram и WhatsApp увеличиваются и встают на место. Плашки можно перетаскивать мышкой или пальцем,
// а обычный клик (без перетаскивания) открывает ссылку.
(function () {
  var wrap = document.querySelector('.contact-wrap');
  if (!wrap) return;
  var contact = wrap.querySelector('.contact');
  var links = Array.prototype.slice.call(wrap.querySelectorAll('.contact__link'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TYPE_MS = 60;            // скорость печати одной буквы (как в первом блоке)

  /* ---------- перетаскивание плашек ---------- */
  links.forEach(function (a) {
    var drag = null, moved = false;
    a.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      var cs = getComputedStyle(a).translate;                       // текущее смещение, например "12px -5px"
      var parts = cs && cs !== 'none' ? cs.split(' ') : [];
      var tx = parseFloat(parts[0]) || 0, ty = parseFloat(parts[1]) || 0;
      var r = a.getBoundingClientRect(), box = contact.getBoundingClientRect();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, tx: tx, ty: ty, started: false,
               minX: box.left - r.left, maxX: box.right - r.right, minY: box.top - r.top, maxY: box.bottom - r.bottom };
      moved = false;
    });
    a.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.started) {
        if (Math.hypot(dx, dy) < 6) return;                         // пока двигается совсем чуть-чуть, это ещё клик
        drag.started = true; moved = true;
        a.classList.add('is-drag');
        try { a.setPointerCapture(e.pointerId); } catch (err) {}
      }
      dx = Math.max(drag.minX, Math.min(drag.maxX, dx));            // плашка не уезжает за край экрана
      dy = Math.max(drag.minY, Math.min(drag.maxY, dy));
      a.style.translate = (drag.tx + dx).toFixed(1) + 'px ' + (drag.ty + dy).toFixed(1) + 'px';
      e.preventDefault();
    });
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null; a.classList.remove('is-drag');
    }
    a.addEventListener('pointerup', end);
    a.addEventListener('pointercancel', end);
    a.addEventListener('dragstart', function (e) { e.preventDefault(); });
    a.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); moved = false; return; }     // после перетаскивания ссылку не открываем
      if (a.getAttribute('href') === '#') e.preventDefault();       // пока ссылка не задана, ничего не открываем
    });
  });

  // Стрелка наверх: прокручиваем на первый блок
  var up = wrap.querySelector('.contact__up');
  if (up) up.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });

  if (reduce) return;                                               // без анимации: блок стоит как есть

  /* ---------- появление ---------- */
  var title = wrap.querySelector('.contact__title');
  var lines = Array.prototype.slice.call(wrap.querySelectorAll('.contact__line'));
  var texts = lines.map(function (l) { return l.textContent; });
  var prev = wrap.previousElementSibling;
  var lastCase = prev && prev.querySelector(':scope > .case:last-of-type');
  if (!lastCase) return;

  title.setAttribute('aria-label', texts.join(' '));
  lines.forEach(function (l) { l.setAttribute('aria-hidden', 'true'); l.textContent = ''; });
  wrap.classList.add('is-live');

  // Всё работает в обе стороны: когда блок 11 возвращается (прокрутка вверх), плашки и буквы исчезают в обратном порядке,
  // а при новом спуске появляются снова. Состояние зависит только от положения прокрутки.
  var len1 = texts[0].length, total = texts.join('').length;
  var count = 0, pillsIn = false, want = false, busy = false, timer = 0;
  function render() {
    lines[0].textContent = texts[0].slice(0, Math.min(count, len1));
    lines[1].textContent = texts[1].slice(0, Math.max(0, count - len1));
  }
  function wait(ms) { busy = true; timer = setTimeout(function () { busy = false; run(); }, ms); }
  function run() {
    if (busy) return;
    if (want) {                                                      // появление: печать, потом плашки
      if (count < total) {
        count++; render();
        wait(count === total ? 300 : count === len1 ? 120 + TYPE_MS : TYPE_MS + Math.random() * 30 - 10);   // после последней буквы короткая пауза перед плашками
      } else if (!pillsIn) {
        pillsIn = true; contact.classList.add('is-in');
      }
    } else {                                                         // исчезновение: плашки, потом буквы с конца
      if (pillsIn) {
        pillsIn = false; contact.classList.remove('is-in');
        wait(520);
        setTimeout(function () { if (!pillsIn) links.forEach(function (a) { a.style.translate = ''; }); }, 520);   // перетащенные плашки возвращаются на место
      } else if (count > 0) {
        count--; render(); wait(28);
      }
    }
  }
  function setWant(v) { if (want === v) return; want = v; run(); }

  var raf = 0;
  function check() {
    raf = 0;
    // начинаем, когда блок 11 уехал вверх почти целиком (остаётся 25% высоты экрана); если он вернулся, всё исчезает
    setWant(lastCase.getBoundingClientRect().bottom <= 0.25 * window.innerHeight);
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(check); }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  schedule();

  // Ссылки «Связаться со мной» (#contact): блок 12 закреплён под блоком 11, поэтому обычный переход по якорю попадал бы на 11 блок.
  // Вместо этого прокручиваем до конца страницы, где блок 12 уже полностью открыт.
  Array.prototype.forEach.call(document.querySelectorAll('a[href="#contact"]'), function (a) {
    a.addEventListener('click', function (e) {
      if (!wrap.classList.contains('is-live')) return;           // без анимации обычный переход по якорю
      e.preventDefault();
      var y = wrap.getBoundingClientRect().top + window.pageYOffset + window.innerHeight;   // низ закреплённой части: блок 12 открыт полностью
      window.scrollTo({ top: y, behavior: 'smooth' });
    });
  });
})();

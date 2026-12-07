// Слайдеры: смена картинок каждые 3 секунды + стрелки по бокам
(function () {
  document.querySelectorAll('.slider').forEach(function (slider) {
    var slides = Array.prototype.slice.call(slider.querySelectorAll('.slider__slide'));
    if (slides.length < 2) return;
    var delay = parseInt(slider.getAttribute('data-autoplay'), 10) || 3000;
    var index = 0, timer = null;

    function show(i) {
      slides[index].classList.remove('is-active');
      index = (i + slides.length) % slides.length;
      slides[index].classList.add('is-active');
    }
    function start() { stop(); timer = setInterval(function () { show(index + 1); }, delay); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }

    slider.querySelector('.slider__arrow--prev').addEventListener('click', function () { show(index - 1); start(); });
    slider.querySelector('.slider__arrow--next').addEventListener('click', function () { show(index + 1); start(); });

    // Не листаем, пока слайдер не виден на экране
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { entries[0].isIntersecting ? start() : stop(); }, { threshold: 0.25 }).observe(slider);
    } else { start(); }
  });
})();

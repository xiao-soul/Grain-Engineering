// 粮食工程 GRAIN ENGINEERING —— 页面脚本
// 麦尘粒子场（canvas）· 标题逐字升起 · 滚动显现 · 数字滚动 · 进度细线 · 导航吸顶
(function () {
  'use strict';

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- 1. 标题逐字拆分 ---------- */
  (function splitTitles() {
    var targets = document.querySelectorAll('[data-split]');
    Array.prototype.forEach.call(targets, function (el) {
      var n = 0;
      (function walk(node) {
        var kids = Array.prototype.slice.call(node.childNodes);
        kids.forEach(function (child) {
          if (child.nodeType === 3) {
            var frag = document.createDocumentFragment();
            Array.prototype.forEach.call(child.textContent, function (ch) {
              var span = document.createElement('span');
              span.className = 'ch';
              span.textContent = ch;
              span.style.setProperty('--i', n++);
              frag.appendChild(span);
            });
            child.parentNode.replaceChild(frag, child);
          } else if (child.nodeType === 1) {
            walk(child);
          }
        });
      })(el);
    });
  })();

  /* ---------- 2. 数字滚动 ---------- */
  (function counters() {
    var els = document.querySelectorAll('[data-count]');
    if (!els.length) return;

    function paint(el, v) {
      var pad = parseInt(el.getAttribute('data-pad') || '0', 10);
      var s = String(v);
      while (s.length < pad) { s = '0' + s; }
      el.textContent = s;
    }

    function run(el) {
      var target = parseInt(el.getAttribute('data-count'), 10) || 0;
      if (reduce) { paint(el, target); return; }
      var start = null;
      function step(ts) {
        if (start === null) { start = ts; }
        var p = Math.min(1, (ts - start) / 900);
        paint(el, Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) { requestAnimationFrame(step); }
      }
      requestAnimationFrame(step);
    }

    Array.prototype.forEach.call(els, function (el) { paint(el, 0); });

    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(els, run);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          run(e.target);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.35 });
    Array.prototype.forEach.call(els, function (el) { io.observe(el); });
  })();

  /* ---------- 3. 滚动显现 ---------- */
  (function reveals() {
    var els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    if (reduce || !('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(els, function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    Array.prototype.forEach.call(els, function (el) { io.observe(el); });
  })();

  /* ---------- 4. 导航吸顶 + 顶部进度细线 ---------- */
  (function chrome() {
    var nav = document.getElementById('nav');
    var fill = document.getElementById('progress-fill');

    function sync() {
      if (nav) {
        if (window.scrollY > 8) { nav.classList.add('is-solid'); }
        else { nav.classList.remove('is-solid'); }
      }
      if (fill) {
        var doc = document.documentElement;
        var max = doc.scrollHeight - window.innerHeight;
        var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
    }

    sync();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);

    var yearEl = document.getElementById('year');
    if (yearEl) { yearEl.textContent = String(new Date().getFullYear()); }
  })();

  /* ---------- 5. 麦尘粒子场 ---------- */
  (function field() {
    var canvas = document.getElementById('field');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0, dpr = 1, parts = [], raf = null;
    var aimX = 0, aimY = 0, curX = 0, curY = 0;
    var INK = 'rgba(22,21,15,1)';
    var ACC = 'rgba(214,64,42,1)';

    function build() {
      var n = Math.max(18, Math.min(88, Math.round((w * h) / 24000)));
      parts = [];
      for (var i = 0; i < n; i++) {
        parts.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.7 + Math.random() * 1.7,
          vx: 0.05 + Math.random() * 0.18,
          vy: -(0.04 + Math.random() * 0.15),
          a: 0.08 + Math.random() * 0.26,
          rot: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 0.004,
          ph: Math.random() * Math.PI * 2,
          accent: Math.random() < 0.3
        });
      }
    }

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      curX += (aimX - curX) * 0.055;
      curY += (aimY - curY) * 0.055;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        if (!reduce) {
          p.x += p.vx + Math.sin(t / 2600 + p.ph) * 0.13;
          p.y += p.vy;
          p.rot += p.spin;
          if (p.x > w + 14) { p.x = -14; }
          if (p.y < -14) { p.y = h + 14; p.x = Math.random() * w; }
        }
        var depth = 0.35 + p.r * 0.2;
        ctx.save();
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.accent ? ACC : INK;
        ctx.translate(p.x + curX * depth, p.y + curY * depth);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.9, p.r * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (!reduce) { raf = requestAnimationFrame(draw); }
    }

    function start() {
      if (reduce || raf) return;
      raf = requestAnimationFrame(draw);
    }

    function stop() {
      if (raf) { cancelAnimationFrame(raf); raf = null; }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (reduce) { draw(0); }
    }

    var timer = null;
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(resize, 180);
    });
    window.addEventListener('mousemove', function (e) {
      aimX = (e.clientX / window.innerWidth - 0.5) * 24;
      aimY = (e.clientY / window.innerHeight - 0.5) * 24;
    }, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stop(); } else { start(); }
    });

    resize();
    draw(0);
    start();
  })();
})();

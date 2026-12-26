/* Syxtud site — vanilla JS, no dependencies.
   Nav state, mobile menu, scroll reveals, screenshot switcher,
   contact form, and the 3D mark on the studio badge. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Nav state ──────────────────────────────────────────── */
  var nav = document.getElementById('nav');
  function onNavScroll() {
    if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 20);
  }
  onNavScroll();
  window.addEventListener('scroll', onNavScroll, { passive: true });

  /* ── Mobile menu ────────────────────────────────────────── */
  var toggle = document.getElementById('navToggle');
  var navLinks = document.getElementById('navLinks');
  function closeMenu() {
    if (!navLinks || !toggle) return;
    navLinks.classList.remove('is-open');
    toggle.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  }
  if (toggle && navLinks) {
    toggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('is-open');
      toggle.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });
    navLinks.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
  }

  /* ── Scroll spy ─────────────────────────────────────────── */
  var navItems = navLinks ? Array.prototype.slice.call(navLinks.querySelectorAll('a[data-nav]')) : [];
  var spySections = navItems.map(function (a) {
    return document.getElementById(a.getAttribute('data-nav'));
  }).filter(Boolean);

  function setActive(id) {
    navItems.forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('data-nav') === id);
    });
  }
  if ('IntersectionObserver' in window && spySections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) setActive(en.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    spySections.forEach(function (s) { spy.observe(s); });
  }

  /* ── Reveal on scroll ───────────────────────────────────── */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (!('IntersectionObserver' in window) || reduceMotion) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          revealer.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el, i) {
      el.style.transitionDelay = (i % 3) * 70 + 'ms';
      revealer.observe(el);
    });
  }

  /* ── AlgoCraft screenshot switcher ──────────────────────── */
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var thumbs = Array.prototype.slice.call(document.querySelectorAll('.thumb'));
  var zoom = document.getElementById('shotZoom');
  var stage = document.getElementById('shotStage');

  function showShot(index) {
    if (!shots.length) return;
    shots.forEach(function (img, i) {
      img.classList.toggle('is-active', i === index);
    });
    thumbs.forEach(function (btn, i) {
      var on = i === index;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    if (zoom && shots[index]) zoom.setAttribute('href', shots[index].getAttribute('src'));
  }

  thumbs.forEach(function (btn, i) {
    btn.addEventListener('click', function () { showShot(i); });
  });

  if (stage && thumbs.length) {
    stage.setAttribute('tabindex', '0');
    stage.addEventListener('keydown', function (e) {
      var current = shots.findIndex(function (img) { return img.classList.contains('is-active'); });
      if (e.key === 'ArrowRight') { e.preventDefault(); showShot((current + 1) % shots.length); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); showShot((current - 1 + shots.length) % shots.length); }
    });
  }

  /* ── Contact form ───────────────────────────────────────── */
  /* Submissions go straight to FormSubmit (no server of our own), which
     emails them to the company inbox and then sends the visitor back to
     ?sent=1, where we show the confirmation. */
  var form = document.getElementById('contactForm');
  var note = document.getElementById('formNote');
  var noteText = note ? note.textContent : '';
  var FORM_EMAIL = 'syxtud.software@gmail.com';

  function setNote(text, isError) {
    if (!note) return;
    note.textContent = text;
    note.classList.toggle('is-error', !!isError);
  }

  function markField(input, bad) {
    var field = input.closest('.field');
    if (field) field.classList.toggle('has-error', bad);
  }

  function validateForm() {
    var name = form.querySelector('#fName');
    var email = form.querySelector('#fEmail');
    var message = form.querySelector('#fMsg');
    var ok = true;

    [name, email, message].forEach(function (input) {
      var empty = !input.value.trim();
      var badEmail = input === email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
      var bad = empty || badEmail;
      markField(input, bad);
      if (bad) ok = false;
    });

    if (!ok) setNote('Check the name, a valid email and a message.', true);
    return ok;
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      /* a real person never fills the honeypot: drop the message quietly */
      var honey = form.querySelector('[name="_honey"]');
      if (honey && honey.value) {
        e.preventDefault();
        form.reset();
        setNote('Thanks — your message is in. We reply within 24 hours.', false);
        return;
      }
      if (!validateForm()) {
        e.preventDefault();
        return;
      }
      setNote('Sending…', false);
    });

    form.addEventListener('input', function (e) {
      if (e.target.closest('.field')) markField(e.target, false);
    });

    form.addEventListener('reset', function () {
      if (note) { note.textContent = noteText; note.classList.remove('is-error'); }
    });

    /* came back from the relay after a successful send */
    if (/[?&]sent=1\b/.test(location.search)) {
      form.reset();
      setNote('Thanks — your message is in. We reply within 24 hours.', false);
      if (window.history && history.replaceState) {
        history.replaceState(null, '', location.pathname + location.hash);
      }
    }
  }

  /* ── 3D mark on the badge ───────────────────────────────── */
  var canvas = document.getElementById('mark3d');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, DPR = 1;
    var NODES = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    var rx = -0.38, ry = 0.62, tx = -0.38, ty = 0.62;
    var visible = true, raf = null, last = 0;

    function size() {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = rect.width;
      H = rect.height;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function project(n, R) {
      var cy = Math.cos(ry), sy = Math.sin(ry);
      var x1 = n[0] * cy - n[2] * sy;
      var z1 = n[0] * sy + n[2] * cy;
      var cx = Math.cos(rx), sx = Math.sin(rx);
      var y1 = n[1] * cx - z1 * sx;
      var z2 = n[1] * sx + z1 * cx;
      var f = 2.8 / (2.8 + z2);
      return [x1 * f * R, y1 * f * R, z2];
    }

    function draw() {
      if (!W || !H) return;
      var cx = W / 2, cy = H / 2;
      var R = Math.min(W, H) * 0.33;
      ctx.clearRect(0, 0, W, H);

      var pts = NODES.map(function (n) { return project([n[0], n[1], 0], R); });
      var centre = project([0, 0, 0], R);

      ctx.strokeStyle = 'rgba(10,10,11,.5)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      pts.forEach(function (p) {
        ctx.beginPath();
        ctx.moveTo(cx + centre[0] * 0.5, cy + centre[1] * 0.5);
        ctx.lineTo(cx + p[0], cy + p[1]);
        ctx.stroke();
      });

      pts.forEach(function (p) {
        var r = 4.6 * (1 - p[2] * 0.10);
        ctx.beginPath();
        ctx.arc(cx + p[0], cy + p[1], Math.max(2.4, r), 0, Math.PI * 2);
        ctx.fillStyle = '#0A0A0B';
        ctx.fill();
      });

      ctx.beginPath();
      ctx.arc(cx + centre[0], cy + centre[1], 7.6, 0, Math.PI * 2);
      ctx.fillStyle = '#1F6BFF';
      ctx.fill();
    }

    function tick(t) {
      raf = null;
      if (!visible) return;
      var dt = last ? Math.min((t - last) / 1000, 0.05) : 0.016;
      last = t;
      if (!reduceMotion) {
        ry += (ty - ry) * Math.min(dt * 4, 1) + dt * 0.18;
        rx += (tx - rx) * Math.min(dt * 4, 1);
      } else {
        ry = ty; rx = tx;
      }
      draw();
      if (!reduceMotion) raf = requestAnimationFrame(tick);
    }

    function start() {
      if (!raf && !reduceMotion) { last = 0; raf = requestAnimationFrame(tick); }
      else draw();
    }

    size();
    draw();
    start();

    window.addEventListener('resize', function () { size(); draw(); }, { passive: true });

    var badge = canvas.closest('.badge');
    if (badge && !reduceMotion) {
      badge.addEventListener('pointermove', function (e) {
        var r = badge.getBoundingClientRect();
        tx = -0.38 + ((e.clientY - r.top) / r.height - 0.5) * -0.5;
        ty = 0.62 + ((e.clientX - r.left) / r.width - 0.5) * 0.7;
      });
      badge.addEventListener('pointerleave', function () { tx = -0.38; ty = 0.62; });
    }

    if ('IntersectionObserver' in window) {
      var watcher = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          visible = en.isIntersecting;
          if (visible) start();
        });
      }, { threshold: 0 });
      watcher.observe(canvas);
    }

    /* Turn a little as the page scrolls. */
    window.addEventListener('scroll', function () {
      if (reduceMotion) return;
      var y = window.scrollY;
      ty = 0.62 + Math.min(y / 1400, 1) * 0.5;
    }, { passive: true });
  }
})();

/* 3D card on an elastic strap: pull it, let go, it bounces back */
(function () {
  var hang = document.querySelector('.hero__hang'), badge = hang && hang.querySelector('.badge');
  if (!badge) return;
  var strap = hang.querySelector('.strap'), clip = hang.querySelector('.clip');
  var box = document.createElement('div');
  box.className = 'badge3d';
  badge.parentNode.insertBefore(box, badge);
  for (var i = 8; i > 0; i--) {
    var s = document.createElement('i');
    s.className = 'badge3d__edge';
    s.style.transform = 'translateZ(' + (-i * 1.6) + 'px)';
    box.appendChild(s);
  }
  box.appendChild(badge);
  box.appendChild(clip);
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var x = 0, y = 0, vx = 0, vy = 0, start = null;
  function soft(d) { return d / (1 + Math.abs(d) / 700); }
  [box].forEach(function (el) {
    el.addEventListener('pointerdown', function (e) {
      start = { x: e.clientX - x, y: e.clientY - y };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', function (e) {
      if (!start) return;
      var nx = soft(e.clientX - start.x), ny = Math.max(-60, soft(e.clientY - start.y));
      vx = nx - x; vy = ny - y; x = nx; y = ny;
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) {
      el.addEventListener(n, function () { start = null; });
    });
  });
  (function tick(t) {
    var a = (t || 0) / 1000;
    if (!start) {
      vx = (vx - x * .045) * .93; vy = (vy - y * .07) * .91;
      x += vx; y += vy;
    }
    var len = box.offsetTop - strap.offsetTop || 260;
    var angle = Math.atan2(-x, len + y), k = Math.sqrt(x * x + (len + y) * (len + y)) / len;
    strap.style.transform = 'translateX(-50%) rotate(' + angle + 'rad) scale(' + (1 / Math.sqrt(k)) + ',' + k + ')';
    var move = 'translate(' + x + 'px,' + y + 'px) ';
    box.style.transform = move + 'perspective(900px) rotateZ(' + (angle * 20) + 'deg) rotateY(' + (still ? 0 : Math.sin(a * .7) * 16 + x * .08) + 'deg)';
    requestAnimationFrame(tick);
  })();
})();

/* text reveal on scroll */
(function () {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.remove('sx-hide');
      io.unobserve(e.target);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('main section:not(.hero) :is(h2, h3, p, dl > div)').forEach(function (el) {
    if (el.closest('.flip__in')) return;
    if (!el.classList.contains('flip')) el.classList.add('sx-text');
    else el.classList.add('sx-text');
    el.classList.add('sx-hide');
    io.observe(el);
  });
})();

/* ── The mark in 3D: one object, driven by the pointer ─────── */
(function () {
  var marks = [];
  var ptr = { x: 0, y: 0, seen: false };
  var raf = null;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function make(canvas, opts) {
    if (!canvas || !canvas.getContext) return null;
    var o = { yaw: -0.58, pitch: 0.34, range: 0.95, scale: 0.34, nodeR: 0.105, coreR: 0.15, theme: 'light', spin: 0 };
    if (opts) for (var k in opts) if (opts.hasOwnProperty(k)) o[k] = opts[k];

    var ctx = canvas.getContext('2d');
    var st = { yaw: o.yaw, pitch: o.pitch, W: 0, H: 0, R: 1, DPR: 1 };
    var NODES = [{ x: -0.74, y: -0.74 }, { x: 0.74, y: -0.74 }, { x: 0.74, y: 0.74 }, { x: -0.74, y: 0.74 }];
    var FOCAL = 3.6;
    var LIGHT = -0.9;

    function size() {
      var r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      st.DPR = Math.min(window.devicePixelRatio || 1, 2);
      st.W = r.width;
      st.H = r.height;
      canvas.width = Math.round(r.width * st.DPR);
      canvas.height = Math.round(r.height * st.DPR);
      ctx.setTransform(st.DPR, 0, 0, st.DPR, 0, 0);
    }

    function project(p) {
      var cy = Math.cos(st.yaw), sy = Math.sin(st.yaw);
      var x1 = p.x * cy;
      var z1 = -p.x * sy;
      var cx2 = Math.cos(st.pitch), sx2 = Math.sin(st.pitch);
      var y1 = p.y * cx2 - z1 * sx2;
      var z2 = p.y * sx2 + z1 * cx2;
      var f = FOCAL / (FOCAL + z2);
      return { x: st.W / 2 + x1 * f * st.R, y: st.H / 2 + y1 * f * st.R, z: z2, f: f };
    }

    function sphere(p, rad, stops) {
      var g = ctx.createRadialGradient(p.x - rad * 0.36, p.y - rad * 0.42, rad * 0.05, p.x, p.y, rad * 1.05);
      g.addColorStop(0, stops[0]);
      g.addColorStop(0.45, stops[1]);
      g.addColorStop(1, stops[2]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    }

    function rod(a, b, w) {
      var dx = b.x - a.x, dy = b.y - a.y;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / len, ny = dx / len;
      var g = ctx.createLinearGradient(a.x + nx * w, a.y + ny * w, a.x - nx * w, a.y - ny * w);
      if (o.theme === 'dark') {
        g.addColorStop(0, 'rgba(248,249,251,.96)');
        g.addColorStop(0.42, 'rgba(196,204,218,.82)');
        g.addColorStop(1, 'rgba(92,101,118,.5)');
      } else {
        g.addColorStop(0, 'rgba(58,58,64,.95)');
        g.addColorStop(0.45, 'rgba(24,24,28,.92)');
        g.addColorStop(1, 'rgba(96,100,110,.75)');
      }
      ctx.strokeStyle = g;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    function draw() {
      if (!st.W || !st.H) return;
      st.R = Math.min(st.W * o.scale, st.H * o.scale * 1.22);
      ctx.clearRect(0, 0, st.W, st.H);

      var halo = ctx.createRadialGradient(st.W / 2, st.H * 0.5, 0, st.W / 2, st.H * 0.5, Math.max(st.W, st.H) * 0.58);
      halo.addColorStop(0, o.theme === 'dark' ? 'rgba(31,107,255,.2)' : 'rgba(31,107,255,.13)');
      halo.addColorStop(0.5, o.theme === 'dark' ? 'rgba(31,107,255,.06)' : 'rgba(31,107,255,.04)');
      halo.addColorStop(1, 'rgba(31,107,255,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, st.W, st.H);

      var core = project({ x: 0, y: 0 });
      var pts = NODES.map(project);

      pts.forEach(function (p) { rod(core, p, Math.max(1.6, st.R * 0.075 * ((core.f + p.f) / 2))); });

      var order = [0, 1, 2, 3].sort(function (a, b) { return pts[b].z - pts[a].z; });
      order.forEach(function (i) {
        var depth = Math.max(0, Math.min(1, (pts[i].z + 0.9) / 1.8)); /* 0 = near, 1 = far */
        var stops = o.theme === 'dark'
          ? ['#ffffff', '#dfe4ee', '#79839a']
          : ['#5A5A62', '#17171B', '#000000'];
        ctx.save();
        ctx.globalAlpha = 1 - depth * 0.35;
        sphere(pts[i], Math.max(1.8, o.nodeR * st.R * pts[i].f), stops);
        ctx.restore();
      });

      var lit = Math.max(0.35, Math.min(1, 0.55 + 0.45 * Math.cos(st.yaw - LIGHT)));
      var coreR = o.coreR * st.R * core.f;
      var hx = -Math.cos(st.yaw - LIGHT) * coreR * 0.42;
      var hy = -Math.sin(st.pitch) * coreR * 0.36;
      var cg = ctx.createRadialGradient(core.x + hx, core.y + hy, coreR * 0.05, core.x, core.y, coreR * 1.06);
      cg.addColorStop(0, 'rgba(' + Math.round(207 + 40 * lit) + ',' + Math.round(224 + 24 * lit) + ',255,1)');
      cg.addColorStop(0.42, lit > 0.72 ? '#3E82FF' : '#1F6BFF');
      cg.addColorStop(1, '#0A2A6B');
      ctx.beginPath();
      ctx.arc(core.x, core.y, coreR, 0, Math.PI * 2);
      ctx.fillStyle = cg;
      ctx.fill();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var glow = ctx.createRadialGradient(core.x, core.y, 0, core.x, core.y, o.coreR * st.R * core.f * 3.4);
      glow.addColorStop(0, 'rgba(90,150,255,' + (0.28 + 0.34 * lit).toFixed(3) + ')');
      glow.addColorStop(0.45, 'rgba(31,107,255,' + (0.08 + 0.14 * lit).toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(31,107,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(core.x, core.y, o.coreR * st.R * core.f * 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    var m = { canvas: canvas, opts: o, st: st, size: size, draw: draw };
    marks.push(m);
    size();
    draw();
    return m;
  }

  function aim() {
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i];
      if (!m.opts.follow) continue;
      var r = m.canvas.getBoundingClientRect();
      if (!r.width) continue;
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height / 2;
      var nx = ptr.seen ? Math.max(-1, Math.min(1, (ptr.x - cx) / (window.innerWidth * 0.42))) : 0;
      var ny = ptr.seen ? Math.max(-1, Math.min(1, (ptr.y - cy) / (window.innerHeight * 0.42))) : 0;
      m.tyaw = m.opts.yaw + nx * m.opts.range;
      m.tpitch = m.opts.pitch + ny * m.opts.range * 0.55;
    }
  }

  var lastFrame = 0;

  function onScreen(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > -80 && r.top < window.innerHeight + 80;
  }

  function tick(now) {
    raf = null;
    var dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0.016;
    lastFrame = now;
    aim();
    var moving = false;
    var spinning = false;
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i];
      if (m.opts.spin && !reduceMotion && onScreen(m.canvas)) {
        m.st.yaw += m.opts.spin * dt;
        m.dirty = true;
        spinning = true;
      }
      if (m.vy === undefined) { m.vy = 0; m.vp = 0; }
      var ty = m.tyaw === undefined ? m.opts.yaw : m.tyaw;
      var tp = m.tpitch === undefined ? m.opts.pitch : m.tpitch;

      /* spring with mass: it carries a little momentum and settles instead of snapping */
      var K = 0.16, DAMP = 0.76;
      m.vy = (m.vy + (ty - m.st.yaw) * K) * DAMP;
      m.vp = (m.vp + (tp - m.st.pitch) * K) * DAMP;
      m.st.yaw += m.vy;
      m.st.pitch += m.vp;

      var settled = Math.abs(ty - m.st.yaw) < 0.0008 && Math.abs(m.vy) < 0.0008 &&
                    Math.abs(tp - m.st.pitch) < 0.0008 && Math.abs(m.vp) < 0.0008;
      if (!settled) moving = true;
      if (!settled || m.dirty) {
        m.dirty = false;
        m.draw();
      } else {
        m.st.yaw = ty;
        m.st.pitch = tp;
      }
    }
    if (moving || spinning) raf = requestAnimationFrame(tick);
  }

  function wake() { if (!raf) raf = requestAnimationFrame(tick); }

  window.addEventListener('pointermove', function (e) {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.seen = true; wake();
  }, { passive: true });
  document.addEventListener('pointerleave', function () { ptr.seen = false; wake(); });
  window.addEventListener('resize', function () {
    marks.forEach(function (m) { m.size(); m.draw(); });
    wake();
  }, { passive: true });

  var navMark = document.getElementById('navMark');
  if (navMark) make(navMark, { range: 0.85, scale: 0.3, nodeR: 0.115, coreR: 0.165, spin: 0.75 });
  [].forEach.call(document.querySelectorAll('.crew__mark'), function (c) {
    make(c, { range: 1.2, scale: 0.34, nodeR: 0.115, coreR: 0.16, spin: 0.6 });
  });

  /* crew: tap to open on touch, Escape to close */
  var crew = document.getElementById('crew');
  if (crew) {
    var items = [].slice.call(crew.querySelectorAll('.crew__item'));
    items.forEach(function (item) {
      var trigger = item.querySelector('.crew__trigger');
      trigger.addEventListener('click', function () {
        var wasOpen = item.classList.contains('is-open');
        items.forEach(function (o) {
          o.classList.remove('is-open');
          o.querySelector('.crew__trigger').setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          item.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      items.forEach(function (o) {
        o.classList.remove('is-open');
        o.querySelector('.crew__trigger').setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('click', function (e) {
      if (crew.contains(e.target)) return;
      items.forEach(function (o) {
        o.classList.remove('is-open');
        o.querySelector('.crew__trigger').setAttribute('aria-expanded', 'false');
      });
    });
  }
})();

/* ── Motion field: the brand's constellation, alive across the page ── */
(function () {
  var c = document.getElementById('motionField');
  if (!c || !c.getContext) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ctx = c.getContext('2d');
  var W = 0, H = 0, DPR = 1, nodes = [], raf = null, t0 = 0;
  var ptr = { x: -9999, y: -9999, seen: false };
  var LINK = 152;

  function seed() {
    var n = Math.round(Math.max(22, Math.min(52, W / 30)));
    nodes = [];
    for (var i = 0; i < n; i++) {
      nodes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15,
        r: 0.9 + Math.random() * 1.6,
        blue: Math.random() < 0.12
      });
    }
  }

  function size() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.75);
    W = window.innerWidth; H = window.innerHeight;
    c.width = Math.round(W * DPR); c.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    seed();
  }

  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    var drift = -((window.scrollY || 0) % 3000) * 0.045;
    var i, j, a, b, dx, dy, d;
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      a.x += a.vx * dt; a.y += a.vy * dt;
      if (ptr.seen) {
        dx = a.x - ptr.x; dy = a.y - ptr.y;
        d = Math.sqrt(dx * dx + dy * dy) + 0.001;
        if (d < 150) {
          var f = (1 - d / 150) * 0.5;
          a.x += (dx / d) * f; a.y += (dy / d) * f;
        }
      }
      if (a.x < -60) a.x = W + 60; else if (a.x > W + 60) a.x = -60;
      if (a.y < -60) a.y = H + 60; else if (a.y > H + 60) a.y = -60;
    }
    ctx.lineWidth = 1;
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      for (j = i + 1; j < nodes.length; j++) {
        b = nodes[j];
        dx = a.x - b.x; dy = a.y - b.y;
        d = dx * dx + dy * dy;
        if (d > LINK * LINK) continue;
        var k = 1 - Math.sqrt(d) / LINK;
        ctx.strokeStyle = 'rgba(12,14,20,' + (k * 0.055).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y + drift);
        ctx.lineTo(b.x, b.y + drift);
        ctx.stroke();
      }
    }
    for (i = 0; i < nodes.length; i++) {
      var q = nodes[i], y = q.y + drift;
      if (q.blue) {
        var g = ctx.createRadialGradient(q.x, y, 0, q.x, y, q.r * 7);
        g.addColorStop(0, 'rgba(31,107,255,.20)');
        g.addColorStop(1, 'rgba(31,107,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(q.x, y, q.r * 5, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(31,107,255,.45)';
      } else {
        ctx.fillStyle = 'rgba(12,14,20,.15)';
      }
      ctx.beginPath(); ctx.arc(q.x, y, q.r, 0, 6.2832); ctx.fill();
    }
  }

  function frame(ts) {
    raf = null;
    if (!t0) t0 = ts;
    var dt = Math.min(34, ts - t0) / 16.67; t0 = ts;
    draw(dt);
    if (!reduce) raf = requestAnimationFrame(frame);
  }

  window.addEventListener('pointermove', function (e) {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.seen = true;
  }, { passive: true });
  window.addEventListener('pointerleave', function () { ptr.seen = false; });
  window.addEventListener('resize', function () { size(); if (reduce) draw(1); }, { passive: true });
  size();
  if (reduce) draw(1); else raf = requestAnimationFrame(frame);
})();

/* ── Crew avatars: a lit 3D orb per person ─────────────────── */
(function () {
  var list = [].slice.call(document.querySelectorAll('.crew__avatar'));
  if (!list.length) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ptr = { x: 0, y: 0, seen: false };
  var avatars = [], raf = null;

  function make(canvas, idx) {
    var ctx = canvas.getContext('2d');
    var initials = canvas.dataset.initials || '';
    var st = { W: 0, H: 0, DPR: 1, t: idx * 1.6, nx: 0, ny: 0, sx: 0, sy: 0 };

    function size() {
      var r = canvas.getBoundingClientRect();
      if (!r.width) return;
      st.DPR = Math.min(window.devicePixelRatio || 1, 2);
      st.W = r.width; st.H = r.height;
      canvas.width = Math.round(r.width * st.DPR);
      canvas.height = Math.round(r.height * st.DPR);
      ctx.setTransform(st.DPR, 0, 0, st.DPR, 0, 0);
    }

    function draw() {
      if (!st.W) return;
      var W = st.W, H = st.H, cx = W / 2, cy = H / 2;
      ctx.clearRect(0, 0, W, H);
      var R = Math.min(W, H) * 0.44;
      var bob = reduce ? 0 : Math.sin(st.t * 0.85) * R * 0.05;
      cy += bob;
      var nx = st.sx, ny = st.sy;

      /* it sits on the paper, so it casts a little shadow */
      ctx.save();
      ctx.translate(cx + nx * R * 0.10, cy + R * 1.02);
      ctx.scale(1, 0.26);
      var sh = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.15);
      sh.addColorStop(0, 'rgba(10,12,18,.30)');
      sh.addColorStop(1, 'rgba(10,12,18,0)');
      ctx.fillStyle = sh;
      ctx.beginPath(); ctx.arc(0, 0, R * 1.15, 0, 6.2832); ctx.fill();
      ctx.restore();

      /* the ball itself, lit from the top left */
      var body = ctx.createRadialGradient(cx - R * 0.40 + nx * R * 0.12, cy - R * 0.46 + ny * R * 0.12, R * 0.05, cx, cy, R * 1.05);
      body.addColorStop(0, '#4B5F8C');
      body.addColorStop(0.26, '#222E45');
      body.addColorStop(0.62, '#0E141F');
      body.addColorStop(1, '#04050A');
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832);
      ctx.fillStyle = body; ctx.fill();

      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.clip();

      /* the far side falls away */
      var term = ctx.createLinearGradient(cx, cy - R, cx, cy + R);
      term.addColorStop(0, 'rgba(255,255,255,.07)');
      term.addColorStop(0.42, 'rgba(255,255,255,0)');
      term.addColorStop(1, 'rgba(0,0,0,.62)');
      ctx.fillStyle = term;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      /* blue light wrapping the lower edge */
      var rim = ctx.createRadialGradient(cx + R * 0.5, cy + R * 0.62, R * 0.1, cx + R * 0.34, cy + R * 0.4, R * 1.25);
      rim.addColorStop(0, 'rgba(31,107,255,.55)');
      rim.addColorStop(0.55, 'rgba(31,107,255,.10)');
      rim.addColorStop(1, 'rgba(31,107,255,0)');
      ctx.fillStyle = rim;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      /* and a thin cool catch on the lit edge */
      ctx.strokeStyle = 'rgba(255,255,255,.30)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, R - 0.8, Math.PI * 1.05, Math.PI * 1.62);
      ctx.stroke();
      ctx.restore();

      /* specular highlight, drifting with the pointer */
      var hx = cx - R * 0.34 + nx * R * 0.14 + (reduce ? 0 : Math.sin(st.t * 0.55) * R * 0.06);
      var hy = cy - R * 0.40 + ny * R * 0.14;
      var spec = ctx.createRadialGradient(hx, hy, 0, hx, hy, R * 0.40);
      spec.addColorStop(0, 'rgba(255,255,255,.92)');
      spec.addColorStop(0.28, 'rgba(255,255,255,.24)');
      spec.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = spec;
      ctx.beginPath(); ctx.arc(hx, hy, R * 0.40, 0, 6.2832); ctx.fill();

      /* the initials ride on the surface */
      ctx.save();
      ctx.translate(cx + nx * R * 0.07, cy + ny * R * 0.07 + R * 0.04);
      var fs = R * 0.82;
      ctx.font = '700 ' + fs.toFixed(1) + 'px Montserrat, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillText(initials, 0, fs * 0.045);
      ctx.fillStyle = '#F8F7F3';
      ctx.fillText(initials, 0, 0);
      ctx.restore();

      /* edge, so it reads as an object against the paper */
      ctx.strokeStyle = 'rgba(6,8,12,.45)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, R - 0.5, 0, 6.2832); ctx.stroke();
    }

    var m = { canvas: canvas, st: st, size: size, draw: draw, visible: false };
    avatars.push(m);
    size();
    draw();
    return m;
  }

  function tick() {
    raf = null;
    var running = false;
    for (var i = 0; i < avatars.length; i++) {
      var m = avatars[i];
      if (!m.visible) continue;
      running = true;
      var r = m.canvas.getBoundingClientRect();
      var nx = 0, ny = 0;
      if (ptr.seen && r.width) {
        nx = Math.max(-1, Math.min(1, (ptr.x - (r.left + r.width / 2)) / (window.innerWidth * 0.5)));
        ny = Math.max(-1, Math.min(1, (ptr.y - (r.top + r.height / 2)) / (window.innerHeight * 0.7)));
      }
      m.st.nx = nx; m.st.ny = ny;
      m.st.sx += (nx - m.st.sx) * 0.12;
      m.st.sy += (ny - m.st.sy) * 0.12;
      m.st.t += 0.016;
      m.draw();
    }
    if (running && !reduce) raf = requestAnimationFrame(tick);
  }

  function wake() { if (!reduce && !raf) raf = requestAnimationFrame(tick); }

  list.forEach(function (canvas, i) {
    var m = make(canvas, i);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        m.visible = entries[0].isIntersecting;
        if (m.visible) wake();
      }, { threshold: 0.1 });
      io.observe(canvas);
    } else {
      m.visible = true;
    }
  });

  window.addEventListener('pointermove', function (e) {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.seen = true; wake();
  }, { passive: true });
  window.addEventListener('pointerleave', function () { ptr.seen = false; wake(); });
  window.addEventListener('resize', function () {
    avatars.forEach(function (m) { m.size(); m.draw(); });
    wake();
  }, { passive: true });
  wake();
})();

/* ── Scroll motion: hairlines draw in, blocks drift ─────────── */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rules = [].slice.call(document.querySelectorAll('.rule'));
  var drifters = [];
  [['.proj__media', 26], ['.logo3d', 30], ['.contact__list', 16], ['.form', 12]].forEach(function (pair) {
    [].forEach.call(document.querySelectorAll(pair[0]), function (el) {
      el.classList.add('parallax');
      drifters.push({ el: el, amt: pair[1] });
    });
  });

  /* stagger the small stuff inside a block */
  ['.caps', '.crew', '.facts', '.contact__list'].forEach(function (sel) {
    [].forEach.call(document.querySelectorAll(sel), function (group) {
      [].forEach.call(group.children, function (el, i) {
        if (!el.style.getPropertyValue('--i')) el.style.setProperty('--i', i);
      });
    });
  });

  var ticking = false;
  function update() {
    ticking = false;
    var vh = window.innerHeight;
    rules.forEach(function (r) {
      var b = r.getBoundingClientRect();
      if (b.top < vh * 0.86 && b.bottom > 0) r.classList.add('is-drawn');
    });
    if (reduce) return;
    drifters.forEach(function (o) {
      var b = o.el.getBoundingClientRect();
      if (b.bottom < -200 || b.top > vh + 200) return;
      var d = (b.top + b.height / 2 - vh / 2) / vh;
      o.el.style.transform = 'translate3d(0,' + (-d * o.amt).toFixed(1) + 'px,0)';
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
})();

/* ── Scroll progress: the line that runs the whole page ────── */
(function () {
  var bar = document.getElementById('scrollProgress');
  if (!bar) return;
  var ticking = false;
  function update() {
    ticking = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, (window.scrollY || 0) / max)) : 0;
    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
})();

/* ── The big About mark: continuous spin, depth and light ───── */
(function () {
  var canvas = document.getElementById('aboutMark');
  if (!canvas || !canvas.getContext) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ctx = canvas.getContext('2d');
  var NODES = [{ x: -0.74, y: -0.74 }, { x: 0.74, y: -0.74 }, { x: 0.74, y: 0.74 }, { x: -0.74, y: 0.74 }];
  var FOCAL = 3.4, LIGHT = -0.95;
  var SPIN = 0.95;                       /* rad per second: a full turn about every 6.6s */
  var RINGS = [
    { r: 1.16, tilt: 0.72, speed: 0.62, colour: 'rgba(31,107,255,.30)', bead: '#2E7BFF' },
    { r: 1.42, tilt: 1.22, speed: -0.44, colour: 'rgba(12,14,20,.13)', bead: '#12151D' },
    { r: 1.68, tilt: 1.72, speed: 0.30, colour: 'rgba(31,107,255,.16)', bead: '#7FB0FF' }
  ];
  var PARTICLES = [];
  for (var pi = 0; pi < 16; pi++) {
    PARTICLES.push({
      r: 0.95 + (pi % 8) * 0.16,
      a: (pi / 16) * Math.PI * 2,
      speed: 0.22 + ((pi * 7) % 11) * 0.045,
      tilt: ((pi * 5) % 13) / 13 * Math.PI,
      size: 1.1 + ((pi * 3) % 5) * 0.5,
      blue: pi % 3 === 0
    });
  }
  var st = { W: 0, H: 0, DPR: 1, spin: -0.55, yaw: -0.55, pitch: 0.32, roll: 0.42, vy: 0, vp: 0, t: 0, visible: false, last: 0 };
  var ptr = { x: 0, y: 0, seen: false, moved: -1e9 };
  var raf = null;

  function size() {
    var r = canvas.getBoundingClientRect();
    if (!r.width) return;
    st.DPR = Math.min(window.devicePixelRatio || 1, 2);
    st.W = r.width; st.H = r.height;
    canvas.width = Math.round(r.width * st.DPR);
    canvas.height = Math.round(r.height * st.DPR);
    ctx.setTransform(st.DPR, 0, 0, st.DPR, 0, 0);
  }

  function project(p, R) {
    var cy = Math.cos(st.yaw), sy = Math.sin(st.yaw);
    var x1 = p.x * cy - p.z * sy;
    var z1 = p.x * sy + p.z * cy;
    var cx2 = Math.cos(st.pitch), sx2 = Math.sin(st.pitch);
    var y1 = p.y * cx2 - z1 * sx2;
    var z2 = p.y * sx2 + z1 * cx2;
    /* a slow roll keeps the mark from flattening into a line when it turns edge-on */
    var cr2 = Math.cos(st.roll), sr2 = Math.sin(st.roll);
    var xr = x1 * cr2 - y1 * sr2;
    var yr = x1 * sr2 + y1 * cr2;
    var f = FOCAL / (FOCAL + z2);
    return { x: st.W / 2 + xr * f * R, y: st.H / 2 + yr * f * R, z: z2, f: f };
  }

  function ringPoint(r, tilt, ang) {
    return { x: Math.cos(ang) * r, y: Math.sin(ang) * r * Math.cos(tilt), z: Math.sin(ang) * r * Math.sin(tilt) };
  }

  function draw() {
    if (!st.W) return;
    var W = st.W, H = st.H, cx = W / 2, cy = H / 2;
    ctx.clearRect(0, 0, W, H);
    var R = Math.min(W, H) * 0.30;
    var t = st.t;
    var pulse = reduce ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.5);

    var halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.54);
    halo.addColorStop(0, 'rgba(31,107,255,' + (0.10 + 0.06 * pulse).toFixed(3) + ')');
    halo.addColorStop(0.55, 'rgba(31,107,255,.03)');
    halo.addColorStop(1, 'rgba(31,107,255,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);

    /* rings, each turning on its own axis, each carrying a bright bead */
    for (var k = 0; k < RINGS.length; k++) {
      var ring = RINGS[k];
      var spin = t * ring.speed;
      ctx.beginPath();
      for (var a = 0; a <= 84; a++) {
        var q = project(ringPoint(ring.r, ring.tilt, a / 84 * Math.PI * 2 + spin), R);
        if (a === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
      }
      ctx.strokeStyle = ring.colour;
      ctx.lineWidth = k === 0 ? 1.4 : 1;
      ctx.stroke();

      var beadAng = t * (ring.speed * 2.1 + 0.5) + k * 2.1;
      var bq = project(ringPoint(ring.r, ring.tilt, beadAng), R);
      var br = Math.max(2.2, R * 0.035 * bq.f * (1 - Math.max(0, Math.min(1, (bq.z + 1.4) / 2.8)) * 0.45));
      var bg = ctx.createRadialGradient(bq.x, bq.y, 0, bq.x, bq.y, br * 3.2);
      bg.addColorStop(0, ring.bead === '#12151D' ? 'rgba(18,21,29,.55)' : 'rgba(46,123,255,.55)');
      bg.addColorStop(1, 'rgba(46,123,255,0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(bq.x, bq.y, br * 3.2, 0, 6.2832); ctx.fill();
      ctx.fillStyle = ring.bead;
      ctx.beginPath(); ctx.arc(bq.x, bq.y, br, 0, 6.2832); ctx.fill();
    }

    /* pulse waves leaving the core */
    if (!reduce) {
      for (var w = 0; w < 2; w++) {
        var phase = ((t * 0.42 + w * 0.5) % 1);
        var wr = 0.25 + phase * 1.75;
        var alpha = (1 - phase) * 0.30;
        if (alpha <= 0.01) continue;
        ctx.beginPath();
        for (var b = 0; b <= 64; b++) {
          var wq = project(ringPoint(wr, 0.9, b / 64 * Math.PI * 2), R);
          if (b === 0) ctx.moveTo(wq.x, wq.y); else ctx.lineTo(wq.x, wq.y);
        }
        ctx.strokeStyle = 'rgba(31,107,255,' + alpha.toFixed(3) + ')';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    /* orbiting dust */
    for (var p2 = 0; p2 < PARTICLES.length; p2++) {
      var pt = PARTICLES[p2];
      var ang2 = pt.a + t * pt.speed;
      var pp = project(ringPoint(pt.r, pt.tilt, ang2), R);
      var depth2 = Math.max(0, Math.min(1, (pp.z + 1.6) / 3.2));
      var pr = Math.max(0.7, pt.size * pp.f * (1 - depth2 * 0.55));
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, pr, 0, 6.2832);
      ctx.fillStyle = pt.blue
        ? 'rgba(46,123,255,' + (0.55 - depth2 * 0.32).toFixed(3) + ')'
        : 'rgba(20,24,34,' + (0.30 - depth2 * 0.20).toFixed(3) + ')';
      ctx.fill();
    }

    var core = project({ x: 0, y: 0, z: 0 }, R);
    var pts = NODES.map(function (n) { return project({ x: n.x, y: n.y, z: 0 }, R); });

    for (var i = 0; i < 4; i++) {
      var b2 = pts[i];
      var dx = b2.x - core.x, dy = b2.y - core.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / len, ny = dx / len;
      var w2 = R * 0.095;
      var g = ctx.createLinearGradient(core.x + nx * w2, core.y + ny * w2, core.x - nx * w2, core.y - ny * w2);
      g.addColorStop(0, '#33415F');
      g.addColorStop(0.42, '#131823');
      g.addColorStop(1, '#04050A');
      ctx.strokeStyle = g; ctx.lineWidth = w2 * 1.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(core.x, core.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = Math.max(0.7, w2 * 0.2);
      ctx.beginPath();
      ctx.moveTo(core.x + nx * w2 * 0.6, core.y + ny * w2 * 0.6);
      ctx.lineTo(b2.x + nx * w2 * 0.6, b2.y + ny * w2 * 0.6);
      ctx.stroke();
    }

    var order = [0, 1, 2, 3].sort(function (a3, b3) { return pts[b3].z - pts[a3].z; });
    order.forEach(function (idx) {
      var p = pts[idx];
      var depth = Math.max(0, Math.min(1, (p.z + 0.9) / 1.8));
      var rad = R * 0.14 * (1 - depth * 0.35) * p.f;
      ctx.beginPath(); ctx.arc(p.x + rad * 0.14, p.y + rad * 0.24, rad * 1.02, 0, 6.2832);
      ctx.fillStyle = 'rgba(8,10,14,' + (0.16 * (1 - depth)).toFixed(2) + ')'; ctx.fill();
      var sg = ctx.createRadialGradient(p.x - rad * 0.36, p.y - rad * 0.42, rad * 0.06, p.x, p.y, rad * 1.05);
      sg.addColorStop(0, '#63769F');
      sg.addColorStop(0.34, '#1B2334');
      sg.addColorStop(1, '#04050A');
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 6.2832); ctx.fillStyle = sg; ctx.fill();
      var hx = p.x - Math.cos(st.yaw - LIGHT) * rad * 0.4;
      var hy = p.y - Math.sin(st.pitch) * rad * 0.38;
      var hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, rad * 0.72);
      hg.addColorStop(0, 'rgba(255,255,255,.9)');
      hg.addColorStop(0.38, 'rgba(255,255,255,.14)');
      hg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.beginPath(); ctx.arc(hx, hy, rad * 0.72, 0, 6.2832); ctx.fillStyle = hg; ctx.fill();
    });

    var cr = R * 0.185 * core.f;
    var glowR = cr * (3.2 + 1.5 * pulse);
    var glow = ctx.createRadialGradient(core.x, core.y, 0, core.x, core.y, glowR);
    glow.addColorStop(0, 'rgba(31,107,255,' + (0.55 + 0.25 * pulse).toFixed(2) + ')');
    glow.addColorStop(0.35, 'rgba(31,107,255,.18)');
    glow.addColorStop(1, 'rgba(31,107,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(core.x, core.y, glowR, 0, 6.2832); ctx.fill();

    /* a fine ring of light turning around the core itself */
    ctx.beginPath();
    ctx.arc(core.x, core.y, cr * (1.9 + 0.18 * pulse), 0, 6.2832);
    ctx.strokeStyle = 'rgba(31,107,255,' + (0.18 + 0.12 * pulse).toFixed(2) + ')';
    ctx.lineWidth = 1;
    ctx.stroke();

    var cg = ctx.createRadialGradient(core.x - cr * 0.3, core.y - cr * 0.36, cr * 0.04, core.x, core.y, cr * 1.1);
    cg.addColorStop(0, '#CFE2FF');
    cg.addColorStop(0.34, '#2E7BFF');
    cg.addColorStop(1, '#0A2660');
    ctx.beginPath(); ctx.arc(core.x, core.y, cr, 0, 6.2832); ctx.fillStyle = cg; ctx.fill();

    var cs = ctx.createRadialGradient(core.x - cr * 0.34, core.y - cr * 0.4, 0, core.x - cr * 0.34, core.y - cr * 0.4, cr * 0.85);
    cs.addColorStop(0, 'rgba(255,255,255,.95)');
    cs.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath(); ctx.arc(core.x - cr * 0.34, core.y - cr * 0.4, cr * 0.85, 0, 6.2832); ctx.fillStyle = cs; ctx.fill();

    /* the light sweep travels with the spin */
    var sweepX = cx + Math.sin(st.yaw) * W * 0.3;
    var sweepY = cy - Math.sin(st.pitch) * H * 0.22;
    var sw = ctx.createRadialGradient(sweepX, sweepY, 0, sweepX, sweepY, Math.max(W, H) * 0.46);
    sw.addColorStop(0, 'rgba(255,255,255,.18)');
    sw.addColorStop(0.5, 'rgba(255,255,255,.05)');
    sw.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sw; ctx.fillRect(0, 0, W, H);
  }

  function tick() {
    raf = null;
    var now = performance.now();
    var dt = st.last ? Math.min((now - st.last) / 1000, 0.05) : 0.016;
    st.last = now;
    st.t += dt;

    /* the mark turns all the way round, all the time, tumbling on a second axis */
    if (!reduce) { st.spin += SPIN * dt; st.roll += 0.24 * dt; }

    var rect = canvas.getBoundingClientRect();
    var idle = !ptr.seen || (now - ptr.moved > 1500);
    var ty, tp;
    if (idle) {
      ty = st.spin + Math.sin(st.t * 0.42) * 0.35;
      tp = 0.30 + Math.cos(st.t * 0.31) * 0.22;
    } else {
      var nx = Math.max(-1, Math.min(1, (ptr.x - (rect.left + rect.width / 2)) / (rect.width * 0.85)));
      var ny = Math.max(-1, Math.min(1, (ptr.y - (rect.top + rect.height / 2)) / (rect.height * 0.85)));
      ty = st.spin + nx * 0.9;
      tp = 0.30 + ny * 0.45;
    }
    st.vy = (st.vy + (ty - st.yaw) * 0.14) * 0.82;
    st.vp = (st.vp + (tp - st.pitch) * 0.14) * 0.82;
    st.yaw += st.vy;
    st.pitch += st.vp;
    draw();
    if (!reduce && st.visible) raf = requestAnimationFrame(tick);
  }

  function wake() { if (!reduce && st.visible && !raf) { st.last = 0; raf = requestAnimationFrame(tick); } }

  window.addEventListener('pointermove', function (e) {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.seen = true; ptr.moved = performance.now(); wake();
  }, { passive: true });
  window.addEventListener('pointerleave', function () { ptr.seen = false; wake(); });
  window.addEventListener('resize', function () { size(); draw(); }, { passive: true });

  size();
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      st.visible = entries[0].isIntersecting;
      if (st.visible) wake();
    }, { threshold: 0.15 });
    io.observe(canvas);
  } else {
    st.visible = true;
  }
  draw();
  wake();
})();

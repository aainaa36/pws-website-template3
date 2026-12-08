/* PWSG DC – site behaviour */
document.documentElement.classList.add('js');
(function () {
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- Loading animation (once per browser session) ---------- */
  var pre = $('#preloader');
  function hidePreloader() {
    if (!pre) return;
    pre.classList.add('hide');
    root.classList.remove('preload');
    try { sessionStorage.setItem('pwsg-loaded', '1'); } catch (e) {}
    setTimeout(function () { if (pre.parentNode) pre.parentNode.removeChild(pre); }, 600);
  }
  if (pre) {
    if (!root.classList.contains('preload')) { pre.parentNode.removeChild(pre); }
    else {
      var minWait = reduce ? 0 : 700, t0 = Date.now(), done = false;
      var finish = function () {
        if (done) return; done = true;
        setTimeout(hidePreloader, Math.max(0, minWait - (Date.now() - t0)));
      };
      if (document.readyState === 'complete') finish(); else window.addEventListener('load', finish);
      setTimeout(finish, 3000); /* never block the page */
    }
  }

  /* ---------- Dark mode ---------- */
  var themeBtn = $('#themeBtn');
  function applyTheme(dark) {
    if (dark) root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#14110C' : '#FFC61A');
  }
  var saved = store.get('pwsg-theme');
  var startDark = saved ? saved === 'dark' : (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  applyTheme(startDark);
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var dark = root.getAttribute('data-theme') !== 'dark';
    applyTheme(dark); store.set('pwsg-theme', dark ? 'dark' : 'light');
  });

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('#menuBtn'), menu = $('#menu');
  function setMenu(open) {
    if (!menu || !menuBtn) return;
    menu.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (menuBtn && menu) {
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.addEventListener('click', function (e) { e.stopPropagation(); setMenu(!menu.classList.contains('open')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('click', function (e) { if (!menu.contains(e.target) && e.target !== menuBtn) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) setMenu(false); });
  }

  /* ---------- Highlight current page link ---------- */
  var here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  $$('.nav ul a').forEach(function (a) {
    var h = (a.getAttribute('href') || '').split('#')[0].toLowerCase();
    if (h && (h === here || (here === '' && h === 'index.html'))) a.setAttribute('aria-current', 'page');
  });

  /* ---------- Sticky header, scroll progress, back to top ---------- */
  var nav = $('.nav'), bar = $('#scrollProgress'), toTop = $('#toTop'), ticking = false;
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (nav) nav.classList.toggle('scrolled', y > 8);
    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    }
    if (toTop) toTop.classList.toggle('show', y > 600);
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
  if (toTop) toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    var m = $('#main'); if (m) m.focus({ preventScroll: true });
  });

  /* ---------- Counters + reveal on scroll ---------- */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count')), suffix = el.getAttribute('data-suffix') || '';
    var dec = (String(target).split('.')[1] || '').length;
    if (isNaN(target)) return;
    if (reduce) { el.textContent = target.toFixed(dec) + suffix; return; }
    var dur = 1200, s = null;
    (function step(ts) {
      if (s === null) s = ts;
      var p = Math.min(1, (ts - s) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * e).toFixed(dec) + suffix;
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  var items = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        $$('[data-count]', en.target).forEach(countUp);
        if (en.target.hasAttribute('data-count')) countUp(en.target);
        io.unobserve(en.target);
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); $$('[data-count]', el).forEach(countUp); });
  }

  /* ---------- Flip cards: tap to flip on touch devices ---------- */
  if (window.matchMedia && matchMedia('(hover: none)').matches) {
    $$('.flip').forEach(function (c) { c.addEventListener('click', function () { c.classList.toggle('open'); }); });
  }

  /* ---------- Copy buttons ---------- */
  var copyStatus = $('#copyStatus');
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); } finally { document.body.removeChild(ta); }
    });
  }
  $$('.copy-btn').forEach(function (b) {
    var label = $('.copy-label', b), orig = label.textContent;
    b.addEventListener('click', function () {
      copyText(b.getAttribute('data-copy')).then(function () {
        b.classList.add('done'); label.textContent = 'Copied!';
        if (copyStatus) copyStatus.textContent = 'Copied to clipboard';
        setTimeout(function () { b.classList.remove('done'); label.textContent = orig; if (copyStatus) copyStatus.textContent = ''; }, 1800);
      }).catch(function () { label.textContent = 'Press Ctrl+C'; setTimeout(function () { label.textContent = orig; }, 1800); });
    });
  });

  /* ---------- Contact form (Formspree) ---------- */
  var form = $('#signup');
  if (form) {
    var okBox = $('#success'), errBox = $('#form-error'), submit = $('button[type="submit"]', form), label = $('.btn-label', submit);
    function setErr(id, msg) {
      var input = $('#' + id), out = $('#' + id + '-err');
      if (out) out.textContent = msg || '';
      if (input) { if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
      return !msg;
    }
    ['name', 'email'].forEach(function (id) { $('#' + id).addEventListener('input', function () { setErr(id, ''); }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errBox.hidden = true;
      var n = $('#name').value.trim(), em = $('#email').value.trim();
      var a = setErr('name', n ? '' : 'Please enter your name.');
      var b = setErr('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) ? '' : 'Please enter a valid email address.');
      if (!(a && b)) { var bad = $('[aria-invalid="true"]', form); if (bad) bad.focus(); return; }
      submit.disabled = true; submit.classList.add('loading'); label.textContent = 'Sending…';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
        .then(function (r) {
          if (!r.ok) throw new Error('bad status');
          form.reset();
          form.classList.add('sent'); okBox.classList.add('show'); okBox.focus();
        })
        .catch(function () { errBox.hidden = false; })
        .then(function () { submit.disabled = false; submit.classList.remove('loading'); label.textContent = 'Send message'; });
    });
    var again = $('#sendAgain');
    if (again) again.addEventListener('click', function () {
      form.classList.remove('sent'); okBox.classList.remove('show'); $('#name').focus();
    });
  }
})();

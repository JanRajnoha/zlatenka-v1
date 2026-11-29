/* Chata Zlatěnka – page behaviour: nav, availability calendar, inquiry form, photo lightbox. */
(function () {
  'use strict';

  /* ---------- Nav: solid background on scroll, active section, mobile menu ---------- */
  var nav = document.getElementById('nav');
  var burger = document.getElementById('burger');
  var panel = document.getElementById('nav-panel');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
  var sectionIds = ['o-chate', 'galerie', 'cenik', 'dostupnost', 'okoli', 'recenze', 'kontakt'];

  function setMenu(open) {
    panel.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Zavřít menu' : 'Otevřít menu');
    updateNav();
  }

  function updateNav() {
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    nav.classList.toggle('is-solid', y > 40 || !panel.hidden);

    var active = '';
    sectionIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top < 160) active = id;
    });
    if (active === 'recenze') active = 'okoli';
    if (active === 'kontakt') active = '';
    navLinks.forEach(function (a) {
      if (a.getAttribute('href') === '#' + active) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  burger.addEventListener('click', function () { setMenu(panel.hidden); });
  // Close the mobile menu on any link click inside the header, or on a click/tap outside the menu.
  document.addEventListener('click', function (e) {
    if (panel.hidden) return;
    var inMenu = panel.contains(e.target) || burger.contains(e.target);
    if (!inMenu || e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) { setMenu(false); burger.focus(); }
  });
  window.addEventListener('scroll', updateNav, { passive: true });
  window.addEventListener('resize', function () { if (window.innerWidth > 900 && !panel.hidden) setMenu(false); });
  updateNav();

  /* ---------- Availability calendar ---------- */
  var MONTHS = ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'];
  var DAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
  var calEl = document.getElementById('calendar');
  var prevBtn = document.getElementById('cal-prev');
  var nextBtn = document.getElementById('cal-next');
  var offset = 0;

  function key(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }

  // nights[key] = number of booked halves (0–2) for the night starting on that day
  var nights = {};
  (window.OBSAZENOST || []).forEach(function (stay) {
    var halves = stay.vchod ? 1 : 2;
    var end = parse(stay.do);
    for (var d = parse(stay.od); d < end; d.setDate(d.getDate() + 1)) {
      nights[key(d)] = Math.min(2, (nights[key(d)] || 0) + halves);
    }
  });

  function dayStatus(d) {
    var prev = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
    var tonight = nights[key(d)] || 0;
    var lastNight = nights[key(prev)] || 0;
    if (tonight === 2 && lastNight === 2) return 'booked';
    if (tonight === 0 && lastNight === 0) return 'free';
    return 'partial';
  }

  var LABEL = { free: 'volno', partial: 'částečně obsazeno', booked: 'obsazeno' };

  function renderCalendar() {
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var html = '';
    for (var i = 0; i < 2; i++) {
      var first = new Date(today.getFullYear(), today.getMonth() + offset + i, 1);
      var y = first.getFullYear(), m = first.getMonth();
      var lead = (first.getDay() + 6) % 7;
      var dim = new Date(y, m + 1, 0).getDate();
      html += '<div class="month"><h3>' + MONTHS[m] + ' ' + y + '</h3><div class="cal">';
      DAYS.forEach(function (dn) { html += '<div class="cal__dn" aria-hidden="true">' + dn + '</div>'; });
      for (var b = 0; b < lead; b++) html += '<div></div>';
      for (var n = 1; n <= dim; n++) {
        var d = new Date(y, m, n);
        var st = dayStatus(d);
        var cls = 'day day--' + st;
        var isToday = d.getTime() === today.getTime();
        if (isToday && st !== 'booked') cls += ' day--today';
        if (d < today) cls += ' day--past';
        html += '<div class="' + cls + '">' + n +
          '<span class="sr-only"> ' + MONTHS[m].toLowerCase() + ': ' + LABEL[st] + (isToday ? ', dnes' : '') + '</span></div>';
      }
      html += '</div></div>';
    }
    calEl.innerHTML = html;
    prevBtn.disabled = offset <= 0;
  }

  prevBtn.addEventListener('click', function () { if (offset > 0) { offset--; renderCalendar(); } });
  nextBtn.addEventListener('click', function () { offset++; renderCalendar(); });
  renderCalendar();

  /* ---------- Inquiry form ---------- */
  // GitHub Pages can't send e-mail itself. By default the form opens the visitor's
  // e-mail app with a pre-filled message. To send directly instead, set
  // data-endpoint on the <form> to a form service URL (e.g. https://formspree.io/f/xxxx).
  var form = document.getElementById('inquiry');
  var status = document.getElementById('form-status');
  var dateIn = form.elements.prijezd, dateOut = form.elements.odjezd;
  var todayIso = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  dateIn.min = todayIso;
  dateOut.min = todayIso;
  dateIn.addEventListener('change', function () { if (dateIn.value) dateOut.min = dateIn.value; });

  function showStatus(msg, isError) {
    status.textContent = msg;
    status.hidden = false;
    status.classList.toggle('is-error', !!isError);
  }

  function fmtDate(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    return +p[2] + '. ' + +p[1] + '. ' + p[0];
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = null;
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.willValidate) return;
      var invalid = !el.checkValidity();
      if (invalid) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      if (invalid && !bad) bad = el;
    });
    if (!bad && dateOut.value <= dateIn.value) { bad = dateOut; dateOut.setAttribute('aria-invalid', 'true'); }
    if (bad) {
      showStatus('Vyplňte prosím jméno, platný e-mail a termín pobytu (odjezd po příjezdu).', true);
      bad.focus();
      return;
    }

    var f = form.elements;
    var endpoint = form.getAttribute('data-endpoint');

    if (endpoint) {
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); })
        .then(function () { form.reset(); showStatus('Děkujeme! Poptávku jsme přijali a brzy se vám ozveme.'); })
        .catch(function () { showStatus('Odeslání se nepovedlo. Zkuste to prosím znovu, nebo nám zavolejte.', true); })
        .then(function () { btn.disabled = false; });
      return;
    }

    var body = [
      'Dobrý den,',
      '',
      'mám zájem o pobyt na Chatě Zlatěnka.',
      '',
      'Termín: ' + fmtDate(f.prijezd.value) + ' – ' + fmtDate(f.odjezd.value),
      'Počet osob: ' + f.osoby.value,
      'Jméno: ' + f.jmeno.value,
      'E-mail: ' + f.email.value,
      f.telefon.value ? 'Telefon: ' + f.telefon.value : '',
      '',
      f.zprava.value
    ].join('\n');
    var subject = 'Poptávka pobytu ' + fmtDate(f.prijezd.value) + ' – ' + fmtDate(f.odjezd.value);
    window.location.href = 'mailto:' + form.getAttribute('data-email') +
      '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    showStatus('Otevřeli jsme váš e-mailový program s připravenou zprávou – stačí ji odeslat. Nic se neotevřelo? Napište na chatazlatenka@email.cz nebo volejte +420 733 669 199.');
  });

  /* ---------- Photo lightbox ---------- */
  var PHOTOS = [
    [81, 'Chata a zahrada v létě'], [78, 'Dětské hřiště u chaty'], [59, 'Ohniště s posezením'],
    [46, 'Zahrada s bazénem a dětským hřištěm'], [47, 'Zahrada s bazénem'], [31, 'Chata v létě'],
    [37, 'Obývací pokoj s krbovými kamny'], [35, 'Obývací pokoj s jídelním stolem'], [41, 'Obývací pokoj a jídelna'],
    [44, 'Obývací pokoj'], [39, 'Kuchyň'], [45, 'Kuchyňský kout'],
    [12, 'Podkrovní ložnice'], [13, 'Ložnice s jednolůžky'], [14, 'Ložnice'], [15, 'Ložnice s palandou'],
    [48, 'Ložnice'], [51, 'Ložnice s dětskou postýlkou'], [58, 'Ložnice s cestovní postýlkou'],
    [57, 'Dětská postýlka'], [56, 'Cestovní postýlka'], [49, 'Toaleta'], [50, 'Koupelna'],
    [29, 'Chata v zimě'], [26, 'Chata v zimě'], [25, 'Chata v zasněžené krajině'],
    [27, 'Chata v zimě'], [28, 'Chata za potokem v zimě'], [30, 'Příjezd k chatě v zimě']
  ];
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lb-img');
  var lbCap = document.getElementById('lb-caption');
  var lbCount = document.getElementById('lb-count');
  var current = 0, opener = null;

  Array.prototype.forEach.call(document.querySelectorAll('[data-photo-count]'), function (el) { el.textContent = PHOTOS.length; });

  function show(i) {
    current = (i + PHOTOS.length) % PHOTOS.length;
    var p = PHOTOS[current];
    lbImg.src = 'images/foto/' + p[0] + '.jpg';
    lbImg.alt = p[1];
    lbCap.textContent = p[1];
    lbCount.textContent = (current + 1) + ' / ' + PHOTOS.length;
    // preload neighbour
    new Image().src = 'images/foto/' + PHOTOS[(current + 1) % PHOTOS.length][0] + '.jpg';
  }

  function openLightbox(photoId, trigger) {
    var idx = 0;
    PHOTOS.forEach(function (p, i) { if (p[0] === photoId) idx = i; });
    opener = trigger;
    show(idx);
    document.documentElement.classList.add('lb-open');
    if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
  }

  function closeLightbox() {
    if (lb.close) lb.close(); else lb.removeAttribute('open');
  }

  lb.addEventListener('close', function () {
    document.documentElement.classList.remove('lb-open');
    if (opener) opener.focus();
  });

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open-photo]');
    if (!t) return;
    var id = +t.getAttribute('data-open-photo');
    openLightbox(id === 0 ? PHOTOS[0][0] : id, t);
  });
  document.getElementById('lb-close').addEventListener('click', closeLightbox);
  document.getElementById('lb-prev').addEventListener('click', function () { show(current - 1); });
  document.getElementById('lb-next').addEventListener('click', function () { show(current + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLightbox(); });
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(current - 1);
    else if (e.key === 'ArrowRight') show(current + 1);
  });

  // touch swipe
  var sx = null;
  lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    sx = null;
  });

  /* ---------- Footer year ---------- */
  document.getElementById('year').textContent = new Date().getFullYear();
})();

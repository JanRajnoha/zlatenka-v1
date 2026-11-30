/* Chata Zlatěnka – page behaviour: translations, nav, availability calendar, inquiry form, photo lightbox. */
(function () {
  'use strict';

  var html = document.documentElement;

  /* ---------- Translations (texts live in js/i18n.js) ---------- */
  var I = window.I18N || { languages: ['cs'], labels: { cs: 'CZ' }, locales: { cs: 'cs-CZ' }, TEXT: {}, UI: { cs: {} } };
  var lang = html.getAttribute('data-lang');
  if (I.languages.indexOf(lang) < 0) lang = 'cs';
  var refreshers = [];          // functions that redraw JS-generated text after a language change

  function ui(k) { var d = I.UI[lang] || {}; return d[k] != null ? d[k] : I.UI.cs[k]; }
  function tr(cs) {             // translate a Czech page text
    if (lang === 'cs') return cs;
    var d = I.TEXT[lang] || {};
    return d[cs] != null ? d[cs] : cs;
  }
  function locale() { return I.locales[lang] || 'cs-CZ'; }
  function translateKeepSpace(orig) {
    var t = orig.trim();
    if (!t) return orig;
    var out = tr(t);
    return out === t ? orig : orig.match(/^\s*/)[0] + out + orig.match(/\s*$/)[0];
  }

  // Remember the original Czech of every text node and translatable attribute.
  var DYNAMIC = { 'legend-partial': 1, 'pick-msg': 1, 'cal-updated': 1, 'form-status': 1, 'lb-caption': 1, 'lb-count': 1, 'year': 1, 'calendar': 1 };
  var textNodes = [], attrNodes = [];
  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: function (n) {
      for (var p = n.parentNode; p && p !== document.body; p = p.parentNode) {
        if (p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || DYNAMIC[p.id]) return NodeFilter.FILTER_REJECT;
      }
      return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  });
  for (var tn; (tn = walker.nextNode());) textNodes.push({ node: tn, orig: tn.nodeValue });
  ['alt', 'placeholder', 'aria-label', 'title'].forEach(function (attr) {
    Array.prototype.forEach.call(document.body.querySelectorAll('[' + attr + ']'), function (el) {
      if (el.id === 'burger') return;   // set by the menu code
      attrNodes.push({ el: el, attr: attr, orig: el.getAttribute(attr) });
    });
  });
  var origTitle = document.title;
  var metaDesc = document.querySelector('meta[name="description"]');
  var origDesc = metaDesc ? metaDesc.content : '';

  function applyLang() {
    html.lang = lang;
    html.setAttribute('data-lang', lang);
    textNodes.forEach(function (x) { x.node.nodeValue = translateKeepSpace(x.orig); });
    attrNodes.forEach(function (x) { x.el.setAttribute(x.attr, translateKeepSpace(x.orig)); });
    var dict = I.TEXT[lang] || {};
    document.title = lang === 'cs' ? origTitle : (dict._title || origTitle);
    if (metaDesc) metaDesc.content = lang === 'cs' ? origDesc : (dict._description || origDesc);
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang-current]'), function (el) { el.textContent = I.labels[lang]; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-set-lang]'), function (a) {
      if (a.getAttribute('data-set-lang') === lang) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    refreshers.forEach(function (fn) { fn(); });
    html.classList.remove('i18n-pending');
  }

  function setLang(l) {
    if (I.languages.indexOf(l) < 0) return;
    lang = l;
    try { localStorage.setItem('lang', l); } catch (e) { /* private mode */ }
    var url = new URL(window.location.href);
    url.searchParams.set('lang', l);
    history.replaceState(null, '', url.pathname + url.search + url.hash);
    applyLang();
  }

  // Language menu (desktop) + language links (mobile panel)
  var langBtn = document.getElementById('lang-btn');
  var langMenu = document.getElementById('lang-menu');
  function setLangMenu(open) { langMenu.hidden = !open; langBtn.setAttribute('aria-expanded', String(open)); }
  langBtn.addEventListener('click', function () { setLangMenu(langMenu.hidden); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-set-lang]');
    if (a) { e.preventDefault(); setLang(a.getAttribute('data-set-lang')); setLangMenu(false); return; }
    if (!langMenu.hidden && !e.target.closest('#lang')) setLangMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !langMenu.hidden) { setLangMenu(false); langBtn.focus(); }
  });

  /* ---------- Nav: solid background on scroll, active section, mobile menu ---------- */
  var nav = document.getElementById('nav');
  var burger = document.getElementById('burger');
  var panel = document.getElementById('nav-panel');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
  var sectionIds = ['o-chate', 'galerie', 'cenik', 'dostupnost', 'okoli', 'recenze', 'kontakt'];
  var MOBILE_NAV = 1080;   // keep in sync with the media query in style.css

  function setMenu(open) {
    panel.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', ui(open ? 'menuClose' : 'menuOpen'));
    updateNav();
  }
  refreshers.push(function () { burger.setAttribute('aria-label', ui(panel.hidden ? 'menuOpen' : 'menuClose')); });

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
  // Close the mobile menu on any link click inside it, or on a click/tap outside the menu.
  document.addEventListener('click', function (e) {
    if (panel.hidden) return;
    var inMenu = panel.contains(e.target) || burger.contains(e.target);
    if (!inMenu || e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) { setMenu(false); burger.focus(); }
  });
  window.addEventListener('scroll', updateNav, { passive: true });
  window.addEventListener('resize', function () { if (window.innerWidth > MOBILE_NAV && !panel.hidden) setMenu(false); });
  updateNav();

  /* ---------- Availability calendar ---------- */
  var calEl = document.getElementById('calendar');
  var prevBtn = document.getElementById('cal-prev');
  var nextBtn = document.getElementById('cal-next');
  var offset = 0;
  var unit = 'all';                                   // 'all' | 'A' | 'B'
  var maxOffset = Math.max(0, (window.OBSAZENOST_MESICU || 24) - 2);
  var segBtns = Array.prototype.slice.call(document.querySelectorAll('.seg__btn'));
  var legendPartial = document.getElementById('legend-partial');

  function key(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }

  // nights.A / nights.B: set of booked nights per entrance (keyed by the evening the night starts).
  // A stay without "vchod" books the whole chalet.
  var nights = { A: {}, B: {} };
  (window.OBSAZENOST || []).forEach(function (stay) {
    var units = stay.vchod ? [stay.vchod] : ['A', 'B'];
    var end = parse(stay.do);
    for (var d = parse(stay.od); d < end; d.setDate(d.getDate() + 1)) {
      units.forEach(function (u) { if (nights[u]) nights[u][key(d)] = true; });
    }
  });

  // State of one entrance on a day: free | booked | arrival | departure
  function unitState(u, d) {
    var prev = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
    var tonight = !!nights[u][key(d)], lastNight = !!nights[u][key(prev)];
    if (tonight && lastNight) return 'booked';
    if (!tonight && !lastNight) return 'free';
    return tonight ? 'arrival' : 'departure';
  }

  // Returns [status for the colour, detail text for tooltip / screen readers]
  function dayStatus(d) {
    var ent = ui('entrance');
    if (unit !== 'all') {
      var s = unitState(unit, d);
      return [s === 'arrival' || s === 'departure' ? 'partial' : s, ent + ' ' + unit + ': ' + ui(s)];
    }
    var a = unitState('A', d), b = unitState('B', d);
    var st = a === 'booked' && b === 'booked' ? 'booked' : a === 'free' && b === 'free' ? 'free' : 'partial';
    var detail = st === 'partial' ? ent + ' A: ' + ui(a) + ' · ' + ent + ' B: ' + ui(b) : ui(st === 'free' ? 'dayFree' : 'dayBooked');
    return [st, detail];
  }

  /* Date selection: click the check-in day, then the check-out day; the dates go into the inquiry form. */
  var selStart = null, selEnd = null, pickMsgKey = 'pickHint';
  var pickMsg = document.getElementById('pick-msg');
  var pickActions = document.getElementById('pick-actions');
  var MIN_NIGHTS = 2;   // per the price list: "víkend min. 2 noci"

  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function nightsBetween(a, b) { return Math.round((b - a) / 864e5); }
  function viewUnits() { return unit === 'all' ? ['A', 'B'] : [unit]; }
  function rangeFree(u, a, b) {
    for (var d = a; d < b; d = addDays(d, 1)) if (nights[u][key(d)]) return false;
    return true;
  }
  function freeUnits(a, b) { return viewUnits().filter(function (u) { return rangeFree(u, a, b); }); }
  function isoDate(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function fmtLong(d) { return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'numeric', year: 'numeric' }).format(d); }
  function nightsText(n) {
    var forms = ui('nightForms'), cat = new Intl.PluralRules(locale()).select(n);
    return n + ' ' + (forms[cat] || forms.other);
  }
  function sameDay(a, b) { return !!a && !!b && a.getTime() === b.getTime(); }

  function renderPick() {
    var msg, ok = false;
    if (pickMsgKey === 'summary' && selStart && selEnd) {
      var free = freeUnits(selStart, selEnd);
      if (free.length) {
        ok = true;
        var avail = unit !== 'all' ? ui('availUnit').replace('{u}', unit) : free.length === 2 ? ui('availBoth') : ui('avail' + free[0]);
        msg = fmtLong(selStart) + ' – ' + fmtLong(selEnd) + ' · ' + nightsText(nightsBetween(selStart, selEnd)) + ' · ' + avail;
      } else {
        msg = ui('errRange');
      }
    } else {
      msg = ui(pickMsgKey).replace('{from}', selStart ? fmtLong(selStart) : '');
    }
    pickMsg.textContent = msg;
    pickActions.hidden = !ok;
  }

  function fillForm() {
    var f = document.getElementById('inquiry').elements;
    f.prijezd.value = isoDate(selStart);
    f.odjezd.min = f.prijezd.value;
    f.odjezd.value = isoDate(selEnd);
    syncDateTexts();
    var free = freeUnits(selStart, selEnd);
    if (unit !== 'all') f.vchod.value = 'Vchod ' + unit;
    else if (free.length === 1) f.vchod.value = 'Vchod ' + free[0];
  }

  calEl.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-date]');
    if (!b || b.disabled) return;
    var d = parse(b.getAttribute('data-date'));
    if (!selStart || selEnd || d <= selStart) {
      // choose the check-in day
      if (viewUnits().some(function (u) { return !nights[u][key(d)]; })) { selStart = d; selEnd = null; pickMsgKey = 'pickDeparture'; }
      else pickMsgKey = 'errStart';
    } else {
      // choose the check-out day
      if (nightsBetween(selStart, d) < MIN_NIGHTS) pickMsgKey = 'errMin';
      else if (!freeUnits(selStart, d).length) pickMsgKey = 'errRange';
      else { selEnd = d; pickMsgKey = 'summary'; fillForm(); }
    }
    renderCalendar();
    var again = calEl.querySelector('button[data-date="' + key(d) + '"]');
    if (again) again.focus();
  });

  // Hover preview of the stay while choosing the check-out day
  calEl.addEventListener('mouseover', function (e) {
    if (!selStart || selEnd) return;
    var b = e.target.closest('button[data-date]');
    var end = b && !b.disabled ? parse(b.getAttribute('data-date')) : null;
    Array.prototype.forEach.call(calEl.querySelectorAll('button[data-date]'), function (c) {
      var d = parse(c.getAttribute('data-date'));
      c.classList.toggle('day--preview', !!end && d > selStart && d <= end);
    });
  });
  calEl.addEventListener('mouseleave', function () {
    Array.prototype.forEach.call(calEl.querySelectorAll('.day--preview'), function (c) { c.classList.remove('day--preview'); });
  });

  document.getElementById('pick-clear').addEventListener('click', function () {
    selStart = selEnd = null;
    pickMsgKey = 'pickHint';
    renderCalendar();
  });
  // Booking CTAs: scroll to the inquiry form. On narrow screens the form stacks under the
  // contact details, so scrolling to the section would stop above it; target the form then.
  // Positions come from offsetTop (layout), not getBoundingClientRect/scrollIntoView, because
  // the form's scroll-driven .reveal animation shifts it 48px down until it is in view.
  function pageTop(el) {
    var y = 0;
    for (; el; el = el.offsetParent) y += el.offsetTop;
    return y;
  }
  function goToInquiry(e) {
    e.preventDefault();
    var section = document.getElementById('kontakt');
    var form = document.getElementById('inquiry');
    var info = section.querySelector('.contact__info');
    var stacked = pageTop(form) >= pageTop(info) + info.offsetHeight - 1;
    var target = stacked ? form : section;
    var margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    window.scrollTo({ top: pageTop(target) - margin, behavior: 'smooth' });
    setTimeout(function () { form.elements.jmeno.focus({ preventScroll: true }); }, 700);
  }
  document.getElementById('pick-go').addEventListener('click', goToInquiry);
  Array.prototype.forEach.call(document.querySelectorAll('.btn[href="#kontakt"]'), function (a) {
    a.addEventListener('click', goToInquiry);
  });

  function renderCalendar() {
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var months = ui('months'), days = ui('days');
    var dayFmt = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'numeric' });
    var out = '';
    for (var i = 0; i < 2; i++) {
      var first = new Date(today.getFullYear(), today.getMonth() + offset + i, 1);
      var y = first.getFullYear(), m = first.getMonth();
      var lead = (first.getDay() + 6) % 7;
      var dim = new Date(y, m + 1, 0).getDate();
      out += '<div class="month"><h3>' + months[m] + ' ' + y + '</h3><div class="cal">';
      days.forEach(function (dn) { out += '<div class="cal__dn" aria-hidden="true">' + dn + '</div>'; });
      for (var b = 0; b < lead; b++) out += '<div></div>';
      for (var n = 1; n <= dim; n++) {
        var d = new Date(y, m, n);
        var res = dayStatus(d), st = res[0];
        var cls = 'day day--' + st;
        var isToday = d.getTime() === today.getTime();
        if (isToday && st !== 'booked') cls += ' day--today';
        if (d < today) cls += ' day--past';
        var sel = '';
        if (sameDay(d, selStart)) { cls += ' day--sel-start'; sel = ', ' + ui('srStart'); }
        else if (sameDay(d, selEnd)) { cls += ' day--sel-end'; sel = ', ' + ui('srEnd'); }
        else if (selStart && selEnd && d > selStart && d < selEnd) { cls += ' day--in-range'; sel = ', ' + ui('srIn'); }
        var disabled = d < today || st === 'booked';
        var detail = dayFmt.format(d) + ' – ' + res[1] + (isToday ? ' (' + ui('today') + ')' : '');
        out += '<button type="button" class="' + cls + '" data-date="' + key(d) + '" title="' + detail + '"' + (disabled ? ' disabled' : '') + '>' + n +
          '<span class="sr-only"> ' + months[m].toLowerCase() + ': ' + res[1] + (isToday ? ', ' + ui('today') : '') + sel + '</span></button>';
      }
      out += '</div></div>';
    }
    calEl.innerHTML = out;
    prevBtn.disabled = offset <= 0;
    nextBtn.disabled = offset >= maxOffset;
    legendPartial.textContent = ui(unit === 'all' ? 'legendAll' : 'legendUnit');
    renderPick();
  }

  prevBtn.addEventListener('click', function () { if (offset > 0) { offset--; renderCalendar(); } });
  nextBtn.addEventListener('click', function () { if (offset < maxOffset) { offset++; renderCalendar(); } });
  segBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      unit = btn.getAttribute('data-unit');
      segBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      if (selStart && selEnd && freeUnits(selStart, selEnd).length) fillForm();
      renderCalendar();
    });
  });
  refreshers.push(renderCalendar);

  var updEl = document.getElementById('cal-updated');
  function renderUpdated() {
    if (!window.OBSAZENOST_AKTUALIZACE) return;
    var upd = new Date(window.OBSAZENOST_AKTUALIZACE);
    updEl.textContent = ui('updated')
      .replace('{date}', new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'numeric', year: 'numeric' }).format(upd))
      .replace('{time}', new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit' }).format(upd));
    updEl.hidden = false;
  }
  refreshers.push(renderUpdated);

  /* ---------- Inquiry form ---------- */
  // GitHub Pages can't send e-mail itself, so the form posts to Web3Forms (web3forms.com),
  // which e-mails the owner. Its access key (hidden "access_key" input in index.html) is
  // designed to be public. Without a key the form opens the visitor's e-mail app instead.
  var form = document.getElementById('inquiry');
  var status = document.getElementById('form-status');
  var submitBtn = form.querySelector('button[type="submit"]');
  var dateIn = form.elements.prijezd, dateOut = form.elements.odjezd;
  var todayIso = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  dateIn.min = todayIso;
  dateOut.min = todayIso;
  dateIn.addEventListener('change', function () { if (dateIn.value) dateOut.min = dateIn.value; });
  // Dates typed into the form show up in the calendar too.
  function syncCalendarFromForm() {
    if (!dateIn.value || !dateOut.value || dateOut.value <= dateIn.value) return;
    selStart = parse(dateIn.value);
    selEnd = parse(dateOut.value);
    pickMsgKey = 'summary';
    renderCalendar();
  }
  dateIn.addEventListener('change', syncCalendarFromForm);
  dateOut.addEventListener('change', syncCalendarFromForm);

  // Date fields: the native <input type="date"> always shows the browser's format (e.g. US
  // mm/dd/yyyy), whatever the page language. So a text box shows and accepts the date in the
  // site's language, and the native input underneath keeps the ISO value and opens the picker.
  [dateIn, dateOut].forEach(function (nat) {
    var txt = form.querySelector('[data-date-for="' + nat.name + '"]');
    nat.dateText = txt;
    txt.addEventListener('change', function () {
      var iso = parseLocalDate(txt.value);
      nat.value = iso || '';
      if (txt.value.trim() && !iso) txt.setAttribute('aria-invalid', 'true');
      nat.dispatchEvent(new Event('change'));
    });
    nat.addEventListener('change', function () { showDateText(nat); });
    nat.parentNode.querySelector('[data-date-pick]').addEventListener('click', function () {
      try { nat.showPicker(); } catch (err) { txt.focus(); }
    });
  });
  function showDateText(nat) {
    if (!nat.value && nat.dateText.value.trim()) return;   // keep unparseable input visible
    nat.dateText.value = fmtDate(nat.value, locale());
    nat.dateText.removeAttribute('aria-invalid');
  }
  function syncDateTexts() { showDateText(dateIn); showDateText(dateOut); }
  // "1. 12. 2026", "1.12.26", "12/1/2026" (en) … → "2026-12-01"; day/month order follows the site language.
  function parseLocalDate(s) {
    var n = (s || '').match(/\d+/g);
    if (!n || n.length !== 3) return null;
    var order = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'numeric', year: 'numeric' })
      .formatToParts(new Date(2000, 0, 2)).map(function (p) { return p.type; })
      .filter(function (t) { return t === 'day' || t === 'month' || t === 'year'; });
    var v = {};
    order.forEach(function (t, i) { v[t] = +n[i]; });
    if (v.year < 100) v.year += 2000;
    var d = new Date(v.year, v.month - 1, v.day);
    if (d.getFullYear() !== v.year || d.getMonth() !== v.month - 1 || d.getDate() !== v.day) return null;
    return isoDate(d);
  }
  function setDatePlaceholders() {
    dateIn.dateText.placeholder = dateOut.dateText.placeholder = ui('datePlaceholder');
  }
  setDatePlaceholders();
  refreshers.push(setDatePlaceholders, function () {
    // Re-show valid dates in the new language's format.
    [dateIn, dateOut].forEach(function (nat) { if (nat.value) showDateText(nat); });
  });
  form.addEventListener('reset', function () { setTimeout(syncDateTexts); });

  function showStatus(msgKey, isError) {
    status.textContent = ui(msgKey);
    status.setAttribute('data-msg', msgKey);
    status.hidden = false;
    status.classList.toggle('is-error', !!isError);
  }
  refreshers.push(function () { if (!status.hidden) status.textContent = ui(status.getAttribute('data-msg')); });

  function fmtDate(iso, loc) {
    if (!iso) return '';
    var p = iso.split('-');
    return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'numeric', year: 'numeric' }).format(new Date(+p[0], +p[1] - 1, +p[2]));
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = null;
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.willValidate || el.hasAttribute('data-date-for')) return;   // date text boxes: checked via their native input
      var invalid = !el.checkValidity();
      var shown = el.dateText || el;   // date errors show on the visible text box
      if (invalid) shown.setAttribute('aria-invalid', 'true'); else shown.removeAttribute('aria-invalid');
      if (invalid && !bad) bad = shown;
    });
    if (!bad && dateOut.value <= dateIn.value) { bad = dateOut.dateText; bad.setAttribute('aria-invalid', 'true'); }
    if (bad) { showStatus('formInvalid', true); bad.focus(); return; }

    var f = form.elements;
    if (f.botcheck.checked) { form.reset(); showStatus('formThanks'); return; }   // spam bot

    if (f.access_key.value.trim()) {
      // E-mail to the owner: always Czech, with the visitor's language noted.
      var termCs = fmtDate(f.prijezd.value, 'cs-CZ') + ' – ' + fmtDate(f.odjezd.value, 'cs-CZ');
      var data = new FormData(form);
      data.set('subject', 'Poptávka pobytu ' + termCs + ' – ' + f.jmeno.value + (lang !== 'cs' ? ' [' + I.labels[lang] + ']' : ''));
      data.set('replyto', f.email.value);
      data.set('prijezd', fmtDate(f.prijezd.value, 'cs-CZ'));
      data.set('odjezd', fmtDate(f.odjezd.value, 'cs-CZ'));
      data.set('jazyk', I.labels[lang]);
      submitBtn.disabled = true;
      submitBtn.firstChild.nodeValue = ui('formSending');
      fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || r.status); }); })
        .then(function () { form.reset(); showStatus('formThanks'); })
        .catch(function () { showStatus('formError', true); })
        .then(function () { submitBtn.disabled = false; submitBtn.firstChild.nodeValue = ui('formSend'); });
      return;
    }

    // No Web3Forms key: open the visitor's e-mail app, in the visitor's language.
    var term = fmtDate(f.prijezd.value, locale()) + ' – ' + fmtDate(f.odjezd.value, locale());
    var body = [
      ui('mailHello'),
      '',
      ui('mailIntro'),
      '',
      ui('mailTerm') + ': ' + term,
      ui('mailUnit') + ': ' + f.vchod.options[f.vchod.selectedIndex].text,
      ui('mailGuests') + ': ' + f.osoby.options[f.osoby.selectedIndex].text,
      ui('mailName') + ': ' + f.jmeno.value,
      ui('mailEmail') + ': ' + f.email.value,
      f.telefon.value ? ui('mailPhone') + ': ' + f.telefon.value : '',
      '',
      f.zprava.value
    ].join('\n');
    window.location.href = 'mailto:' + form.getAttribute('data-email') +
      '?subject=' + encodeURIComponent(ui('mailSubject') + ' ' + term) + '&body=' + encodeURIComponent(body);
    showStatus('formMailto');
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
  ];   // captions are Czech; translations are in js/i18n.js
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
    lbImg.alt = tr(p[1]);
    lbCap.textContent = tr(p[1]);
    lbCount.textContent = (current + 1) + ' / ' + PHOTOS.length;
    // preload neighbour
    new Image().src = 'images/foto/' + PHOTOS[(current + 1) % PHOTOS.length][0] + '.jpg';
  }
  refreshers.push(function () { if (lb.open) show(current); });

  function openLightbox(photoId, trigger) {
    var idx = 0;
    PHOTOS.forEach(function (p, i) { if (p[0] === photoId) idx = i; });
    opener = trigger;
    show(idx);
    html.classList.add('lb-open');
    if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
  }

  function closeLightbox() {
    if (lb.close) lb.close(); else lb.removeAttribute('open');
  }

  lb.addEventListener('close', function () {
    html.classList.remove('lb-open');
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

  /* ---------- Start: translate the page and draw JS-generated parts ---------- */
  applyLang();
})();

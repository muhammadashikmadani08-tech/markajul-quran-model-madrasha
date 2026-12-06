// Mobile menu
var menuBtn = document.getElementById('menuBtn');
var mainNav = document.getElementById('mainNav');
if (menuBtn && mainNav) {
  menuBtn.addEventListener('click', function () {
    var open = mainNav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  mainNav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { mainNav.classList.remove('open'); });
  });
}

// Notice expand/collapse (delegation — Firestore থেকে আসা নোটিশেও কাজ করে)
document.addEventListener('click', function (ev) {
  var head = ev.target.closest ? ev.target.closest('.notice-head') : null;
  if (!head) return;
  var notice = head.closest('.notice');
  if (!notice) return;
  var open = notice.classList.toggle('open');
  head.setAttribute('aria-expanded', open ? 'true' : 'false');
});

// Footer year (Bengali digits)
var yearEl = document.getElementById('year');
if (yearEl) {
  var digits = '০১২৩৪৫৬৭৮৯';
  yearEl.textContent = String(new Date().getFullYear()).replace(/\d/g, function (d) { return digits[d]; });
}

/* ============================================================
   Firestore থেকে কনটেন্ট লোড (অ্যাডমিন প্যানেল থেকে বদলানো যায়)
   - Firebase কনফিগার না থাকলে বা Firestore-এ পৌঁছানো না গেলে
     পাতায় লেখা আগের লেখাই (fallback) দেখাবে, কিছু বদলাবে না।
   - কোনো কালেকশন খালি থাকলে সেই অংশের আগের লেখাই থাকবে।
   - orderBy() ব্যবহার করা হয় না — সাজানো হয় ক্লায়েন্টে।
   ============================================================ */
(function () {
  'use strict';

  function nonEmpty(v) {
    return typeof v === 'string' && v.trim() !== '';
  }

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function tsMillis(t) {
    if (!t) return 0;
    if (typeof t.toMillis === 'function') return t.toMillis();
    if (typeof t.seconds === 'number') return t.seconds * 1000;
    return 0;
  }

  var cfg = null;
  try {
    if (typeof FIREBASE_CONFIG !== 'undefined') cfg = FIREBASE_CONFIG;
  } catch (e) { cfg = null; }
  if (!cfg || typeof cfg.apiKey !== 'string' || !cfg.apiKey) return;
  if (typeof firebase === 'undefined') return;

  var db;
  try {
    if (!firebase.apps || !firebase.apps.length) firebase.initializeApp(cfg);
    db = firebase.firestore();
  } catch (e) { return; }

  /* ---- site/content: পাতার সব লেখা ---- */
  db.collection('site').doc('content').get().then(function (snap) {
    if (!snap.exists) return;
    var d = snap.data() || {};

    document.querySelectorAll('[data-site-text]').forEach(function (el) {
      var v = d[el.getAttribute('data-site-text')];
      if (nonEmpty(v)) el.textContent = v;
    });

    document.querySelectorAll('[data-site-field]').forEach(function (el) {
      var v = d[el.getAttribute('data-site-field')];
      if (nonEmpty(v)) el.textContent = v;
    });

    document.querySelectorAll('[data-site-href]').forEach(function (el) {
      var v = d[el.getAttribute('data-site-href')];
      if (nonEmpty(v)) el.setAttribute('href', v);
    });

    // ফোন নম্বর বসানো থাকলে সেটা দেখাবে, না থাকলে আগের
    // "ফোন নম্বর শীঘ্রই যুক্ত করা হবে" লেখাটাই থাকবে।
    var phoneBlock = document.getElementById('phoneBlock');
    if (phoneBlock && nonEmpty(d.phone)) {
      phoneBlock.textContent = d.phone;
    } else {
      document.querySelectorAll('[data-site-html]').forEach(function (el) {
        var v = d[el.getAttribute('data-site-html')];
        if (nonEmpty(v)) el.innerHTML = escHtml(v).replace(/\n/g, '<br>');
      });
    }

    if (nonEmpty(d.pageTitle)) document.title = d.pageTitle;
    var metaDesc = document.getElementById('metaDesc');
    if (metaDesc && nonEmpty(d.metaDescription)) metaDesc.setAttribute('content', d.metaDescription);
  }).catch(function () { /* fallback লেখাই থাকবে */ });

  function bnDigits(n) {
    var digits = '০১২৩৪৫৬৭৮৯';
    return String(n).replace(/\d/g, function (d) { return digits[d]; });
  }

  /* ---- departments: বিভাগের কার্ড ---- */
  db.collection('departments').get().then(function (snap) {
    if (snap.empty) return;
    var docs = [];
    snap.forEach(function (doc) {
      var d = doc.data() || {};
      if (nonEmpty(d.name)) docs.push({ id: doc.id, d: d });
    });
    if (!docs.length) return;
    docs.sort(function (a, b) { return tsMillis(a.d.createdAt) - tsMillis(b.d.createdAt); });
    var wrap = document.getElementById('deptCards');
    if (!wrap) return;
    wrap.innerHTML = '';
    docs.forEach(function (item, i) {
      var d = item.d;
      var card = document.createElement('article');
      card.className = 'card';
      var num = document.createElement('span');
      num.className = 'card-num';
      num.setAttribute('aria-hidden', 'true');
      num.textContent = bnDigits(('0' + (i + 1)).slice(-2));
      var icon = document.createElement('div');
      icon.className = 'card-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = nonEmpty(d.icon) ? d.icon : '📖';
      var h3 = document.createElement('h3');
      h3.textContent = d.name;
      var p = document.createElement('p');
      p.textContent = d.description || '';
      var more = document.createElement('a');
      more.className = 'card-more';
      more.href = 'department.html?id=' + encodeURIComponent(item.id);
      more.textContent = 'বিস্তারিত দেখুন →';
      card.appendChild(num);
      card.appendChild(icon);
      card.appendChild(h3);
      card.appendChild(p);
      card.appendChild(more);
      wrap.appendChild(card);
    });
  }).catch(function () {});

  /* ---- teachers: শিক্ষকমণ্ডলী ---- */
  db.collection('teachers').get().then(function (snap) {
    if (snap.empty) return;
    var docs = [];
    snap.forEach(function (doc) {
      var d = doc.data() || {};
      if (nonEmpty(d.name)) docs.push(d);
    });
    if (!docs.length) return;
    docs.sort(function (a, b) { return tsMillis(a.createdAt) - tsMillis(b.createdAt); });
    var grid = document.getElementById('teacherGrid');
    if (!grid) return;
    var empty = document.getElementById('teacherEmpty');
    if (empty) empty.remove();
    docs.forEach(function (d) {
      var card = document.createElement('article');
      card.className = 'teacher-card';
      var initial = document.createElement('div');
      initial.className = 'teacher-initial';
      initial.setAttribute('aria-hidden', 'true');
      initial.textContent = d.name.trim().charAt(0);
      if (nonEmpty(d.photoUrl)) {
        var img = document.createElement('img');
        img.className = 'teacher-photo';
        img.src = d.photoUrl;
        img.alt = d.name;
        img.loading = 'lazy';
        initial.style.display = 'none';
        img.onerror = function () { img.remove(); initial.style.display = 'flex'; };
        card.appendChild(img);
      }
      card.appendChild(initial);
      var h3 = document.createElement('h3');
      h3.textContent = d.name;
      card.appendChild(h3);
      if (nonEmpty(d.role)) {
        var role = document.createElement('div');
        role.className = 'teacher-role';
        role.textContent = d.role;
        card.appendChild(role);
      }
      if (nonEmpty(d.bio)) {
        var p = document.createElement('p');
        p.textContent = d.bio;
        card.appendChild(p);
      }
      grid.appendChild(card);
    });
  }).catch(function () {});

  /* ---- notices: নোটিশ ---- */
  db.collection('notices').get().then(function (snap) {
    if (snap.empty) return;
    var docs = [];
    snap.forEach(function (doc) {
      var d = doc.data() || {};
      if (nonEmpty(d.title)) docs.push(d);
    });
    if (!docs.length) return;
    docs.sort(function (a, b) { return tsMillis(b.createdAt) - tsMillis(a.createdAt); });
    var list = document.getElementById('noticeList');
    if (!list) return;
    list.querySelectorAll('.notice').forEach(function (n) { n.remove(); });
    var more = list.querySelector('.notice-more');
    docs.forEach(function (d) {
      var article = document.createElement('article');
      article.className = 'notice';
      var head = document.createElement('button');
      head.className = 'notice-head';
      head.setAttribute('aria-expanded', 'false');
      var textSpan = document.createElement('span');
      textSpan.className = 'notice-text';
      var strong = document.createElement('strong');
      strong.textContent = d.title;
      textSpan.appendChild(strong);
      var smallText = nonEmpty(d.subtitle) ? d.subtitle : (nonEmpty(d.date) ? d.date : '');
      if (smallText) {
        var small = document.createElement('small');
        small.textContent = smallText;
        textSpan.appendChild(small);
      }
      var arrow = document.createElement('span');
      arrow.className = 'notice-arrow';
      arrow.textContent = '▾';
      head.appendChild(textSpan);
      head.appendChild(arrow);
      var body = document.createElement('div');
      body.className = 'notice-body';
      String(d.body || '').split(/\n\s*\n/).forEach(function (para) {
        if (!para.trim()) return;
        var p = document.createElement('p');
        p.textContent = para.trim();
        body.appendChild(p);
      });
      article.appendChild(head);
      article.appendChild(body);
      if (more) list.insertBefore(article, more);
      else list.appendChild(article);
    });
  }).catch(function () {});

  /* ---- gallery: ছবি (শুধু URL) ---- */
  db.collection('gallery').get().then(function (snap) {
    if (snap.empty) return;
    var docs = [];
    snap.forEach(function (doc) {
      var d = doc.data() || {};
      if (nonEmpty(d.imageUrl)) docs.push(d);
    });
    if (!docs.length) return;
    docs.sort(function (a, b) { return tsMillis(b.createdAt) - tsMillis(a.createdAt); });
    var grid = document.getElementById('galleryGrid');
    if (!grid) return;
    grid.innerHTML = '';
    docs.forEach(function (d) {
      var fig = document.createElement('figure');
      fig.className = 'gallery-item';
      var img = document.createElement('img');
      img.src = d.imageUrl;
      img.alt = nonEmpty(d.caption) ? d.caption : 'মাদরাসার ছবি';
      img.loading = 'lazy';
      img.onerror = function () { fig.style.display = 'none'; };
      fig.appendChild(img);
      if (nonEmpty(d.caption)) {
        var cap = document.createElement('figcaption');
        cap.textContent = d.caption;
        fig.appendChild(cap);
      }
      grid.appendChild(fig);
    });
  }).catch(function () {});
})();

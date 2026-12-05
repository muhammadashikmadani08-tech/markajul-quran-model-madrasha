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

// Notice expand/collapse
document.querySelectorAll('.notice-head').forEach(function (head) {
  head.addEventListener('click', function () {
    var notice = head.closest('.notice');
    var open = notice.classList.toggle('open');
    head.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
});

// Footer year (Bengali digits)
var yearEl = document.getElementById('year');
if (yearEl) {
  var digits = '০১২৩৪৫৬৭৮৯';
  yearEl.textContent = String(new Date().getFullYear()).replace(/\d/g, function (d) { return digits[d]; });
}

/* QARKO STUDIO — inner pages
 * One behaviour only: give the fixed header a glass surface once the page
 * scrolls, so text never sits on top of the logo. No content depends on it. */

(function () {
  "use strict";

  var head = document.querySelector(".site-head");
  if (!head) return;

  var update = function () {
    head.classList.toggle("is-stuck", window.scrollY > 24);
  };

  update();
  window.addEventListener("scroll", update, { passive: true });
})();

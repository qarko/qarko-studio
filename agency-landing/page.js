/* QARKO STUDIO — agency landing behaviour
 * Small, dependency-free additions: a mobile menu, a header that settles on
 * scroll, and the floating work preview. The page reads fully without them. */
(() => {
  "use strict";

  /* ---------------- mobile menu ---------------- */
  const toggle = document.querySelector("[data-nav-toggle]");
  const menu = document.getElementById("mobile-menu");
  const setMenu = (open) => {
    if (!toggle || !menu) return;
    toggle.setAttribute("aria-expanded", String(open));
    menu.hidden = !open;
    document.body.style.overflow = open ? "hidden" : "";
    toggle.querySelector(".sr-only").textContent = open ? "메뉴 닫기" : "메뉴 열기";
  };
  toggle?.addEventListener("click", () => {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  });
  menu?.querySelectorAll("a, button").forEach((item) => {
    item.addEventListener("click", () => setMenu(false));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
  });
  window.matchMedia("(min-width: 1081px)").addEventListener("change", (event) => {
    if (event.matches) setMenu(false);
  });

  /* ---------------- header state ---------------- */
  const header = document.querySelector(".site-header");
  const onScroll = () => header?.classList.toggle("is-stuck", window.scrollY > 24);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------------- work preview ---------------- */
  const list = document.querySelector("[data-work-list]");
  const preview = document.querySelector("[data-work-preview]");
  const cards = [...document.querySelectorAll("[data-preview-card]")];
  const hoverable = window.matchMedia("(hover: hover) and (pointer: fine)");

  if (list && preview && cards.length && hoverable.matches) {
    let active = null;

    const place = (x, y) => {
      const pad = 24;
      const width = preview.offsetWidth || 304;
      const height = preview.offsetHeight || 210;
      const left = Math.min(Math.max(x, width / 2 + pad), window.innerWidth - width / 2 - pad);
      const top = Math.min(Math.max(y, height / 2 + pad), window.innerHeight - height / 2 - pad);
      preview.style.left = `${left}px`;
      preview.style.top = `${top}px`;
    };

    const show = (row) => {
      const key = row.dataset.preview;
      if (active === key) return;
      active = key;
      cards.forEach((card) => card.classList.toggle("is-on", card.dataset.previewCard === key));
      preview.classList.add("is-on");
    };

    const hide = () => {
      active = null;
      preview.classList.remove("is-on");
    };

    list.addEventListener("pointermove", (event) => {
      const row = event.target.closest(".work-row");
      if (!row) {
        hide();
        return;
      }
      show(row);
      place(event.clientX, event.clientY);
    });
    list.addEventListener("pointerleave", hide);
    list.addEventListener("focusin", (event) => {
      const row = event.target.closest(".work-row");
      if (!row) return;
      const box = row.getBoundingClientRect();
      show(row);
      place(box.left + box.width * 0.5, box.top + box.height * 0.5);
    });
    list.addEventListener("focusout", hide);
    window.addEventListener("scroll", hide, { passive: true });
  }
})();

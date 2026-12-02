/* QARKO STUDIO — shared page motion
 * One place for Lenis smooth scroll, GSAP ScrollTrigger reveals and number
 * count-ups. Everything here is progressive: without the libraries, or with
 * "reduce motion" on, the page is already complete and readable. */
(() => {
  "use strict";

  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const Lenis = window.Lenis;

  const ready = Boolean(gsap && ScrollTrigger && Lenis) && !reduce.matches;
  if (!ready) {
    root.classList.add("q-motion-off");
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  root.classList.add("q-motion");

  /* ---------- smooth scroll ---------- */
  const lenis = new Lenis({
    duration: 1.05,
    lerp: 0.09,
    smoothWheel: true,
    syncTouch: false
  });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  const scrollTo = (target, options = {}) => {
    const el = typeof target === "string" ? document.querySelector(target) : target;
    if (!el) return;
    lenis.scrollTo(el, { offset: 0, duration: 1.25, ...options });
  };

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.classList.contains("skip") || link.hasAttribute("data-quote-open")) return;
    if (link.getAttribute("href") === "#") return;
    const target = document.getElementById(link.getAttribute("href").slice(1));
    if (!target) return;
    event.preventDefault();
    scrollTo(target);
    history.replaceState(null, "", link.getAttribute("href"));
  });

  /* ---------- reveals ---------- */
  document.querySelectorAll("[data-reveal]").forEach((el) => {
    const delay = parseFloat(el.dataset.revealDelay || "0");
    gsap.from(el, {
      y: 26,
      opacity: 0,
      duration: 0.9,
      delay,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%", once: true }
    });
  });

  document.querySelectorAll("[data-reveal-group]").forEach((group) => {
    const items = group.querySelectorAll(":scope > *");
    if (!items.length) return;
    gsap.from(items, {
      y: 30,
      opacity: 0,
      duration: 0.85,
      stagger: 0.08,
      ease: "power3.out",
      scrollTrigger: { trigger: group, start: "top 84%", once: true }
    });
  });

  /* ---------- count-ups ---------- */
  document.querySelectorAll("[data-count]").forEach((el) => {
    const target = parseFloat(el.dataset.count.replace(/,/g, ""));
    if (!Number.isFinite(target)) return;
    const decimals = parseInt(el.dataset.countDecimals || "0", 10);
    const suffix = el.dataset.countSuffix || "";
    const prefix = el.dataset.countPrefix || "";
    const state = { value: 0 };
    const paint = () => {
      const value = decimals ? state.value.toFixed(decimals) : Math.round(state.value);
      el.textContent = prefix + Number(value).toLocaleString("ko-KR", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }) + suffix;
    };
    paint();
    gsap.to(state, {
      value: target,
      duration: 1.4,
      ease: "power2.out",
      onUpdate: paint,
      scrollTrigger: { trigger: el, start: "top 90%", once: true }
    });
  });

  /* ---------- subtle parallax ---------- */
  document.querySelectorAll("[data-parallax]").forEach((el) => {
    const amount = parseFloat(el.dataset.parallax || "0.12");
    gsap.to(el, {
      yPercent: amount * 100,
      ease: "none",
      scrollTrigger: {
        trigger: el.closest("[data-parallax-scope]") || el.parentElement,
        start: "top bottom",
        end: "bottom top",
        scrub: true
      }
    });
  });

  /* ---------- housekeeping ---------- */
  const refresh = () => ScrollTrigger.refresh();
  window.addEventListener("load", refresh, { once: true });
  document.fonts?.ready.then(refresh);
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(refresh, 180);
  }, { passive: true });

  reduce.addEventListener?.("change", (event) => {
    if (!event.matches) return;
    lenis.destroy();
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    root.classList.remove("q-motion");
    root.classList.add("q-motion-off");
    document.querySelectorAll("[data-reveal], [data-reveal-group] > *").forEach((el) => {
      el.style.removeProperty("opacity");
      el.style.removeProperty("transform");
    });
  });

  window.QMotion = { lenis, gsap, ScrollTrigger, scrollTo, refresh };
})();

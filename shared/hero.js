/* QARKO STUDIO — hero scene
 * Progressive enhancement: the poster frame and the typographic reveal are
 * plain HTML/CSS. This module only adds the real-time layer, and steps aside
 * on reduced-motion, missing WebGL2, or a failed download. */

const root = document.documentElement;
const hero = document.querySelector(".hero");
const stage = document.querySelector(".hero-stage");
const canvas = document.getElementById("hero-gl");

const FALLBACK = "no-gl";
const LIVE = "hero-live";

function fallback() {
  root.classList.add(FALLBACK);
  root.classList.remove(LIVE);
  stage?.classList.remove("poster-off");
}

function webgl2() {
  try {
    const probe = document.createElement("canvas");
    return Boolean(probe.getContext("webgl2"));
  } catch {
    return false;
  }
}

function reduceMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

if (!hero || !canvas || reduceMotion() || !webgl2()) {
  fallback();
} else {
  const kick = () => {
    // Let the text and poster paint first; the scene arrives after load.
    requestAnimationFrame(() => {
      requestAnimationFrame(boot);
    });
  };
  if (document.readyState === "complete") kick();
  else window.addEventListener("load", kick, { once: true });
}

async function boot() {
  let THREE, gsap, ScrollTrigger, Lenis;
  try {
    ({ THREE, gsap, ScrollTrigger, Lenis } = await import("./vendor/hero-vendor.min.js"));
  } catch {
    fallback();
    return;
  }

  try {
    const narrow = () => window.innerWidth / window.innerHeight < 0.85;
    const lowPower = narrow() || (navigator.hardwareConcurrency || 8) <= 4;

    /* ---------- renderer ---------- */
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !lowPower,
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrow() ? 1.75 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      34,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0.1, 0, 4.6);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;

    /* ---------- object ---------- */
    const pivot = new THREE.Group();
    const group = new THREE.Group();
    pivot.add(group);
    scene.add(pivot);

    const chrome = new THREE.MeshPhysicalMaterial({
      color: 0xd7dbe0,
      metalness: 1,
      roughness: 0.2,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.35
    });
    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.95, 0.235, lowPower ? 240 : 360, lowPower ? 44 : 64, 2, 3),
      chrome
    );
    knot.rotation.set(0.35, 0.2, 0.15);
    group.add(knot);

    const accent = new THREE.MeshPhysicalMaterial({
      color: 0xc9603a,
      metalness: 1,
      roughness: 0.34,
      envMapIntensity: 1.1
    });
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.62, 0.012, 8, lowPower ? 150 : 220),
      accent
    );
    ring.rotation.set(1.15, 0.35, 0.5);
    group.add(ring);

    const rim = new THREE.PointLight(0xc9603a, 26, 12, 2);
    rim.position.set(-2.2, 1.5, 2.4);
    scene.add(rim);

    const key = new THREE.DirectionalLight(0xffffff, 0.6);
    key.position.set(3, 3, 4);
    scene.add(key);

    /* ---------- dust ---------- */
    const COUNT = lowPower ? 320 : 700;
    const positions = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i += 1) {
      const r = 2.6 + Math.random() * 4.2;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(ph) * Math.cos(th);
      positions[i * 3 + 1] = r * Math.cos(ph) * 0.7;
      positions[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th) * 0.6 - 1.6;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const dust = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        size: 0.011,
        color: 0xf0e7db,
        transparent: true,
        opacity: 0.5,
        depthWrite: false
      })
    );
    scene.add(dust);

    /* ---------- framing ---------- */
    const base = { x: 0.1, y: 0, z: 4.6, lookX: 0.95, lookY: 0, groupY: 0.24, scale: 0.62 };

    function layout() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const aspect = w / h;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, aspect < 0.85 ? 1.75 : 2));
      let gx;

      if (aspect < 0.85) {
        base.x = 0;
        base.y = 0;
        base.z = 5.6;
        base.lookX = 0;
        base.lookY = 0.55;
        base.groupY = 1.26;
        base.scale = 0.37 * Math.min(1.25, Math.max(1, w / 390));
        gx = 0.05;
      } else if (aspect < 1.35) {
        base.x = 0.1;
        base.y = 0;
        base.z = 5.2;
        base.lookX = 0.35;
        base.lookY = 0.35;
        base.groupY = 0.85;
        base.scale = 0.4;
        gx = 1.8;
      } else {
        base.x = 0.1;
        base.y = 0;
        base.z = 4.6;
        base.lookX = 0.95;
        base.lookY = 0;
        base.groupY = 0.24;
        base.scale = 0.58 * Math.min(1.12, Math.max(0.8, w / 1440));
        gx = 1.92;
      }

      group.position.set(gx, base.groupY, 0);
      group.scale.setScalar(base.scale);
      camera.position.set(base.x, base.y, base.z);
      camera.lookAt(base.lookX, base.lookY, 0);
    }
    layout();

    /* ---------- pointer ---------- */
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (fine) {
      window.addEventListener(
        "pointermove",
        (event) => {
          pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
          pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
        },
        { passive: true }
      );
    }

    /* ---------- scroll: Lenis + ScrollTrigger ---------- */
    gsap.registerPlugin(ScrollTrigger);

    let lenis = null;
    let tick = null;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      lenis = new Lenis({ duration: 1.1, lerp: 0.09, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      tick = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      document.querySelectorAll('a[href^="#"]:not(.skip)').forEach((link) => {
        link.addEventListener("click", (event) => {
          const target = document.querySelector(link.getAttribute("href"));
          if (!target) return;
          event.preventDefault();
          lenis.scrollTo(target, { offset: 0, duration: 1.4 });
        });
      });
    }

    gsap.to(knot.rotation, {
      y: "+=2.2",
      x: "+=0.5",
      ease: "none",
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 1.1 }
    });
    gsap.to(pivot.position, {
      y: 0.85,
      ease: "none",
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 1.2 }
    });

    /* ---------- loop ---------- */
    const frozen = new URLSearchParams(window.location.search).has("poster");
    let running = false;
    let raf = 0;
    let last = 0;
    let t = 1.4;

    function draw(now) {
      if (!running) return;
      raf = window.requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!frozen) t += dt;

      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      group.rotation.x = -pointer.y * 0.16 + Math.sin(t * 0.25) * 0.03;
      group.rotation.y = pointer.x * 0.2 + t * 0.04;
      camera.position.x = base.x + pointer.x * 0.18;
      camera.position.y = base.y - pointer.y * 0.1;
      camera.lookAt(base.lookX, base.lookY + pointer.y * 0.02, 0);
      dust.rotation.y = t * 0.01;

      renderer.render(scene, camera);
    }

    function sync() {
      const visible = !document.hidden && hero.getBoundingClientRect().bottom > 0;
      if (visible && !running) {
        running = true;
        last = performance.now();
        raf = window.requestAnimationFrame(draw);
      } else if (!visible && running) {
        running = false;
        window.cancelAnimationFrame(raf);
      }
    }

    document.addEventListener("visibilitychange", sync);
    window.addEventListener(
      "scroll",
      () => {
        if (!running && hero.getBoundingClientRect().bottom > 0) sync();
      },
      { passive: true }
    );

    /* first frame, then hand over from the poster */
    renderer.render(scene, camera);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.add(LIVE);
        root.classList.remove(FALLBACK);
        renderer.render(scene, camera);
        sync();
        /* the still has done its job; drop it so no faded copy can linger */
        window.setTimeout(() => {
          if (root.classList.contains(LIVE)) stage?.classList.add("poster-off");
        }, 1200);
      });
    });

    /* ---------- resize ---------- */
    let resizeTimer = 0;
    window.addEventListener(
      "resize",
      () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          layout();
          renderer.render(scene, camera);
          ScrollTrigger.refresh();
        }, 160);
      },
      { passive: true }
    );

    /* ---------- runtime preference change ---------- */
    window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (event) => {
      if (!event.matches) return;
      running = false;
      window.cancelAnimationFrame(raf);
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      fallback();
      renderer.render(scene, camera);
    });
  } catch {
    fallback();
  }
}

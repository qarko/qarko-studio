/* QARKO STUDIO — OBJECT 07 / AXIS
 * A real-time Three.js scene with custom GLSL, scroll-driven camera choreography
 * (GSAP ScrollTrigger + Lenis) and three material presets.
 *
 * Principles:
 *  - The document is complete without this file: every sentence is real HTML.
 *  - No WebGL2 or reduced motion => the poster frame stays, the scene never boots.
 *  - Frame budget first: capped DPR, low-power geometry, render paused off-screen.
 *  - `?still=1..5` renders one deterministic frame for poster/OG captures.
 */

const root = document.documentElement;
const stageEl = document.getElementById("sc-stage");
const canvas = document.getElementById("sc-gl");
const fpsEl = document.getElementById("sc-fps");
const acts = [...document.querySelectorAll(".sc-act")];
const railLinks = [...document.querySelectorAll("[data-rail]")];
const calloutEls = [...document.querySelectorAll("[data-callout]")];

const params = new URLSearchParams(window.location.search);
const forceGl = params.has("gl");
const stillParam = params.get("still");
const stillAct = stillParam ? Math.min(5, Math.max(1, parseInt(stillParam, 10) || 1)) : 0;
if (params.has("bare")) document.documentElement.classList.add("sc-bare");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
/* 2GB of memory or Data Saver on: keep the poster. Mid-range hardware still
   gets the scene, at a lower pixel ratio and with fewer segments. */
const veryLowPower =
  (navigator.deviceMemory || 8) <= 2 || navigator.connection?.saveData === true;
const hasWebgl2 = (() => {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
})();

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const smoothstep = (value) => {
  const x = clamp(value, 0, 1);
  return x * x * (3 - 2 * x);
};

if (!canvas || !stageEl) {
  /* nothing to render into */
} else if (!hasWebgl2) {
  root.classList.add("sc-no-gl");
} else if (!forceGl && (veryLowPower || (reduceMotion.matches && !stillAct))) {
  root.classList.add("sc-no-gl");
  /* low-power is a judgement call, so leave a way to opt in; reduced motion is not */
  if (veryLowPower && !reduceMotion.matches) root.classList.add("sc-optin");
} else {
  boot().catch(() => root.classList.add("sc-no-gl"));
}

async function boot() {
  const THREE = await import("./vendor/three.module.min.js?v=20261202");

  /* ---------------------------------------------------------------- setup */
  const lowPower =
    (navigator.hardwareConcurrency || 8) <= 4 ||
    (navigator.deviceMemory || 8) <= 4 ||
    window.matchMedia("(pointer: coarse)").matches;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !lowPower,
    alpha: true,
    powerPreference: "high-performance",
    stencil: false
  });
  let dprCap = lowPower ? 1.35 : 2;
  const readSize = () => ({
    w: stageEl.clientWidth || window.innerWidth,
    h: stageEl.clientHeight || window.innerHeight
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.setSize(readSize().w, readSize().h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, readSize().w / readSize().h, 0.1, 120);

  scene.environment = studioEnvironment(THREE);
  scene.environmentIntensity = 1.25;

  /* ------------------------------------------------------------- geometry */
  const assembly = new THREE.Group();
  scene.add(assembly);

  const cageMaterial = new THREE.LineBasicMaterial({
    color: 0xc9603a,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });

  const ringSpecs = [
    { radius: 1.02, tube: 0.042, rot: [0.2, 0.44, 0.06], dist: 0.8, spin: 0.16, phase: 0.4, rough: 1.0 },
    { radius: 1.3, tube: 0.036, rot: [Math.PI / 2.02, 0, 0.14], dist: 1.12, spin: -0.12, phase: 2.1, rough: 1.3 },
    { radius: 1.54, tube: 0.055, rot: [Math.PI / 3.1, 0.5, 0.4], dist: 1.5, spin: 0.09, phase: 4.0, rough: 0.85 },
    { radius: 0.74, tube: 0.022, rot: [0.38, 1.02, 0.22], dist: 0.62, spin: 0.2, phase: 5.3, rough: 1.6 }
  ];

  const rings = ringSpecs.map((spec, index) => {
    const pivot = new THREE.Group();
    const material = new THREE.MeshPhysicalMaterial({
      color: 0xd8dde6,
      metalness: 1,
      roughness: 0.17 * spec.rough,
      clearcoat: 0.55,
      clearcoatRoughness: 0.16,
      envMapIntensity: 2.1,
      transparent: true,
      opacity: 1
    });
    const solid = new THREE.Mesh(
      new THREE.TorusGeometry(spec.radius, spec.tube, lowPower ? 20 : 40, lowPower ? 120 : 260),
      material
    );
    solid.renderOrder = 1;

    const cage = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.TorusGeometry(spec.radius, spec.tube, 10, 36), 18),
      cageMaterial
    );
    cage.renderOrder = 2;

    pivot.add(solid, cage);
    pivot.rotation.set(spec.rot[0], spec.rot[1], spec.rot[2]);
    pivot.userData.index = index;
    assembly.add(pivot);

    return {
      spec,
      pivot,
      material,
      baseRot: pivot.rotation.clone(),
      normal: new THREE.Vector3(0, 0, 1).applyEuler(pivot.rotation).normalize()
    };
  });

  /* satellites riding the outer ring */
  const satellites = new THREE.Group();
  satellites.rotation.copy(rings[2].pivot.rotation);
  assembly.add(satellites);
  const satMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf1ede4,
    metalness: 1,
    roughness: 0.22,
    envMapIntensity: 1.2,
    transparent: true,
    opacity: 1
  });
  const satGeo = new THREE.SphereGeometry(0.036, 16, 16);
  const SAT_COUNT = lowPower ? 6 : 8;
  for (let i = 0; i < SAT_COUNT; i += 1) {
    const sat = new THREE.Mesh(satGeo, satMaterial);
    const angle = (i / SAT_COUNT) * Math.PI * 2;
    sat.position.set(Math.cos(angle) * 1.52, Math.sin(angle) * 1.52, 0);
    satellites.add(sat);
  }

  /* ---------------------------------------------------------- shader core */
  const coreUniforms = {
    uTime: { value: 0 },
    uLightA: { value: new THREE.Color("#fff3e2") },
    uLightB: { value: new THREE.Color("#c9603a") },
    uIntensity: { value: 1.0 }
  };

  const coreMaterial = new THREE.ShaderMaterial({
    uniforms: coreUniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vView;
      varying float vNoise;

      float wave(vec3 p, float speed) {
        return sin(p.x * 5.2 + uTime * speed) *
               sin(p.y * 6.1 - uTime * speed * 0.8) *
               sin(p.z * 5.6 + uTime * speed * 1.1);
      }

      void main() {
        vec3 p = position;
        float n = wave(p, 0.85) * 0.55 + wave(p * 2.3, 1.3) * 0.2;
        vNoise = n;
        p += normal * n * 0.018;

        vec4 world = modelMatrix * vec4(p, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vView = normalize(cameraPosition - world.xyz);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uLightA;
      uniform vec3 uLightB;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vView;
      varying float vNoise;

      vec3 palette(float t) {
        return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
      }

      vec3 aces(vec3 x) {
        const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
        return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
      }

      float band(float x, float center, float width) {
        return smoothstep(width, 0.0, abs(x - center));
      }

      vec3 studio(vec3 r) {
        float y = r.y;
        float az = atan(r.z, r.x) / 6.28318 + 0.5;
        vec3 col = mix(vec3(0.012, 0.014, 0.02), vec3(0.26, 0.27, 0.31), smoothstep(-0.25, 0.92, y));
        col += vec3(1.0, 0.97, 0.92) * band(y, 0.70, 0.055) * 1.15 * (0.55 + 0.45 * band(az, 0.28, 0.2));
        col += vec3(1.0, 0.78, 0.58) * band(y, 0.16, 0.045) * 0.85 * (0.4 + 0.6 * band(az, 0.78, 0.16));
        col += vec3(0.42, 0.5, 0.68) * band(y, -0.42, 0.14) * 0.45;
        col += vec3(0.75, 0.42, 0.3) * band(y, -0.02, 0.02) * 0.35;
        return col;
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vView);
        float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.4);

        vec3 R = reflect(-V, N);
        vec3 base = studio(R) * uIntensity;

        float irid = fres * 1.5 + vNoise * 0.3 + uTime * 0.02;
        vec3 sheen = palette(irid) * fres * 0.42;

        float key = pow(max(dot(R, normalize(vec3(0.35, 0.92, 0.55))), 0.0), 140.0);
        float key2 = pow(max(dot(R, normalize(vec3(-0.62, 0.28, 0.66))), 0.0), 26.0);

        vec3 col = base;
        col += sheen * uLightA * 1.1;
        col += key * uLightA * 1.9;
        col += key2 * uLightB * 0.55;
        col += fres * uLightB * 0.28;

        col = aces(col * 0.9);
        col = pow(col, vec3(0.4545));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.37, lowPower ? 4 : 6),
    coreMaterial
  );
  assembly.add(core);

  /* ------------------------------------------------------------ the floor */
  const gridUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color("#c9603a") },
    uOpacity: { value: 0.26 }
  };
  const grid = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: gridUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;

        float grid(vec2 p, float scale) {
          vec2 q = p * scale;
          vec2 w = fwidth(q);
          vec2 g = abs(fract(q - 0.5) - 0.5) / max(w, vec2(0.0001));
          return 1.0 - min(min(g.x, g.y), 1.0);
        }

        void main() {
          vec2 p = vUv;
          float d = distance(p, vec2(0.5));
          float fade = smoothstep(0.44, 0.0, d);
          float g = grid(p, 52.0) * 0.42 + grid(p, 8.0) * 0.58;
          float pulse = 0.62 + 0.38 * sin(uTime * 0.7 - d * 16.0);
          float a = g * fade * uOpacity * pulse;
          gl_FragColor = vec4(uColor * (0.55 + 0.9 * g), a);
        }
      `
    })
  );
  grid.rotation.x = -Math.PI / 2;
  grid.position.y = -1.85;
  scene.add(grid);

  /* ----------------------------------------------------------------- dust */
  const sprite = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.35, "rgba(255,255,255,0.5)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gradient;
    g.fillRect(0, 0, 64, 64);
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  })();

  const dustCount = lowPower ? 260 : 640;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    const radius = 2.2 + Math.random() * 4.4;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    dustPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    dustPositions[i * 3 + 1] = radius * Math.cos(phi) * 0.62;
    dustPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) * 0.7 - 1.2;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({
      size: 0.035,
      map: sprite,
      color: 0xf4e6d8,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    })
  );
  scene.add(dust);

  /* --------------------------------------------------------------- lights */
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(4, 6, 6);
  const fill = new THREE.DirectionalLight(0xcfd8ff, 0.55);
  fill.position.set(-6, 1.5, 4);
  const rim = new THREE.PointLight(0xffb27a, 34, 22, 2);
  rim.position.set(-2.4, 1.4, -3.6);
  scene.add(key, fill, rim);

  const LIGHTS = {
    studio: {
      key: { color: "#fff6ea", intensity: 2.2 },
      fill: { color: "#cfd8ff", intensity: 0.6 },
      rim: { color: "#ffb27a", intensity: 34 },
      env: 1.25,
      a: "#fff3e2",
      b: "#c9603a",
      grid: "#c9603a"
    },
    dusk: {
      key: { color: "#ffb08a", intensity: 2.5 },
      fill: { color: "#4b5ea8", intensity: 0.9 },
      rim: { color: "#ff6f45", intensity: 46 },
      env: 0.85,
      a: "#ffd9b8",
      b: "#ff6f45",
      grid: "#e0754a"
    },
    neon: {
      key: { color: "#d6ff9a", intensity: 1.7 },
      fill: { color: "#ff3f93", intensity: 1.1 },
      rim: { color: "#7b6bff", intensity: 52 },
      env: 0.7,
      a: "#eaffc4",
      b: "#ff4f9a",
      grid: "#b6ff5c"
    }
  };

  /* ---------------------------------------------------------------- state */
  const state = {
    progress: 0,
    target: 0,
    explode: 0,
    spin: 0,
    orbit: true,
    dragX: 0,
    dragY: 0,
    velX: 0,
    velY: 0,
    lastX: 0,
    lastY: 0,
    dragging: false,
    pointerX: 0,
    pointerY: 0
  };

  const KEYS = [
    { cam: [0.1, 0.25, 5.7], look: [0, 0.02, 0], explode: 0, grid: 0.26, tilt: 0.0 },
    { cam: [3.3, 1.15, 5.0], look: [0, 0.05, 0], explode: 0.2, grid: 0.2, tilt: 0.18 },
    { cam: [0.55, 2.3, 8.2], look: [0, 0.15, 0], explode: 1.0, grid: 0.34, tilt: -0.1 },
    { cam: [2.05, 0.75, 5.1], look: [0.15, 0.1, 0], explode: 0.6, grid: 0.14, tilt: 0.26 },
    { cam: [-2.8, 0.95, 5.0], look: [0, 0.1, 0], explode: 0.05, grid: 0.3, tilt: -0.2 }
  ];

  const camPos = new THREE.Vector3(...KEYS[0].cam);
  const camLook = new THREE.Vector3(...KEYS[0].look);
  const camGoal = new THREE.Vector3();
  const lookGoal = new THREE.Vector3();
  const scratch = new THREE.Vector3();

  /* --------------------------------------------------------------- layout */
  const frame = { x: 0, y: 0, scale: 1, dist: 1, portrait: false };

  function layout() {
    const { w, h } = readSize();
    const aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));

    frame.portrait = aspect < 0.8;
    if (aspect < 0.8) {
      frame.x = 0;
      frame.y = 0.55;
      frame.scale = 0.36;
      frame.dist = 1.02;
    } else if (aspect < 1.25) {
      frame.x = 0.55;
      frame.y = 0.35;
      frame.scale = 0.62;
      frame.dist = 1.0;
    } else {
      frame.x = 0.95 * Math.min(1.12, Math.max(0.82, w / 1440));
      frame.y = 0.16;
      frame.scale = Math.min(0.8, Math.max(0.62, w / 1800));
      frame.dist = 1;
    }
  }
  layout();

  /* ---------------------------------------------------------- transitions */
  const tween = (target, vars, duration = 0.6) => {
    if (window.gsap) {
      window.gsap.to(target, { duration, ease: "power2.out", overwrite: true, ...vars });
      return;
    }
    Object.entries(vars).forEach(([name, value]) => {
      if (typeof value !== "number") return;
      if (target[name] !== undefined) target[name] = value;
    });
  };

  const MATERIALS = {
    chrome: {
      color: "#d8dde6", metalness: 1, roughness: 0.17, clearcoat: 0.55,
      clearcoatRoughness: 0.16, envMapIntensity: 2.1, sheen: 0, solid: 1, cage: 0
    },
    ceramic: {
      color: "#ece4d6", metalness: 0.04, roughness: 0.34, clearcoat: 1,
      clearcoatRoughness: 0.28, envMapIntensity: 1.5, sheen: 0.55, solid: 1, cage: 0
    },
    wire: {
      color: "#d8dde6", metalness: 1, roughness: 0.17, clearcoat: 0.55,
      clearcoatRoughness: 0.16, envMapIntensity: 2.1, sheen: 0, solid: 0, cage: 0.55
    }
  };

  function applyMaterial(kind) {
    const preset = MATERIALS[kind] || MATERIALS.chrome;
    const color = new THREE.Color(preset.color);
    rings.forEach((ring) => {
      const { material } = ring;
      tween(material, {
        metalness: preset.metalness,
        roughness: preset.roughness * ring.spec.rough,
        clearcoat: preset.clearcoat,
        clearcoatRoughness: preset.clearcoatRoughness,
        envMapIntensity: preset.envMapIntensity,
        sheen: preset.sheen,
        opacity: preset.solid
      });
      tween(material.color, { r: color.r, g: color.g, b: color.b });
    });
    tween(satMaterial, {
      metalness: preset.metalness === 1 ? 1 : 0.05,
      roughness: preset.roughness * 1.6,
      opacity: preset.solid,
      envMapIntensity: preset.envMapIntensity
    });
    tween(satMaterial.color, { r: color.r, g: color.g, b: color.b });
    tween(cageMaterial, { opacity: preset.cage }, 0.5);
  }

  function applyLight(kind) {
    const preset = LIGHTS[kind] || LIGHTS.studio;
    [["key", key], ["fill", fill], ["rim", rim]].forEach(([name, light]) => {
      const next = new THREE.Color(preset[name].color);
      tween(light.color, { r: next.r, g: next.g, b: next.b }, 0.7);
      tween(light, { intensity: preset[name].intensity }, 0.7);
    });
    [["uLightA", preset.a], ["uLightB", preset.b]].forEach(([name, hex]) => {
      const next = new THREE.Color(hex);
      tween(coreUniforms[name].value, { r: next.r, g: next.g, b: next.b }, 0.7);
    });
    const gridColor = new THREE.Color(preset.grid);
    tween(gridUniforms.uColor.value, { r: gridColor.r, g: gridColor.g, b: gridColor.b }, 0.7);
      tween(scene, { environmentIntensity: preset.env }, 0.8);
  }

  /* ---------------------------------------------------------------- input */
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button > 0) return;
    state.dragging = true;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.velX = 0;
    state.velY = 0;
    canvas.setPointerCapture?.(event.pointerId);
  });

  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    state.pointerX = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    state.pointerY = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    if (!state.dragging) return;
    state.velX = (event.clientX - state.lastX) * 0.006;
    state.velY = (event.clientY - state.lastY) * 0.005;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.dragY = clamp(state.dragY - state.velX, -1.4, 1.4);
    state.dragX = clamp(state.dragX - state.velY, -0.7, 0.7);
  });

  const endDrag = () => {
    state.dragging = false;
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("pointerleave", endDrag);

  const materialButtons = [...document.querySelectorAll("[data-material]")];
  const lightButtons = [...document.querySelectorAll("[data-light]")];
  const orbitButton = document.getElementById("sc-orbit");

  const press = (buttons, active) => {
    buttons.forEach((button) => button.setAttribute("aria-pressed", String(button === active)));
  };

  materialButtons.forEach((button) => {
    button.addEventListener("click", () => {
      press(materialButtons, button);
      applyMaterial(button.dataset.material);
    });
  });
  lightButtons.forEach((button) => {
    button.addEventListener("click", () => {
      press(lightButtons, button);
      applyLight(button.dataset.light);
    });
  });
  orbitButton?.addEventListener("click", () => {
    state.orbit = !state.orbit;
    orbitButton.setAttribute("aria-pressed", String(state.orbit));
  });

  /* ------------------------------------------------------ scroll driving */
  function readProgress() {
    const rect = document.getElementById("sc-scroll").getBoundingClientRect();
    const total = rect.height - window.innerHeight;
    if (total <= 0) return 0;
    return clamp(-rect.top / total, 0, 1);
  }

  if (window.ScrollTrigger && window.gsap) {
    window.ScrollTrigger.create({
      trigger: document.getElementById("sc-scroll"),
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => { state.target = self.progress; },
      onRefresh: (self) => { state.target = self.progress; }
    });
  } else {
    state.target = readProgress();
    state.progress = state.target;
    window.addEventListener("scroll", () => { state.target = readProgress(); }, { passive: true });
  }

  const setActiveAct = (progress) => {
    const index = Math.round(progress * (acts.length - 1));
    acts.forEach((act, i) => act.classList.toggle("is-active", i === index));
    railLinks.forEach((link, i) => link.classList.toggle("is-on", index === i + 1));
    root.classList.toggle("sc-scrolled", progress > 0.02);
  };

  /* ---------------------------------------------------------------- loop */
  let raf = 0;
  let lastFrame = performance.now();
  let running = false;
  let elapsed = 0;
  let fpsWindow = 0;
  let fpsFrames = 0;
  let slowStreak = 0;
  const pointerSmooth = { x: 0, y: 0 };
  const worldPoint = new THREE.Vector3();

  function paint() {
    if (!running) return;
    raf = requestAnimationFrame(paint);

    const now = performance.now();
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    elapsed += dt;

    state.progress += (state.target - state.progress) * Math.min(1, dt * 5.5);
    const p = clamp(state.progress, 0, 1);
    setActiveAct(p);

    const t = p * (KEYS.length - 1);
    const i = Math.min(KEYS.length - 2, Math.floor(t));
    const f = smoothstep(t - i);
    const from = KEYS[i];
    const to = KEYS[i + 1];

    camGoal.set(...from.cam).lerp(scratch.set(...to.cam), f).multiplyScalar(frame.dist);
    camPos.lerp(camGoal, 0.14);
    lookGoal.set(...from.look).lerp(scratch.set(...to.look), f);
    camLook.lerp(lookGoal, 0.14);

    if (!state.dragging) {
      state.dragY = clamp(state.dragY + state.velX, -1.4, 1.4);
      state.dragX = clamp(state.dragX + state.velY, -0.7, 0.7);
      state.velX *= 0.92;
      state.velY *= 0.92;
    }

    if (state.orbit && !state.dragging) state.spin += dt * 0.14;

    pointerSmooth.x += (state.pointerX - pointerSmooth.x) * 0.06;
    pointerSmooth.y += (state.pointerY - pointerSmooth.y) * 0.06;

    state.explode = from.explode + (to.explode - from.explode) * f;

    assembly.position.set(frame.x, frame.y, 0);
    assembly.scale.setScalar(frame.scale);
    assembly.rotation.y = state.spin + state.dragY + pointerSmooth.x * 0.08;
    assembly.rotation.x = state.dragX + pointerSmooth.y * 0.05 + (from.tilt + (to.tilt - from.tilt) * f) * 0.35;

    rings.forEach((ring) => {
      ring.pivot.position.copy(ring.normal).multiplyScalar(state.explode * ring.spec.dist);
      ring.pivot.rotation.x = ring.baseRot.x + Math.sin(elapsed * ring.spec.spin * 2 + ring.spec.phase) * 0.14;
      ring.pivot.rotation.y = ring.baseRot.y + elapsed * ring.spec.spin * 0.35;
      ring.pivot.rotation.z = ring.baseRot.z + Math.cos(elapsed * ring.spec.spin * 1.6 + ring.spec.phase) * 0.1;
    });

    satellites.rotation.z = elapsed * 0.22;
    core.rotation.y = elapsed * 0.12;
    core.scale.setScalar(1 + Math.sin(elapsed * 0.9) * 0.02);
    coreUniforms.uTime.value = elapsed;
    gridUniforms.uTime.value = elapsed;
    gridUniforms.uOpacity.value = from.grid + (to.grid - from.grid) * f;
    dust.rotation.y = elapsed * 0.012;

    camera.position.set(
      camPos.x + pointerSmooth.x * 0.16,
      camPos.y - pointerSmooth.y * 0.1,
      camPos.z
    );
    /* A high camera tilts the object low in the frame; on portrait screens lift
       it back above the text by looking slightly below the object. */
    camera.lookAt(camLook.x, camLook.y - (frame.portrait ? camPos.y * 0.18 : 0), camLook.z);

    updateCallouts(p);

    fpsFrames += 1;
    fpsWindow += dt;
    if (fpsWindow >= 0.6) {
      const fps = Math.round(fpsFrames / fpsWindow);
      if (fpsEl && fps > 0) fpsEl.textContent = String(fps);
      if (fps < 42 && dprCap > 1.15) {
        slowStreak += 1;
        if (slowStreak >= 3) {
          dprCap = 1.15;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
          slowStreak = 0;
        }
      } else {
        slowStreak = 0;
      }
      fpsFrames = 0;
      fpsWindow = 0;
    }

    renderer.render(scene, camera);
  }

  function updateCallouts(progress) {
    if (!calloutEls.length) return;
    const visible = progress > 0.36 && progress < 0.68;
    const { w, h } = readSize();
    const anchors = [rings[1].pivot, rings[2].pivot, core];
    calloutEls.forEach((el, index) => {
      el.classList.toggle("is-on", visible);
      if (!visible) return;
      anchors[index].getWorldPosition(worldPoint);
      worldPoint.y += index === 2 ? 0.05 : 0.02;
      worldPoint.project(camera);
      const x = (worldPoint.x * 0.5 + 0.5) * w;
      const y = (-worldPoint.y * 0.5 + 0.5) * h;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.dataset.side = x > w * 0.62 ? "left" : "right";
    });
  }

  function sync() {
    const rect = stageEl.getBoundingClientRect();
    const visible = !document.hidden && rect.bottom > 0 && rect.top < window.innerHeight;
    if (visible && !running) {
      running = true;
      lastFrame = performance.now();
      raf = requestAnimationFrame(paint);
    } else if (!visible && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  }

  document.addEventListener("visibilitychange", sync);
  window.addEventListener("scroll", sync, { passive: true });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      layout();
      if (!running) renderer.render(scene, camera);
      window.ScrollTrigger?.refresh();
    }, 160);
  }, { passive: true });

  /* ------------------------------------------------------ first frame / still */
  applyMaterial("chrome");
  applyLight("studio");
  renderer.compile(scene, camera);

  if (stillAct) {
    const keyFrame = KEYS[stillAct - 1];
    const settleFrames = 6;
    let frames = 0;
    const settle = () => {
      camPos.set(...keyFrame.cam).multiplyScalar(frame.dist);
      camLook.set(...keyFrame.look);
      assembly.position.set(frame.x, frame.y, 0);
      assembly.scale.setScalar(frame.scale);
      assembly.rotation.set(keyFrame.tilt * 0.35, 0.8 + stillAct * 0.4, 0);
      rings.forEach((ring) => {
        ring.pivot.position.copy(ring.normal).multiplyScalar(keyFrame.explode * ring.spec.dist);
      });
      camera.position.copy(camPos);
      camera.lookAt(camLook);
      gridUniforms.uOpacity.value = keyFrame.grid;
      state.progress = (stillAct - 1) / (KEYS.length - 1);
      setActiveAct(state.progress);
      updateCallouts(state.progress);
      renderer.render(scene, camera);
      frames += 1;
      if (frames < settleFrames) requestAnimationFrame(settle);
      else {
        root.classList.add("sc-live");
        root.classList.add("sc-still");
      }
    };
    requestAnimationFrame(settle);
    return;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      root.classList.add("sc-live");
      setActiveAct(state.progress);
      sync();
    });
  });

  /* ------------------------------------------------------ environment map */
  function studioEnvironment(THREE) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#d3d8e2");
    grad.addColorStop(0.1, "#b7bdc8");
    grad.addColorStop(0.22, "#838996");
    grad.addColorStop(0.34, "#41454f");
    grad.addColorStop(0.45, "#1c1f26");
    grad.addColorStop(0.56, "#0b0c10");
    grad.addColorStop(0.7, "#22252c");
    grad.addColorStop(0.86, "#3b3f48");
    grad.addColorStop(1, "#535863");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 512);

    /* softboxes: bright bars the chrome can actually reflect */
    g.filter = "blur(14px)";
    const bars = [
      [80, 40, 520, 60, "rgba(255,252,246,1)"],
      [640, 70, 360, 46, "rgba(255,220,190,0.85)"],
      [780, 210, 420, 70, "rgba(150,175,230,0.5)"],
      [40, 290, 300, 60, "rgba(235,150,110,0.5)"],
      [280, 340, 620, 40, "rgba(255,255,255,0.22)"]
    ];
    bars.forEach(([x, y, w, h, color]) => {
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
    });
    g.filter = "none";

    [[300, 120, 260, "rgba(255,248,236,0.35)"], [520, 400, 300, "rgba(0,0,0,0.55)"]].forEach(([x, y, r, color]) => {
      const radial = g.createRadialGradient(x, y, 0, x, y, r);
      radial.addColorStop(0, color);
      radial.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = radial;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    });

    const texture = new THREE.CanvasTexture(c);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }
}

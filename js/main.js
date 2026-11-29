import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildSeedling, buildHarvest, buildTray, SPECIES_KEYS } from './plants.js';
import { CROPS, GROUPS } from './data.js';
import { cart, waUrl, grid } from './ui.js';

// Dejar que el navegador pinte el texto y las tarjetas antes de construir las escenas 3D.
await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const isMobile = matchMedia('(max-width: 640px)').matches;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR = Math.min(devicePixelRatio, isMobile ? 1.5 : 1.75);
const clock = new THREE.Clock();

/* ============ utilidades de render ============ */
function makeRenderer(canvas, { alpha = false, shadows = false } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
  r.setPixelRatio(DPR);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 0.95;
  if (shadows) {
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  const pm = new THREE.PMREMGenerator(r);
  const room = new RoomEnvironment(r);
  room.traverse((o) => { if (o.isMesh && o.material.color) o.material.color.multiplyScalar(0.55); });
  r.envMap = pm.fromScene(room, 0.04).texture;
  return r;
}
function addLights(scene, { shadow = false } = {}) {
  scene.add(new THREE.HemisphereLight('#cfe8b4', '#1a1209', 0.45));
  const sun = new THREE.DirectionalLight('#fff0d4', 2.1);
  sun.position.set(3, 6, 4);
  if (shadow) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const c = sun.shadow.camera;
    c.left = -4; c.right = 4; c.top = 4; c.bottom = -4; c.near = 1; c.far = 20;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
  }
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#b5e2ff', 1.4);
  rim.position.set(-4, 3, -5);
  scene.add(rim);
  return sun;
}
function frame(obj, camera, { pad = 1.2, lift = 0 } = {}) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const fov = THREE.MathUtils.degToRad(camera.fov);
  // distancia de cámara para que el objeto quepa con la proporción dada (ancho/alto)
  const distFor = (aspect) => (Math.max(size.y, Math.max(size.x, size.z) / aspect) * pad) / (2 * Math.tan(fov / 2)) + size.z * 0.5;
  return { center: center.add(new THREE.Vector3(0, lift, 0)), dist: distFor(camera.aspect), distFor };
}
const easeOutBack = (x) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

/* ============ HERO ============ */
const hero = (() => {
  const canvas = $('#hero3d');
  if (!canvas) return { render() {} };
  const renderer = makeRenderer(canvas, { shadows: true });
  const scene = new THREE.Scene();
  const bg = new THREE.Color('#06120b');
  scene.background = bg;
  scene.fog = new THREE.FogExp2(bg, 0.06);
  scene.environment = renderer.envMap;
  addLights(scene, { shadow: true });

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const cols = isMobile ? 4 : 6, rows = isMobile ? 3 : 4;
  const order = [...SPECIES_KEYS].sort(() => Math.random() - 0.5);
  const tray = buildTray(cols, rows, order, 11);
  scene.add(tray);
  const seedlings = tray.userData.seedlings;
  seedlings.forEach((s, i) => {
    s.userData.plant.scale.setScalar(0.001);
    s.userData.delay = 0.4 + i * 0.07 + Math.random() * 0.2;
  });

  // piso
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: '#0b1a10', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.76;
  floor.receiveShadow = true;
  scene.add(floor);

  // invernadero (estructura de arcos)
  const gh = new THREE.Group();
  const lineMat = new THREE.LineBasicMaterial({ color: '#8fd14f', transparent: true, opacity: 0.22 });
  for (let k = -6; k <= 6; k++) {
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(a) * 9, -0.76 + Math.sin(a) * 6.5, k * 2.2));
    }
    gh.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  }
  for (let i = 1; i < 12; i++) {
    const a = (i / 12) * Math.PI;
    const x = Math.cos(a) * 9, y = -0.76 + Math.sin(a) * 6.5;
    gh.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, y, -13.2), new THREE.Vector3(x, y, 13.2)]), lineMat));
  }
  scene.add(gh);

  // partículas de luz (polvo en el invernadero)
  const N = isMobile ? 350 : 800;
  const pg = new THREE.BufferGeometry();
  const pp = new Float32Array(N * 3), seeds = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pp[i * 3] = (Math.random() - 0.5) * 16;
    pp[i * 3 + 1] = Math.random() * 6 - 0.6;
    pp[i * 3 + 2] = (Math.random() - 0.5) * 14;
    seeds[i] = Math.random() * 100;
  }
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const dotTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,230,1)');
    g.addColorStop(0.3, 'rgba(220,255,170,0.5)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const points = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.08, map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#eaffc4' }));
  scene.add(points);

  // haces de luz
  const beamMat = new THREE.MeshBasicMaterial({ color: '#fff3c9', transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.2 + i * 0.4, 14), beamMat);
    b.position.set(-1 + i * 1.6, 3, -2 + i);
    b.rotation.set(0, 0.4, 0.45);
    scene.add(b);
  }

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => {
    mouse.tx = (e.clientX / innerWidth) * 2 - 1;
    mouse.ty = (e.clientY / innerHeight) * 2 - 1;
  });

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe($('.hero'));

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  let start = null;
  function render(t) {
    if (!visible) return;
    if (start === null) start = t;
    const lt = t - start;
    mouse.x += (mouse.tx - mouse.x) * 0.04;
    mouse.y += (mouse.ty - mouse.y) * 0.04;
    // cámara: desplazada para dejar espacio al texto en escritorio
    const ang = lt * 0.06 + mouse.x * 0.25;
    const R = isMobile ? 7.8 : 7.4;
    const scrollK = Math.min(1, scrollY / innerHeight);
    camera.position.set(Math.sin(ang) * R, 3.4 - mouse.y * 0.6 + scrollK * 1.5, Math.cos(ang) * R);
    const offset = isMobile ? new THREE.Vector3(0, 0.9, 0) : new THREE.Vector3(-2.3, 0.2, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
    camera.lookAt(offset);
    seedlings.forEach((s) => {
      const k = Math.min(1, Math.max(0, (lt - s.userData.delay) / 1.6));
      s.userData.plant.scale.setScalar(Math.max(0.001, easeOutBack(k)));
      s.userData.update(lt, 1);
    });
    const p = pg.attributes.position;
    for (let i = 0; i < N; i++) {
      let y = p.getY(i) + 0.003;
      if (y > 5.6) y = -0.6;
      p.setY(i, y);
      p.setX(i, p.getX(i) + Math.sin(lt * 0.3 + seeds[i]) * 0.002);
    }
    p.needsUpdate = true;
    renderer.render(scene, camera);
    if (!canvas.classList.contains('ready')) canvas.classList.add('ready');
  }
  return { render, renderer, scene, camera };
})();

/* Vistas 3D de tarjetas: un renderer fuera de pantalla dibuja cada vista visible y la copia
   a un <canvas> 2D dentro de su tarjeta, así la planta se desplaza junto con la tarjeta al hacer scroll. */
const cardsGL = (() => {
  const renderer = makeRenderer(document.createElement('canvas'), { alpha: true });
  renderer.setClearColor(0x000000, 0);
  const gl = renderer.domElement;
  let bufW = 0, bufH = 0;
  const views = [];
  const visible = new Set();
  // La planta de cada tarjeta se construye la primera vez que la tarjeta se acerca a la pantalla.
  const build = (v, i) => {
    const scene = new THREE.Scene();
    scene.environment = renderer.envMap;
    addLights(scene);
    const plant = buildSeedling(v.card.dataset.key, 100 + i);
    const holder = new THREE.Group();
    holder.add(plant);
    holder.rotation.y = Math.random() * Math.PI * 2;
    scene.add(holder);
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    const f = frame(plant, camera, { pad: 1.0 });
    f.center.y += 0.04;
    Object.assign(v, { scene, camera, plant, holder, f });
  };
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        const v = e.target.__v;
        if (!e.isIntersecting) return visible.delete(v);
        if (!v.scene) build(v, v.i);
        visible.add(v);
      }),
    { rootMargin: '300px 0px' }
  );
  const ro = new ResizeObserver((entries) => {
    for (const e of entries) {
      const v = e.target.__v;
      v.w = Math.max(1, Math.round(e.contentRect.width));
      v.h = Math.max(1, Math.round(e.contentRect.height));
      v.canvas.width = Math.round(v.w * DPR);
      v.canvas.height = Math.round(v.h * DPR);
    }
    const mw = Math.max(...views.map((v) => v.w || 1)), mh = Math.max(...views.map((v) => v.h || 1));
    if (mw !== bufW || mh !== bufH) { bufW = mw; bufH = mh; renderer.setSize(bufW, bufH, false); }
  });
  $$('.card', grid).forEach((card, i) => {
    const el = $('.view', card);
    const cv = document.createElement('canvas');
    el.appendChild(cv);
    const v = { card, el, i, canvas: cv, ctx: cv.getContext('2d'), w: 1, h: 1, scene: null, drawn: false, hover: 0, hoverT: 0, mx: 0, my: 0 };
    el.__v = v;
    io.observe(el);
    ro.observe(el);
    card.addEventListener('pointerenter', () => (v.hoverT = 1));
    card.addEventListener('pointerleave', () => { v.hoverT = 0; v.mx = 0; v.my = 0; });
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      v.mx = (e.clientX - r.left) / r.width - 0.5;
      v.my = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--mx', `${(v.mx + 0.5) * 100}%`);
      card.style.setProperty('--my', `${(v.my + 0.5) * 100}%`);
    });
    views.push(v);
  });

  let paused = false;

  function render(t, dt) {
    if (paused || !bufW) return;
    renderer.setScissorTest(true);
    for (const v of visible) {
      v.hover += (v.hoverT - v.hover) * 0.08;
      v.holder.rotation.y += dt * (0.25 + v.hover * 0.9);
      v.holder.rotation.x += (v.my * 0.25 - v.holder.rotation.x) * 0.08;
      v.plant.userData.update(t, 1 + v.hover * 2.5);
      const cam = v.camera;
      cam.aspect = v.w / v.h;
      // el modelo gira, así que usamos el lado más ancho (x o z) para que nunca se corte
      const d = Math.max(v.f.dist, v.f.distFor(cam.aspect)) * (1 - v.hover * 0.12);
      cam.position.set(v.f.center.x + v.mx * 0.4, v.f.center.y + d * 0.22, v.f.center.z + d);
      cam.lookAt(v.f.center.x, v.f.center.y + v.hover * 0.12, v.f.center.z);
      cam.updateProjectionMatrix();
      // WebGL dibuja desde abajo-izquierda: la vista queda en la franja inferior del buffer
      renderer.setViewport(0, 0, v.w, v.h);
      renderer.setScissor(0, 0, v.w, v.h);
      renderer.clear();
      renderer.render(v.scene, cam);
      const sh = v.canvas.height, sw = v.canvas.width;
      v.ctx.clearRect(0, 0, sw, sh);
      v.ctx.drawImage(gl, 0, gl.height - sh, sw, sh, 0, 0, sw, sh);
      if (!v.drawn) { v.drawn = true; v.canvas.classList.add('ready'); }
    }
  }
  return { render, set paused(p) { paused = p; } };
})();

/* ============ MODAL ============ */
const modal = (() => {
  const el = $('#modal');
  const canvas = $('#modal3d');
  let renderer, scene, camera, controls, current, harvest, seed, open = false, qty = 5000;
  function init() {
    renderer = makeRenderer(canvas, { alpha: true, shadows: true });
    renderer.setClearColor(0x000000, 0);
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.autoRotate = !reduceMotion;
    controls.autoRotateSpeed = 1.2;
    controls.minDistance = 2.5;
    controls.maxDistance = 12;
  }
  function resize() {
    if (!renderer) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function show(key) {
    if (!renderer) init();
    const c = CROPS.find((x) => x.key === key);
    current = c;
    scene = new THREE.Scene();
    scene.environment = renderer.envMap;
    addLights(scene, { shadow: true });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(3, 48), new THREE.ShadowMaterial({ opacity: 0.35 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.55;
    ground.receiveShadow = true;
    scene.add(ground);

    seed = buildSeedling(key, 7);
    seed.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    seed.position.set(-0.75, 0, 0);
    seed.scale.setScalar(1.15);
    scene.add(seed);

    harvest = buildHarvest(key);
    harvest.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    const hb = new THREE.Box3().setFromObject(harvest);
    const hs = hb.getSize(new THREE.Vector3());
    const sc = 1.15 / Math.max(hs.x, hs.y, hs.z);
    const pivot = new THREE.Group();
    pivot.add(harvest);
    pivot.scale.setScalar(sc);
    pivot.position.set(1.05, 0.25, 0);
    pivot.userData.base = 0.25;
    scene.add(pivot);
    harvest.userData.pivot = pivot;
    harvest.userData.t0 = clock.elapsedTime;
    const box = new THREE.Box3().setFromObject(seed).union(new THREE.Box3().setFromObject(pivot));
    const bc = box.getCenter(new THREE.Vector3()), bs = box.getSize(new THREE.Vector3());
    ground.position.y = box.min.y - 0.02;
    seed.userData.plant.scale.setScalar(0.001);

    $('#mTitle').textContent = c.name;
    $('#mSci').textContent = c.sci;
    $('#mDesc').textContent = c.desc;
    $('#mTypes').textContent = c.types;
    $('#mDays').textContent = `${c.days} días`;
    $('#mTray').textContent = c.tray;
    $('#mGroup').textContent = GROUPS[c.group];
    $('#mHarvest').textContent = c.harvest;
    updateWa();

    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lock');
    open = true;
    cardsGL.paused = true;
    requestAnimationFrame(() => {
      resize();
      const fov = THREE.MathUtils.degToRad(camera.fov);
      const fit = Math.max(bs.y, bs.x / camera.aspect) * 1.18;
      const d = fit / (2 * Math.tan(fov / 2)) + bs.z;
      controls.target.copy(bc);
      camera.position.set(bc.x, bc.y + d * 0.18, bc.z + d);
      controls.update();
    });
  }
  function hide() {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lock');
    open = false;
    cardsGL.paused = false;
    setTimeout(() => {
      if (open || !scene) return;
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      scene = null;
    }, 600);
  }
  function updateWa() {
    const n = qty.toLocaleString('es-MX');
    $('#mWa').href = waUrl(`Hola, quiero cotizar *${n}${qty >= 50000 ? '+' : ''} plántulas de ${current.name}*. ¿Me pueden compartir precio y disponibilidad?`);
  }
  $$('[data-close]', el).forEach((b) => b.addEventListener('click', hide));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) hide(); });
  $$('#mQty button').forEach((b) =>
    b.addEventListener('click', () => {
      $$('#mQty button').forEach((x) => x.classList.toggle('on', x === b));
      qty = +b.dataset.q;
      updateWa();
    })
  );
  $('#mAdd').addEventListener('click', () => {
    cart.add(current.key, qty);
    hide();
  });
  $('#mWa').addEventListener('click', (e) => { e.preventDefault(); window.open($('#mWa').href, '_blank'); });
  addEventListener('resize', resize);
  function render(t) {
    if (!open || !scene) return;
    const lt = t - harvest.userData.t0;
    const k = Math.min(1, Math.max(0, (lt - 0.15) / 1.4));
    seed.userData.plant.scale.setScalar(Math.max(0.001, easeOutBack(k)));
    seed.userData.update(t, 1.5);
    const pv = harvest.userData.pivot;
    const hk = Math.min(1, Math.max(0, (lt - 0.6) / 1.2));
    pv.position.y = pv.userData.base + Math.sin(t * 1.2) * 0.08 + (1 - easeOutBack(hk)) * -0.6;
    pv.rotation.y = t * 0.5;
    harvest.visible = hk > 0;
    harvest.userData.update?.(t);
    controls.update();
    renderer.render(scene, camera);
  }
  return { show, render };
})();

// Fichas pedidas desde ui.js (incluso si se tocaron antes de que cargara el 3D)
addEventListener('open-crop', (e) => { window.__pendingCrop = null; modal.show(e.detail); });
if (window.__pendingCrop) { modal.show(window.__pendingCrop); window.__pendingCrop = null; }

/* ============ LOOP ============ */
let last = 0;
function loop() {
  const t = clock.getElapsedTime();
  const dt = Math.min(0.05, t - last);
  last = t;
  hero.render(t);
  cardsGL.render(t, dt);
  modal.render(t);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Modelos procedurales de plántulas y frutos — Plántulas Élite del Bajío
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- utilidades ---------- */
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const TAU = Math.PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- texturas procedurales (venas, sustrato) ---------- */
const texCache = new Map();
function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
const LEAF_TEX = {
  coty: { n: 4, vw: 0.45, c: 0.3 },
  dicot: { n: 8, vw: 1, c: 0.5 },
  lettuce: { n: 11, vw: 1.3, c: 0.75, blister: true },
  brassica: { n: 7, vw: 1.3, c: 0.65 },
  palmate: { palm: true, vw: 1.2, c: 0.55 },
};
function leafTextures(kind) {
  if (texCache.has(kind)) return texCache.get(kind);
  const cfg = LEAF_TEX[kind];
  const W = 256, H = 512;
  const [cc, x] = canvas2d(W, H), [bc, y] = canvas2d(W, H);
  const R = rng(kind.length * 977 + 13);
  x.fillStyle = '#f1f3ec'; x.fillRect(0, 0, W, H);
  y.fillStyle = '#808080'; y.fillRect(0, 0, W, H);
  // moteado de la lámina
  for (let i = 0; i < 1600; i++) {
    const px = R() * W, py = R() * H, rad = 1 + R() * 7, light = R() < 0.5;
    x.fillStyle = light ? 'rgba(255,255,240,0.07)' : 'rgba(30,55,15,0.07)';
    x.beginPath(); x.arc(px, py, rad, 0, TAU); x.fill();
    y.fillStyle = light ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    y.beginPath(); y.arc(px, py, rad, 0, TAU); y.fill();
  }
  const vein = (p0, c1, p1, w) => {
    for (const [ctx, col] of [[x, `rgba(250,255,232,${cfg.c})`], [y, 'rgba(60,60,60,0.9)']]) {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(c1[0], c1[1], p1[0], p1[1]); ctx.stroke();
    }
  };
  if (cfg.palm) {
    const ox = W / 2, oy = 4;
    [[W * 0.5, H], [W * 0.06, H * 0.78], [W * 0.94, H * 0.78], [0, H * 0.36], [W, H * 0.36]].forEach(([ex, ey], i) => {
      vein([ox, oy], [(ox + ex) / 2, (oy + ey) / 2 - 12], [ex, ey], (i ? 5 : 7) * cfg.vw);
      const ang0 = Math.atan2(ey - oy, ex - ox);
      for (let k = 1; k < 6; k++) {
        const t = k / 6, bx = ox + (ex - ox) * t, by = oy + (ey - oy) * t;
        for (const sd of [-1, 1]) {
          const a = ang0 + sd * 0.85, len = 36 + R() * 30;
          vein([bx, by], [bx + Math.cos(a) * len * 0.5, by + Math.sin(a) * len * 0.5 + 6], [bx + Math.cos(a) * len, by + Math.sin(a) * len + 14], 2 * cfg.vw);
        }
      }
    });
  } else {
    for (let i = 0; i < 20; i++) {
      const v0 = (i / 20) * H, v1 = ((i + 1) / 20) * H;
      vein([W / 2, v0], [W / 2, (v0 + v1) / 2], [W / 2, v1 + 1], (8 - i * 0.32) * cfg.vw);
    }
    for (let i = 0; i < cfg.n; i++) {
      const v = H * (0.04 + i * (0.9 / cfg.n)), w = (3.4 - i * 0.18) * cfg.vw;
      for (const sd of [-1, 1]) vein([W / 2, v], [W / 2 + sd * W * 0.22, v + H * 0.035], [W / 2 + sd * W * 0.48, v + H * 0.16], w);
    }
  }
  // red terciaria
  for (let i = 0; i < 600; i++) {
    const px = R() * W, py = R() * H, a = R() * TAU, l = 5 + R() * 14;
    x.strokeStyle = `rgba(250,255,232,${cfg.c * 0.22})`; y.strokeStyle = 'rgba(90,90,90,0.35)';
    for (const ctx of [x, y]) { ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); ctx.stroke(); }
  }
  if (cfg.blister)
    for (let i = 0; i < 280; i++) {
      const px = R() * W, py = R() * H, rad = 4 + R() * 9;
      const gr = y.createRadialGradient(px, py, 0, px, py, rad);
      gr.addColorStop(0, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      y.fillStyle = gr; y.beginPath(); y.arc(px, py, rad, 0, TAU); y.fill();
    }
  const map = new THREE.CanvasTexture(cc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const res = { map, bump: new THREE.CanvasTexture(bc) };
  texCache.set(kind, res);
  return res;
}
function soilTextures() {
  if (texCache.has('soil')) return texCache.get('soil');
  const S = 512;
  const [cc, x] = canvas2d(S, S), [bc, y] = canvas2d(S, S);
  const R = rng(4242);
  x.fillStyle = '#3d2a1a'; x.fillRect(0, 0, S, S);
  y.fillStyle = '#707070'; y.fillRect(0, 0, S, S);
  const cols = ['rgba(118,84,52,0.55)', 'rgba(72,50,31,0.7)', 'rgba(24,15,9,0.65)', 'rgba(150,112,70,0.35)', 'rgba(52,36,22,0.8)'];
  for (let i = 0; i < 3200; i++) {
    const px = R() * S, py = R() * S, a = R() * TAU, l = 4 + R() * 22, w = 0.6 + R() * 2;
    const cx = px + Math.cos(a) * l * 0.5 + (R() - 0.5) * 8, cy = py + Math.sin(a) * l * 0.5 + (R() - 0.5) * 8;
    x.strokeStyle = cols[Math.floor(R() * cols.length)]; x.lineWidth = w; x.lineCap = 'round';
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(cx, cy, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    y.strokeStyle = R() < 0.6 ? 'rgba(200,200,200,0.5)' : 'rgba(20,20,20,0.5)'; y.lineWidth = w;
    y.beginPath(); y.moveTo(px, py); y.quadraticCurveTo(cx, cy, px + Math.cos(a) * l, py + Math.sin(a) * l); y.stroke();
  }
  for (let i = 0; i < 900; i++) {
    const px = R() * S, py = R() * S, rad = 0.8 + R() * 2.2;
    x.fillStyle = 'rgba(12,8,5,0.8)'; x.beginPath(); x.arc(px, py, rad, 0, TAU); x.fill();
    y.fillStyle = 'rgba(0,0,0,0.7)'; y.beginPath(); y.arc(px, py, rad, 0, TAU); y.fill();
  }
  const map = new THREE.CanvasTexture(cc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  const res = { map, bump };
  texCache.set('soil', res);
  return res;
}

const matCache = new Map();
function mat(color, { rough = 0.55, gloss = 0, flat = false, side = THREE.DoubleSide, vc = false, sheen = 0, tex = null } = {}) {
  const key = [color, rough, gloss, flat, side, vc, sheen, tex].join('|');
  if (matCache.has(key)) return matCache.get(key);
  const t = tex ? leafTextures(tex) : null;
  const m = new THREE.MeshPhysicalMaterial({
    map: t?.map ?? null,
    bumpMap: t?.bump ?? null,
    bumpScale: tex === 'lettuce' || tex === 'brassica' ? 2.2 : 1.4,
    emissive: tex ? new THREE.Color('#183a0e') : new THREE.Color(0),
    emissiveIntensity: tex ? 0.35 : 0,
    color: vc ? 0xffffff : color,
    roughness: rough,
    metalness: 0,
    clearcoat: gloss,
    clearcoatRoughness: 0.35,
    sheen: sheen * 0.35,
    sheenColor: new THREE.Color('#e9f7c9'),
    sheenRoughness: 0.6,
    flatShading: flat,
    side,
    vertexColors: vc,
  });
  matCache.set(key, m);
  return m;
}

/* Tubo con radio variable a lo largo de una curva (tallos, peciolos, raíces, chiles) */
export function taperedTube(points, r0, r1, { radial = 8, segs = 20, profile, colors } = {}) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(segs, false);
  const pos = [], nor = [], idx = [], uv = [], col = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const N = frames.normals[i], B = frames.binormals[i];
    const r = profile ? profile(t, r0, r1) : r0 + (r1 - r0) * t;
    const cc = colors ? colors(t) : null;
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * TAU, c = Math.cos(a), s = Math.sin(a);
      const nx = N.x * c + B.x * s, ny = N.y * c + B.y * s, nz = N.z * c + B.z * s;
      pos.push(p.x + nx * r, p.y + ny * r, p.z + nz * r);
      nor.push(nx, ny, nz);
      uv.push(j / radial, t);
      if (cc) col.push(cc.r, cc.g, cc.b);
    }
  }
  for (let i = 0; i < segs; i++)
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.userData.curve = curve;
  return g;
}

/* Hoja paramétrica: largo sobre +Z, ancho sobre X, arriba +Y */
export function leafGeometry(o = {}) {
  const L = o.length ?? 1, W = o.width ?? 0.3, segs = o.segs ?? 28, cols = o.cols ?? 8;
  const sp = o.shapePow ?? 0.7, round = o.round ?? 1;
  const serr = o.serration ?? 0, sf = o.serrFreq ?? 10;
  const lobes = o.lobes ?? 0, ld = o.lobeDepth ?? 0, ls = o.lobeSharp ?? 1.5;
  const curl = o.curl ?? -0.15, fold = o.fold ?? 0.2, ruffle = o.ruffle ?? 0, rf = o.ruffleFreq ?? 7;
  const base = new THREE.Color(o.color ?? '#3f7a2e');
  const edge = o.edge ? new THREE.Color(o.edge) : base.clone().offsetHSL(0.015, 0.04, 0.1);
  const tip = base.clone().offsetHSL(0.02, 0.05, 0.05);
  // variación natural: asimetría, torsión y ondulación del borde
  const asym = (Math.random() - 0.5) * 0.22, twist = (Math.random() - 0.5) * 0.5;
  const wave = 0.6 + Math.random() * 0.8, wph = Math.random() * TAU;
  const pos = [], col = [], idx = [], uv = [];
  const c = new THREE.Color();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    let w = Math.sin(Math.PI * Math.pow(t, sp));
    w = Math.pow(Math.max(w, 0), round);
    if (serr) { const f = (t * sf) % 1; w *= 1 - serr * (1 - f) * Math.min(1, t * 5); }
    if (lobes) w *= 1 - ld * Math.pow(1 - Math.abs(Math.sin(lobes * Math.PI * t)), ls);
    w *= W;
    for (let j = 0; j <= cols; j++) {
      const s = -1 + (2 * j) / cols, as = Math.abs(s);
      const ws = w * (1 + asym * s);
      let y = curl * t * t * L + fold * as * ws + twist * s * ws * t;
      y += wave * 0.035 * L * as * as * Math.sin(t * 9 + wph + s * 2) * (1 - t * 0.5);
      if (ruffle) y += ruffle * L * as * as * Math.sin(t * rf * TAU + s * 3);
      pos.push(s * ws, y, t * L);
      uv.push((s + 1) / 2, t);
      c.copy(base).lerp(edge, as * 0.6).lerp(tip, t * 0.3);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < segs; i++)
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j, b = a + cols + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ---------- ensamblado ---------- */
function attach(parent, obj, pos, yaw, pitch, sway, amp = 0.05, roll = 0) {
  const pivot = new THREE.Group();
  pivot.position.copy(pos);
  pivot.rotation.y = yaw;
  const tilt = new THREE.Group();
  tilt.rotation.x = -pitch;
  tilt.rotation.z = roll;
  pivot.add(tilt);
  tilt.add(obj);
  parent.add(pivot);
  sway.push({ o: tilt, base: -pitch, ph: Math.random() * TAU, a: amp, sp: 0.9 + Math.random() * 0.8 });
  return pivot;
}
function leafMesh(opts, matOpts = {}) {
  const m = new THREE.Mesh(leafGeometry(opts), mat('#fff', { vc: true, rough: 0.5, tex: opts.tex ?? 'dicot', ...matOpts }));
  m.castShadow = true;
  return m;
}

/* Tricomas (pelillos) sobre un tallo */
const hairGeo = new THREE.CylinderGeometry(0.0016, 0.0005, 1, 3).translate(0, 0.5, 0);
function hairs(curve, r0, r1, n, len, color, r) {
  const m = new THREE.InstancedMesh(hairGeo, mat(color, { rough: 0.5, side: THREE.FrontSide }), n);
  const d = new THREE.Object3D(), up = V(0, 1, 0), ref = V(1, 0, 0.3).normalize();
  for (let i = 0; i < n; i++) {
    const t = 0.04 + r() * 0.94;
    const p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    const n1 = ref.clone().cross(tan).normalize(), n2 = tan.clone().cross(n1);
    const a = r() * TAU;
    const dir = n1.multiplyScalar(Math.cos(a)).add(n2.multiplyScalar(Math.sin(a)));
    d.position.copy(p).addScaledVector(dir, (r0 + (r1 - r0) * t) * 0.92);
    d.quaternion.setFromUnitVectors(up, dir.clone().addScaledVector(tan, 0.7).normalize());
    d.scale.set(1, len * (0.5 + r() * 0.9), 1);
    d.updateMatrix();
    m.setMatrixAt(i, d.matrix);
  }
  return m;
}
function withPetiole(blade, len, color, r = 0.012) {
  const g = new THREE.Group();
  const pet = new THREE.Mesh(
    taperedTube([V(0, 0, 0), V(0, len * 0.12, len * 0.5), V(0, len * 0.1, len)], r, r * 0.7, { radial: 6, segs: 8 }),
    mat(color, { rough: 0.6, side: THREE.FrontSide })
  );
  pet.castShadow = true;
  g.add(pet);
  blade.position.set(0, len * 0.1, len * 0.98);
  g.add(blade);
  return g;
}
function stem(r, h, r0, r1, color, leanAmt = 0.08, { base = null, hair = 0, hairLen = 0.03 } = {}) {
  const a = r() * TAU, lx = Math.cos(a) * leanAmt, lz = Math.sin(a) * leanAmt;
  const top = new THREE.Color(color).offsetHSL(0.01, 0.02, 0.06);
  const mid = new THREE.Color(color);
  const bot = base ? new THREE.Color(base) : mid.clone().offsetHSL(0, -0.05, -0.04);
  const tmp = new THREE.Color();
  const g = taperedTube([V(0, -0.02, 0), V(lx * 0.25, h * 0.35, lz * 0.25), V(lx * 0.7, h * 0.72, lz * 0.7), V(lx, h, lz)], r0, r1, {
    radial: 12, segs: 24,
    colors: (t) => (t < 0.35 ? tmp.copy(bot).lerp(mid, THREE.MathUtils.smoothstep(t, 0, 0.35)) : tmp.copy(mid).lerp(top, (t - 0.35) / 0.65)),
  });
  const m = new THREE.Mesh(g, mat('#fff', { vc: true, rough: 0.55, side: THREE.FrontSide, sheen: 0.4 }));
  m.castShadow = true;
  const grp = new THREE.Group();
  grp.add(m);
  if (hair) grp.add(hairs(g.userData.curve, r0, r1, hair, hairLen, '#dbe6c4', r));
  return { mesh: grp, curve: g.userData.curve };
}
function cotyledons(parent, p, len, wid, color, sway, r, extra = {}) {
  const a = r() * TAU;
  for (const k of [0, Math.PI]) {
    const m = leafMesh({ length: len, width: wid, shapePow: 0.55, round: 0.6, curl: -0.12, fold: 0.12, color, segs: 16, cols: 6, tex: 'coty', ...extra });
    attach(parent, m, p, a + k, 0.28 + r() * 0.12, sway, 0.04);
  }
}

/* Cepellón de sustrato (turba, perlita, vermiculita) con raíces blancas */
function makePlug(r, { roots = true } = {}) {
  const g = new THREE.Group();
  // caja redondeada → pirámide truncada (forma de la cavidad de la charola)
  let geo = new THREE.BoxGeometry(1, 1, 1, 14, 14, 14);
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  geo = mergeVertices(geo);
  const p = geo.attributes.position;
  const rr = 0.13, inner = 0.5 - rr, v = new THREE.Vector3(), cl = new THREE.Vector3();
  const uvs = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    cl.set(THREE.MathUtils.clamp(v.x, -inner, inner), THREE.MathUtils.clamp(v.y, -inner, inner), THREE.MathUtils.clamp(v.z, -inner, inner));
    v.sub(cl);
    if (v.lengthSq() > 0) v.normalize().multiplyScalar(rr);
    v.add(cl);
    let x = v.x * 0.6, y = v.y * 0.7, z = v.z * 0.6;
    const k = (y + 0.35) / 0.7, sc = 0.62 + 0.38 * k;
    const n = Math.sin(x * 23 + z * 17 + y * 31) * 0.01 + Math.sin(x * 61 - z * 47 + y * 13) * 0.006;
    x *= sc * (1 + n); z *= sc * (1 + n);
    if (y > 0.3) y += Math.sin(x * 40) * Math.cos(z * 37) * 0.008 + Math.sin(i * 12.9898) * 0.004;
    y -= 0.35;
    p.setXYZ(i, x, y, z);
    if (y > -0.03) uvs.push(x * 1.4 + 0.5, z * 1.4 + 0.5);
    else uvs.push((Math.atan2(z, x) / TAU + 0.5) * 2.2, y * 1.3);
  }
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  const st = soilTextures();
  const soil = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: st.map, bumpMap: st.bump, bumpScale: 3, roughness: 1, color: '#d8cfc6' }));
  soil.receiveShadow = true;
  soil.castShadow = true;
  g.add(soil);

  const count = 46;
  const perl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.016, 0), mat('#efece4', { rough: 0.75, flat: true, side: THREE.FrontSide }), count);
  const verm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.012, 0), mat('#b08a4a', { rough: 0.4, gloss: 0.6, flat: true, side: THREE.FrontSide }), 18);
  const d = new THREE.Object3D();
  const place = (mesh, i) => {
    const face = r();
    if (face < 0.45) d.position.set((r() - 0.5) * 0.4, 0.004, (r() - 0.5) * 0.4);
    else {
      const y = -0.08 - r() * 0.52, k = (y + 0.7) / 0.7, half = 0.3 * (0.62 + 0.38 * k) + 0.002;
      const side = Math.floor(r() * 4), u = (r() - 0.5) * 1.4 * half;
      d.position.set(side === 0 ? half : side === 1 ? -half : u, y, side === 2 ? half : side === 3 ? -half : u);
    }
    d.rotation.set(r() * 6, r() * 6, r() * 6);
    d.scale.setScalar(0.6 + r() * 0.9);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  };
  for (let i = 0; i < count; i++) place(perl, i);
  for (let i = 0; i < 18; i++) place(verm, i);
  g.add(perl, verm);

  if (roots) {
    const rootMat = mat('#f1ead6', { rough: 0.55, sheen: 0.6, side: THREE.FrontSide });
    // raíces que envuelven las paredes del cepellón (señal de buen enraizamiento)
    const halfAt = (y) => 0.3 * (0.62 + 0.38 * ((y + 0.7) / 0.7)) + 0.004;
    for (let side = 0; side < 4; side++) {
      const nRoots = 2 + Math.floor(r() * 3);
      for (let j = 0; j < nRoots; j++) {
        let u = (r() - 0.5) * 1.2, y = -0.12 - r() * 0.25;
        const pts = [];
        while (y > -0.64) {
          const h = halfAt(y);
          const a = u * h * 0.75;
          pts.push(side === 0 ? V(h, y, a) : side === 1 ? V(-h, y, a) : side === 2 ? V(a, y, h) : V(a, y, -h));
          y -= 0.06 + r() * 0.04;
          u = THREE.MathUtils.clamp(u + (r() - 0.5) * 0.35, -0.9, 0.9);
        }
        const last = pts[pts.length - 1];
        pts.push(V(last.x * 0.85, -0.7, last.z * 0.85), V(last.x * 0.9 + (r() - 0.5) * 0.1, -0.78 - r() * 0.15, last.z * 0.9 + (r() - 0.5) * 0.1));
        if (pts.length >= 3) g.add(new THREE.Mesh(taperedTube(pts, 0.007, 0.003, { radial: 5, segs: pts.length * 5 }), rootMat));
      }
    }
    for (let i = 0; i < 11; i++) {
      const a = r() * TAU, rad = r() * 0.16;
      const sx = Math.cos(a) * rad, sz = Math.sin(a) * rad;
      const len = 0.35 + r() * 0.75;
      const pts = [V(sx, -0.66, sz)];
      let x = sx, z = sz;
      for (let k = 1; k <= 5; k++) {
        x += (r() - 0.5) * 0.12 + sx * 0.25;
        z += (r() - 0.5) * 0.12 + sz * 0.25;
        pts.push(V(x, -0.66 - (len * k) / 5, z));
      }
      const m = new THREE.Mesh(taperedTube(pts, 0.014, 0.002, { radial: 5, segs: 14 }), rootMat);
      g.add(m);
      // raicillas laterales
      if (r() < 0.7) {
        const c = m.geometry.userData.curve, t0 = 0.3 + r() * 0.4, p0 = c.getPointAt(t0);
        const b = r() * TAU;
        const p1 = V(p0.x + Math.cos(b) * 0.12, p0.y - 0.08, p0.z + Math.sin(b) * 0.12);
        const p2 = V(p0.x + Math.cos(b) * 0.2, p0.y - 0.22, p0.z + Math.sin(b) * 0.2);
        g.add(new THREE.Mesh(taperedTube([p0, p1, p2], 0.006, 0.0015, { radial: 4, segs: 8 }), rootMat));
      }
    }
  }
  return g;
}

/* ---------- especies ---------- */
const PEPPER = {
  serrano: { h: 0.95, L: 0.62, W: 0.15, leaf: '#2e6a28', stem: '#47803a', gloss: 0.7, n: 6 },
  poblano: { h: 0.9, L: 0.74, W: 0.21, leaf: '#245a22', stem: '#3f7434', gloss: 0.8, n: 6 },
  guero: { h: 0.9, L: 0.6, W: 0.16, leaf: '#5c9a35', stem: '#6d9c3d', gloss: 0.5, n: 6 },
  morron: { h: 1.0, L: 0.76, W: 0.23, leaf: '#33722c', stem: '#4b8238', gloss: 0.8, n: 6, ruffle: 0.012 },
  tomate: { h: 1.0, L: 0.6, W: 0.2, leaf: '#4b8d33', stem: '#6a6a3a', gloss: 0.15, n: 6, serr: 0.28, sf: 4, sp: 0.5 },
};

function buildPepper(key, r, g, sway) {
  const P = PEPPER[key];
  const h = P.h * (0.9 + r() * 0.2);
  const s = stem(r, h, 0.034, 0.016, P.stem, 0.08, key === 'tomate' ? { base: '#5e3f58', hair: 50, hairLen: 0.02 } : {});
  g.add(s.mesh);
  cotyledons(g, s.curve.getPointAt(0.5), 0.36, 0.06, key === 'tomate' ? '#5a9a3a' : '#3f8030', sway, r);
  const n = P.n;
  let yaw = r() * TAU;
  for (let k = 0; k < n; k++) {
    const f = k / (n - 1);
    const t = 0.6 + f * 0.4;
    const sc = 1 - 0.55 * Math.pow(f, 1.6);
    const m = leafMesh(
      { length: P.L * sc, width: P.W * sc, shapePow: P.sp ?? 0.62, curl: -0.18 + f * 0.1, fold: 0.22, serration: P.serr ?? 0, serrFreq: P.sf ?? 10, ruffle: P.ruffle ?? 0, color: P.leaf },
      { gloss: P.gloss, rough: 0.42 }
    );
    attach(g, withPetiole(m, 0.06 * sc, P.stem, 0.009), s.curve.getPointAt(t), yaw, 0.3 + f * 0.75, sway, 0.05);
    yaw += 2.4 + (r() - 0.5) * 0.3;
  }
}

function compoundLeaf(r, L, color, stemColor) {
  const g = new THREE.Group();
  const rach = taperedTube([V(0, 0, 0), V(0, 0.08 * L, 0.4 * L), V(0, 0.04 * L, 0.75 * L), V(0, -0.06 * L, L)], 0.012, 0.005, { radial: 6, segs: 12 });
  const rm = new THREE.Mesh(rach, mat(stemColor, { rough: 0.6, side: THREE.FrontSide, sheen: 0.5 }));
  rm.castShadow = true;
  g.add(rm);
  const c = rach.userData.curve;
  const lf = (len, wid) => leafMesh({ length: len, width: wid, shapePow: 0.55, serration: 0.3, serrFreq: 6, curl: -0.12, fold: 0.28, color, segs: 20, cols: 6 }, { rough: 0.55, sheen: 0.5 });
  const pairs = [0.32, 0.58, 0.8];
  pairs.forEach((t, i) => {
    const p = c.getPointAt(t), sz = 0.22 + i * 0.03;
    for (const side of [-1, 1]) {
      const pv = new THREE.Group();
      pv.position.copy(p);
      pv.rotation.y = side * (1.05 - i * 0.12);
      const m = lf(sz * L * 1.15, 0.085 * L);
      m.rotation.x = -0.1;
      m.rotation.z = side * 0.25;
      pv.add(m);
      g.add(pv);
    }
  });
  const term = lf(0.34 * L, 0.11 * L);
  term.position.copy(c.getPointAt(1));
  term.rotation.x = 0.15;
  g.add(term);
  return g;
}

function buildTomato(r, g, sway) {
  const h = 1.05 * (0.9 + r() * 0.2);
  const s = stem(r, h, 0.042, 0.02, '#6b9842', 0.08, { base: '#5d4560', hair: 260, hairLen: 0.035 });
  g.add(s.mesh);
  cotyledons(g, s.curve.getPointAt(0.48), 0.42, 0.045, '#4f8f35', sway, r);
  let yaw = r() * TAU;
  const n = 4;
  for (let k = 0; k < n; k++) {
    const f = k / (n - 1);
    const L = 0.9 * (1 - 0.5 * Math.pow(f, 1.4));
    attach(g, compoundLeaf(r, L, '#3b7a2b', '#6b9842'), s.curve.getPointAt(0.6 + f * 0.4), yaw, 0.45 + f * 0.6, sway, 0.06);
    yaw += 2.4 + (r() - 0.5) * 0.3;
  }
}

function buildLettuce(r, g, sway, { n = 11, scale = 1 } = {}) {
  let yaw = r() * TAU;
  for (let k = 0; k < n; k++) {
    const f = k / (n - 1);
    const sc = (1 - 0.45 * f) * scale;
    const m = leafMesh(
      { length: 0.78 * sc, width: 0.33 * sc, shapePow: 0.42, round: 0.7, curl: -0.28 + f * 0.2, fold: 0.35, ruffle: 0.055, ruffleFreq: 6, serration: 0.05, serrFreq: 16, color: '#86bd45', edge: '#b9de6c', tex: 'lettuce', segs: 32, cols: 10 },
      { rough: 0.45, gloss: 0.3, sheen: 0.3 }
    );
    attach(g, m, V(0, 0.02 + f * 0.04, 0), yaw, 0.38 + f * 0.95, sway, 0.035);
    yaw += 2.39996;
  }
}

function buildBroccoli(r, g, sway) {
  const h = 0.48 * (0.9 + r() * 0.2);
  const s = stem(r, h, 0.036, 0.022, '#86a08d', 0.04, { base: '#7a6684' });
  g.add(s.mesh);
  cotyledons(g, s.curve.getPointAt(0.55), 0.22, 0.11, '#6c9a7c', sway, r, { shapePow: 0.45, round: 0.45 });
  let yaw = r() * TAU;
  const n = 4;
  for (let k = 0; k < n; k++) {
    const f = k / (n - 1);
    const sc = 1 - 0.45 * f;
    const blade = leafMesh(
      { length: 0.55 * sc, width: 0.22 * sc, shapePow: 0.55, lobes: 3, lobeDepth: 0.32, lobeSharp: 2, serration: 0.12, serrFreq: 9, curl: -0.12, fold: 0.3, color: '#5b8a78', edge: '#7aa595', tex: 'brassica' },
      { rough: 0.35, gloss: 0.35, sheen: 0.8 }
    );
    attach(g, withPetiole(blade, 0.32 * sc, '#8fae9a', 0.014), s.curve.getPointAt(0.75 + f * 0.25), yaw, 0.75 + f * 0.35, sway, 0.05);
    yaw += 2.4;
  }
}

function tendril(from, dir, color) {
  const pts = [from.clone()];
  const out = from.clone().add(dir.clone().multiplyScalar(0.25)).add(V(0, 0.12, 0));
  pts.push(from.clone().lerp(out, 0.5).add(V(0, 0.08, 0)), out);
  const side = V(-dir.z, 0, dir.x);
  for (let i = 1; i <= 26; i++) {
    const a = i * 0.55, rad = 0.05 * (1 - i / 34);
    pts.push(out.clone().add(dir.clone().multiplyScalar(i * 0.006)).add(side.clone().multiplyScalar(Math.cos(a) * rad)).add(V(0, Math.sin(a) * rad, 0)));
  }
  const m = new THREE.Mesh(taperedTube(pts, 0.008, 0.003, { radial: 5, segs: 70 }), mat(color, { rough: 0.5, side: THREE.FrontSide }));
  m.castShadow = true;
  return m;
}

function buildCucurbit(key, r, g, sway) {
  const sandia = key === 'sandia';
  const h = 0.42 * (0.9 + r() * 0.2);
  const s = stem(r, h, 0.055, 0.042, '#7ea54b', 0.05, { hair: 200, hairLen: 0.03 });
  g.add(s.mesh);
  cotyledons(g, s.curve.getPointAt(0.82), 0.42, 0.14, sandia ? '#4a8a3a' : '#4f9137', sway, r, { shapePow: 0.5, round: 0.5 });
  const top = s.curve.getPointAt(1);
  let yaw = r() * TAU + Math.PI / 2;
  const leaves = [1, 0.72, 0.35];
  leaves.forEach((sc, k) => {
    const blade = sandia
      ? leafMesh({ length: 0.72 * sc, width: 0.36 * sc, shapePow: 0.42, lobes: 3, lobeDepth: 0.62, lobeSharp: 2.5, serration: 0.08, serrFreq: 14, curl: -0.15, fold: 0.18, color: '#3e7536', edge: '#5d8f4a', tex: 'palmate', segs: 40 }, { rough: 0.5, sheen: 0.7 })
      : leafMesh({ length: 0.7 * sc, width: 0.4 * sc, shapePow: 0.36, lobes: 2, lobeDepth: 0.16, lobeSharp: 3, serration: 0.07, serrFreq: 12, curl: -0.12, fold: 0.15, color: '#3f8030', edge: '#5a9a3e', tex: 'palmate' }, { rough: 0.55, sheen: 0.8 });
    attach(g, withPetiole(blade, 0.36 * sc, '#86ad55', 0.016), top, yaw, 0.55 + k * 0.35, sway, 0.05);
    yaw += 2.5;
  });
  const dir = V(Math.cos(yaw), 0, Math.sin(yaw));
  g.add(tendril(top, dir, '#93bd5c'));
}

function buildOnion(r, g, sway) {
  const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 14), mat('#e7e2c2', { rough: 0.4, gloss: 0.3, side: THREE.FrontSide }));
  sheath.position.y = 0.06;
  g.add(sheath);
  const n = 5;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU + r() * 0.5;
    const dx = Math.cos(a), dz = Math.sin(a);
    const H = 1.05 + r() * 0.6;
    const lean = 0.08 + r() * 0.2;
    const flag = k === 0;
    const pts = flag
      ? [V(0, 0, 0), V(dx * 0.05, 0.45, dz * 0.05), V(dx * 0.18, 0.85, dz * 0.18), V(dx * 0.42, 0.98, dz * 0.42), V(dx * 0.6, 0.78, dz * 0.6)]
      : [V(0, 0, 0), V(dx * lean * 0.1, H * 0.4, dz * lean * 0.1), V(dx * lean * 0.45, H * 0.78, dz * lean * 0.45), V(dx * lean * 1.1, H, dz * lean * 1.1)];
    const geo = taperedTube(pts, 0.03, 0.006, { radial: 10, segs: 28, profile: (t, a0, a1) => a0 + (a1 - a0) * Math.pow(t, 2.2) });
    const m = new THREE.Mesh(geo, mat(k % 2 ? '#4c8c46' : '#55964c', { rough: 0.35, gloss: 0.45, sheen: 0.4, side: THREE.FrontSide }));
    m.castShadow = true;
    const holder = new THREE.Group();
    holder.add(m);
    attach(g, holder, V(0, 0.08, 0), 0, 0, sway, 0.025, 0);
  }
}

export const SPECIES_KEYS = ['jitomate', 'tomate', 'cebollin', 'serrano', 'poblano', 'guero', 'morron', 'brocoli', 'lechuga', 'pepino', 'sandia'];

/* Construye plántula completa con cepellón */
export function buildSeedling(key, seed = 1, { plug = true, roots = true } = {}) {
  const r = rng(seed * 9301 + key.length * 49297);
  const root = new THREE.Group();
  const plant = new THREE.Group();
  const sway = [];
  switch (key) {
    case 'jitomate': buildTomato(r, plant, sway); break;
    case 'tomate': case 'serrano': case 'poblano': case 'guero': case 'morron': buildPepper(key, r, plant, sway); break;
    case 'cebollin': buildOnion(r, plant, sway); break;
    case 'brocoli': buildBroccoli(r, plant, sway); break;
    case 'lechuga': buildLettuce(r, plant, sway); break;
    case 'pepino': case 'sandia': buildCucurbit(key, r, plant, sway); break;
  }
  root.add(plant);
  if (plug) root.add(makePlug(r, { roots }));
  root.userData.plant = plant;
  root.userData.update = (t, k = 1) => {
    for (const s of sway) s.o.rotation.x = s.base + Math.sin(t * s.sp + s.ph) * s.a * k;
  };
  return root;
}

/* ---------- frutos / cosecha ---------- */
function calyx(n, size, y, color = '#3c7a2c') {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const m = leafMesh({ length: size, width: size * 0.22, shapePow: 0.5, curl: 0.05, fold: 0.1, color, segs: 10, cols: 4 }, { rough: 0.6 });
    const pv = new THREE.Group();
    pv.rotation.y = (i / n) * TAU;
    m.rotation.x = 0.35;
    pv.add(m);
    g.add(pv);
  }
  const st = new THREE.Mesh(taperedTube([V(0, 0, 0), V(0.01, 0.08, 0), V(0.05, 0.15, 0)], 0.025, 0.018, { radial: 8, segs: 6 }), mat('#4c7f33', { rough: 0.6, side: THREE.FrontSide }));
  g.add(st);
  g.position.y = y;
  return g;
}

function pepperPod({ len, r0, color, flat = 1, curve = 0.15, tipR = 0.02, wrinkle = 0 }) {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 5; i++) {
    const t = i / 5;
    pts.push(V(Math.sin(t * Math.PI * 0.7) * curve, -t * len, 0));
  }
  const geo = taperedTube(pts, r0, tipR, {
    radial: 28, segs: 36,
    profile: (t, a, b) => (t < 0.08 ? a * (0.75 + 0.25 * Math.sin((t / 0.08) * Math.PI * 0.5)) : a + (b - a) * Math.pow((t - 0.08) / 0.92, 1.6)),
  });
  if (wrinkle) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + Math.sin(Math.atan2(z, x) * 3 + y * 6) * wrinkle;
      p.setXYZ(i, x * k, y, z * k);
    }
    geo.computeVertexNormals();
  }
  const m = new THREE.Mesh(geo, mat(color, { rough: 0.22, gloss: 1, side: THREE.FrontSide }));
  m.scale.z = flat;
  m.castShadow = true;
  g.add(m);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r0 * 0.98, 24, 12, 0, TAU, 0, Math.PI / 2), mat(color, { rough: 0.22, gloss: 1, side: THREE.FrontSide }));
  cap.scale.set(1, 0.35, flat);
  g.add(cap);
  const cx = calyx(5, r0 * 0.9, r0 * 0.08, '#3d6e2a');
  g.add(cx);
  g.position.y = len * 0.5;
  return g;
}

function stripeTexture() {
  const W = 512, H = 256;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(W, H);
  const dark = [28, 70, 30], light = [126, 176, 84];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const v = Math.sin((x / W) * TAU * 9 + Math.sin((y / H) * Math.PI * 7 + x * 0.02) * 0.7 + Math.sin(y * 0.3) * 0.08);
      const n = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      let k = v > -0.1 ? 0 : 1;
      k = Math.min(1, Math.max(0, k + n * 0.15));
      const i = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) img.data[i + c] = dark[c] * (1 - k) + light[c] * k;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildHarvest(key) {
  const g = new THREE.Group();
  const r = rng(7);
  switch (key) {
    case 'jitomate': {
      const geo = new THREE.SphereGeometry(0.5, 64, 40);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const k = 1 + 0.045 * Math.cos(Math.atan2(z, x) * 5) * (1 - Math.abs(y) / 0.5);
        p.setXYZ(i, x * k, y * 0.8, z * k);
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat('#d22b1d', { rough: 0.28, gloss: 1, side: THREE.FrontSide }));
      m.castShadow = true;
      g.add(m, calyx(5, 0.26, 0.38));
      break;
    }
    case 'tomate': {
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 48, 32), mat('#a9c94a', { rough: 0.3, gloss: 0.8, side: THREE.FrontSide })));
      const hg = new THREE.SphereGeometry(0.56, 48, 32, 0.6, TAU - 1.5);
      const p = hg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const k = (1 + 0.1 * Math.cos(Math.atan2(z, x) * 5)) * (1 - Math.max(0, y) * 0.9);
        p.setXYZ(i, x * k, y * 1.05 + 0.05, z * k);
      }
      hg.computeVertexNormals();
      const husk = new THREE.Mesh(hg, new THREE.MeshPhysicalMaterial({ color: '#e4dca0', roughness: 0.75, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, sheen: 1, sheenColor: new THREE.Color('#fff8d8') }));
      g.add(husk, calyx(0, 0, 0.6));
      break;
    }
    case 'serrano': g.add(pepperPod({ len: 1.0, r0: 0.13, color: '#2e7a25', curve: 0.12 })); break;
    case 'guero': g.add(pepperPod({ len: 1.0, r0: 0.19, color: '#e6d96c', curve: 0.1, tipR: 0.03 })); break;
    case 'poblano': g.add(pepperPod({ len: 1.3, r0: 0.32, color: '#173f18', flat: 0.62, curve: 0.18, tipR: 0.04, wrinkle: 0.05 })); break;
    case 'morron': {
      const prof = [[0.001, -0.5], [0.18, -0.52], [0.36, -0.46], [0.47, -0.25], [0.5, 0.05], [0.48, 0.3], [0.38, 0.44], [0.16, 0.47], [0.08, 0.4], [0.001, 0.4]].map(([x, y]) => new THREE.Vector2(x, y));
      const geo = new THREE.LatheGeometry(prof, 64);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const ph = Math.atan2(z, x);
        const k = 1 + 0.11 * Math.cos(ph * 4);
        p.setXYZ(i, x * k, y + (y < -0.4 ? 0.05 * Math.cos(ph * 4) : 0), z * k);
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat('#c51d14', { rough: 0.18, gloss: 1, side: THREE.DoubleSide }));
      m.castShadow = true;
      const st = new THREE.Mesh(taperedTube([V(0, 0.38, 0), V(0.02, 0.55, 0), V(0.1, 0.68, 0)], 0.055, 0.04, { radial: 10, segs: 8 }), mat('#4a7c2f', { rough: 0.5, side: THREE.FrontSide }));
      g.add(m, st);
      break;
    }
    case 'brocoli': {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.7, 16), mat('#8ab568', { rough: 0.5, side: THREE.FrontSide }));
      stalk.position.y = -0.3;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.47, 32, 16, 0, TAU, 0, Math.PI / 2), mat('#2c5527', { rough: 0.9, side: THREE.FrontSide }));
      dome.scale.y = 0.75;
      const N = 420;
      const flor = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.06, 1), mat('#3b6b35', { rough: 0.85, flat: true, side: THREE.FrontSide }), N);
      const d = new THREE.Object3D();
      for (let i = 0; i < N; i++) {
        const y = 1 - (i / (N - 1)) * 0.95, rad = Math.sqrt(1 - y * y), th = i * 2.39996;
        const bump = 0.5 + 0.04 * Math.sin(th * 5) * Math.cos(y * 9);
        d.position.set(Math.cos(th) * rad * bump, y * bump * 0.75, Math.sin(th) * rad * bump);
        d.scale.setScalar(0.7 + r() * 0.7);
        d.rotation.set(r() * 6, r() * 6, 0);
        d.updateMatrix();
        flor.setMatrixAt(i, d.matrix);
      }
      flor.castShadow = true;
      g.add(stalk, dome, flor);
      g.position.y = 0.15;
      break;
    }
    case 'lechuga': {
      const sw = [];
      buildLettuce(r, g, sw, { n: 22, scale: 1.25 });
      g.position.y = -0.35;
      g.userData.update = (t) => sw.forEach((s) => (s.o.rotation.x = s.base + Math.sin(t * s.sp + s.ph) * s.a));
      break;
    }
    case 'cebollin': {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU, x = Math.cos(a) * 0.08, z = Math.sin(a) * 0.08;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), mat('#f2eedc', { rough: 0.35, gloss: 0.5, side: THREE.FrontSide }));
        bulb.scale.y = 1.4;
        bulb.position.set(x, -0.55, z);
        const leaf = new THREE.Mesh(
          taperedTube([V(x, -0.5, z), V(x * 1.3, 0.1, z * 1.3), V(x * 2.4, 0.7, z * 2.4), V(x * 3.5 + 0.05, 1.0, z * 3.5)], 0.045, 0.01, { radial: 12, segs: 30, profile: (t, a0, a1) => a0 + (a1 - a0) * t * t }),
          mat(i % 2 ? '#4f9446' : '#5aa04e', { rough: 0.3, gloss: 0.5, side: THREE.FrontSide })
        );
        g.add(bulb, leaf);
      }
      g.position.y = -0.1;
      break;
    }
    case 'pepino': {
      const geo = new THREE.CapsuleGeometry(0.2, 1.1, 12, 40);
      const p = geo.attributes.position;
      const col = [];
      const dk = new THREE.Color('#1f4d1a'), lt = new THREE.Color('#6a9a44'), c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const ph = Math.atan2(z, x);
        const h = Math.sin(i * 91.17) * 0.5 + 0.5;
        const k = 1 + (h > 0.93 ? 0.06 : 0) + 0.02 * Math.cos(ph * 6);
        p.setXYZ(i, x * k, y, z * k);
        c.copy(dk).lerp(lt, Math.pow(0.5 + 0.5 * Math.sin(ph * 8 + y * 0.5), 3) * 0.45 + Math.max(0, -y) * 0.15);
        col.push(c.r, c.g, c.b);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat('#fff', { vc: true, rough: 0.4, gloss: 0.6, side: THREE.FrontSide }));
      m.rotation.z = Math.PI / 2 - 0.25;
      m.castShadow = true;
      g.add(m);
      break;
    }
    case 'sandia': {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 64, 48), new THREE.MeshPhysicalMaterial({ map: stripeTexture(), roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.3 }));
      m.scale.set(1, 1.35, 1);
      m.rotation.z = Math.PI / 2;
      m.castShadow = true;
      const nub = new THREE.Mesh(taperedTube([V(0.72, 0, 0), V(0.8, 0.04, 0), V(0.86, 0.1, 0.03)], 0.03, 0.02, { radial: 8, segs: 6 }), mat('#7a8f45', { rough: 0.6, side: THREE.FrontSide }));
      g.add(m, nub);
      break;
    }
  }
  return g;
}

/* Charola germinadora con plántulas mixtas (escena principal) */
export function buildTray(cols, rows, keys, seed = 3) {
  const g = new THREE.Group();
  const r = rng(seed);
  const pitch = 0.72;
  const W = cols * pitch, D = rows * pitch;
  const trayMat = mat('#121815', { rough: 0.45, gloss: 0.4, side: THREE.FrontSide });
  const wallsX = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.72, D + 0.05), trayMat, cols + 1);
  const wallsZ = new THREE.InstancedMesh(new THREE.BoxGeometry(W + 0.05, 0.72, 0.05), trayMat, rows + 1);
  const d = new THREE.Object3D();
  for (let i = 0; i <= cols; i++) { d.position.set(-W / 2 + i * pitch, -0.34, 0); d.updateMatrix(); wallsX.setMatrixAt(i, d.matrix); }
  for (let i = 0; i <= rows; i++) { d.position.set(0, -0.34, -D / 2 + i * pitch); d.updateMatrix(); wallsZ.setMatrixAt(i, d.matrix); }
  wallsX.receiveShadow = wallsZ.receiveShadow = true;
  const body = new THREE.Mesh(new THREE.BoxGeometry(W + 0.32, 0.72, D + 0.32), trayMat);
  body.position.y = -0.4;
  body.receiveShadow = true;
  g.add(wallsX, wallsZ, body);
  const seedlings = [];
  let i = 0;
  for (let cz = 0; cz < rows; cz++)
    for (let cx = 0; cx < cols; cx++) {
      const key = keys[i++ % keys.length];
      const s = buildSeedling(key, Math.floor(r() * 1e6), { roots: false });
      s.position.set(-W / 2 + pitch * (cx + 0.5), 0.005, -D / 2 + pitch * (cz + 0.5));
      s.rotation.y = r() * TAU;
      s.scale.setScalar(0.95 + r() * 0.1);
      g.add(s);
      seedlings.push(s);
    }
  g.userData.seedlings = seedlings;
  return g;
}

// Interfaz sin Three.js: tarjetas, filtros, cotizador, menú y animaciones.
// Se ejecuta en cuanto carga data.js, sin esperar a que bajen los modelos 3D.
import { CROPS, GROUPS, WHATSAPP } from './data.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

export function waUrl(text) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
}

/* ============ animaciones de entrada ============ */
function countUp(el) {
  const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / 1600);
    el.textContent = (to * (1 - Math.pow(1 - k, 3))).toFixed(dec);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const io = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      if (e.target.id === 'chart') $$('i', e.target).forEach((b, i) => setTimeout(() => (b.style.height = `calc(${b.dataset.h}% - 30px)`), i * 60));
      $$('[data-count]', e.target).forEach(countUp);
      io.unobserve(e.target);
    }),
  { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
);

/* ============ gráfica de temporada ============ */
const chart = $('#chart');
if (chart) {
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const lvl = [0.75, 0.75, 1, 1, 1, 0.6, 0.42, 0.75, 0.75, 1, 0.75, 0.6]; // muy alta / alta / media-alta / media
  const now = new Date().getMonth();
  chart.innerHTML = months
    .map((m, i) => `<div class="bar${lvl[i] === 1 ? ' peak' : ''}${i === now ? ' now' : ''}" title="${m}"><i data-h="${lvl[i] * 100}"></i><span>${m}</span></div>`)
    .join('');
}

/* ============ catálogo ============ */
export const grid = $('#grid');
// En el inicio solo se muestran los destacados (data-featured); en catalogo.html, todos.
const featured = grid.dataset.featured?.split(',');
const shown = featured ? featured.map((k) => CROPS.find((c) => c.key === k)) : CROPS;
shown.forEach((c, i) => {
  const el = document.createElement('article');
  el.className = 'card reveal';
  el.dataset.key = c.key;
  el.dataset.group = c.group;
  el.style.transitionDelay = `${(i % 4) * 0.08}s`;
  el.innerHTML = `
    ${featured ? '' : `<span class="idx">${String(CROPS.indexOf(c) + 1).padStart(2, '0')}</span>`}
    <span class="badge">${GROUPS[c.group]}</span>
    <div class="view"></div>
    <div class="body">
      <h3>${c.name}</h3>
      <p class="sci">${c.sci}</p>
      <div class="chips"><span>${c.days} días a trasplante</span><span>Charola de ${c.tray}</span></div>
      <div class="row">
        <span class="price">Precio <b>a cotización</b></span>
        <button class="add" aria-label="Agregar ${c.name} a la cotización">＋</button>
      </div>
    </div>`;
  grid.appendChild(el);
});

const filters = $('#filters');
if (filters)
  [['all', 'Todos'], ...Object.entries(GROUPS)].forEach(([k, label], i) => {
    const b = document.createElement('button');
    b.textContent = label;
    if (!i) b.classList.add('on');
    b.onclick = () => {
      $$('button', filters).forEach((x) => x.classList.toggle('on', x === b));
      $$('.card', grid).forEach((card) => card.classList.toggle('hidden', k !== 'all' && card.dataset.group !== k));
    };
    filters.appendChild(b);
  });

$$('.reveal, .steps li').forEach((el) => io.observe(el));
requestAnimationFrame(() => $$('.hero .reveal').forEach((el) => el.classList.add('in')));

/* ============ WhatsApp y cotización ============ */
$$('.wa-link').forEach((a) => {
  a.href = waUrl(a.dataset.msg);
  a.target = '_blank';
  a.rel = 'noopener';
});

let toastT;
export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2200);
}

export const cart = (() => {
  let items = [];
  try { items = JSON.parse(localStorage.getItem('peb-cart') || '[]'); } catch { items = []; }
  const list = $('#cartList'), empty = $('#cartEmpty'), count = $('#cartCount'), drawer = $('#drawer');
  const save = () => { try { localStorage.setItem('peb-cart', JSON.stringify(items)); } catch {} };
  function draw() {
    list.innerHTML = '';
    items.forEach((it, i) => {
      const c = CROPS.find((x) => x.key === it.key);
      const li = document.createElement('li');
      li.innerHTML = `<div><b>${c.name}</b><small>${c.tray}</small></div>
        <input type="number" min="100" step="100" value="${it.qty}" aria-label="Cantidad de plántulas de ${c.name}" />
        <button class="rm" aria-label="Quitar ${c.name}">✕</button>`;
      $('input', li).addEventListener('change', (e) => { it.qty = Math.max(100, +e.target.value || 100); save(); });
      $('.rm', li).addEventListener('click', () => { items.splice(i, 1); save(); draw(); });
      list.appendChild(li);
    });
    empty.style.display = items.length ? 'none' : 'block';
    count.textContent = items.length;
    $$('.card').forEach((card) => $('.add', card).classList.toggle('in', items.some((x) => x.key === card.dataset.key)));
  }
  function add(key, qty = 5000) {
    const ex = items.find((x) => x.key === key);
    if (ex) ex.qty = qty;
    else items.push({ key, qty });
    save();
    draw();
    count.classList.remove('bump');
    void count.offsetWidth;
    count.classList.add('bump');
    toast(`${CROPS.find((x) => x.key === key).name} agregado a tu cotización`);
  }
  function openDrawer() { drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); document.body.classList.add('lock'); }
  function closeDrawer() { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); document.body.classList.remove('lock'); }
  $('#openCart').addEventListener('click', openDrawer);
  $$('[data-dclose]').forEach((b) => b.addEventListener('click', closeDrawer));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
  $('#cartForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (!items.length) { toast('Agrega al menos un cultivo'); return; }
    const lines = items.map((it) => `• ${CROPS.find((x) => x.key === it.key).name}: ${Number(it.qty).toLocaleString('es-MX')} plántulas`);
    let msg = `Hola, quiero cotizar plántula 🌱\n\n${lines.join('\n')}`;
    if (fd.get('fecha')) {
      const [y, m] = fd.get('fecha').split('-');
      const mes = new Date(+y, +m - 1, 1).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
      msg += `\n\nTrasplante estimado: ${mes}`;
    }
    if (fd.get('lugar')) msg += `\nUbicación: ${fd.get('lugar')}`;
    if (fd.get('notas')) msg += `\nNotas: ${fd.get('notas')}`;
    if (fd.get('nombre')) msg += `\n\n— ${fd.get('nombre')}`;
    window.open(waUrl(msg), '_blank');
  });
  draw();
  return { add, open: openDrawer };
})();

// Abrir ficha: main.js (3D) atiende el evento; si aún no carga, lo deja pendiente.
grid.addEventListener('click', (e) => {
  const card = e.target.closest('.card');
  if (!card) return;
  if (e.target.closest('.add')) { cart.add(card.dataset.key); return; }
  window.__pendingCrop = card.dataset.key;
  window.dispatchEvent(new CustomEvent('open-crop', { detail: card.dataset.key }));
});

/* ============ nav y menú móvil ============ */
const nav = $('#nav');
const toggle = $('#menuToggle');
const setMenu = (open) => {
  document.body.classList.toggle('menu-open', open);
  toggle?.setAttribute('aria-expanded', String(open));
  toggle?.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
};
toggle?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
$$('.links a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY;
  if (!document.body.classList.contains('menu-open')) nav.classList.toggle('hide', y > lastY && y > 300);
  lastY = y;
}, { passive: true });

const year = $('#year');
if (year) year.textContent = new Date().getFullYear();

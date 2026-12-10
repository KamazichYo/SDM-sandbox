import { World, M, FLOOR } from './sim.js';
import { View } from './render.js';

const $ = s => document.querySelector(s);
const world = new World(48, 40, 48);
const view = new View($('#gl'), world);

// ───────────────────────── иконки ─────────────────────────
const ico = d => `<svg class="ico" viewBox="0 0 24 24">${d}</svg>`;
const ICON = {
  cube: ico('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>'),
  flat: ico('<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 15h16"/>'),
  pause: ico('<path d="M8 5v14M16 5v14"/>'),
  play: ico('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>'),
  trash: ico('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  info: ico('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>'),
  gear: ico('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>'),
  hand: ico('<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10V5a1.5 1.5 0 0 1 3 0v6M14 10.5V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2 6-5 6-2.5 0-4-1.2-5.2-3.4L4.5 13a1.4 1.4 0 0 1 2.4-1.4L8 13"/>'),
  brush: ico('<path d="M14 4l6 6-9 9-6 1 1-6z"/><path d="M12 6l6 6"/>'),
};
const MAT_SVG = {
  water: `<svg viewBox="0 0 64 64"><defs><linearGradient id="a1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5f3fc"/><stop offset="1" stop-color="#0284c7"/></linearGradient></defs><path d="M32 4C44 22 53 31 53 42C53 54 44 61 32 61C20 61 11 54 11 42C11 31 20 22 32 4Z" fill="url(#a1)" stroke="#150d2e" stroke-width="2.6" stroke-linejoin="round"/><path d="M22 40C22 34 25 30 29 26C26 31 26 36 27 41C27 46 29 48 31 50C25 50 22 46 22 40Z" fill="#fff" opacity=".6"/></svg>`,
  fire: `<svg viewBox="0 0 64 64"><defs><linearGradient id="a2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#dc2626"/></linearGradient><linearGradient id="a3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef08a"/><stop offset="1" stop-color="#fb923c"/></linearGradient></defs><path d="M32 3C37 15 53 21 53 40C53 52 44 60 32 60C20 60 11 52 11 40C11 30 18 25 21 15C26 21 28 24 30 27C32 19 29 11 32 3Z" fill="url(#a2)" stroke="#150d2e" stroke-width="2.6" stroke-linejoin="round"/><path d="M32 27C36 34 44 37 44 46C44 53 39 57 32 57C25 57 20 53 20 46C20 39 28 35 32 27Z" fill="url(#a3)"/></svg>`,
  earth: `<svg viewBox="0 0 64 64"><defs><linearGradient id="a4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9a066"/><stop offset="1" stop-color="#7a4a21"/></linearGradient></defs><path d="M4 56C12 36 22 22 32 22C42 22 52 36 60 56Z" fill="url(#a4)" stroke="#150d2e" stroke-width="2.6" stroke-linejoin="round"/><circle cx="26" cy="42" r="3" fill="#5a3516"/><circle cx="38" cy="36" r="2.4" fill="#5a3516"/><circle cx="34" cy="48" r="2.6" fill="#5a3516"/><path d="M20 46C24 36 28 30 32 28" stroke="#fff" stroke-width="2" opacity=".35" fill="none" stroke-linecap="round"/></svg>`,
  erase: `<svg viewBox="0 0 64 64"><defs><linearGradient id="a5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fda4af"/><stop offset="1" stop-color="#e11d48"/></linearGradient></defs><g transform="rotate(-35 32 32)"><rect x="8" y="20" width="48" height="26" rx="7" fill="url(#a5)" stroke="#150d2e" stroke-width="2.6"/><rect x="8" y="20" width="18" height="26" rx="7" fill="#f1f5f9" stroke="#150d2e" stroke-width="2.6"/></g></svg>`,
};
const MATS = [
  { id: 'water', name: 'Вода', mat: M.WATER, color: '#4aa3ff', p: 0.55 },
  { id: 'fire', name: 'Огонь', mat: M.FIRE, color: '#ff8a2e', p: 0.28 },
  { id: 'earth', name: 'Земля', mat: M.EARTH, color: '#b07a42', p: 0.5 },
  { id: 'erase', name: 'Ластик', mat: M.EMPTY, color: '#ff5a6e', p: 1 },
];

// ───────────────────────── состояние ─────────────────────────
const S = { mat: MATS[0], size: 3, tool: 'paint', mode: '3d', paused: false, speed: 1, depth: world.Z };
$('#bView').innerHTML = ICON.flat; $('#bPause').innerHTML = ICON.pause; $('#bClear').innerHTML = ICON.trash;
$('#bInfo').innerHTML = ICON.info; $('#bGear').innerHTML = ICON.gear;
const setCamBtn = () => { $('#bCam').innerHTML = (S.tool === 'cam' ? ICON.hand + '<span>Камера</span>' : ICON.brush + '<span>Кисть</span>'); $('#bCam').classList.toggle('on', S.tool === 'cam'); };
setCamBtn();
$('#mats').innerHTML = MATS.map(m => `<button class="mat ${m === S.mat ? 'on' : ''}" data-id="${m.id}" style="--c:${m.color}">${MAT_SVG[m.id]}<span>${m.name}</span></button>`).join('');
$('#mats').addEventListener('click', e => {
  const b = e.target.closest('.mat'); if (!b) return;
  S.mat = MATS.find(m => m.id === b.dataset.id);
  document.querySelectorAll('.mat').forEach(x => x.classList.toggle('on', x === b));
});
$('#rSize').addEventListener('input', e => { S.size = +e.target.value; $('#oSize').textContent = S.size; });
$('#bCam').addEventListener('click', () => { S.tool = S.tool === 'cam' ? 'paint' : 'cam'; setCamBtn(); });
$('#bView').addEventListener('click', () => {
  S.mode = S.mode === '3d' ? '2d' : '3d'; view.setMode(S.mode);
  $('#bView').innerHTML = S.mode === '3d' ? ICON.flat : ICON.cube;
  $('#lDepth').classList.toggle('hidden', S.mode === '3d');
});
$('#lDepth').classList.add('hidden');
$('#bPause').addEventListener('click', () => { S.paused = !S.paused; $('#bPause').innerHTML = S.paused ? ICON.play : ICON.pause; $('#bPause').classList.toggle('on', S.paused); });
$('#bClear').addEventListener('click', () => { if (confirm('Очистить поле? Платформа останется.')) { world.clear(); dirty = true; } });
$('#bGear').addEventListener('click', () => $('#settings').classList.toggle('hidden'));
$('#rCut').addEventListener('input', e => { view.cut = +e.target.value; $('#oCut').textContent = view.cut; dirty = true; });
$('#rDepth').addEventListener('input', e => { S.depth = +e.target.value; $('#oDepth').textContent = S.depth; });
$('#speeds').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; S.speed = +b.dataset.v;
  document.querySelectorAll('#speeds button').forEach(x => x.classList.toggle('on', x === b));
});

// ───────────────────────── справка ─────────────────────────
function openInfo() {
  const card = (id, h, t) => `<div class="card">${MAT_SVG[id]}<div><h3>${h}</h3><p>${t}</p></div></div>`;
  $('#modal').innerHTML = `<div class="sheet">
    <h2>Что здесь происходит</h2>
    <div class="sub">Мир — трёхмерная сетка из кубиков-вокселей. У каждого кубика простые правила, а сложное поведение (течение, осыпание, конвекция) возникает само — как в природе из взаимодействия частиц.</div>
    ${card('water', 'Вода', '<b>Жидкость.</b> Падает под действием гравитации, стекает по склонам и растекается по горизонтали, пока уровень не выровняется (принцип сообщающихся сосудов). Плотнее воздуха, поэтому вытесняет его; легче земли, поэтому земля в воде тонет. Земля <b>впитывает</b> воду и становится влажной.')}
    ${card('fire', 'Огонь', '<b>Горячий газ.</b> Нагретый газ легче холодного, поэтому пламя поднимается вверх (<b>конвекция</b>) и мерцает. Без топлива быстро гаснет. Нагревает соседнюю воду до кипения — вода превращается в <b>пар</b>. Сушит влажную землю.')}
    ${card('earth', 'Земля', '<b>Сыпучее вещество.</b> Падает вниз и ложится кучей: частицы скатываются, пока склон не станет достаточно пологим — это <b>угол естественного откоса</b>. Мокрая земля (грязь) слипается: частицы удерживают друг друга водяные плёнки, поэтому она растекается куда медленнее.')}
    <div class="card"><svg viewBox="0 0 64 64"><rect x="6" y="38" width="52" height="14" rx="3" fill="#4a5578" stroke="#9fb4ff" stroke-width="2.6"/><path d="M6 38h52" stroke="#fff" opacity=".3" stroke-width="2"/></svg><div><h3>Платформа</h3><p>Нерушимая основа опытов. Не двигается, не горит, не намокает и не стирается — на неё не действуют никакие вещества. Стенки поля тоже непроницаемы, как стекло.</p></div></div>
    <h4>Управление</h4>
    <ul><li><b>Один палец / мышь</b> — рисовать выбранным веществом</li><li><b>Два пальца</b> — вращать и масштабировать (правая кнопка мыши — вращать, колесо — масштаб)</li><li>Кнопка <b>«Камера»</b> — один палец вращает вид</li><li><b>3D / 2D</b> — вид «спереди, как через стекло»: рисунок протягивается на заданную глубину</li><li><b>Срез</b> в настройках скрывает передний слой, чтобы заглянуть внутрь</li></ul>
    <button class="close" id="mClose">Понятно</button></div>`;
  $('#modal').classList.remove('hidden');
}
$('#bInfo').addEventListener('click', openInfo);
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.id === 'mClose') $('#modal').classList.add('hidden'); });

// ───────────────────────── ввод ─────────────────────────
const cv = $('#gl');
const ptrs = new Map();
let gesture = null, painting = false, pt = null, pinch = 0, hoverCell = null, dirty = true, hintGone = false;
const dist = () => { const a = [...ptrs.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
const centre = () => { const a = [...ptrs.values()]; return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }; };

cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 1) {
    if (e.button === 1) gesture = 'pan';
    else if (e.button === 2 || e.shiftKey || S.tool === 'cam') gesture = 'orbit';
    else { gesture = 'paint'; painting = true; pt = { x: e.clientX, y: e.clientY }; }
  } else if (ptrs.size === 2) { painting = false; gesture = 'multi'; pinch = dist(); pt = null; hoverCell = null; }
});
cv.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse') { pt = { x: e.clientX, y: e.clientY }; hoverOnly = true; } return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  if (gesture === 'multi' && ptrs.size === 2) {
    const c0 = centre(); p.x = e.clientX; p.y = e.clientY; const c1 = centre(), d = dist();
    if (view.mode === '3d') view.orbit(c1.x - c0.x, c1.y - c0.y); else view.pan(c1.x - c0.x, c1.y - c0.y);
    if (pinch > 0 && d > 0) view.zoom(pinch / d); pinch = d;
  } else {
    p.x = e.clientX; p.y = e.clientY;
    if (gesture === 'orbit') { if (view.mode === '3d') view.orbit(dx, dy); else view.pan(dx, dy); }
    else if (gesture === 'pan') view.pan(dx, dy);
    else if (gesture === 'paint') pt = { x: e.clientX, y: e.clientY };
  }
});
let hoverOnly = false;
const up = e => {
  ptrs.delete(e.pointerId);
  if (ptrs.size === 0) { gesture = null; painting = false; if (e.pointerType !== 'mouse') pt = null; }
  else if (ptrs.size === 1) { gesture = 'idle'; painting = false; }
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); view.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
window.addEventListener('resize', () => view.resize());

// ───────────────────────── кисть ─────────────────────────
function brush() {
  const m = S.mat;
  const c = view.pick(pt.x, pt.y);
  if (!c) return false;
  hoverCell = c;
  if (!painting) return false;
  if (view.mode === '2d') {
    const z0 = Math.max(0, Math.floor(world.Z / 2 - S.depth / 2)), z1 = Math.min(world.Z - 1, z0 + S.depth - 1);
    return world.paintPrism(c.x, c.y, S.size, m.mat, m.p, z0, z1) > 0;
  }
  if (m.mat === M.EMPTY && c.hit) return world.paintSphere(c.hx, c.hy, c.hz, S.size, 0, 1) > 0;
  return world.paintSphere(c.x, c.y, c.z, S.size, m.mat, m.p) > 0;
}

// ───────────────────────── главный цикл ─────────────────────────
let last = performance.now(), acc = 0, fps = 60, statT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now; fps += (1 / Math.max(dt, 1e-3) - fps) * 0.05;
  if (!S.paused) {
    acc += dt * S.speed;
    let n = 0; while (acc >= 1 / 60 && n < 4) { world.step(); acc -= 1 / 60; n++; dirty = true; }
    if (acc > 0.2) acc = 0;
  }
  if (pt && (painting || ptrs.size === 0)) {
    if (brush()) { dirty = true; if (!hintGone) { hintGone = true; $('#hint').classList.add('gone'); } }
  } else if (!pt) hoverCell = null;
  if (dirty) { view.build(); dirty = false; }
  if (hoverCell && (painting || (pt && ptrs.size === 0))) view.setGhost(hoverCell, S.size, S.mat.color, view.mode === '2d', S.depth);
  else view.setGhost(null);
  view.render();
  if (now - statT > 500) {
    statT = now;
    $('#stat').textContent = `${Math.round(fps)} fps\n${view.stats.solid + view.stats.fluid + view.stats.fire} вокс.`;
  }
}
requestAnimationFrame(frame);
window.__lab = { world, view, S, M };

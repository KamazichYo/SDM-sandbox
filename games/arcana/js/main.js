import { CARDS, CARD_IDS, ENEMIES, ENEMY_IDS, SCENARIOS, BAL, rankMul, levelMul, RANK_COLORS, CELLS } from './data.js';
import { Game, F, cellAt, fmt } from './engine.js';
import { Renderer } from './render.js';
import { img, GLYPH, preload } from './art.js';

const artReady = preload();
const SC_ART = { classic: ['enemy', 'grunt'], swarm: ['enemy', 'swarm'], armored: ['enemy', 'knight'], spectral: ['enemy', 'wraith'], bosses: ['enemy', 'colossus'], custom: ['card', 'alchemist'] };

const $ = (s, r = document) => r.querySelector(s);
const DECK_SIZE = 5;

// ───────────────────────── настройки (сохраняются) ─────────────────────────
const KEY = 'arcana.v1';
const S = Object.assign({
  deck: ['archer', 'pyro', 'frost', 'bomber', 'thunder'],
  scenario: 'classic', hpMul: 1, speedMul: 1, startWave: 1, level: 1,
  custom: { type: 'grunt', count: 12 },
}, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
S.deck = S.deck.filter(id => CARDS[id]).slice(0, DECK_SIZE);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

let detailId = S.deck[0] || 'archer';

// ───────────────────────── меню / сборка колоды ─────────────────────────
function showScreen(id) {
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('hidden', s.id !== id);
}

function rankTable(id) {
  const c = CARDS[id];
  if (c.support) return '';
  const rows = [];
  for (let r = 1; r <= BAL.rankMax; r++) {
    const dmg = c.dmg * rankMul(r) * levelMul(S.level);
    rows.push(`<tr><td style="color:${RANK_COLORS[r - 1]}">${'●'.repeat(Math.min(r, 7))}</td><td>${fmt(dmg)}</td><td>${fmt(dmg / c.rate)}</td></tr>`);
  }
  return `<table class="rk"><tr><th>Ранг</th><th>Урон</th><th>В секунду</th></tr>${rows.join('')}</table>`;
}

const TYPE_LABEL = { phys: 'физический урон', magic: 'магический урон', true: 'чистый урон', support: 'поддержка' };

function renderMenu() {
  const m = $('#menu');
  const c = CARDS[detailId];
  const inDeck = S.deck.includes(detailId);
  const slots = Array.from({ length: DECK_SIZE }, (_, i) => {
    const id = S.deck[i];
    return id ? `<button class="slot f cbg" data-slot="${i}" style="--c:${CARDS[id].color}"><i>${img('card', id)}</i><b>${CARDS[id].name}</b></button>`
              : `<div class="slot">+</div>`;
  }).join('');
  const tiles = CARD_IDS.map(id => {
    const k = CARDS[id];
    return `<button class="tile ${S.deck.includes(id) ? 'on' : ''} ${id === detailId ? 'sel' : ''}" data-card="${id}" style="--c:${k.color}"><i>${img('card', id)}</i><b>${k.name}</b><small>${k.role}</small></button>`;
  }).join('');
  const ready = S.deck.length === DECK_SIZE;
  m.innerHTML = `
    <div class="logo">ARCANA</div>
    <div class="tag">собери колоду · сливай башни · держи оборону</div>
    <section class="panel">
      <h3>Моя колода <span>${S.deck.length}/${DECK_SIZE}</span><span class="acts"><button class="mini" id="rnd">${GLYPH.dice}Случайная</button><button class="mini" id="clr">Очистить</button></span></h3>
      <div class="slots">${slots}</div>
    </section>
    <section class="panel">
      <div class="detail">
        <div class="big cbg" style="--c:${c.color}">${img('card', detailId)}</div>
        <div><h4>${c.name}</h4><div class="role">${c.role} · ${TYPE_LABEL[c.type]}</div></div>
      </div>
      <p style="margin:10px 0 6px;font-size:13px;color:var(--dim);line-height:1.4">${c.desc}</p>
      ${c.facts().map(f => `<div class="fact">◆ ${f}</div>`).join('')}
      ${rankTable(detailId)}
      <button class="dbtn ${inDeck ? 'rm' : ''}" id="toggle" ${!inDeck && S.deck.length >= DECK_SIZE ? 'disabled' : ''}>${inDeck ? 'Убрать из колоды' : S.deck.length >= DECK_SIZE ? 'Колода заполнена' : 'Добавить в колоду'}</button>
    </section>
    <section class="panel"><h3>Все карты <span>${CARD_IDS.length}</span></h3><div class="catalog">${tiles}</div></section>
    <div class="menubar">
      <button id="bSetup">${GLYPH.gear}Противники</button>
      <button id="bSand" ${S.deck.length ? '' : 'disabled'}>${GLYPH.flask}Песочница</button>
      <button id="bPlay" class="primary" ${ready ? '' : 'disabled'}>${GLYPH.swords}В бой</button>
    </div>`;
  const keep = m.scrollTop;
  m.scrollTop = keep;
}

$('#menu').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.card) { detailId = t.dataset.card; renderMenu(); return; }
  if (t.dataset.slot) { const id = S.deck[+t.dataset.slot]; detailId = id; S.deck.splice(+t.dataset.slot, 1); save(); renderMenu(); return; }
  switch (t.id) {
    case 'toggle':
      if (S.deck.includes(detailId)) S.deck = S.deck.filter(x => x !== detailId);
      else if (S.deck.length < DECK_SIZE) S.deck.push(detailId);
      save(); renderMenu(); break;
    case 'rnd': S.deck = [...CARD_IDS].sort(() => Math.random() - 0.5).slice(0, DECK_SIZE); detailId = S.deck[0]; save(); renderMenu(); break;
    case 'clr': S.deck = []; save(); renderMenu(); break;
    case 'bSetup': openSetup(); break;
    case 'bPlay': startBattle(false); break;
    case 'bSand': startBattle(true); break;
  }
});

// ───────────────────────── настройка противников ─────────────────────────
const HP_OPTS = [0.5, 1, 2, 5, 20];
const SPEED_OPTS = [0.8, 1, 1.3, 1.6];

function openSetup() {
  const md = $('#modal');
  const chips = (arr, cur, key) => arr.map(v => `<button class="chip ${v === cur ? 'on' : ''}" data-k="${key}" data-v="${v}">×${v}</button>`).join('');
  const stepper = (key, val, steps) => `<div class="stepper">${steps.map(s => s < 0 ? `<button data-step="${key}" data-d="${s}">${s}</button>` : '').join('')}<output>${val}</output>${steps.map(s => s > 0 ? `<button data-step="${key}" data-d="${s}">+${s}</button>` : '').join('')}</div>`;
  md.innerHTML = `<div class="sheet">
    <h2>${GLYPH.gear}Настройка противников</h2>
    <h5>Сценарий</h5>
    <div class="sc">${Object.entries(SCENARIOS).map(([id, s]) => `<button class="${S.scenario === id ? 'on' : ''}" data-sc="${id}"><b>${img(...SC_ART[id], 'ic sm')} ${s.name}</b><small>${s.desc}</small></button>`).join('')}</div>
    ${S.scenario === 'custom' ? `<h5>Враг в «Своём» сценарии</h5>
      <div class="chips">${ENEMY_IDS.map(id => `<button class="chip ${S.custom.type === id ? 'on' : ''}" data-en="${id}">${img('enemy', id, 'ic sm')} ${ENEMIES[id].name}</button>`).join('')}</div>
      <h5>Врагов за волну</h5>${stepper('count', S.custom.count, [-5, -1, 1, 5])}` : ''}
    <h5>Здоровье врагов</h5><div class="chips">${chips(HP_OPTS, S.hpMul, 'hpMul')}</div>
    <h5>Скорость врагов</h5><div class="chips">${chips(SPEED_OPTS, S.speedMul, 'speedMul')}</div>
    <h5>Стартовая волна</h5>${stepper('startWave', S.startWave, [-10, -1, 1, 10])}
    <h5>Уровень карт (множитель урона)</h5>${stepper('level', S.level, [-1, 1])}
    <button class="dbtn" id="mClose" style="margin-top:18px">Готово</button>
  </div>`;
  md.classList.remove('hidden');
}

$('#modal').addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t) { if (e.target.id === 'modal' && !$('.res', e.currentTarget)) closeModal(); return; }
  if (t.dataset.sc) { S.scenario = t.dataset.sc; save(); openSetup(); }
  else if (t.dataset.en) { S.custom.type = t.dataset.en; save(); openSetup(); }
  else if (t.dataset.k) { S[t.dataset.k] = +t.dataset.v; save(); openSetup(); }
  else if (t.dataset.step) {
    const k = t.dataset.step, d = +t.dataset.d;
    if (k === 'count') S.custom.count = Math.max(1, Math.min(200, S.custom.count + d));
    if (k === 'startWave') S.startWave = Math.max(1, Math.min(200, S.startWave + d));
    if (k === 'level') S.level = Math.max(1, Math.min(30, S.level + d));
    save(); openSetup();
  }
  else if (t.id === 'mClose') closeModal();
  else if (t.id === 'again') { closeModal(); startBattle(G.sandbox); }
  else if (t.id === 'toMenu') { closeModal(); exitBattle(); }
});
function closeModal() { $('#modal').classList.add('hidden'); renderMenu(); }

// ───────────────────────── бой ─────────────────────────
const cv = $('#cv');
const R = new Renderer(cv);
let G = null, raf = 0, last = 0, speed = 1, paused = false;
let drag = null, selected = -1, hint = true;
let toolState = { enemy: 'grunt', hp: 1, card: 'archer', rank: 1, open: false };

function startBattle(sandbox) {
  G = new Game({ deck: S.deck, scenario: S.scenario, custom: S.custom, hpMul: S.hpMul, speedMul: S.speedMul, startWave: S.startWave, level: S.level, sandbox });
  speed = 1; paused = false; drag = null; selected = -1; hint = true;
  showScreen('battle');
  $('#tools').classList.toggle('hidden', !sandbox);
  $('#deckbar').innerHTML = S.deck.map(id => `<span class="cbg" style="--c:${CARDS[id].color}">${img('card', id)}</span>`).join('');
  $('#bSpeed').textContent = '×1'; $('#bPause').innerHTML = GLYPH.pause;
  if (sandbox) buildTools();
  setInfo();
  R.resize();
  cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame);
}

function exitBattle() {
  cancelAnimationFrame(raf); G = null;
  showScreen('menu'); renderMenu();
}

function frame(ts) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.1, (ts - last) / 1000); last = ts;
  if (!paused && !G.over) {
    let rem = dt * speed;
    while (rem > 0) { const h = Math.min(rem, 1 / 60); G.update(h); rem -= h; }
  }
  R.draw(G, { drag, selected });
  hud();
  if (G.over && !$('.res')) showResult();
}

let hc = {};
function setText(id, v) { if (hc[id] !== v) { hc[id] = v; $('#' + id).textContent = v; } }
function setHTML(id, v) { if (hc[id] !== v) { hc[id] = v; $('#' + id).innerHTML = v; } }
function hud() {
  setHTML('hLives', img('ui', 'heart', 'ic xs') + (G.sandbox ? '∞' : Math.max(0, G.lives)));
  setText('hWave', (G.sandbox && !G.autoWaves ? 'Песочница · ' : '') + 'Волна ' + Math.max(1, G.wave));
  const p = G.autoWaves ? Math.max(0, Math.min(1, 1 - (G.nextWaveAt - G.time) / BAL.waveGap)) : 0;
  const w = (p * 100).toFixed(0) + '%'; if (hc.bar !== w) { hc.bar = w; $('#hBar').style.width = w; }
  const cost = G.summonCost();
  setHTML('sCost', img('ui', 'drop', 'ic xs') + (G.infMana ? '∞' : cost));
  setHTML('hMana', img('ui', 'drop', 'ic xs') + (G.infMana ? '∞' : Math.floor(G.mana)));
  const dis = !G.canSummon(); if ($('#summon').disabled !== dis) $('#summon').disabled = dis;
  while (G.msgs.length) banner(G.msgs.shift());
  if (selected >= 0 && !G.grid[selected]) { selected = -1; setInfo(); }
}

function banner(m) {
  const b = $('#banner');
  b.textContent = m.txt;
  b.style.color = m.kind === 'boss' ? '#fb7185' : m.kind === 'bad' ? '#ff8a8a' : m.kind === 'good' ? '#86efac' : '#fff';
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}

function setInfo() {
  const el = $('#infobar');
  const t = selected >= 0 ? G.grid[selected] : null;
  if (!t) {
    el.innerHTML = hint ? `<span>Жми <b>ПРИЗВАТЬ</b>, затем <b>перетаскивай</b> одинаковые башни одного ранга друг на друга — они сольются в более сильную случайную карту из колоды.</span>`
      : `<span>Тапни по башне, чтобы увидеть её характеристики.</span>`;
    return;
  }
  const c = CARDS[t.card], s = G.stat(t);
  const val = c.support ? c.facts(t.rank).join(' · ') : `урон <b>${fmt(s.dmg)}</b> · ${(1 / s.rate).toFixed(2)} выстр/с · DPS <b>${fmt(s.dmg / s.rate)}</b>`;
  el.innerHTML = `<span class="iic cbg" style="--c:${c.color}">${img('card', t.card)}</span><span><b>${c.name}</b> · ранг ${t.rank}<br>${val}</span><button class="rm" id="iRm">Убрать</button>`;
}
$('#infobar').addEventListener('click', e => { if (e.target.id === 'iRm' && selected >= 0) { G.remove(selected); selected = -1; setInfo(); } });

// ввод на поле: перетаскивание башен
function toField(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width * F.W, (e.clientY - r.top) / r.height * F.H];
}
cv.addEventListener('pointerdown', e => {
  if (!G) return;
  const [x, y] = toField(e), i = cellAt(x, y);
  if (i >= 0 && G.grid[i]) {
    drag = { from: i, x, y, sx: x, sy: y, moved: false, over: i };
    cv.setPointerCapture(e.pointerId);
  } else { selected = -1; setInfo(); }
});
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  const [x, y] = toField(e);
  drag.x = x; drag.y = y; drag.over = cellAt(x, y);
  if (!drag.moved && Math.hypot(x - drag.sx, y - drag.sy) > 6) drag.moved = true;
});
function endDrag(e) {
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.moved) { selected = d.from; hint = false; setInfo(); return; }
  const to = cellAt(d.x, d.y);
  if (to >= 0) {
    const r = G.drop(d.from, to);
    if (r === 'merge') { navigator.vibrate?.(15); selected = to; setInfo(); }
    else if (r !== 'none') { selected = to; setInfo(); }
  }
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', () => { drag = null; });

$('#summon').addEventListener('click', () => {
  if (!G || G.over) return;
  const i = G.summon();
  if (i >= 0) { navigator.vibrate?.(8); }
});
$('#bSpeed').addEventListener('click', () => { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; $('#bSpeed').textContent = '×' + speed; });
$('#bPause').addEventListener('click', () => { paused = !paused; $('#bPause').innerHTML = paused ? GLYPH.play : GLYPH.pause; });
$('#bExit').addEventListener('click', () => { if (confirm('Выйти в меню?')) exitBattle(); });

function showResult() {
  const md = $('#modal');
  md.innerHTML = `<div class="sheet res"><h2>Поражение</h2><div class="big">${G.wave}</div>
    <p>волна · убито врагов: ${G.kills}</p>
    <div class="two"><button class="dbtn" id="again">Ещё раз</button><button class="dbtn rm" id="toMenu" style="background:rgba(255,255,255,.14);box-shadow:none">В меню</button></div></div>`;
  md.classList.remove('hidden');
}

// ───────────────────────── инструменты песочницы ─────────────────────────
function buildTools() {
  const T = toolState;
  const hpOpts = [1, 5, 25, 100, 500];
  $('#tools').innerHTML = `
    <div class="row"><span>Враг</span><div class="chips scroll">${ENEMY_IDS.map(id => `<button class="chip ${T.enemy === id ? 'on' : ''}" data-e="${id}">${img('enemy', id, 'ic sm')} ${ENEMIES[id].name}</button>`).join('')}</div></div>
    <div class="row"><span>HP</span><div class="chips">${hpOpts.map(v => `<button class="chip ${T.hp === v ? 'on' : ''}" data-hp="${v}">×${v}</button>`).join('')}</div></div>
    <div class="row"><span></span><button class="tbtn" data-a="spawn">Спавн ×1</button><button class="tbtn" data-a="spawn5">×5</button><button class="tbtn" data-a="wave">След. волна</button></div>
    <div class="row"><span>Карта</span><div class="chips scroll">${CARD_IDS.map(id => `<button class="chip ${T.card === id ? 'on' : ''}" data-c="${id}">${img('card', id, 'ic sm')} ${CARDS[id].name}</button>`).join('')}</div></div>
    <div class="row"><span>Ранг</span><div class="chips">${[1, 2, 3, 4, 5, 6, 7].map(r => `<button class="chip ${T.rank === r ? 'on' : ''}" data-r="${r}">${r}</button>`).join('')}</div><button class="tbtn" data-a="place" style="margin-left:auto">Поставить</button></div>
    <div class="row"><span></span>
      <button class="tbtn ${G.infMana ? 'on' : ''}" data-a="inf">∞ мана</button>
      <button class="tbtn ${G.autoWaves ? 'on' : ''}" data-a="auto">Авто-волны</button>
      <button class="tbtn" data-a="killall">Убить всех</button>
      <button class="tbtn" data-a="clear">Очистить поле</button></div>`;
}
$('#tools').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || !G) return;
  const T = toolState, d = t.dataset;
  if (d.e) T.enemy = d.e; else if (d.hp) T.hp = +d.hp; else if (d.c) T.card = d.c; else if (d.r) T.rank = +d.r;
  else if (d.a === 'spawn') G.spawnEnemy(T.enemy, T.hp);
  else if (d.a === 'spawn5') for (let i = 0; i < 5; i++) { const en = G.spawnEnemy(T.enemy, T.hp); en.dist = -i * 14; }
  else if (d.a === 'wave') G.startWave();
  else if (d.a === 'inf') G.infMana = !G.infMana;
  else if (d.a === 'auto') { G.autoWaves = !G.autoWaves; if (G.autoWaves) G.nextWaveAt = G.time + 2; }
  else if (d.a === 'killall') G.enemies.forEach(en => { en.dead = true; });
  else if (d.a === 'clear') { G.grid.fill(null); selected = -1; setInfo(); }
  else if (d.a === 'place') {
    let i = selected >= 0 && !G.grid[selected] ? selected : -1;
    if (i < 0) { const free = G.emptyCells(); i = free.length ? free[(Math.random() * free.length) | 0] : -1; }
    if (i >= 0) G.place(T.card, T.rank, i);
  }
  const sx = $('#tools').scrollTop; buildTools(); $('#tools').scrollTop = sx;
});

window.addEventListener('resize', () => R.resize());
document.addEventListener('visibilitychange', () => { last = performance.now(); });
window.__arcana = { get game() { return G; }, S };

showScreen('menu');
renderMenu();
$('#bPause').innerHTML = GLYPH.pause; $('#bExit').innerHTML = GLYPH.close;
artReady.then(() => { if (G) R.resize(); });

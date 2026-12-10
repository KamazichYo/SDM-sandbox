import { BAL, COLS, ROWS, CELLS, CARDS, ENEMIES, SCENARIOS, rankMul, levelMul, hpScale } from './data.js';

// Логическое поле: 400×272, доска 5×3 клетки по 64, вокруг — дорога
export const F = { W: 400, H: 272, cell: 64, bx: 40, by: 40 };
export const PATH_PTS = [[20, 252], [20, 20], [380, 20], [380, 252], [80, 252]];

const SEG = [];
let LEN = 0;
for (let i = 1; i < PATH_PTS.length; i++) {
  const [x0, y0] = PATH_PTS[i - 1], [x1, y1] = PATH_PTS[i];
  const l = Math.hypot(x1 - x0, y1 - y0);
  SEG.push({ x0, y0, x1, y1, l, s: LEN });
  LEN += l;
}
export const PATH_LEN = LEN;
export function pathPos(d) {
  for (const s of SEG) {
    if (d <= s.s + s.l) { const k = Math.max(0, (d - s.s) / s.l); return [s.x0 + (s.x1 - s.x0) * k, s.y0 + (s.y1 - s.y0) * k]; }
  }
  const s = SEG[SEG.length - 1];
  return [s.x1, s.y1];
}
export const cellCenter = i => [F.bx + (i % COLS) * F.cell + F.cell / 2, F.by + Math.floor(i / COLS) * F.cell + F.cell / 2];
export function cellAt(x, y) {
  const c = Math.floor((x - F.bx) / F.cell), r = Math.floor((y - F.by) / F.cell);
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return -1;
  return r * COLS + c;
}
const neighbors = i => {
  const c = i % COLS, r = Math.floor(i / COLS), out = [];
  if (c > 0) out.push(i - 1);
  if (c < COLS - 1) out.push(i + 1);
  if (r > 0) out.push(i - COLS);
  if (r < ROWS - 1) out.push(i + COLS);
  return out;
};

let UID = 1;

export class Game {
  constructor(o = {}) {
    this.deck = o.deck && o.deck.length ? o.deck.slice() : ['archer'];
    this.scenario = o.scenario || 'classic';
    this.custom = o.custom || { type: 'grunt', count: 10 };
    this.hpMul = o.hpMul ?? 1;
    this.speedMul = o.speedMul ?? 1;
    this.level = o.level ?? 1;
    this.sandbox = !!o.sandbox;
    this.autoWaves = o.autoWaves ?? !this.sandbox;
    this.infMana = false;

    this.time = 0;
    this.wave = (o.startWave || 1) - 1;
    this.nextWaveAt = BAL.firstWave;
    this.queue = [];
    this.enemies = [];
    this.grid = new Array(CELLS).fill(null);
    this.mana = BAL.startMana;
    this.summons = 0;
    this.lives = BAL.lives;
    this.over = false;
    this.kills = 0;
    this.leaked = 0;
    this.projectiles = [];
    this.fx = [];
    this.shake = 0;
    this.msgs = [];
    this.texts = 0;
  }

  // ───── утилиты для карт ─────
  pos(e) { return [e.x, e.y]; }
  towerPos(t) { return cellCenter(this.grid.indexOf(t)); }
  enemiesIn(x, y, r) { return this.enemies.filter(e => !e.dead && Math.hypot(e.x - x, e.y - y) <= r); }
  notify(txt, kind = '') { this.msgs.push({ txt, kind }); }

  stat(t) {
    const c = CARDS[t.card];
    return { dmg: c.dmg * rankMul(t.rank) * levelMul(this.level) * (1 + (t.dmgb || 0)), rank: t.rank, rate: c.rate / ((t.aspd || 1) * (1 + (t.ramp || 0))) };
  }

  // ───── призыв, слияние, перемещение ─────
  summonCost() { return this.infMana ? 0 : BAL.summonBase + BAL.summonStep * this.summons; }
  emptyCells() { const o = []; this.grid.forEach((t, i) => { if (!t) o.push(i); }); return o; }
  canSummon() { return this.emptyCells().length > 0 && (this.infMana || this.mana >= this.summonCost()); }

  summon() {
    if (!this.canSummon()) return -1;
    const free = this.emptyCells();
    const i = free[(Math.random() * free.length) | 0];
    this.mana -= this.summonCost();
    this.summons++;
    this.place(this.deck[(Math.random() * this.deck.length) | 0], 1, i);
    return i;
  }

  place(cardId, rank, i) {
    const t = { card: cardId, rank, cd: 0.3, shots: 0, ramp: 0, born: this.time, pulse: 0, aspd: 1, dmgb: 0 };
    this.grid[i] = t;
    const [x, y] = cellCenter(i);
    this.ring(x, y, 34, CARDS[cardId].color);
    return t;
  }

  remove(i) { this.grid[i] = null; }

  canMerge(a, b) {
    const A = this.grid[a], B = this.grid[b];
    if (!A || !B || a === b || A.rank !== B.rank || A.rank >= BAL.rankMax) return false;
    return A.card === B.card || CARDS[A.card].wild || CARDS[B.card].wild;
  }

  merge(a, b) {
    if (!this.canMerge(a, b)) return false;
    const A = this.grid[a], B = this.grid[b];
    let id;
    const ja = CARDS[A.card].wild, jb = CARDS[B.card].wild;
    if (ja && jb) id = this.deck[(Math.random() * this.deck.length) | 0];
    else if (ja) id = B.card;
    else if (jb) id = A.card;
    else {
      const others = [...new Set(this.deck)].filter(x => x !== A.card);
      id = others.length ? others[(Math.random() * others.length) | 0] : A.card;
    }
    this.grid[a] = null;
    const t = this.place(id, A.rank + 1, b);
    const [x, y] = cellCenter(b);
    this.burst(x, y, CARDS[id].color, 14);
    this.floatText(x, y - 18, 'РАНГ ' + t.rank, '#ffd84a', 11);
    return true;
  }

  drop(from, to) {
    if (from === to || from < 0 || to < 0) return 'none';
    const A = this.grid[from], B = this.grid[to];
    if (!A) return 'none';
    if (!B) { this.grid[to] = A; this.grid[from] = null; return 'move'; }
    if (this.merge(from, to)) return 'merge';
    this.grid[to] = A; this.grid[from] = B;
    return 'swap';
  }

  // ───── враги и урон ─────
  spawnEnemy(type, hpMul = 1) {
    const def = ENEMIES[type];
    const hp = def.hp * hpScale(Math.max(1, this.wave)) * this.hpMul * hpMul;
    const e = { id: UID++, type, def: { armor: 0, mres: 0, slowRes: 0, stunRes: 0, ...def }, hp, maxhp: hp, dist: 0,
      slow: { amt: 0, t: 0 }, stun: 0, burn: null, poison: { stacks: 0, dps: 0, t: 0, acc: 0 }, vuln: null,
      flash: 0, dead: false, x: PATH_PTS[0][0], y: PATH_PTS[0][1], healAcc: 0 };
    this.enemies.push(e);
    return e;
  }

  hit(e, amt, type = 'phys', src = null, o = {}) {
    if (e.dead) return 0;
    let m = 1;
    if (type === 'phys') m = 1 - e.def.armor; else if (type === 'magic') m = 1 - e.def.mres;
    if (e.vuln && e.vuln.t > 0) m *= 1 + e.vuln.amt;
    const d = amt * m;
    e.hp -= d; e.flash = 0.1;
    if (!o.dot && this.texts < 28) {
      this.texts++;
      this.floatText(e.x + (Math.random() - 0.5) * 8, e.y - e.def.size - 4, o.label || fmt(d), o.big ? '#ffd84a' : '#fff', o.big ? 12 : 9);
    }
    if (e.hp <= 0) this.kill(e);
    return d;
  }

  kill(e) {
    e.dead = true;
    this.kills++;
    const r = e.def.reward * BAL.rewardMul * (1 + BAL.killMana * this.wave);
    this.mana += r;
    this.burst(e.x, e.y, e.def.color, e.def.boss ? 26 : 7);
    if (e.def.boss) { this.shake = 0.5; this.notify(e.def.name + ' повержен!', 'good'); }
  }

  burn(e, dps, dur) { if (!e.burn || dps >= e.burn.dps) e.burn = { dps, t: dur, acc: 0 }; else e.burn.t = Math.max(e.burn.t, dur); }
  poison(e, dps, cap) { const p = e.poison; p.stacks = Math.min(cap, p.stacks + 1); p.dps = Math.max(p.dps, dps); p.t = 4; }
  slow(e, amt, dur) { amt *= 1 - e.def.slowRes; if (amt >= e.slow.amt || e.slow.t <= 0) e.slow.amt = amt; e.slow.t = Math.max(e.slow.t, dur); }
  stun(e, dur) { e.stun = Math.max(e.stun, dur * (1 - e.def.stunRes)); }
  vuln(e, amt, dur) { if (!e.vuln || e.vuln.t <= 0 || amt >= e.vuln.amt) e.vuln = { amt, t: dur }; else e.vuln.t = dur; }
  addMana(n, x, y) { this.mana += n; if (this.texts < 28 && x != null) { this.texts++; this.floatText(x, y - 6, '+' + n.toFixed(1), '#7dd3fc', 8); } }

  // ───── эффекты ─────
  shoot(t, e, o) {
    const [x, y] = this.towerPos(t);
    t.pulse = 1;
    this.projectiles.push({ x, y, e, tx: e.x, ty: e.y, speed: o.speed || 520, color: o.color || '#fff', size: o.size || 3, onHit: o.onHit, trail: [] });
  }
  ring(x, y, r, color) { this.fx.push({ k: 'ring', x, y, r, color, t: 0, life: 0.4 }); }
  bolt(pts, color) { this.fx.push({ k: 'bolt', pts, color, t: 0, life: 0.25, seed: Math.random() * 100 }); }
  floatText(x, y, txt, color, size) { this.fx.push({ k: 'text', x, y, txt, color, size, t: 0, life: 0.8 }); }
  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = 30 + Math.random() * 80;
      this.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, t: 0, life: 0.35 + Math.random() * 0.3 });
    }
  }

  // ───── волны ─────
  startWave() {
    this.wave++;
    const groups = SCENARIOS[this.scenario].waves(this.wave, this.custom);
    for (const g of groups) for (let i = 0; i < g.n; i++) this.queue.push({ at: this.time + (g.delay || 0) + i * g.gap, type: g.type, hp: g.hp || 1 });
    this.queue.sort((a, b) => a.at - b.at);
    this.nextWaveAt = this.time + BAL.waveGap;
    if (groups.some(g => ENEMIES[g.type].boss)) this.notify('Волна ' + this.wave + ' — БОСС!', 'boss');
    else this.notify('Волна ' + this.wave);
  }

  // ───── главный цикл ─────
  update(dt) {
    if (this.over) return;
    this.time += dt;
    this.texts = 0;

    if (this.autoWaves && this.time >= this.nextWaveAt) this.startWave();
    while (this.queue.length && this.queue[0].at <= this.time) { const q = this.queue.shift(); this.spawnEnemy(q.type, q.hp); }

    this.updateEnemies(dt);
    this.updateTowers(dt);
    this.updateProjectiles(dt);
    this.updateFx(dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    if (!this.sandbox && this.lives <= 0) { this.over = true; this.notify('Поражение', 'bad'); }
  }

  updateEnemies(dt) {
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.flash = Math.max(0, e.flash - dt);
      if (e.slow.t > 0) { e.slow.t -= dt; if (e.slow.t <= 0) e.slow.amt = 0; }
      if (e.stun > 0) e.stun -= dt;
      if (e.vuln && e.vuln.t > 0) e.vuln.t -= dt;
      if (e.burn) {
        e.burn.t -= dt; e.burn.acc += dt;
        if (e.burn.acc >= 0.5) { e.burn.acc -= 0.5; this.hit(e, e.burn.dps * 0.5, 'magic', null, { dot: true }); }
        if (e.burn.t <= 0) e.burn = null;
      }
      const p = e.poison;
      if (p.stacks > 0) {
        p.t -= dt; p.acc += dt;
        if (p.acc >= 0.5) { p.acc -= 0.5; this.hit(e, p.stacks * p.dps * 0.5, 'true', null, { dot: true }); }
        if (p.t <= 0) { p.stacks = 0; p.dps = 0; }
      }
      if (e.dead) continue;
      if (e.def.heal) {
        e.healAcc += dt;
        if (e.healAcc >= 1) {
          e.healAcc -= 1;
          for (const o of this.enemies) if (!o.dead && o !== e && !o.def.boss && Math.hypot(o.x - e.x, o.y - e.y) < 75) o.hp = Math.min(o.maxhp, o.hp + o.maxhp * 0.06);
        }
      }
      if (e.stun <= 0) e.dist += e.def.speed * (1 - e.slow.amt) * this.speedMul * dt;
      [e.x, e.y] = pathPos(e.dist);
      if (e.dist >= PATH_LEN) {
        e.dead = true; e.leaked = true; this.leaked++;
        if (!this.sandbox) { this.lives -= e.def.boss ? 3 : 1; this.shake = 0.35; this.notify('Враг прорвался!', 'bad'); }
      }
    }
    this.enemies = this.enemies.filter(e => !e.dead);
  }

  pick(mode) {
    let best = null, bv = -Infinity;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const v = mode === 'strong' ? e.hp : mode === 'weak' ? -(e.hp / e.maxhp) + e.dist * 1e-6 : e.dist;
      if (v > bv) { bv = v; best = e; }
    }
    return best;
  }

  updateTowers(dt) {
    for (const t of this.grid) if (t) { t.aspd = 1; t.dmgb = 0; }
    for (let i = 0; i < CELLS; i++) {
      const t = this.grid[i]; if (!t) continue;
      const sup = CARDS[t.card].support;
      if (!sup) continue;
      for (const n of neighbors(i)) {
        const o = this.grid[n]; if (!o) continue;
        if (sup === 'bard') o.aspd += 0.10 + 0.05 * t.rank; else o.dmgb += 0.12 + 0.06 * t.rank;
      }
    }
    for (let i = 0; i < CELLS; i++) {
      const t = this.grid[i];
      if (!t) continue;
      t.pulse = Math.max(0, t.pulse - dt * 6);
      const c = CARDS[t.card];
      if (c.support) continue;
      t.cd -= dt * t.aspd * (1 + (t.ramp || 0));
      if (t.cd > 0) continue;
      const e = this.pick(c.target);
      if (!e) { t.cd = 0; t.ramp = 0; t.lastTarget = null; continue; }
      t.face = e.x < cellCenter(i)[0] ? -1 : 1;
      c.fire(this, t, e, this.stat(t));
      t.cd += c.rate;
    }
  }

  updateProjectiles(dt) {
    for (const p of this.projectiles) {
      if (p.e && !p.e.dead) { p.tx = p.e.x; p.ty = p.e.y; }
      const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), step = p.speed * dt;
      p.trail.push(p.x, p.y); if (p.trail.length > 8) p.trail.splice(0, 2);
      if (d <= step) { p.done = true; p.onHit(p.e && !p.e.dead ? p.e : null, p.tx, p.ty); }
      else { p.x += dx / d * step; p.y += dy / d * step; }
    }
    this.projectiles = this.projectiles.filter(p => !p.done);
  }

  updateFx(dt) {
    for (const f of this.fx) {
      f.t += dt;
      if (f.k === 'spark') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.92; f.vy *= 0.92; }
      else if (f.k === 'text') f.y -= 18 * dt;
    }
    this.fx = this.fx.filter(f => f.t < f.life);
  }
}

export function fmt(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e4) return Math.round(n / 1e3) + 'k';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'k';
  return n >= 10 ? Math.round(n) + '' : n.toFixed(1).replace(/\.0$/, '');
}

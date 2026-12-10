import { F, PATH_PTS, PATH_LEN, pathPos, cellCenter } from './engine.js';
import { CARDS, COLS, ROWS, CELLS, RANK_COLORS } from './data.js';
import { get as art } from './art.js';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function mix(hex, to, k) {
  const n = parseInt(hex.slice(1), 16), t = to === 'w' ? 255 : 0;
  const ch = s => Math.round(((n >> s) & 255) * (1 - k) + t * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

export class Renderer {
  constructor(canvas) {
    this.cv = canvas;
    this.c = canvas.getContext('2d');
    this.bg = document.createElement('canvas');
    this.k = 1;
  }

  resize() {
    const r = this.cv.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.cv.width = Math.round(r.width * dpr);
    this.cv.height = Math.round(r.width * dpr * F.H / F.W);
    this.k = this.cv.width / F.W;
    this.bg.width = this.cv.width; this.bg.height = this.cv.height;
    this.buildBg();
  }

  buildBg() {
    const c = this.bg.getContext('2d'), k = this.k;
    c.setTransform(k, 0, 0, k, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, F.H);
    g.addColorStop(0, '#171d4d'); g.addColorStop(1, '#0a0e2b');
    c.fillStyle = g; c.fillRect(0, 0, F.W, F.H);
    // звёздная пыль
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,255,${0.03 + rnd() * 0.07})`; c.fillRect(rnd() * F.W, rnd() * F.H, 1.2, 1.2); }

    // дорога
    c.lineJoin = 'round'; c.lineCap = 'round';
    const path = () => { c.beginPath(); PATH_PTS.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
    path(); c.strokeStyle = '#080b22'; c.lineWidth = 38; c.stroke();
    path(); c.strokeStyle = '#2b3370'; c.lineWidth = 34; c.stroke();
    path(); c.strokeStyle = '#1c2352'; c.lineWidth = 28; c.stroke();
    path(); c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 1.5; c.setLineDash([6, 8]); c.stroke(); c.setLineDash([]);
    // стрелки направления
    c.fillStyle = 'rgba(160,180,255,.16)';
    for (let d = 30; d < PATH_LEN - 20; d += 52) {
      const [x, y] = pathPos(d), [x2, y2] = pathPos(d + 3), a = Math.atan2(y2 - y, x2 - x);
      c.save(); c.translate(x, y); c.rotate(a);
      c.beginPath(); c.moveTo(4, 0); c.lineTo(-3, -4); c.lineTo(-1, 0); c.lineTo(-3, 4); c.closePath(); c.fill(); c.restore();
    }

    // доска
    rr(c, F.bx - 6, F.by - 6, F.cell * COLS + 12, F.cell * ROWS + 12, 16);
    const bg = c.createLinearGradient(0, F.by, 0, F.by + F.cell * ROWS);
    bg.addColorStop(0, '#222a66'); bg.addColorStop(1, '#141a44');
    c.fillStyle = bg; c.fill();
    c.strokeStyle = 'rgba(140,160,255,.35)'; c.lineWidth = 1.5; c.stroke();
    for (let i = 0; i < CELLS; i++) {
      const x = F.bx + (i % COLS) * F.cell, y = F.by + Math.floor(i / COLS) * F.cell;
      rr(c, x + 3, y + 3, F.cell - 6, F.cell - 6, 11);
      c.fillStyle = ((i % COLS) + Math.floor(i / COLS)) % 2 ? '#1a2159' : '#151b4d'; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; c.stroke();
    }

    // портал входа и выход
    const [sx, sy] = PATH_PTS[0];
    let rg = c.createRadialGradient(sx, sy, 2, sx, sy, 20);
    rg.addColorStop(0, '#e9d5ff'); rg.addColorStop(0.4, 'rgba(168,85,247,.8)'); rg.addColorStop(1, 'rgba(168,85,247,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(sx, sy, 20, 0, 7); c.fill();
    const [ex, ey] = PATH_PTS[PATH_PTS.length - 1];
    rg = c.createRadialGradient(ex, ey, 2, ex, ey, 20);
    rg.addColorStop(0, '#fecaca'); rg.addColorStop(0.4, 'rgba(244,63,94,.8)'); rg.addColorStop(1, 'rgba(244,63,94,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(ex, ey, 20, 0, 7); c.fill();
    const hi = art('ui', 'heart'); if (hi) c.drawImage(hi, ex - 8, ey - 8, 16, 16);
  }

  draw(g, ui) {
    const c = this.c, k = this.k, T = g.time;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.bg, 0, 0);
    const sh = g.shake > 0 ? g.shake * 8 : 0;
    c.setTransform(k, 0, 0, k, (Math.random() - 0.5) * sh * k, (Math.random() - 0.5) * sh * k);
    c.textAlign = 'center'; c.textBaseline = 'middle';

    const drag = ui.drag && ui.drag.moved ? ui.drag : null;

    // подсветка целей слияния при перетаскивании
    if (drag) {
      const pulse = 0.5 + 0.5 * Math.sin(T * 10);
      for (let i = 0; i < CELLS; i++) {
        if (i === drag.from) continue;
        const [cx, cy] = cellCenter(i);
        if (g.canMerge(drag.from, i)) {
          rr(c, cx - 29, cy - 29, 58, 58, 12);
          c.strokeStyle = `rgba(250,220,80,${0.5 + pulse * 0.5})`; c.lineWidth = 2.5; c.stroke();
        } else if (i === drag.over) {
          rr(c, cx - 29, cy - 29, 58, 58, 12);
          c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.stroke();
        }
      }
    }
    if (ui.selected >= 0 && g.grid[ui.selected]) {
      const [cx, cy] = cellCenter(ui.selected);
      rr(c, cx - 30, cy - 30, 60, 60, 13); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]);
    }

    // башни
    for (let i = 0; i < CELLS; i++) {
      const t = g.grid[i]; if (!t) continue;
      if (drag && drag.from === i) continue;
      const [cx, cy] = cellCenter(i);
      this.tower(c, t, cx, cy, T, 1);
    }

    // враги (дальние — снизу)
    const es = g.enemies.slice().sort((a, b) => a.y - b.y);
    for (const e of es) this.enemy(c, e, T);

    // снаряды
    for (const p of g.projectiles) {
      c.strokeStyle = p.color; c.lineWidth = p.size * 0.8; c.globalAlpha = 0.35; c.lineCap = 'round';
      if (p.trail.length >= 4) { c.beginPath(); c.moveTo(p.trail[0], p.trail[1]); for (let j = 2; j < p.trail.length; j += 2) c.lineTo(p.trail[j], p.trail[j + 1]); c.lineTo(p.x, p.y); c.stroke(); }
      c.globalAlpha = 1; c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size, 0, 7); c.fill();
      c.globalAlpha = 0.3; c.beginPath(); c.arc(p.x, p.y, p.size * 2.2, 0, 7); c.fill(); c.globalAlpha = 1;
    }

    // эффекты
    for (const f of g.fx) {
      const u = f.t / f.life;
      if (f.k === 'ring') {
        c.globalAlpha = 1 - u; c.strokeStyle = f.color; c.lineWidth = 2.5 * (1 - u) + 0.5;
        c.beginPath(); c.arc(f.x, f.y, f.r * (0.3 + 0.7 * u), 0, 7); c.stroke(); c.globalAlpha = 1;
      } else if (f.k === 'bolt') {
        c.globalAlpha = 1 - u; c.strokeStyle = f.color; c.lineWidth = 2; c.lineJoin = 'round';
        c.shadowColor = f.color; c.shadowBlur = 8;
        c.beginPath();
        for (let j = 0; j < f.pts.length - 1; j++) {
          const [x0, y0] = f.pts[j], [x1, y1] = f.pts[j + 1];
          c.moveTo(x0, y0);
          const n = 4;
          for (let q = 1; q <= n; q++) {
            const a = q / n, jx = q < n ? Math.sin(f.seed + j * 9 + q * 5) * 5 : 0, jy = q < n ? Math.cos(f.seed + j * 7 + q * 3) * 5 : 0;
            c.lineTo(x0 + (x1 - x0) * a + jx, y0 + (y1 - y0) * a + jy);
          }
        }
        c.stroke(); c.shadowBlur = 0; c.globalAlpha = 1;
      } else if (f.k === 'spark') {
        c.globalAlpha = 1 - u; c.fillStyle = f.color; c.fillRect(f.x - 1.2, f.y - 1.2, 2.4, 2.4); c.globalAlpha = 1;
      } else if (f.k === 'text') {
        c.globalAlpha = Math.min(1, (1 - u) * 2); c.font = `800 ${f.size}px system-ui,sans-serif`;
        c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(f.txt, f.x, f.y);
        c.fillStyle = f.color; c.fillText(f.txt, f.x, f.y); c.globalAlpha = 1;
      }
    }

    // перетаскиваемая башня
    if (drag) {
      const t = g.grid[drag.from];
      if (t) this.tower(c, t, drag.x, drag.y - 8, T, 1.12, 0.92);
    }
  }

  tower(c, t, cx, cy, T, scale = 1, alpha = 1) {
    const card = CARDS[t.card];
    const age = T - t.born;
    let sc = scale;
    if (age < 0.3) { const q = age / 0.3 - 1, b = 1.70158; sc = scale * Math.max(0.01, q * q * ((b + 1) * q + b) + 1); }
    sc *= 1 + t.pulse * 0.08;
    c.save(); c.translate(cx, cy); c.scale(sc, sc); c.globalAlpha = alpha;
    if (card.support) {
      const p = 0.5 + 0.5 * Math.sin(T * 3);
      c.strokeStyle = card.color; c.globalAlpha = alpha * (0.10 + 0.12 * p); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 40 + 5 * p, 0, 7); c.stroke(); c.globalAlpha = alpha;
    }
    // тень
    c.fillStyle = 'rgba(0,0,0,.4)'; rr(c, -26, -22, 52, 52, 13); c.fill();
    // тёмная плитка с цветным свечением
    const g = c.createLinearGradient(0, -26, 0, 26);
    g.addColorStop(0, mix(card.color, 'k', 0.45)); g.addColorStop(1, mix(card.color, 'k', 0.8));
    rr(c, -26, -26, 52, 52, 13); c.fillStyle = g; c.fill();
    c.save(); rr(c, -26, -26, 52, 52, 13); c.clip();
    const glow = c.createRadialGradient(0, -3, 2, 0, -3, 30);
    glow.addColorStop(0, card.color + 'aa'); glow.addColorStop(1, card.color + '00');
    c.fillStyle = glow; c.fillRect(-26, -26, 52, 52);
    c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(-26, -26, 52, 14);
    c.restore();
    rr(c, -26, -26, 52, 52, 13);
    c.strokeStyle = t.rank > 1 ? RANK_COLORS[t.rank - 1] : card.color; c.globalAlpha = alpha * (t.rank > 1 ? 1 : 0.8);
    c.lineWidth = t.rank > 1 ? 2.6 : 1.6; c.stroke(); c.globalAlpha = alpha;
    // иконка
    const im = art('card', t.card);
    if (im) c.drawImage(im, -19, -23, 38, 38);
    // ранг
    if (t.rank >= 7) { c.font = '800 11px system-ui,sans-serif'; c.fillStyle = '#fff3a0'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.strokeText('★ MAX ★', 0, 18); c.fillText('★ MAX ★', 0, 18); }
    else {
      const n = t.rank, sp = 8, x0 = -((n - 1) * sp) / 2;
      for (let i = 0; i < n; i++) {
        c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(x0 + i * sp, 18.5, 3.4, 0, 7); c.fill();
        c.fillStyle = RANK_COLORS[t.rank - 1]; c.beginPath(); c.arc(x0 + i * sp, 18.5, 2.6, 0, 7); c.fill();
      }
    }
    c.restore();
  }

  enemy(c, e, T) {
    const d = e.def, s = d.size, bob = Math.sin(T * 9 + e.id) * 1.3 * (e.stun > 0 ? 0 : 1);
    c.save(); c.translate(e.x, e.y + bob);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, s * 0.75 - bob, s * 0.9, s * 0.35, 0, 0, 7); c.fill();
    // подложка
    const rg = c.createRadialGradient(0, 0, 1, 0, 0, s * 1.2);
    rg.addColorStop(0, d.color + 'cc'); rg.addColorStop(1, d.color + '00');
    c.fillStyle = rg; c.beginPath(); c.arc(0, 0, s * 1.25, 0, 7); c.fill();
    if (d.boss) { c.strokeStyle = d.color; c.lineWidth = 1.5; c.globalAlpha = 0.6; c.beginPath(); c.arc(0, 0, s * 1.05, 0, 7); c.stroke(); c.globalAlpha = 1; }
    // статусы под спрайтом
    if (e.slow.t > 0) { c.strokeStyle = '#67e8f9'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, s * 1.0, 0, 7); c.stroke(); }
    if (e.vuln && e.vuln.t > 0) { c.strokeStyle = '#c084fc'; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.arc(0, 0, s * 1.15, T * 2, T * 2 + 7); c.stroke(); c.setLineDash([]); }
    const im = art('enemy', e.type), sz = s * 2.5;
    if (e.flash > 0) c.globalAlpha = 0.55;
    if (im) c.drawImage(im, -sz / 2, -sz / 2 - 1, sz, sz);
    c.globalAlpha = 1;
    if (e.burn) { const fl = art('card', 'pyro'); if (fl) c.drawImage(fl, s * 0.35, -s * 1.05, s * 0.9, s * 0.9); }
    if (e.poison.stacks > 0) { c.fillStyle = '#a3e635'; for (let i = 0; i < Math.min(5, e.poison.stacks); i++) { c.beginPath(); c.arc(-s * 0.7 + i * 3.4, s * 1.0, 1.4, 0, 7); c.fill(); } }
    if (e.stun > 0) {
      c.fillStyle = '#fde047';
      for (let i = 0; i < 3; i++) {
        const a = T * 6 + i * 2.094, x = Math.cos(a) * s * 0.7, y = -s * 1.15 + Math.sin(a) * 2.2;
        c.beginPath(); c.moveTo(x, y - 2.6); c.lineTo(x + 0.9, y - 0.9); c.lineTo(x + 2.6, y); c.lineTo(x + 0.9, y + 0.9); c.lineTo(x, y + 2.6); c.lineTo(x - 0.9, y + 0.9); c.lineTo(x - 2.6, y); c.lineTo(x - 0.9, y - 0.9); c.closePath(); c.fill();
      }
    }
    // полоска HP
    if (e.hp < e.maxhp || d.boss) {
      const w = s * 2.2, h = d.boss ? 4 : 3, y = -s - 6, p = Math.max(0, e.hp / e.maxhp);
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(-w / 2 - 1, y - 1, w + 2, h + 2);
      c.fillStyle = p > 0.5 ? '#4ade80' : p > 0.25 ? '#fbbf24' : '#f87171'; c.fillRect(-w / 2, y, w * p, h);
    }
    c.restore();
  }
}

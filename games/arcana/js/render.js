import { F, PATH_PTS, PATH_LEN, pathPos, cellCenter } from './engine.js';
import { CARDS, COLS, ROWS, CELLS, RANK_COLORS } from './data.js';
import { get as art } from './art.js';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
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

  // ───── статичный фон: луг, дорога, рама и плиты ─────
  buildBg() {
    const c = this.bg.getContext('2d'), k = this.k;
    c.setTransform(k, 0, 0, k, 0, 0);
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;

    // луг
    let g = c.createLinearGradient(0, 0, 0, F.H);
    g.addColorStop(0, '#3f9559'); g.addColorStop(1, '#276a49');
    c.fillStyle = g; c.fillRect(0, 0, F.W, F.H);
    for (let i = 0; i < 16; i++) {
      const x = rnd() * F.W, y = rnd() * F.H, r = 30 + rnd() * 40;
      const rg = c.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, 'rgba(190,255,170,.10)'); rg.addColorStop(1, 'rgba(190,255,170,0)');
      c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.lineCap = 'round';
    for (let i = 0; i < 120; i++) {
      const x = rnd() * F.W, y = rnd() * F.H, dark = rnd() < 0.55;
      c.strokeStyle = dark ? 'rgba(18,72,42,.4)' : 'rgba(190,255,160,.28)'; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 1.6, y - 3.4); c.moveTo(x, y); c.lineTo(x + 0.2, y - 4); c.moveTo(x, y); c.lineTo(x + 1.8, y - 3.2); c.stroke();
    }
    const flowerCols = ['#fff7d6', '#ffd84a', '#ffb3d1', '#ffffff'];
    for (let i = 0; i < 26; i++) {
      const x = rnd() * F.W, y = rnd() * F.H;
      c.fillStyle = flowerCols[i % 4]; c.beginPath(); c.arc(x, y, 1.5, 0, 7); c.fill();
      c.fillStyle = '#f59e0b'; c.beginPath(); c.arc(x, y, 0.6, 0, 7); c.fill();
    }

    // дорога
    c.lineJoin = 'round'; c.lineCap = 'round';
    const path = () => { c.beginPath(); PATH_PTS.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
    path(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 42; c.stroke();
    path(); c.strokeStyle = '#5b4026'; c.lineWidth = 39; c.stroke();
    path(); c.strokeStyle = '#a98254'; c.lineWidth = 35; c.stroke();
    path(); c.strokeStyle = '#c8a672'; c.lineWidth = 27; c.stroke();
    for (let d = 0; d < PATH_LEN; d += 6) {
      const [x, y] = pathPos(d), [x2, y2] = pathPos(d + 1);
      const tx = x2 - x, ty = y2 - y, n = Math.hypot(tx, ty) || 1, nx = -ty / n, ny = tx / n;
      for (let j = 0; j < 3; j++) {
        const off = (rnd() - 0.5) * 30, px = x + nx * off, py = y + ny * off;
        c.fillStyle = rnd() < 0.5 ? 'rgba(110,78,44,.30)' : 'rgba(255,236,190,.30)';
        c.beginPath(); c.ellipse(px, py, 2.4 + rnd() * 2, 1.8 + rnd() * 1.4, rnd() * 3, 0, 7); c.fill();
      }
    }
    // стрелки направления
    c.fillStyle = 'rgba(90,60,28,.28)';
    for (let d = 40; d < PATH_LEN - 30; d += 56) {
      const [x, y] = pathPos(d), [x2, y2] = pathPos(d + 3), a = Math.atan2(y2 - y, x2 - x);
      c.save(); c.translate(x, y); c.rotate(a);
      c.beginPath(); c.moveTo(5, 0); c.lineTo(-3, -4.4); c.lineTo(-1, 0); c.lineTo(-3, 4.4); c.closePath(); c.fill(); c.restore();
    }

    // деревянная рама
    const fx = F.bx - 8, fy = F.by - 8, fw = F.cell * COLS + 16, fh = F.cell * ROWS + 16;
    rr(c, fx, fy + 3, fw, fh, 14); c.fillStyle = 'rgba(0,0,0,.35)'; c.fill();
    g = c.createLinearGradient(0, fy, 0, fy + fh);
    g.addColorStop(0, '#c08a4c'); g.addColorStop(0.5, '#9a6633'); g.addColorStop(1, '#6e431c');
    rr(c, fx, fy, fw, fh, 14); c.fillStyle = g; c.fill();
    c.strokeStyle = '#2f1d0c'; c.lineWidth = 2; c.stroke();
    rr(c, fx + 1.8, fy + 1.8, fw - 3.6, fh - 3.6, 12.5); c.strokeStyle = 'rgba(255,225,170,.38)'; c.lineWidth = 1.2; c.stroke();
    c.strokeStyle = 'rgba(60,30,8,.25)'; c.lineWidth = 1;
    for (let x = fx + 14; x < fx + fw - 10; x += 22) { c.beginPath(); c.moveTo(x, fy + 2); c.lineTo(x, fy + 6); c.moveTo(x + 7, fy + fh - 2); c.lineTo(x + 7, fy + fh - 6); c.stroke(); }
    // внутренняя «земля» под плитами
    rr(c, fx + 6, fy + 6, fw - 12, fh - 12, 9); c.fillStyle = '#1b2244'; c.fill();
    // заклёпки
    for (const [x, y] of [[fx + 6, fy + 6], [fx + fw - 6, fy + 6], [fx + 6, fy + fh - 6], [fx + fw - 6, fy + fh - 6], [F.W / 2, fy + 3.2], [F.W / 2, fy + fh - 3.2]]) {
      c.fillStyle = '#e6dfc9'; c.strokeStyle = '#3a2410'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - 0.7, y - 0.7, 0.8, 0, 7); c.fill();
    }

    // каменные плиты
    for (let i = 0; i < CELLS; i++) {
      const cx = i % COLS, cy = Math.floor(i / COLS), x = F.bx + cx * F.cell + 2.5, y = F.by + cy * F.cell + 2.5, w = F.cell - 5;
      const alt = (cx + cy) % 2;
      g = c.createLinearGradient(0, y, 0, y + w);
      g.addColorStop(0, alt ? '#8b95b8' : '#7f89ae'); g.addColorStop(1, alt ? '#5f6a95' : '#566189');
      rr(c, x, y, w, w, 9); c.fillStyle = g; c.fill();
      c.strokeStyle = '#272f58'; c.lineWidth = 1.6; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(x + 9, y + 2.6); c.lineTo(x + w - 9, y + 2.6); c.stroke();
      c.strokeStyle = 'rgba(0,0,10,.18)'; c.beginPath(); c.moveTo(x + 9, y + w - 2.4); c.lineTo(x + w - 9, y + w - 2.4); c.stroke();
      // трещинки и мох
      c.strokeStyle = 'rgba(20,24,50,.35)'; c.lineWidth = 1;
      const a = rnd() * 40 + 8, b = rnd() * 40 + 8;
      c.beginPath(); c.moveTo(x + a, y + w); c.lineTo(x + a + 3, y + w - 5); c.lineTo(x + a - 1, y + w - 9); c.stroke();
      if (rnd() < 0.5) { c.fillStyle = 'rgba(110,200,110,.35)'; c.beginPath(); c.ellipse(x + b, y + 5, 5, 2.2, 0, 0, 7); c.fill(); }
    }

    // портал входа
    const [sx, sy] = PATH_PTS[0];
    let rg = c.createRadialGradient(sx, sy, 1, sx, sy, 19);
    rg.addColorStop(0, '#f5e6ff'); rg.addColorStop(0.35, 'rgba(192,110,255,.9)'); rg.addColorStop(1, 'rgba(120,40,200,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(sx, sy, 19, 0, 7); c.fill();
    c.strokeStyle = 'rgba(235,210,255,.8)'; c.lineWidth = 1.6;
    for (const r of [6, 10, 14]) { c.beginPath(); c.arc(sx, sy, r, r * 0.4, r * 0.4 + 4.2); c.stroke(); }

    // ворота замка (выход)
    const [ex, ey] = PATH_PTS[PATH_PTS.length - 1];
    rr(c, ex - 11, ey - 15, 22, 30, 5); c.fillStyle = '#8e98b8'; c.fill(); c.strokeStyle = '#2a3258'; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = '#3a2410'; c.beginPath(); c.moveTo(ex - 6, ey + 15); c.lineTo(ex - 6, ey + 3); c.arc(ex, ey + 3, 6, Math.PI, 0); c.lineTo(ex + 6, ey + 15); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ex - 9, ey - 12); c.lineTo(ex + 9, ey - 12); c.stroke();
    const hi = art('ui', 'heart'); if (hi) c.drawImage(hi, ex - 7, ey - 11, 14, 14);
  }

  draw(g, ui) {
    const c = this.c, k = this.k, T = g.time;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.bg, 0, 0);
    const sh = g.shake > 0 ? g.shake * 8 : 0;
    c.setTransform(k, 0, 0, k, (Math.random() - 0.5) * sh * k, (Math.random() - 0.5) * sh * k);
    c.textAlign = 'center'; c.textBaseline = 'middle';

    const drag = ui.drag && ui.drag.moved ? ui.drag : null;

    // подсветка целей слияния
    if (drag) {
      const pulse = 0.5 + 0.5 * Math.sin(T * 10);
      for (let i = 0; i < CELLS; i++) {
        if (i === drag.from) continue;
        const [cx, cy] = cellCenter(i);
        if (g.canMerge(drag.from, i)) {
          rr(c, cx - 30, cy - 30, 60, 60, 11);
          c.fillStyle = `rgba(255,224,90,${0.12 + pulse * 0.16})`; c.fill();
          c.strokeStyle = `rgba(255,224,90,${0.6 + pulse * 0.4})`; c.lineWidth = 2.6; c.stroke();
        } else if (i === drag.over) {
          rr(c, cx - 30, cy - 30, 60, 60, 11);
          c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.6; c.stroke();
        }
      }
    }
    if (ui.selected >= 0 && g.grid[ui.selected]) {
      const [cx, cy] = cellCenter(ui.selected);
      rr(c, cx - 30, cy - 30, 60, 60, 11); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]);
    }

    // герои
    for (let i = 0; i < CELLS; i++) {
      const t = g.grid[i]; if (!t) continue;
      if (drag && drag.from === i) continue;
      const [cx, cy] = cellCenter(i);
      this.tower(c, t, cx, cy, T, 1, 1, i);
    }

    // враги: дальние рисуются первыми
    const es = g.enemies.slice().sort((a, b) => a.y - b.y);
    for (const e of es) this.enemy(c, e, T);

    // снаряды
    for (const p of g.projectiles) {
      c.strokeStyle = p.color; c.lineWidth = p.size * 0.9; c.globalAlpha = 0.4; c.lineCap = 'round';
      if (p.trail.length >= 4) { c.beginPath(); c.moveTo(p.trail[0], p.trail[1]); for (let j = 2; j < p.trail.length; j += 2) c.lineTo(p.trail[j], p.trail[j + 1]); c.lineTo(p.x, p.y); c.stroke(); }
      c.globalAlpha = 0.35; c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size * 2.4, 0, 7); c.fill();
      c.globalAlpha = 1; c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, p.size * 0.8, 0, 7); c.fill();
      c.strokeStyle = p.color; c.lineWidth = 1.2; c.beginPath(); c.arc(p.x, p.y, p.size, 0, 7); c.stroke();
    }

    // эффекты
    for (const f of g.fx) {
      const u = f.t / f.life;
      if (f.k === 'ring') {
        c.globalAlpha = 1 - u; c.strokeStyle = f.color; c.lineWidth = 3 * (1 - u) + 0.6;
        c.beginPath(); c.arc(f.x, f.y, f.r * (0.3 + 0.7 * u), 0, 7); c.stroke(); c.globalAlpha = 1;
      } else if (f.k === 'bolt') {
        c.globalAlpha = 1 - u; c.strokeStyle = f.color; c.lineWidth = 2.4; c.lineJoin = 'round';
        c.shadowColor = f.color; c.shadowBlur = 10;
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
        c.globalAlpha = 1 - u; c.fillStyle = f.color; c.fillRect(f.x - 1.4, f.y - 1.4, 2.8, 2.8); c.globalAlpha = 1;
      } else if (f.k === 'text') {
        c.globalAlpha = Math.min(1, (1 - u) * 2); c.font = `900 ${f.size}px system-ui,sans-serif`;
        c.lineWidth = 3.2; c.strokeStyle = 'rgba(20,10,40,.9)'; c.lineJoin = 'round'; c.strokeText(f.txt, f.x, f.y);
        c.fillStyle = f.color; c.fillText(f.txt, f.x, f.y); c.globalAlpha = 1;
      }
    }

    // перетаскиваемый герой
    if (drag) {
      const t = g.grid[drag.from];
      if (t) this.tower(c, t, drag.x, drag.y - 10, T, 1.15, 0.95, -1);
    }
  }

  // ───── герой на плите ─────
  tower(c, t, cx, cy, T, scale = 1, alpha = 1, idx = 0) {
    const card = CARDS[t.card];
    const age = T - t.born;
    let sc = scale;
    if (age < 0.3) { const q = age / 0.3 - 1, b = 1.70158; sc = scale * Math.max(0.01, q * q * ((b + 1) * q + b) + 1); }
    c.save(); c.translate(cx, cy); c.globalAlpha = alpha;

    if (card.support) {
      const p = 0.5 + 0.5 * Math.sin(T * 3);
      c.strokeStyle = card.color; c.globalAlpha = alpha * (0.14 + 0.14 * p); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 42 + 5 * p, 0, 7); c.stroke(); c.globalAlpha = alpha;
    }

    // цветной «пьедестал» под героем и тень
    const gl = c.createRadialGradient(0, 14, 2, 0, 14, 26);
    gl.addColorStop(0, card.color + 'cc'); gl.addColorStop(1, card.color + '00');
    c.fillStyle = gl; c.beginPath(); c.ellipse(0, 14, 27, 14, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(10,10,30,.45)'; c.beginPath(); c.ellipse(0, 20, 14 * sc, 4.6 * sc, 0, 0, 7); c.fill();

    // сам герой (идл-покачивание, «прыжок» при выстреле, поворот к цели)
    const bob = Math.sin(T * 3.2 + idx * 1.7) * 1.1;
    const sx = (1 + t.pulse * 0.07) * (t.face || 1), sy = 1 - t.pulse * 0.06 + Math.sin(T * 3.2 + idx * 1.7) * 0.012;
    const im = art('card', t.card);
    const S = 50 * sc;
    if (im) {
      c.save(); c.translate(0, 22 + bob); c.scale(sx, sy);
      c.drawImage(im, -S / 2, -S + 2, S, S);
      c.restore();
    }

    // ранг
    if (t.rank >= 7) {
      c.font = '900 10px system-ui,sans-serif'; c.fillStyle = '#fff3a0'; c.strokeStyle = 'rgba(30,10,50,.9)'; c.lineWidth = 3; c.lineJoin = 'round';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('★ MAX ★', 0, -26); c.fillText('★ MAX ★', 0, -26);
    } else {
      const n = t.rank, sp = 7.6, x0 = -((n - 1) * sp) / 2;
      for (let i = 0; i < n; i++) {
        c.fillStyle = 'rgba(15,8,35,.8)'; c.beginPath(); c.arc(x0 + i * sp, -26, 3.7, 0, 7); c.fill();
        c.fillStyle = RANK_COLORS[t.rank - 1]; c.beginPath(); c.arc(x0 + i * sp, -26, 2.7, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x0 + i * sp - 0.8, -26.8, 0.9, 0, 7); c.fill();
      }
    }
    c.restore();
  }

  enemy(c, e, T) {
    const d = e.def, s = d.size;
    // направление взгляда по ходу движения
    const [nx] = pathPos(Math.min(e.dist + 3, 1e9));
    if (Math.abs(nx - e.x) > 0.3) e._f = nx < e.x ? -1 : 1;
    const f = e._f || 1;
    const walk = e.stun > 0 ? 0 : Math.sin(T * 9 + e.id);
    const bob = -Math.abs(walk) * 2.2;
    const sz = 14 + s * 1.7;
    c.save(); c.translate(e.x, e.y);
    c.fillStyle = 'rgba(10,10,30,.4)'; c.beginPath(); c.ellipse(0, sz * 0.38, sz * 0.36, sz * 0.12, 0, 0, 7); c.fill();
    if (d.boss) { const gl = c.createRadialGradient(0, 0, 2, 0, 0, sz * 0.9); gl.addColorStop(0, d.color + '77'); gl.addColorStop(1, d.color + '00'); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, sz * 0.9, 0, 7); c.fill(); }
    // статусы под спрайтом
    if (e.slow.t > 0) { c.strokeStyle = '#67e8f9'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, sz * 0.36, sz * 0.5, sz * 0.18, 0, 0, 7); c.stroke(); }
    if (e.vuln && e.vuln.t > 0) { c.strokeStyle = '#d17bff'; c.lineWidth = 1.6; c.setLineDash([3, 3]); c.beginPath(); c.ellipse(0, sz * 0.36, sz * 0.58, sz * 0.22, 0, T * 2, T * 2 + 7); c.stroke(); c.setLineDash([]); }

    const im = art('enemy', e.type);
    if (e.flash > 0) c.globalAlpha = 0.55;
    if (im) {
      c.save(); c.translate(0, sz * 0.4 + bob); c.rotate(walk * 0.06 * f); c.scale(f * (1 + Math.abs(walk) * 0.03), 1 - Math.abs(walk) * 0.04);
      c.drawImage(im, -sz / 2, -sz, sz, sz);
      c.restore();
    }
    c.globalAlpha = 1;
    const top = -sz * 0.68;
    if (e.burn) { const fl = art('card', 'pyro'); if (fl) c.drawImage(fl, sz * 0.15, top - 6, 11, 11); }
    if (e.poison.stacks > 0) { c.fillStyle = '#a3e635'; c.strokeStyle = '#1a2e05'; c.lineWidth = 0.8; for (let i = 0; i < Math.min(5, e.poison.stacks); i++) { c.beginPath(); c.arc(-sz * 0.3 + i * 4, sz * 0.5, 1.7, 0, 7); c.fill(); c.stroke(); } }
    if (e.stun > 0) {
      c.fillStyle = '#fde047';
      for (let i = 0; i < 3; i++) {
        const a = T * 6 + i * 2.094, x = Math.cos(a) * sz * 0.3, y = top - 4 + Math.sin(a) * 2.2;
        c.beginPath(); c.moveTo(x, y - 2.8); c.lineTo(x + 1, y - 1); c.lineTo(x + 2.8, y); c.lineTo(x + 1, y + 1); c.lineTo(x, y + 2.8); c.lineTo(x - 1, y + 1); c.lineTo(x - 2.8, y); c.lineTo(x - 1, y - 1); c.closePath(); c.fill();
      }
    }
    // полоска HP
    if (e.hp < e.maxhp || d.boss) {
      const w = Math.max(18, sz * 0.7), h = d.boss ? 4.4 : 3.4, y = -sz * 0.62 - 7, p = Math.max(0, e.hp / e.maxhp);
      c.fillStyle = 'rgba(15,8,35,.85)'; rr(c, -w / 2 - 1.2, y - 1.2, w + 2.4, h + 2.4, 2.4); c.fill();
      c.fillStyle = p > 0.5 ? '#4ade80' : p > 0.25 ? '#fbbf24' : '#f87171'; rr(c, -w / 2, y, Math.max(1, w * p), h, 1.6); c.fill();
    }
    c.restore();
  }
}

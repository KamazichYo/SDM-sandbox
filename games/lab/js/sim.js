// ───────────────────────── 3D-симуляция вещества ─────────────────────────
// Мир — сетка вокселей X×Y×Z. Каждая ячейка хранит тип вещества и небольшой счётчик (aux).
// Правила применяются локально к ячейкам (клеточный автомат), поэтому из простых правил
// возникают растекание воды, осыпание земли, конвекция огня и т.д.

export const M = { EMPTY: 0, PLATFORM: 1, EARTH: 2, MUD: 3, WATER: 4, FIRE: 5, STEAM: 6 };
export const FLOOR = 2;                  // толщина платформы (в ячейках)

const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const D6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

export class World {
  constructor(X = 48, Y = 40, Z = 48) {
    this.X = X; this.Y = Y; this.Z = Z; this.XZ = X * Z;
    const N = X * Y * Z;
    this.type = new Uint8Array(N);
    this.aux = new Uint8Array(N);
    this.mv = new Uint8Array(N);         // метка «уже двигалась в этом такте»
    this.tick = 0;
    this.rs = 2463534242;
    this.clear();
  }

  clear() {
    this.type.fill(0); this.aux.fill(0); this.mv.fill(0);
    this.type.fill(M.PLATFORM, 0, this.XZ * FLOOR);
  }

  rnd() { let x = this.rs; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.rs = x >>> 0; return this.rs / 4294967296; }
  idx(x, y, z) { return (y * this.Z + z) * this.X + x; }
  at(x, y, z) {
    if (x < 0 || x >= this.X || y < 0 || y >= this.Y || z < 0 || z >= this.Z) return M.PLATFORM;   // стенки — «стекло»
    return this.type[(y * this.Z + z) * this.X + x];
  }

  _move(i, j, tag) { const t = this.type, a = this.aux; t[j] = t[i]; a[j] = a[i]; t[i] = 0; a[i] = 0; this.mv[j] = tag; }
  _swap(i, j, tag) {
    const t = this.type, a = this.aux, mv = this.mv;
    const tt = t[i], aa = a[i]; t[i] = t[j]; a[i] = a[j]; t[j] = tt; a[j] = aa; mv[i] = tag; mv[j] = tag;
  }

  // ───── один такт симуляции ─────
  step() {
    const { X, Y, Z, XZ, type, mv } = this;
    this.tick++;
    const tag = (this.tick & 255) || 1;
    const flip = this.tick & 1;
    // проход 1: вещества, падающие вниз (снизу вверх)
    for (let y = FLOOR; y < Y; y++) {
      for (let zz = 0; zz < Z; zz++) {
        const z = flip ? Z - 1 - zz : zz;
        for (let xx = 0; xx < X; xx++) {
          const x = (flip ^ (zz & 1)) ? X - 1 - xx : xx;
          const i = (y * Z + z) * X + x, t = type[i];
          if (t < M.EARTH || t > M.WATER || mv[i] === tag) continue;
          if (t === M.WATER) this._water(x, y, z, i, tag); else this._earth(x, y, z, i, t, tag);
        }
      }
    }
    // проход 2: газы, поднимающиеся вверх (сверху вниз)
    for (let y = Y - 1; y >= FLOOR; y--) {
      for (let zz = 0; zz < Z; zz++) {
        const z = flip ? zz : Z - 1 - zz;
        for (let xx = 0; xx < X; xx++) {
          const x = (flip ^ (zz & 1)) ? xx : X - 1 - xx;
          const i = (y * Z + z) * X + x, t = type[i];
          if (t < M.FIRE || mv[i] === tag) continue;
          if (t === M.FIRE) this._fire(x, y, z, i, tag); else this._steam(x, y, z, i, tag);
        }
      }
    }
  }

  // Вода: падает, стекает по диагонали, растекается по горизонтали до выравнивания уровня,
  // впитывается землёй. Плотнее газов (вытесняет их), легче земли.
  _water(x, y, z, i, tag) {
    const XZ = this.XZ, type = this.type;
    const d = this.at(x, y - 1, z);
    if (d === M.EMPTY || d >= M.FIRE) { d === M.EMPTY ? this._move(i, i - XZ, tag) : this._swap(i, i - XZ, tag); return; }
    if (d === M.EARTH && this.rnd() < 0.05) { type[i] = 0; this.aux[i] = 0; type[i - XZ] = M.MUD; return; }   // впитывание
    const r = (this.rnd() * 8) | 0;
    for (let k = 0; k < 8; k++) {
      const [dx, dz] = D8[(r + k) & 7];
      if (this.at(x + dx, y, z + dz) === M.EMPTY && this.at(x + dx, y - 1, z + dz) === M.EMPTY) {
        this._move(i, this.idx(x + dx, y - 1, z + dz), tag); return;
      }
    }
    const [dx, dz] = D8[r];
    let best = 0;
    for (let s = 1; s <= 3; s++) { if (this.at(x + dx * s, y, z + dz * s) !== M.EMPTY) break; best = s; }
    if (best) { this._move(i, this.idx(x + dx * best, y, z + dz * best), tag); return; }
    if (this.rnd() < 0.08) {                                    // боковое впитывание
      for (const [ax, ay, az] of D6) if (this.at(x + ax, y + ay, z + az) === M.EARTH && this.rnd() < 0.5) {
        type[i] = 0; this.aux[i] = 0; type[this.idx(x + ax, y + ay, z + az)] = M.MUD; return;
      }
    }
  }

  // Земля — сыпучее вещество: падает, тонет в воде (плотнее), осыпается под углом естественного откоса.
  // Мокрая земля (грязь) слипается: откос круче, течёт медленно.
  _earth(x, y, z, i, t, tag) {
    const XZ = this.XZ;
    const d = this.at(x, y - 1, z);
    if (d === M.EMPTY || d === M.WATER || d >= M.FIRE) { d === M.EMPTY ? this._move(i, i - XZ, tag) : this._swap(i, i - XZ, tag); return; }
    if (this.rnd() > (t === M.MUD ? 0.08 : 0.85)) return;
    const r = (this.rnd() * 8) | 0;
    for (let k = 0; k < 8; k++) {
      const [dx, dz] = D8[(r + k) & 7];
      const s = this.at(x + dx, y, z + dz);
      if (s !== M.EMPTY && s !== M.WATER && s < M.FIRE) continue;
      const b = this.at(x + dx, y - 1, z + dz);
      if (b === M.EMPTY || b === M.WATER || b >= M.FIRE) {
        const j = this.idx(x + dx, y - 1, z + dz);
        b === M.EMPTY ? this._move(i, j, tag) : this._swap(i, j, tag);
        return;
      }
    }
  }

  // Огонь: горячий газ. Горячее легче холодного — поднимается (конвекция), мерцает, гаснет без топлива.
  // Нагревает соседнюю воду до кипения (→ пар) и сушит мокрую землю.
  _fire(x, y, z, i, tag) {
    const type = this.type, aux = this.aux;
    if (--aux[i] === 0) { type[i] = 0; return; }
    const [ax, ay, az] = D6[(this.rnd() * 6) | 0];
    const nx = x + ax, ny = y + ay, nz = z + az;
    const tn = this.at(nx, ny, nz);
    if (tn === M.WATER) {
      const j = this.idx(nx, ny, nz); type[j] = M.STEAM; aux[j] = 140 + ((this.rnd() * 100) | 0);
      if (this.rnd() < 0.5) { type[i] = 0; aux[i] = 0; return; }
    } else if (tn === M.MUD && this.rnd() < 0.15) {
      const j = this.idx(nx, ny, nz); type[j] = M.EARTH;
      if (this.at(nx, ny + 1, nz) === M.EMPTY) { const k = j + this.XZ; type[k] = M.STEAM; aux[k] = 100 + ((this.rnd() * 60) | 0); }
    }
    this._rise(x, y, z, i, tag, 0.6);
  }

  // Пар: газ, поднимается, со временем остывает и конденсируется обратно в воду.
  _steam(x, y, z, i, tag) {
    const type = this.type, aux = this.aux;
    if (--aux[i] === 0) { type[i] = this.rnd() < 0.5 ? M.WATER : 0; return; }
    this._rise(x, y, z, i, tag, 0.55);
  }

  _rise(x, y, z, i, tag, pUp) {
    const r = this.rnd();
    if (r < pUp) { if (this.at(x, y + 1, z) === M.EMPTY) { this._move(i, i + this.XZ, tag); return; } }
    const [dx, dz] = D8[(this.rnd() * 8) | 0];
    if (r < pUp + 0.25) { if (this.at(x + dx, y + 1, z + dz) === M.EMPTY) { this._move(i, this.idx(x + dx, y + 1, z + dz), tag); return; } }
    if (this.at(x + dx, y, z + dz) === M.EMPTY) this._move(i, this.idx(x + dx, y, z + dz), tag);
  }

  // ───── кисть ─────
  _put(x, y, z, mat, p) {
    if (x < 0 || x >= this.X || y < FLOOR || y >= this.Y || z < 0 || z >= this.Z) return 0;
    const i = this.idx(x, y, z);
    if (mat === M.EMPTY) { if (this.type[i] !== M.EMPTY) { this.type[i] = 0; this.aux[i] = 0; return 1; } return 0; }
    if (this.type[i] !== M.EMPTY || this.rnd() > p) return 0;
    this.type[i] = mat;
    this.aux[i] = mat === M.FIRE ? 45 + ((this.rnd() * 70) | 0) : mat === M.STEAM ? 150 + ((this.rnd() * 90) | 0) : 0;
    return 1;
  }
  // шар
  paintSphere(cx, cy, cz, r, mat, p = 0.5) {
    let n = 0; const R = Math.ceil(r), r2 = (r + 0.35) * (r + 0.35);
    for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++)
      if (dx * dx + dy * dy + dz * dz <= r2) n += this._put(cx + dx, cy + dy, cz + dz, mat, p);
    return n;
  }
  // «столб» для 2D-режима: диск в плоскости XY, протянутый по глубине
  paintPrism(cx, cy, r, mat, p, z0, z1) {
    let n = 0; const R = Math.ceil(r), r2 = (r + 0.35) * (r + 0.35);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= r2)
      for (let z = z0; z <= z1; z++) n += this._put(cx + dx, cy + dy, z, mat, p);
    return n;
  }

  count(mat) { let n = 0; const t = this.type; for (let i = this.XZ * FLOOR; i < t.length; i++) if (t[i] === mat) n++; return n; }
}

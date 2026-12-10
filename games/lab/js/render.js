import * as THREE from './vendor/three.module.min.js';
import { M, FLOOR } from './sim.js';

// ───────────────────────── шейдеры вокселей ─────────────────────────
const VERT = `
attribute vec3 offset;
attribute vec4 color;
uniform float uScale;
varying vec3 vN;
varying vec4 vC;
varying vec2 vUv;
void main() {
  vN = normal; vC = color; vUv = uv;
  vec3 p = position * uScale + offset;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAG_SOLID = `
uniform vec3 uLight;
varying vec3 vN; varying vec4 vC; varying vec2 vUv;
void main() {
  float d = max(dot(normalize(vN), uLight), 0.0);
  float shade = 0.50 + 0.62 * d;
  float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  shade *= mix(0.80, 1.0, smoothstep(0.0, 0.10, e));
  gl_FragColor = vec4(vC.rgb * shade, 1.0);
}`;
const FRAG_FLUID = `
uniform vec3 uLight;
varying vec3 vN; varying vec4 vC; varying vec2 vUv;
void main() {
  float d = max(dot(normalize(vN), uLight), 0.0);
  float shade = 0.62 + 0.45 * d;
  float top = step(0.5, vN.y);
  vec3 col = vC.rgb * shade + top * vec3(0.10, 0.14, 0.18);
  float a = vC.a + top * 0.10;
  gl_FragColor = vec4(col, a);
}`;
const FRAG_FIRE = `
varying vec3 vN; varying vec4 vC; varying vec2 vUv;
void main() {
  float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  float glow = 0.55 + 0.9 * smoothstep(0.0, 0.5, e);
  gl_FragColor = vec4(vC.rgb * glow * 1.15, vC.a);
}`;

function boxInstanced(max) {
  const base = new THREE.BoxGeometry(1, 1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  g.setAttribute('position', base.getAttribute('position'));
  g.setAttribute('normal', base.getAttribute('normal'));
  g.setAttribute('uv', base.getAttribute('uv'));
  const off = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); off.setUsage(THREE.DynamicDrawUsage);
  const col = new THREE.InstancedBufferAttribute(new Uint8Array(max * 4), 4, true); col.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('offset', off); g.setAttribute('color', col);
  g.instanceCount = 0;
  return g;
}

function gridTexture(w, h, cell, bg, line, border) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.strokeStyle = line; x.lineWidth = 1;
  for (let i = 0; i <= w; i += cell) { x.beginPath(); x.moveTo(i + 0.5, 0); x.lineTo(i + 0.5, h); x.stroke(); }
  for (let j = 0; j <= h; j += cell) { x.beginPath(); x.moveTo(0, j + 0.5); x.lineTo(w, j + 0.5); x.stroke(); }
  if (border) { x.strokeStyle = border; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, h - 3); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class View {
  constructor(canvas, world) {
    this.world = world;
    const { X, Y, Z } = world;
    this.mode = '3d';
    this.cut = 0;                                     // срез: скрыть воксели с z < cut
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();

    this.persp = new THREE.PerspectiveCamera(42, 1, 0.5, 500);
    this.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 500);
    this.cam = this.persp;
    this.target = new THREE.Vector3(X / 2, 8, Z / 2);
    this.theta = 0.72; this.phi = 1.05; this.dist = 104;     // 3D-орбита
    this.zoom2d = 1; this.pan2d = new THREE.Vector2(0, 0);

    // свет
    this.light = new THREE.Vector3(0.45, 0.85, 0.35).normalize();
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const dl = new THREE.DirectionalLight(0xffffff, 1.1); dl.position.copy(this.light).multiplyScalar(100); this.scene.add(dl);

    // платформа — «стол» лаборатории
    const topTex = gridTexture(512, 512, 32, '#4a5578', 'rgba(255,255,255,.16)', 'rgba(255,255,255,.35)');
    const sideMat = new THREE.MeshLambertMaterial({ color: 0x2f3858 });
    const topMat = new THREE.MeshLambertMaterial({ map: topTex });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(X, FLOOR, Z), [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    slab.position.set(X / 2, FLOOR / 2, Z / 2); this.scene.add(slab);
    const base = new THREE.Mesh(new THREE.BoxGeometry(X + 6, 2.4, Z + 6), new THREE.MeshLambertMaterial({ color: 0x1f2742 }));
    base.position.set(X / 2, -1.2 + 0.001, Z / 2); this.scene.add(base);
    const rim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(X, FLOOR, Z)), new THREE.LineBasicMaterial({ color: 0x9fb4ff, transparent: true, opacity: 0.55 }));
    rim.position.copy(slab.position); this.scene.add(rim);

    // задняя «стенка» с сеткой + стеклянный контур объёма
    const wallTex = gridTexture(512, 512, 32, '#161c3a', 'rgba(140,160,255,.14)', null);
    wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(X / 16, (Y - FLOOR) / 16);
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(X, Y - FLOOR), new THREE.MeshBasicMaterial({ map: wallTex }));
    this.wall.position.set(X / 2, FLOOR + (Y - FLOOR) / 2, -0.02); this.scene.add(this.wall);
    const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(X, Y - FLOOR, Z)), new THREE.LineBasicMaterial({ color: 0x9fb4ff, transparent: true, opacity: 0.22 }));
    box.position.set(X / 2, FLOOR + (Y - FLOOR) / 2, Z / 2); this.scene.add(box);

    // воксели: непрозрачные, жидкие/газовые, огонь
    const max = X * Y * Z;
    const u = (scale, extra = {}) => ({ uniforms: { uScale: { value: scale }, uLight: { value: this.light } }, vertexShader: VERT, ...extra });
    this.gS = boxInstanced(max); this.gF = boxInstanced(max); this.gX = boxInstanced(max / 2);
    this.mS = new THREE.Mesh(this.gS, new THREE.ShaderMaterial({ ...u(1.0), fragmentShader: FRAG_SOLID }));
    this.mF = new THREE.Mesh(this.gF, new THREE.ShaderMaterial({ ...u(1.0), fragmentShader: FRAG_FLUID, transparent: true, depthWrite: false }));
    this.mX = new THREE.Mesh(this.gX, new THREE.ShaderMaterial({ ...u(0.9), fragmentShader: FRAG_FIRE, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    for (const m of [this.mS, this.mF, this.mX]) { m.frustumCulled = false; this.scene.add(m); }
    this.mF.renderOrder = 1; this.mX.renderOrder = 2;

    // призрак кисти
    this.ghost = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.55, depthWrite: false }));
    this.ghost.visible = false; this.ghost.renderOrder = 5; this.scene.add(this.ghost);

    this.stats = { solid: 0, fluid: 0, fire: 0 };
    this.resize();
    this.updateCamera();
  }

  // ───── камера ─────
  resize() {
    const w = this.renderer.domElement.clientWidth || window.innerWidth, h = this.renderer.domElement.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.aspect = w / h;
    this.persp.aspect = this.aspect; this.persp.updateProjectionMatrix();
    this.updateCamera();
  }

  setMode(m) {
    this.mode = m; this.cam = m === '3d' ? this.persp : this.ortho;
    if (m === '2d') { this.zoom2d = 1; this.pan2d.set(0, 0); }
    this.updateCamera();
  }

  updateCamera() {
    const { X, Y, Z } = this.world;
    if (this.mode === '3d') {
      const sp = Math.sin(this.phi), cp = Math.cos(this.phi);
      this.persp.position.set(this.target.x + this.dist * sp * Math.sin(this.theta), this.target.y + this.dist * cp, this.target.z + this.dist * sp * Math.cos(this.theta));
      this.persp.lookAt(this.target);
    } else {
      const fitH = Math.max((Y - FLOOR + 6) / 1, (X + 6) / this.aspect) / this.zoom2d;
      const c = this.ortho;
      c.left = -fitH * this.aspect / 2; c.right = fitH * this.aspect / 2; c.top = fitH / 2; c.bottom = -fitH / 2;
      c.updateProjectionMatrix();
      c.position.set(X / 2 + this.pan2d.x, FLOOR + (Y - FLOOR) / 2 + this.pan2d.y, Z + 60);
      c.lookAt(X / 2 + this.pan2d.x, FLOOR + (Y - FLOOR) / 2 + this.pan2d.y, 0);
    }
  }

  orbit(dx, dy) {
    if (this.mode !== '3d') return;
    this.theta -= dx * 0.0085;
    this.phi = Math.min(1.5, Math.max(0.12, this.phi - dy * 0.0085));
    this.updateCamera();
  }
  zoom(f) {
    if (this.mode === '3d') this.dist = Math.min(220, Math.max(26, this.dist * f)); else this.zoom2d = Math.min(6, Math.max(0.6, this.zoom2d / f));
    this.updateCamera();
  }
  pan(dx, dy) {
    const k = this.mode === '3d' ? this.dist * 0.0016 : (1 / this.zoom2d) * 0.11;
    if (this.mode === '3d') {
      const right = new THREE.Vector3().setFromMatrixColumn(this.persp.matrixWorld, 0);
      this.target.addScaledVector(right, -dx * k); this.target.y = Math.max(0, this.target.y + dy * k);
    } else { this.pan2d.x -= dx * k; this.pan2d.y += dy * k; }
    this.updateCamera();
  }

  // ───── выбор клетки под пальцем ─────
  ray(cx, cy) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, this.cam);
    return rc.ray;
  }

  pick(cx, cy) {
    const { X, Y, Z } = this.world, ray = this.ray(cx, cy);
    if (this.mode === '2d') {
      const p = new THREE.Vector3(); ray.at(Math.abs(ray.origin.z - Z / 2) / Math.abs(ray.direction.z || 1), p);
      return { x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(Z / 2), hit: false };
    }
    const o = ray.origin, d = ray.direction, S = [X, Y, Z], O = [o.x, o.y, o.z], D = [d.x, d.y, d.z];
    let tmin = 0, tmax = 1e9;
    for (let a = 0; a < 3; a++) {
      if (Math.abs(D[a]) < 1e-9) { if (O[a] < 0 || O[a] > S[a]) return this._fallback(ray); continue; }
      let t1 = (0 - O[a]) / D[a], t2 = (S[a] - O[a]) / D[a]; if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) return this._fallback(ray);
    }
    const P = [O[0] + D[0] * (tmin + 1e-4), O[1] + D[1] * (tmin + 1e-4), O[2] + D[2] * (tmin + 1e-4)];
    const c = P.map(v => Math.floor(v)), step = D.map(v => (v > 0 ? 1 : -1)), td = D.map(v => Math.abs(1 / (v || 1e-9)));
    const tm = [0, 1, 2].map(a => ((step[a] > 0 ? c[a] + 1 : c[a]) - P[a]) / (D[a] || 1e-9));
    let prev = null;
    for (let n = 0; n < X + Y + Z + 4; n++) {
      if (c[0] < 0 || c[0] >= X || c[1] < 0 || c[1] >= Y || c[2] < 0 || c[2] >= Z) break;
      if (c[2] >= this.cut && this.world.type[this.world.idx(c[0], c[1], c[2])] !== M.EMPTY) {
        if (prev) return { x: prev[0], y: prev[1], z: prev[2], hit: true, hx: c[0], hy: c[1], hz: c[2] };
        return { x: c[0], y: c[1], z: c[2], hit: true, hx: c[0], hy: c[1], hz: c[2] };
      }
      prev = [c[0], c[1], c[2]];
      const a = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : (tm[1] < tm[2] ? 1 : 2);
      c[a] += step[a]; tm[a] += td[a];
    }
    return this._fallback(ray);
  }
  _fallback(ray) {      // луч ушёл «в воздух»: берём точку на расстоянии до центра сцены
    const { X, Y, Z } = this.world;
    const t = ray.origin.distanceTo(this.target), p = ray.at(t, new THREE.Vector3());
    return { x: Math.min(X - 1, Math.max(0, Math.floor(p.x))), y: Math.min(Y - 1, Math.max(FLOOR, Math.floor(p.y))), z: Math.min(Z - 1, Math.max(0, Math.floor(p.z))), hit: false };
  }

  setGhost(cell, r, color, prism, depth) {
    if (!cell) { this.ghost.visible = false; return; }
    this.ghost.visible = true; this.ghost.material.color.set(color);
    const { Z } = this.world;
    if (prism) { this.ghost.scale.set(r + 0.5, r + 0.5, depth / 2); this.ghost.position.set(cell.x + 0.5, cell.y + 0.5, Z / 2); }
    else { this.ghost.scale.setScalar(r + 0.5); this.ghost.position.set(cell.x + 0.5, cell.y + 0.5, cell.z + 0.5); }
  }

  // ───── сборка видимых вокселей ─────
  build() {
    const w = this.world, { X, Y, Z, XZ, type, aux } = w, cut = this.cut;
    const oS = this.gS.getAttribute('offset'), cS = this.gS.getAttribute('color');
    const oF = this.gF.getAttribute('offset'), cF = this.gF.getAttribute('color');
    const oX = this.gX.getAttribute('offset'), cX = this.gX.getAttribute('color');
    let ns = 0, nf = 0, nx = 0;
    const ov = (i) => { const t = type[i]; return t === M.EMPTY || t >= M.WATER; };     // сосед не скрывает грань
    for (let y = FLOOR; y < Y; y++) {
      for (let z = cut; z < Z; z++) {
        let i = (y * Z + z) * X;
        for (let x = 0; x < X; x++, i++) {
          const t = type[i];
          if (t === M.EMPTY) continue;
          const h = ((Math.imul(i, 2654435761) >>> 0) & 255) / 255;
          if (t === M.EARTH || t === M.MUD) {
            const e2 = (x > 0 && ov(i - 1)) || (x < X - 1 && ov(i + 1)) || (y < Y - 1 && ov(i + XZ)) || ov(i - XZ) ||
              (z < Z - 1 && ov(i + X)) || (z === cut ? cut > 0 : ov(i - X));
            if (!e2) continue;
            const k = ns * 3, c = ns * 4; ns++;
            oS.array[k] = x + 0.5; oS.array[k + 1] = y + 0.5; oS.array[k + 2] = z + 0.5;
            if (t === M.EARTH) { const v = 0.82 + h * 0.3; cS.array[c] = 150 * v; cS.array[c + 1] = 100 * v; cS.array[c + 2] = 52 * v; }
            else { const v = 0.8 + h * 0.3; cS.array[c] = 92 * v; cS.array[c + 1] = 62 * v; cS.array[c + 2] = 40 * v; }
            cS.array[c + 3] = 255;
          } else if (t === M.WATER) {
            const air = j => type[j] === M.EMPTY || type[j] >= M.FIRE;
            const e2 = (x > 0 && air(i - 1)) || (x < X - 1 && air(i + 1)) || (y < Y - 1 && air(i + XZ)) ||
              (z < Z - 1 && air(i + X)) || (z === cut ? cut > 0 : air(i - X)) || type[i - XZ] === M.EMPTY;
            if (!e2) continue;
            const k = nf * 3, c = nf * 4; nf++;
            oF.array[k] = x + 0.5; oF.array[k + 1] = y + 0.5; oF.array[k + 2] = z + 0.5;
            const v = 0.86 + h * 0.14; cF.array[c] = 54 * v; cF.array[c + 1] = 140 * v; cF.array[c + 2] = Math.min(255, 255 * v); cF.array[c + 3] = 150;
          } else if (t === M.STEAM) {
            const k = nf * 3, c = nf * 4; nf++;
            oF.array[k] = x + 0.5; oF.array[k + 1] = y + 0.5; oF.array[k + 2] = z + 0.5;
            cF.array[c] = 235; cF.array[c + 1] = 240; cF.array[c + 2] = 255; cF.array[c + 3] = 52 + h * 24;
          } else if (t === M.FIRE) {
            const k = nx * 3, c = nx * 4; nx++;
            oX.array[k] = x + 0.5; oX.array[k + 1] = y + 0.5; oX.array[k + 2] = z + 0.5;
            const l = aux[i];
            if (l > 70) { cX.array[c] = 255; cX.array[c + 1] = 224; cX.array[c + 2] = 120; }
            else if (l > 35) { cX.array[c] = 255; cX.array[c + 1] = 132 + h * 30; cX.array[c + 2] = 34; }
            else { cX.array[c] = 214; cX.array[c + 1] = 52; cX.array[c + 2] = 22; }
            cX.array[c + 3] = 190 + h * 60;
          }
        }
      }
    }
    this.gS.instanceCount = ns; this.gF.instanceCount = nf; this.gX.instanceCount = nx;
    for (const a of [oS, cS, oF, cF, oX, cX]) a.needsUpdate = true;
    this.stats.solid = ns; this.stats.fluid = nf; this.stats.fire = nx;
  }

  render() { this.renderer.render(this.scene, this.cam); }
}

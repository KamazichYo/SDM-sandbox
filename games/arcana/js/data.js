// ───────────────────────── Баланс и данные ─────────────────────────
export const COLS = 5, ROWS = 3, CELLS = COLS * ROWS;

export const BAL = {
  startMana: 100,
  summonBase: 10,
  summonStep: 5,
  lives: 3,
  firstWave: 3,      // сек до первой волны
  waveGap: 20,       // сек между волнами
  rankBase: 2.2,     // множитель урона за каждый ранг
  rankMax: 7,
  hpGrow: 1.09,      // рост HP врагов за волну (экспонента)
  hpLin: 0.05,       // + линейная часть
  killMana: 0.08,    // прибавка награды за убийство за каждую волну
  rewardMul: 3,      // общий множитель награды маной
};

export const rankMul = r => Math.pow(BAL.rankBase, r - 1);
export const levelMul = l => 1 + 0.12 * (l - 1);
export const hpScale = w => Math.pow(BAL.hpGrow, w - 1) * (1 + BAL.hpLin * (w - 1));
export const RANK_COLORS = ['#9aa3c7', '#7bd88f', '#5ab0ff', '#b36bff', '#ffa24a', '#ff5a6e', '#ffd84a'];

const pct = v => Math.round(v * 100) + '%';

// ───────────────────────── Карты ─────────────────────────
// fire(g, tower, enemy, stat)  — выстрел; stat = {dmg, rank}
export const CARDS = {};
function card(id, o) { CARDS[id] = { id, ...o }; }

card('archer', {
  name: 'Лучник', icon: '🏹', color: '#4ade80', role: 'Одна цель', type: 'phys',
  dmg: 9, rate: 0.75, target: 'first',
  desc: 'Быстрые выстрелы по первому врагу. Каждый 5-й выстрел наносит двойной урон.',
  facts: () => ['Каждый 5-й выстрел ×2'],
  fire(g, t, e, s) {
    t.shots = (t.shots || 0) + 1;
    const x2 = t.shots % 5 === 0;
    g.shoot(t, e, { color: '#bbf7d0', onHit: en => en && g.hit(en, s.dmg * (x2 ? 2 : 1), 'phys', t, { big: x2 }) });
  },
});

card('pyro', {
  name: 'Огнемаг', icon: '🔥', color: '#fb923c', role: 'Поджог', type: 'magic',
  dmg: 7, rate: 1.1, target: 'first',
  desc: 'Поджигает цель: горение наносит магический урон 3 секунды и не складывается.',
  facts: () => ['Горение 80% урона/сек, 3 с'],
  fire(g, t, e, s) {
    g.shoot(t, e, { color: '#fdba74', size: 4, onHit: en => { if (!en) return; g.hit(en, s.dmg, 'magic', t); g.burn(en, s.dmg * 0.8, 3, t); } });
  },
});

card('frost', {
  name: 'Ледяная ведьма', icon: '❄️', color: '#67e8f9', role: 'Замедление', type: 'magic',
  dmg: 5, rate: 1.2, target: 'first',
  desc: 'Замедляет врагов. Чем выше ранг — тем сильнее замедление.',
  facts: r => ['Замедление ' + pct(Math.min(0.65, 0.2 + 0.05 * r)) + ', 2 с'],
  fire(g, t, e, s) {
    g.shoot(t, e, { color: '#a5f3fc', onHit: en => { if (!en) return; g.hit(en, s.dmg, 'magic', t); g.slow(en, Math.min(0.65, 0.2 + 0.05 * s.rank), 2); } });
  },
});

card('poison', {
  name: 'Отравитель', icon: '🐍', color: '#a3e635', role: 'Яд (стаки)', type: 'true',
  dmg: 4, rate: 0.9, target: 'first',
  desc: 'Яд складывается и игнорирует броню. Каждый удар добавляет заряд яда на 4 секунды.',
  facts: r => ['Макс. зарядов ' + (6 + r * 2)],
  fire(g, t, e, s) {
    g.shoot(t, e, { color: '#d9f99d', onHit: en => { if (!en) return; g.hit(en, s.dmg, 'true', t); g.poison(en, s.dmg * 0.5, 6 + s.rank * 2); } });
  },
});

card('bomber', {
  name: 'Бомбардир', icon: '💣', color: '#f87171', role: 'Область', type: 'phys',
  dmg: 14, rate: 1.7, target: 'first',
  desc: 'Медленная бомба взрывается и бьёт по области. Лучший друг против толпы.',
  facts: r => ['Радиус взрыва ' + (40 + r * 4)],
  fire(g, t, e, s) {
    g.shoot(t, e, { color: '#fca5a5', size: 5, speed: 300, onHit: (en, x, y) => {
      const r = 40 + s.rank * 4;
      for (const o of g.enemiesIn(x, y, r)) g.hit(o, s.dmg, 'phys', t);
      g.ring(x, y, r, '#f87171');
    } });
  },
});

card('thunder', {
  name: 'Громовержец', icon: '⚡', color: '#fde047', role: 'Цепь молний', type: 'magic',
  dmg: 8, rate: 1.1, target: 'first',
  desc: 'Молния перескакивает между врагами, теряя 20% урона с каждым прыжком.',
  facts: r => ['Целей: ' + (2 + Math.floor(r / 2))],
  fire(g, t, e, s) {
    const n = 2 + Math.floor(s.rank / 2);
    const seen = new Set([e]);
    const pts = [g.towerPos(t), g.pos(e)];
    let cur = e, d = s.dmg;
    g.hit(e, d, 'magic', t);
    for (let i = 1; i < n; i++) {
      let nxt = null, bd = 95;
      for (const o of g.enemies) {
        if (o.dead || seen.has(o)) continue;
        const dd = Math.hypot(o.x - cur.x, o.y - cur.y);
        if (dd < bd) { bd = dd; nxt = o; }
      }
      if (!nxt) break;
      seen.add(nxt); d *= 0.8;
      g.hit(nxt, d, 'magic', t);
      pts.push(g.pos(nxt)); cur = nxt;
    }
    g.bolt(pts, '#fef08a');
  },
});

card('sniper', {
  name: 'Снайпер', icon: '🎯', color: '#c084fc', role: 'Крит по сильнейшему', type: 'phys',
  dmg: 38, rate: 2.3, target: 'strong',
  desc: 'Редкие, но мощные выстрелы по самому живучему врагу. Может нанести критический урон ×2.5.',
  facts: r => ['Шанс крита ' + pct(0.2 + 0.03 * r)],
  fire(g, t, e, s) {
    const crit = Math.random() < 0.2 + 0.03 * s.rank;
    g.shoot(t, e, { color: '#e9d5ff', size: 4, speed: 800, onHit: en => en && g.hit(en, s.dmg * (crit ? 2.5 : 1), 'phys', t, { big: crit }) });
  },
});

card('gunner', {
  name: 'Пулемётчик', icon: '🔫', color: '#94a3b8', role: 'Разгон', type: 'phys',
  dmg: 3.5, rate: 0.5, target: 'first',
  desc: 'С каждым выстрелом по одной цели стреляет всё быстрее (до ×3). Смена цели сбрасывает разгон.',
  facts: () => ['Разгон до ×3 скорости'],
  fire(g, t, e, s) {
    if (t.lastTarget === e) t.ramp = Math.min(2, (t.ramp || 0) + 0.14); else t.ramp = 0;
    t.lastTarget = e;
    g.shoot(t, e, { color: '#e2e8f0', size: 2.5, speed: 700, onHit: en => en && g.hit(en, s.dmg, 'phys', t) });
  },
});

card('bard', {
  name: 'Бард', icon: '🎵', color: '#f472b6', role: 'Поддержка: скорость', type: 'support', support: 'bard',
  dmg: 0, rate: 1, target: 'first',
  desc: 'Не стреляет. Соседние (по сторонам) башни атакуют быстрее.',
  facts: r => ['Скорость атаки соседей +' + pct(0.10 + 0.05 * r)],
});

card('banner', {
  name: 'Знаменосец', icon: '🚩', color: '#fb7185', role: 'Поддержка: урон', type: 'support', support: 'banner',
  dmg: 0, rate: 1, target: 'first',
  desc: 'Не стреляет. Соседние (по сторонам) башни наносят больше урона.',
  facts: r => ['Урон соседей +' + pct(0.12 + 0.06 * r)],
});

card('reaper', {
  name: 'Жнец', icon: '⚔️', color: '#e879f9', role: 'Казнь', type: 'phys',
  dmg: 10, rate: 1.0, target: 'weak',
  desc: 'Бьёт самого раненого врага и мгновенно добивает тех, у кого мало здоровья. Боссы получают лишь повышенный урон.',
  facts: r => ['Казнь при HP < ' + pct(0.15 + 0.025 * r)],
  fire(g, t, e, s) {
    const thr = 0.15 + 0.025 * s.rank;
    g.shoot(t, e, { color: '#f5d0fe', size: 4, speed: 650, onHit: en => {
      if (!en) return;
      if (en.hp / en.maxhp < thr) {
        if (en.def.boss) g.hit(en, s.dmg * 3, 'true', t, { big: true });
        else { g.hit(en, en.hp + 1, 'true', t, { big: true, label: 'КАЗНЬ' }); }
      } else g.hit(en, s.dmg, 'phys', t);
    } });
  },
});

card('joker', {
  name: 'Шут', icon: '🃏', color: '#facc15', role: 'Подмена', type: 'phys', wild: true,
  dmg: 6, rate: 0.9, target: 'first',
  desc: 'Сливается с ЛЮБОЙ башней того же ранга и превращает её в башню того же класса ранга выше. Если слить двух шутов — получишь случайную карту.',
  facts: () => ['Универсальное слияние'],
  fire(g, t, e, s) {
    g.shoot(t, e, { color: '#fef08a', onHit: en => en && g.hit(en, s.dmg, 'phys', t) });
  },
});

card('alchemist', {
  name: 'Алхимик', icon: '⚗️', color: '#38bdf8', role: 'Экономика', type: 'magic',
  dmg: 5, rate: 1.3, target: 'first',
  desc: 'Каждый удар приносит ману. Слабый урон, но помогает быстрее призывать новых героев.',
  facts: r => ['+' + (0.6 * r).toFixed(1) + ' маны за удар'],
  fire(g, t, e, s) {
    g.shoot(t, e, { color: '#7dd3fc', onHit: en => { if (!en) return; g.hit(en, s.dmg, 'magic', t); g.addMana(0.6 * s.rank, en.x, en.y); } });
  },
});

card('chrono', {
  name: 'Хрономаг', icon: '⏳', color: '#2dd4bf', role: 'Оглушение', type: 'magic',
  dmg: 4, rate: 1.3, target: 'first',
  desc: 'Каждый 3-й выстрел оглушает цель. У боссов сопротивление оглушению.',
  facts: r => ['Оглушение ' + (0.45 + 0.08 * r).toFixed(2) + ' с'],
  fire(g, t, e, s) {
    t.shots = (t.shots || 0) + 1;
    const st = t.shots % 3 === 0 ? 0.45 + 0.08 * s.rank : 0;
    g.shoot(t, e, { color: '#99f6e4', onHit: en => { if (!en) return; g.hit(en, s.dmg, 'magic', t); if (st) g.stun(en, st); } });
  },
});

card('hexer', {
  name: 'Проклинатель', icon: '🔮', color: '#a78bfa', role: 'Уязвимость', type: 'magic',
  dmg: 3, rate: 1.2, target: 'first',
  desc: 'Накладывает проклятие: цель получает больше урона от ВСЕХ источников 4 секунды.',
  facts: r => ['Уязвимость +' + pct(0.08 + 0.04 * r)],
  fire(g, t, e, s) {
    g.shoot(t, e, { color: '#ddd6fe', onHit: en => { if (!en) return; g.hit(en, s.dmg, 'magic', t); g.vuln(en, 0.08 + 0.04 * s.rank, 4); } });
  },
});

export const CARD_IDS = Object.keys(CARDS);

// ───────────────────────── Враги ─────────────────────────
export const ENEMIES = {
  grunt:   { name: 'Гоблин',    icon: '👺', color: '#7bd88f', hp: 30,  speed: 40, reward: 1,   size: 11 },
  runner:  { name: 'Бегун',     icon: '🐺', color: '#fbbf24', hp: 18,  speed: 72, reward: 1,   size: 10 },
  swarm:   { name: 'Крыса',     icon: '🐀', color: '#a8a29e', hp: 9,   speed: 52, reward: 0.4, size: 8 },
  brute:   { name: 'Громила',   icon: '🐗', color: '#f87171', hp: 130, speed: 28, reward: 3,   size: 14 },
  knight:  { name: 'Рыцарь',    icon: '🛡️', color: '#93c5fd', hp: 75,  speed: 34, reward: 2,   size: 12, armor: 0.55 },
  wraith:  { name: 'Призрак',   icon: '👻', color: '#c4b5fd', hp: 60,  speed: 42, reward: 2,   size: 12, mres: 0.55 },
  shaman:  { name: 'Шаман',     icon: '🧙', color: '#86efac', hp: 60,  speed: 33, reward: 3,   size: 12, heal: true },
  colossus:{ name: 'Колосс',    icon: '👹', color: '#fb7185', hp: 650, speed: 22, reward: 25,  size: 20, boss: true, armor: 0.3, stunRes: 0.7, slowRes: 0.5 },
  lich:    { name: 'Лич',       icon: '💀', color: '#a78bfa', hp: 520, speed: 28, reward: 25,  size: 19, boss: true, mres: 0.4, stunRes: 0.7, slowRes: 0.8 },
  dragon:  { name: 'Дракон',    icon: '🐉', color: '#fbbf24', hp: 800, speed: 24, reward: 30,  size: 22, boss: true, armor: 0.2, mres: 0.2, stunRes: 0.85, slowRes: 0.6 },
};
export const ENEMY_IDS = Object.keys(ENEMIES);

// ───────────────────────── Сценарии волн ─────────────────────────
// waves(n, custom) → [{type, n, gap, delay?, hp?}]
const hash = n => ((n * 2654435761) >>> 0);
const BOSSES = ['colossus', 'lich', 'dragon'];

function classic(n) {
  const c = Math.min(7 + Math.floor(n * 0.8), 32);
  const out = [];
  if (n % 10 === 0) {
    out.push({ type: BOSSES[(n / 10 - 1) % 3], n: 1, gap: 0, delay: 1.5 });
    out.push({ type: 'grunt', n: Math.floor(c / 2), gap: 0.7 });
    return out;
  }
  const pool = ['grunt', 'runner'];
  if (n >= 3) pool.push('brute');
  if (n >= 4) pool.push('swarm');
  if (n >= 5) pool.push('knight');
  if (n >= 6) pool.push('wraith');
  if (n >= 8) pool.push('shaman');
  const main = pool[hash(n) % pool.length];
  const sec = pool[hash(n + 7) % pool.length];
  const count = { grunt: c, runner: Math.floor(c * 0.8), swarm: c * 2, brute: Math.max(2, Math.floor(c / 4)),
    knight: Math.max(3, Math.floor(c / 2.5)), wraith: Math.max(3, Math.floor(c / 2.5)), shaman: Math.max(2, Math.floor(c / 6)) };
  const gap = { grunt: 0.65, runner: 0.45, swarm: 0.25, brute: 1.5, knight: 0.9, wraith: 0.9, shaman: 1.6 };
  out.push({ type: main, n: count[main], gap: gap[main] });
  if (sec !== main) out.push({ type: sec, n: Math.ceil(count[sec] / 2), gap: gap[sec], delay: 2 });
  return out;
}

export const SCENARIOS = {
  classic: { name: 'Классика', icon: '⚔️', desc: 'Разные враги, босс каждые 10 волн.', waves: classic },
  swarm:   { name: 'Орда', icon: '🐀', desc: 'Огромные толпы слабых врагов. Берите область!',
    waves: n => [{ type: 'swarm', n: 18 + n * 2, gap: 0.22 }, { type: 'grunt', n: 6 + n, gap: 0.5, delay: 3 }] },
  armored: { name: 'Броня', icon: '🛡️', desc: 'Рыцари с 55% защитой от физики. Нужна магия и яд.',
    waves: n => [{ type: 'knight', n: 6 + Math.floor(n * 0.7), gap: 0.8 }, { type: 'brute', n: 2 + Math.floor(n / 4), gap: 1.5, delay: 2 }] },
  spectral:{ name: 'Призраки', icon: '👻', desc: 'Призраки с 55% защитой от магии. Нужна физика и яд.',
    waves: n => [{ type: 'wraith', n: 6 + Math.floor(n * 0.7), gap: 0.8 }, { type: 'shaman', n: 1 + Math.floor(n / 5), gap: 2, delay: 2 }] },
  bosses:  { name: 'Рейд боссов', icon: '👹', desc: 'Каждую волну — босс. HP боссов снижено.',
    waves: n => [{ type: BOSSES[n % 3], n: 1, gap: 0, delay: 1, hp: 0.55 }, { type: 'grunt', n: 6, gap: 0.8, delay: 4 }] },
  custom:  { name: 'Свой', icon: '🧪', desc: 'Один выбранный враг, заданное количество каждую волну.',
    waves: (n, c) => [{ type: c?.type || 'grunt', n: c?.count || 10, gap: 0.5 }] },
};

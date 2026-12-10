// Балансный симулятор: бот призывает и жадно сливает башни.
// Запуск: node tools/arcana-sim.mjs [сценарий] [прогонов]
import { Game } from '../games/arcana/js/engine.js';
import { CARD_IDS, CELLS } from '../games/arcana/js/data.js';

function bot(g) {
  let guard = 20;
  while (guard-- > 0 && g.canSummon()) g.summon();
  for (let a = 0; a < CELLS; a++) for (let b = a + 1; b < CELLS; b++) { if (g.canMerge(a, b)) { g.merge(a, b); a = -1; break; } }
}
function run(deck, scenario, hpMul = 1, maxWave = 70) {
  const g = new Game({ deck, scenario, hpMul });
  let acc = 0;
  while (!g.over && g.wave < maxWave && g.time < 3000) {
    g.update(1 / 20);
    acc += 1 / 20;
    if (acc >= 0.5) { acc = 0; bot(g); }
  }
  return g.wave;
}
const sc = process.argv[2] || 'classic';
const N = +process.argv[3] || 24;
const res = [];
for (let i = 0; i < N; i++) {
  const deck = [...CARD_IDS].sort(() => Math.random() - 0.5).slice(0, 5);
  res.push({ deck: deck.join(','), wave: run(deck, sc) });
}
res.sort((a, b) => a.wave - b.wave);
const w = res.map(r => r.wave);
console.log(`${sc}: min ${w[0]}  median ${w[w.length >> 1]}  max ${w[w.length - 1]}`);
console.log('worst:', res[0].deck, res[0].wave);
console.log('best :', res[res.length - 1].deck, res[res.length - 1].wave);

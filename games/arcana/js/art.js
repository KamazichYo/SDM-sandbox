// Векторная графика игры: каждая иконка — отдельный SVG (viewBox 64×64).
// Растеризуется один раз и используется и в DOM (<img>), и в canvas.

const O = '#150d2e';                       // цвет обводки
const ST = `stroke="${O}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const S = w => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const L = (id, a, b, x1 = 0, y1 = 0, x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const Rg = (id, a, b, cx = .5, cy = .5, r = .5) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const wrap = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64"><defs>${defs}</defs>${body}</svg>`;
const shine = (d, o = .35) => `<path d="${d}" fill="#fff" opacity="${o}"/>`;

// ───────────────────────── ШАБЛОН ЧИБИ-ПЕРСОНАЖА ─────────────────────────
// Герой: большая голова, маленькое тело. Слои (снизу вверх):
// back → hairB → ноги → тело → chest → руки → hold → голова → лицо → lower → hairF → hat → front
const faceSvg = o => {
  const ey = o.eyeY || 26.5, c = o.eye || O;
  let s = '';
  if (o.glow) {
    s += `<ellipse cx="26.2" cy="${ey}" rx="3.2" ry="3.6" fill="${o.glow}" opacity=".35"/><ellipse cx="37.8" cy="${ey}" rx="3.2" ry="3.6" fill="${o.glow}" opacity=".35"/>`;
    s += `<ellipse cx="26.2" cy="${ey}" rx="2.2" ry="2.8" fill="${o.glow}"/><ellipse cx="37.8" cy="${ey}" rx="2.2" ry="2.8" fill="${o.glow}"/>`;
  } else {
    s += `<ellipse cx="26.2" cy="${ey}" rx="2.5" ry="3.3" fill="${c}"/><ellipse cx="37.8" cy="${ey}" rx="2.5" ry="3.3" fill="${c}"/>`;
    s += `<circle cx="25.4" cy="${ey - 1.2}" r="1" fill="#fff"/><circle cx="37" cy="${ey - 1.2}" r="1" fill="#fff"/>`;
  }
  if (!o.noBlush) s += `<ellipse cx="21.4" cy="31.6" rx="2.8" ry="1.7" fill="#ff7a8a" opacity=".45"/><ellipse cx="42.6" cy="31.6" rx="2.8" ry="1.7" fill="#ff7a8a" opacity=".45"/>`;
  if (o.angry) s += `<path d="M21.4 21.6 L29.4 24 M42.6 21.6 L34.6 24" stroke="${O}" stroke-width="2.2" stroke-linecap="round"/>`;
  if (o.mouth === 'fangs') s += `<path d="M26 32 Q32 37 38 32 Q32 33.6 26 32Z" fill="#4a0f12" ${S(1.2)}/><path d="M28 32.6 l1.2 3 1.2-2.6 M36 32.6 l-1.2 3 -1.2-2.6" fill="#fff" ${S(.9)}/>`;
  else if (o.mouth === 'open') s += `<ellipse cx="32" cy="33.6" rx="2.6" ry="2" fill="#5a1220" ${S(1.1)}/>`;
  else if (o.mouth === 'none') s += '';
  else s += `<path d="M29.3 32.4 Q32 34.8 34.7 32.4" fill="none" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/>`;
  return s;
};

function hero(o) {
  const robe = !!o.robe;
  const defs = L('bd', o.b1, o.b2) + L('sk', o.s1 || '#ffe3c2', o.s2 || '#ebab80') + (o.defs || '');
  const boots = o.boots || '#5a3a22';
  const bodyPath = robe ? 'M14 59 C13 46 20 36 32 36 C44 36 51 46 50 59 Q32 63.5 14 59Z' : 'M20.5 57 C18.5 46 22.5 37 32 37 C41.5 37 45.5 46 43.5 57 Q32 60.5 20.5 57Z';
  const legs = robe ? '' : `<ellipse cx="26" cy="58.6" rx="6.2" ry="3.3" fill="${boots}" ${ST}/><ellipse cx="38" cy="58.6" rx="6.2" ry="3.3" fill="${boots}" ${ST}/>`;
  const arms = `<ellipse cx="16.5" cy="46" rx="4.3" ry="6.4" transform="rotate(16 16.5 46)" fill="url(#bd)" ${ST}/><ellipse cx="47.5" cy="46" rx="4.3" ry="6.4" transform="rotate(-16 47.5 46)" fill="url(#bd)" ${ST}/>`;
  const hands = `<circle cx="14.6" cy="51.6" r="3.3" fill="url(#sk)" ${ST}/><circle cx="49.4" cy="51.6" r="3.3" fill="url(#sk)" ${ST}/>`;
  const head = o.head || `<circle cx="32" cy="26" r="14" fill="url(#sk)" ${ST}/>`;
  const face = o.noFace ? '' : faceSvg(o);
  return wrap(defs, `${o.back || ''}${o.hairB || ''}${legs}<path d="${bodyPath}" fill="url(#bd)" ${ST}/>${o.chest || ''}${arms}${o.noHands ? '' : hands}${o.hold || ''}${head}${face}${o.lower || ''}${o.hairF || ''}${o.hat || ''}${o.front || ''}`);
}

const wizHat = (c1, c2, band, tip = 1) => `
  <path d="M21 17.5 C22 10 28 6 33 ${tip} C34 8 40 11 43 17.5Z" fill="${c1}" ${ST}/>
  <ellipse cx="32" cy="17.6" rx="19" ry="5.2" fill="${c2}" ${ST}/>
  <path d="M21.6 15.4 Q32 19.6 42.4 15.4" fill="none" stroke="${band}" stroke-width="3.2" stroke-linecap="round"/>`;
const flame = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -12 C3 -6 8 -4 8 2 C8 6 4 9 0 9 C-4 9 -8 6 -8 2 C-8 -2 -5 -4 -4 -8 C-2 -6 -1 -5 0 -3 C1 -6 -1 -8 0 -12Z" fill="#fb923c" ${S(1.8)}/><path d="M0 -3 C2 0 4 1 4 4 C4 6.5 2 8 0 8 C-2 8 -4 6.5 -4 4 C-4 1 -1 0 0 -3Z" fill="#fde047"/></g>`;

// ───────────────────────── КАРТЫ-ГЕРОИ ─────────────────────────
export const CARD_ART = {
  archer: hero({
    b1: '#5db85f', b2: '#2d7a3a', boots: '#5b3a1e',
    back: `<g transform="rotate(16 47 32)"><rect x="43" y="23" width="9" height="22" rx="3" fill="#92602d" ${ST}/><path d="M45 23 V16 M48 23 V14 M51 23 V17" stroke="#f1f5f9" stroke-width="1.8"/><path d="M43.4 17 l1.6-3.4 1.6 3.4z M46.4 15 l1.6-3.4 1.6 3.4z" fill="#ef4444"/></g>`,
    chest: `<path d="M20.5 49 Q32 53.6 43.5 49" stroke="#6b4423" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
    hold: `<path d="M17 35 C3 41 3 57 17 63" fill="none" stroke="${O}" stroke-width="6" stroke-linecap="round"/><path d="M17 35 C3 41 3 57 17 63" fill="none" stroke="#c98a4b" stroke-width="3.2" stroke-linecap="round"/><path d="M17 35 V63" stroke="#f1f5f9" stroke-width="1.2"/>`,
    hat: `<path d="M16.5 31 C13 13 24 8 32 8 C40 8 51 13 47.5 31 C45.5 23 40 19.5 32 19.5 C24 19.5 18.5 23 16.5 31Z" fill="#3f9d4c" ${ST}/><path d="M41 10 C47 3 54 6 57 2 C56 9 51 12 46 12Z" fill="#ef4444" ${ST}/>`,
  }),

  pyro: hero({
    robe: true, b1: '#f0743d', b2: '#b3261e',
    chest: `<path d="M32 37 V60" stroke="#fde047" stroke-width="2.4"/><path d="M16 56 Q32 61 48 56" fill="none" stroke="#fde047" stroke-width="2.6" stroke-linecap="round"/>`,
    hold: `<path d="M54 63 V20" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M54 63 V20" stroke="#a16a3a" stroke-width="2.6" stroke-linecap="round"/>${flame(54, 13, 1.1)}<circle cx="49.4" cy="49" r="3.3" fill="url(#sk)" ${ST}/>`,
    hat: wizHat('#e0431f', '#c2310f', '#fde047'),
    hairF: `<path d="M18.5 24 C20 17 26 15 32 15 C38 15 44 17 45.5 24 C41 21 37 20.6 32 20.6 C27 20.6 23 21 18.5 24Z" fill="#7a2410" ${ST}/>`,
  }),

  frost: hero({
    robe: true, b1: '#a6e8ff', b2: '#3b9ad6', s1: '#fff0e0', s2: '#f0bd9c',
    hairB: `<path d="M16 26 C12 42 14 54 22 56 L42 56 C50 54 52 42 48 26 C46 14 38 12 32 12 C26 12 18 14 16 26Z" fill="#e8f9ff" ${ST}/>`,
    chest: `<path d="M16 55 Q32 61 48 55" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M32 37 V58" stroke="#e0f7ff" stroke-width="2"/>`,
    hold: `<path d="M53 63 V22" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M53 63 V22" stroke="#cfe9f5" stroke-width="2.6" stroke-linecap="round"/><path d="M53 8 L58 15 L53 22 L48 15Z" fill="#7be3ff" ${ST}/><path d="M53 11 L55.5 15 L53 19" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><circle cx="49.4" cy="49" r="3.3" fill="url(#sk)" ${ST}/>`,
    hairF: `<path d="M19 25 C21 17 26 14.6 32 14.6 C38 14.6 43 17 45 25 C41 21 36 20 32 20 C28 20 23 21 19 25Z" fill="#e8f9ff" ${ST}/>`,
    hat: `<path d="M22 16 C24 10 29 6 34 2 C34 8 39 12 42 16Z" fill="#5bc0f0" ${ST}/><ellipse cx="32" cy="17" rx="14" ry="4.4" fill="#fff" ${ST}/><circle cx="34" cy="2.4" r="2.6" fill="#fff" ${ST}/>`,
  }),

  poison: hero({
    b1: '#7c4ac4', b2: '#3d1d72', boots: '#2a1a44',
    chest: `<path d="M20.5 49 Q32 53.6 43.5 49" stroke="#1f1235" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M23 38 L41 52" stroke="#a3e635" stroke-width="2.4" opacity=".8"/>`,
    hold: `<g transform="translate(3 -1)"><path d="M46 38 h8 v5 c3 2 5 5 4 10 c-1 5 -5 7 -8 7 c-3 0 -7 -2 -8 -7 c-1 -5 1 -8 4 -10z" fill="#d7f7a0" opacity=".95" ${ST}/><path d="M41 49 c3 -2 6 2 9 0 c3 -2 6 1 8 0 c0 6 -4 9 -8 9 c-4 0 -9 -3 -9 -9z" fill="#84cc16"/><circle cx="46" cy="53" r="1.6" fill="#fff" opacity=".8"/><rect x="46" y="35" width="8" height="4" rx="1.5" fill="#8b5a2b" ${ST}/></g><path d="M12 56 L8 44" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M12 56 L8 44" stroke="#cbd5e1" stroke-width="2.6" stroke-linecap="round"/><path d="M8 44 L7 38" stroke="#a3e635" stroke-width="2" stroke-linecap="round"/>`,
    lower: `<path d="M19.6 30.6 C25 28.6 39 28.6 44.4 30.6 C44 36.6 38 41 32 41 C26 41 20 36.6 19.6 30.6Z" fill="#3f8a3a" ${ST}/>`,
    hat: `<path d="M16 31 C13 12 24 7.6 32 7.6 C40 7.6 51 12 48 31 C46 22.6 40 19.4 32 19.4 C24 19.4 18 22.6 16 31Z" fill="#3b2c63" ${ST}/>`,
  }),

  bomber: hero({
    b1: '#f08a2a', b2: '#a8480f', boots: '#3b2a1a',
    chest: `<path d="M20.5 49 Q32 53.6 43.5 49" stroke="#3a2412" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M22 39 L40 53" stroke="#3a2412" stroke-width="3.2"/><circle cx="29" cy="45.4" r="1.8" fill="#fde047"/>`,
    hold: `<circle cx="51" cy="44" r="10.5" fill="#2a2f3a" ${ST}/><ellipse cx="47.6" cy="40" rx="3.4" ry="2" transform="rotate(-35 47.6 40)" fill="#fff" opacity=".4"/><rect x="47" y="31" width="8" height="5" rx="1.5" fill="#d1a057" ${ST}/><path d="M51 31 C51 26 55 26 56 22" fill="none" stroke="${O}" stroke-width="3.4" stroke-linecap="round"/><path d="M51 31 C51 26 55 26 56 22" fill="none" stroke="#e3c28a" stroke-width="1.5" stroke-linecap="round"/><path d="M58 15.4 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2z" fill="#fde047" stroke="#f97316" stroke-width="1"/>`,
    lower: `<path d="M17.4 29 C17.6 44 26 46 32 46 C38 46 46.4 44 46.6 29 C43 36 39 37.6 32 37.6 C25 37.6 21 36 17.4 29Z" fill="#b96a2e" ${ST}/><path d="M28 33.4 Q32 35.6 36 33.4" fill="none" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/>`,
    hat: `<path d="M17 21.6 C16 8 26 5 32 5 C38 5 48 8 47 21.6Z" fill="#fbbf24" ${ST}/><rect x="15" y="19.6" width="34" height="4.6" rx="2.2" fill="#f59e0b" ${ST}/><circle cx="25" cy="14" r="5" fill="#a5f3fc" ${ST}/><circle cx="39" cy="14" r="5" fill="#a5f3fc" ${ST}/><path d="M23 12 l3 -1.4" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`,
  }),

  thunder: hero({
    robe: true, b1: '#5b86ff', b2: '#2a3fb0', s1: '#ffe6cd', s2: '#e8a77a',
    hairB: `<path d="M13 26 L9 14 L17 17 L16 7 L24 12 L28 4 L32 11 L36 4 L40 12 L48 7 L47 17 L55 14 L51 26 C54 38 50 46 44 46 L20 46 C14 46 10 38 13 26Z" fill="#f4f8ff" ${ST}/>`,
    chest: `<path d="M16 55 Q32 61 48 55" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round"/><path d="M34 38 L28 47 H33 L30 56 L38 45 H33Z" fill="#fde047" ${S(1.2)}/>`,
    hold: `<g transform="translate(51 38)"><path d="M3 -12 L-6 2 H0 L-3 14 L7 -2 H1Z" fill="#fff3a0" ${S(1.6)}/></g><g transform="translate(9 32)"><path d="M2 -9 L-5 2 H0 L-2 11 L6 -2 H1Z" fill="#fff3a0" ${S(1.4)}/></g>`,
    hairF: `<path d="M18 25 C19 15 25 13.4 32 13.4 C39 13.4 45 15 46 25 C42 20 38 17 35 18 C33 16 30 16 28 18 C25 17 21 20 18 25Z" fill="#f4f8ff" ${ST}/>`,
    mouth: 'open',
  }),

  sniper: hero({
    b1: '#9468f0', b2: '#5121b0', boots: '#2a1a44',
    chest: `<path d="M32 37 V58" stroke="#3d1a7a" stroke-width="2"/><circle cx="26" cy="46" r="1.6" fill="#fde047"/><circle cx="26" cy="52" r="1.6" fill="#fde047"/>`,
    lower: `<path d="M19.4 31 C25 29.4 39 29.4 44.6 31 C44.4 38 38 40 32 40 C26 40 19.6 38 19.4 31Z" fill="#e0405a" ${ST}/>`,
    front: `<g transform="rotate(-24 34 48)"><rect x="2" y="45.4" width="56" height="5.4" rx="2.4" fill="#4b5563" ${ST}/><rect x="2" y="43.6" width="16" height="9" rx="3" fill="#92602d" ${ST}/><rect x="25" y="41" width="13" height="5" rx="2" fill="#1f2937" ${ST}/><circle cx="25.6" cy="43.6" r="2" fill="#7dd3fc"/><rect x="55" y="44.6" width="5" height="7" rx="1.4" fill="#111827" ${ST}/></g>`,
    hat: `<ellipse cx="32" cy="16" rx="21" ry="5.4" fill="#33264f" ${ST}/><path d="M20 15 C20 6 26 4 32 4 C38 4 44 6 44 15Z" fill="#40306a" ${ST}/><path d="M20 12.6 Q32 16 44 12.6" fill="none" stroke="#e0405a" stroke-width="3"/><path d="M42 8 C50 0 58 4 61 8 C54 6 49 9 45 12Z" fill="#f43f5e" ${ST}/>`,
  }),

  gunner: hero({
    b1: '#98a6bb', b2: '#505b6d', boots: '#3a3f4a',
    chest: `<path d="M20 47 H44 M23 40 L22 56 M41 40 L42 56" stroke="#fbbf24" stroke-width="2.4"/>`,
    front: `<path d="M13 56 L22 50 L60 50 L60 42 L22 42 L13 50Z" fill="none"/><rect x="18" y="43" width="22" height="11" rx="3.4" fill="#68758a" ${ST}/><rect x="38" y="42" width="22" height="3.6" rx="1.6" fill="#374151" ${ST}/><rect x="38" y="46.6" width="22" height="3.6" rx="1.6" fill="#374151" ${ST}/><rect x="38" y="51.2" width="22" height="3.6" rx="1.6" fill="#374151" ${ST}/><circle cx="62" cy="47.8" r="0" /><path d="M22 54 L16 62" stroke="${O}" stroke-width="3" stroke-linecap="round"/><rect x="21" y="45" width="6" height="7" rx="1.4" fill="#fbbf24" ${S(1.4)}/><circle cx="14.6" cy="51.6" r="3.3" fill="url(#sk)" ${ST}/>`,
    hat: `<path d="M17 21.6 C15 8 25 4.6 32 4.6 C39 4.6 49 8 47 21.6Z" fill="#8795ab" ${ST}/><rect x="15.4" y="19.6" width="33.2" height="4.6" rx="2.2" fill="#667389" ${ST}/><path d="M32 5 V19" stroke="#fbbf24" stroke-width="3"/><rect x="21" y="13.6" width="22" height="5.6" rx="2.8" fill="#38bdf8" ${ST} opacity=".9"/>`,
  }),

  bard: hero({
    b1: '#f06ab0', b2: '#a3205f', boots: '#5a1f3e',
    chest: `<path d="M20 48 H44" stroke="#fde047" stroke-width="2.6"/><circle cx="32" cy="48" r="2.4" fill="#fde047" ${S(1)}/>`,
    hold: `<g transform="rotate(-24 49 46)"><ellipse cx="46" cy="50" rx="9.4" ry="8" fill="#c98a4b" ${ST}/><circle cx="46" cy="50" r="2.8" fill="#4a2c12"/><rect x="51" y="31" width="4.2" height="19" rx="1.6" fill="#7a4a21" ${ST}/><path d="M43 46 L58 54 M43 54 L58 46" stroke="#f8fafc" stroke-width=".9" opacity=".8"/></g><path d="M11 14 V6 L17 5 V13" fill="none" stroke="#fde047" stroke-width="2" stroke-linecap="round"/><ellipse cx="10" cy="14.4" rx="2.6" ry="2" fill="#fde047"/><ellipse cx="16" cy="13.4" rx="2.6" ry="2" fill="#fde047"/>`,
    hat: `<path d="M17 21 C15 9 25 7 33 8 C41 7 50 9 47 21 C43 15 38 14 32 14 C26 14 21 15 17 21Z" fill="#e0408f" ${ST}/><path d="M42 11 C48 2 58 4 62 1 C60 9 54 12 47 12Z" fill="#fde047" ${ST}/><path d="M48 9 C52 6 55 6 58 4" stroke="#f59e0b" stroke-width="1.2" fill="none"/>`,
    hairF: `<path d="M18.4 24 C20 18 25 16.6 28 18 C30 19.6 30 21 28 22 C25 20 22 22 18.4 24Z" fill="#7a2a4c" ${ST}/>`,
  }),

  banner: hero({
    b1: '#dfe5ee', b2: '#7b8798', boots: '#3a3f4a', s1: '#ffe0bf', s2: '#e3a478',
    back: `<path d="M56 63 V4" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M56 63 V4" stroke="#b8c2d0" stroke-width="2.4" stroke-linecap="round"/><circle cx="56" cy="3.6" r="3" fill="#fbbf24" ${ST}/><path d="M55 7 C48 4 44 12 36 8 L36 27 C44 31 48 23 55 26Z" fill="#e0334e" ${ST}/><path d="M46 13 l1.6 3.4 3.6 .5 -2.6 2.5 .6 3.6 -3.2 -1.7 -3.2 1.7 .6 -3.6 -2.6 -2.5 3.6 -.5z" fill="#fde047"/>`,
    chest: `<path d="M24 38 H40 V57 L32 61 L24 57Z" fill="#e0334e" ${ST}/><path d="M32 41 l1.6 3.4 3.6 .5 -2.6 2.5 .6 3.6 -3.2 -1.7 -3.2 1.7 .6 -3.6 -2.6 -2.5 3.6 -.5z" fill="#fde047"/>`,
    hat: `<path d="M16.6 30 C14 13 24 8.4 32 8.4 C40 8.4 50 13 47.4 30 C45.4 22 40 19.4 32 19.4 C24 19.4 18.6 22 16.6 30Z" fill="#cfd7e3" ${ST}/><path d="M32 8.6 V19" stroke="#8a95a6" stroke-width="2"/><path d="M30 9 C24 2 34 -1 40 3 C44 6 38 10 34 9Z" fill="#e0334e" ${ST}/>`,
  }),

  reaper: hero({
    robe: true, b1: '#46325f', b2: '#170e2c', boots: '#150d2e',
    head: `<circle cx="32" cy="27" r="13" fill="#f6efdb" ${ST}/>`,
    noFace: true,
    chest: `<path d="M14 58 Q32 64 50 58" fill="none" stroke="#e879f9" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`,
    hold: `<path d="M52 63 L52 8" stroke="${O}" stroke-width="5.4" stroke-linecap="round"/><path d="M52 63 L52 8" stroke="#8b5a2b" stroke-width="2.8" stroke-linecap="round"/><path d="M52 6 C40 2 32 8 28 18 C38 10 46 10 52 13Z" fill="#e8edf5" ${ST}/><path d="M50 7 C42 5 36 8 32 13" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/><circle cx="49.4" cy="50" r="3.3" fill="#f6efdb" ${ST}/>`,
    hat: `<ellipse cx="25.6" cy="27" rx="4.6" ry="5.2" fill="#1c1033"/><ellipse cx="38.4" cy="27" rx="4.6" ry="5.2" fill="#1c1033"/><circle cx="25.6" cy="27.6" r="2.2" fill="#f0abfc"/><circle cx="38.4" cy="27.6" r="2.2" fill="#f0abfc"/><path d="M32 31.6 L30 35 H34Z" fill="#1c1033"/><path d="M26 38 V35.4 M29 38.6 V36 M32 38.8 V36 M35 38.6 V36 M38 38 V35.4" stroke="${O}" stroke-width="1.4" stroke-linecap="round"/><path d="M15 33 C12 12 22 6 32 6 C42 6 52 12 49 33 C47 22 40 16 32 16 C24 16 17 22 15 33Z" fill="#2c1d46" ${ST}/>`,
  }),

  joker: hero({
    b1: '#ef4468', b2: '#4a3bc0', defs: L('sp', '#ef4468', '#c2234a') + L('bl', '#5a74ff', '#3a2eb0'), boots: '#7c3aed',
    s1: '#fff4f0', s2: '#f2c4b8',
    chest: `<path d="M32 37 V59" stroke="${O}" stroke-width="2"/><path d="M20 47 L32 41 L44 47 L32 53Z" fill="#fde047" ${S(1.6)}/>`,
    hold: `<g transform="rotate(-14 52 38)"><rect x="46" y="28" width="10" height="14" rx="2" fill="#fff" ${S(1.4)}/><path d="M51 32 l2 3 -2 3 -2 -3z" fill="#ef4444"/></g><g transform="rotate(10 52 38)"><rect x="49" y="28" width="10" height="14" rx="2" fill="#fff" ${S(1.4)}/><path d="M54 32 l2 3 -2 3 -2 -3z" fill="#111827"/></g><circle cx="49.4" cy="48" r="3.3" fill="url(#sk)" ${ST}/>`,
    hairF: `<circle cx="32" cy="31.4" r="2.6" fill="#ef4444" ${S(1)}/><path d="M22 30.6 l2 3 -2 3 -2 -3z M42 30.6 l2 3 -2 3 -2 -3z" fill="#5a74ff" opacity=".85"/>`,
    hat: `<path d="M16 22 C10 14 8 8 7 3 C16 6 22 12 28 18Z" fill="url(#sp)" ${ST}/><path d="M48 22 C54 14 56 8 57 3 C48 6 42 12 36 18Z" fill="url(#bl)" ${ST}/><path d="M24 19 C24 12 28 6 32 3 C36 6 40 12 40 19Z" fill="#fde047" ${ST}/><ellipse cx="32" cy="19.4" rx="17" ry="4.2" fill="#7c3aed" ${ST}/><circle cx="7" cy="3.4" r="3" fill="#fbbf24" ${ST}/><circle cx="57" cy="3.4" r="3" fill="#fbbf24" ${ST}/><circle cx="32" cy="3" r="3" fill="#fbbf24" ${ST}/>`,
    mouth: 'open',
  }),

  alchemist: hero({
    b1: '#f8fafc', b2: '#aebbd0', boots: '#35506a', s1: '#ffe3c2', s2: '#ebab80',
    chest: `<path d="M24 37.6 L32 46 L40 37.6" fill="#2dd4bf" ${ST}/><path d="M32 46 V60" stroke="#94a3b8" stroke-width="2"/><rect x="23" y="49" width="6" height="6" rx="1.4" fill="#cbd5e1" ${S(1.2)}/>`,
    hold: `<path d="M47 33 h6 v5 c6 3 9 8 7 14 c-2 6 -7 8 -10 8 c-3 0 -8 -2 -10 -8 c-2 -6 1 -11 7 -14z" fill="#e0f7fa" opacity=".95" ${ST}/><path d="M38.4 49 c4 -3 7 2 11 0 c4 -2 8 1 11 0 c0 7 -5 11 -11 11 c-6 0 -11 -4 -11 -11z" fill="#34d399"/><circle cx="46" cy="53" r="1.8" fill="#fff" opacity=".85"/><circle cx="53" cy="56" r="1.2" fill="#fff" opacity=".85"/><rect x="46.6" y="30.4" width="7" height="4.4" rx="1.6" fill="#8b5a2b" ${ST}/><circle cx="51" cy="24" r="2" fill="#6ee7b7" opacity=".9"/><circle cx="55" cy="19" r="1.4" fill="#6ee7b7" opacity=".8"/>`,
    hairF: `<path d="M18 26 C17 14 25 10 32 10 C39 10 47 14 46 26 C44 19 38 15 32 17 C26 15 20 19 18 26Z" fill="#14b8a6" ${ST}/><path d="M24 11 L22 5 L28 9 M34 9 L36 3 L40 9" fill="#14b8a6" ${ST}/>`,
    hat: `<rect x="16.6" y="14.4" width="30.8" height="4.4" rx="2" fill="#7a5230" ${ST}/><circle cx="24" cy="14" r="5.4" fill="#67e8f9" ${ST}/><circle cx="40" cy="14" r="5.4" fill="#67e8f9" ${ST}/><circle cx="22.4" cy="12.4" r="1.6" fill="#fff" opacity=".8"/><circle cx="38.4" cy="12.4" r="1.6" fill="#fff" opacity=".8"/>`,
  }),

  chrono: hero({
    robe: true, b1: '#7a52f0', b2: '#3a1fa8', s1: '#fff0dc', s2: '#e9b48e',
    chest: `<path d="M22 44 l1 2.2 2.4 .3 -1.8 1.7 .5 2.4 -2.1 -1.2 -2.1 1.2 .5 -2.4 -1.8 -1.7 2.4 -.3z M40 50 l1 2.2 2.4 .3 -1.8 1.7 .5 2.4 -2.1 -1.2 -2.1 1.2 .5 -2.4 -1.8 -1.7 2.4 -.3z" fill="#fde047"/><path d="M14 56 Q32 62 50 56" fill="none" stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round"/>`,
    hold: `<circle cx="51" cy="42" r="10" fill="#fbbf24" ${ST}/><circle cx="51" cy="42" r="7.4" fill="#fff8e1" ${S(1.2)}/><path d="M51 42 V36.6 M51 42 L55 44.6" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/><circle cx="51" cy="31" r="2.6" fill="#fbbf24" ${ST}/><path d="M51 31 V29" stroke="${O}" stroke-width="2"/><path d="M42 33 l1 2 2 1 -2 1 -1 2 -1 -2 -2 -1 2 -1z" fill="#5eead4"/>`,
    hat: `<path d="M15 24 C14 12 22 7 32 7 C42 7 50 12 49 24 C44 19 38 17.6 32 17.6 C26 17.6 20 19 15 24Z" fill="#14b8a6" ${ST}/><path d="M15.4 22 C20 19 26 17.6 32 17.6 C38 17.6 44 19 48.6 22" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="12.4" r="4.4" fill="#fff8e1" ${S(1.4)}/><path d="M32 12.4 V9.6 M32 12.4 L34 13.6" stroke="${O}" stroke-width="1.2" stroke-linecap="round"/><path d="M42 8 C48 3 52 6 52 11 C48 8 46 9 44 12Z" fill="#14b8a6" ${ST}/>`,
  }),

  hexer: hero({
    robe: true, b1: '#6a42b8', b2: '#2a1360',
    head: `<circle cx="32" cy="27" r="13" fill="#1a0f2e" ${ST}/>`, glow: '#f0abfc', noBlush: true, mouth: 'none', eyeY: 27,
    chest: `<path d="M20 48 Q32 54 44 48" fill="none" stroke="#c084fc" stroke-width="2.6" stroke-linecap="round"/><circle cx="32" cy="51" r="2.6" fill="#f0abfc" ${S(1)}/>`,
    hold: `<circle cx="51" cy="40" r="9.6" fill="#f5eaff" ${ST}/><circle cx="51" cy="40" r="5.2" fill="#a855f7" ${S(1.4)}/><ellipse cx="51" cy="40" rx="1.4" ry="4.2" fill="${O}"/><circle cx="49.4" cy="38" r="1.4" fill="#fff"/><path d="M51 27 V23 M60 31 L63 28 M42 31 L39 28" stroke="#c084fc" stroke-width="2" stroke-linecap="round"/><circle cx="49.4" cy="53" r="3.3" fill="#d6c4f0" ${ST}/>`,
    hat: `<path d="M15 32 C12 12 22 6.6 32 6.6 C42 6.6 52 12 49 32 C47.4 22 40 15 32 15 C24 15 16.6 22 15 32Z" fill="#4a2a8c" ${ST}/><path d="M32 8 L29 15 H35Z" fill="#c084fc"/>`,
  }),
};

// ───────────────────────── ВРАГИ-МОНСТРЫ ─────────────────────────
const club = (x, y, r = 24) => `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 3.4}" y="${y - 24}" width="6.8" height="30" rx="3" fill="#8b5a2b" ${ST}/><ellipse cx="${x}" cy="${y - 24}" rx="7.4" ry="9.4" fill="#a8703a" ${ST}/><path d="M${x - 6} ${y - 28} l-3 -2 M${x + 6} ${y - 28} l3 -2 M${x} ${y - 33} v-3" stroke="#e5e7eb" stroke-width="2.2" stroke-linecap="round"/></g>`;
const ears = (skin, dark) => `<path d="M19 27 L3 18 L18 36Z" fill="${skin}" ${ST}/><path d="M45 27 L61 18 L46 36Z" fill="${skin}" ${ST}/><path d="M17 28 L8 22 L17 33Z M47 28 L56 22 L47 33Z" fill="${dark}" opacity=".6"/>`;

export const ENEMY_ART = {
  grunt: hero({
    b1: '#9a6a36', b2: '#5e3a1a', boots: '#5aa23c', s1: '#a9ec7a', s2: '#4aa53a',
    back: ears('#8fdc63', '#2f7d2a'),
    chest: `<path d="M20 52 L44 52 L42 59 L38 55 L34 60 L30 55 L26 60 L22 56Z" fill="#6b4423" ${ST}/>`,
    hold: club(51, 52, 18),
    angry: true, mouth: 'fangs', noBlush: true, eye: '#3a2a00',
    hairF: `<path d="M26 12.6 C28 8 36 8 38 12.6 C34 11 30 11 26 12.6Z" fill="#2f6b24" ${ST}/>`,
  }),

  runner: hero({
    b1: '#b7c0cf', b2: '#6e7a8f', boots: '#56617a', s1: '#d2d9e5', s2: '#8691a8',
    back: `<path d="M44 56 C60 54 62 38 52 30 C56 40 50 48 42 50Z" fill="#aeb8c9" ${ST}/>`,
    hairB: `<path d="M17 20 L20 3 L31 15Z" fill="#aab4c6" ${ST}/><path d="M47 20 L44 3 L33 15Z" fill="#aab4c6" ${ST}/><path d="M20 15 L21.4 8 L26 13Z M44 15 L42.6 8 L38 13Z" fill="#ff9fb0"/>`,
    chest: `<path d="M26 40 Q32 47 38 40 L36 55 Q32 58 28 55Z" fill="#eef2f7" opacity=".9"/>`,
    glow: '#fde047', angry: true, noBlush: true, eyeY: 25.4, mouth: 'none',
    lower: `<ellipse cx="32" cy="34" rx="8.6" ry="6.4" fill="#eef2f7" ${ST}/><path d="M28.4 30.6 Q32 28.4 35.6 30.6 Q32 34 28.4 30.6Z" fill="${O}"/><path d="M26 36 Q32 40 38 36" fill="none" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/><path d="M28.4 36.6 l1 2.8 1.2 -2.4 M35.6 36.6 l-1 2.8 -1.2 -2.4" fill="#fff" ${S(.8)}/>`,
  }),

  swarm: hero({
    b1: '#b3a597', b2: '#7a6c5e', boots: '#e8a0b0', s1: '#cfc4b8', s2: '#8d7f70',
    back: `<path d="M42 58 C58 60 62 46 56 38 C54 46 50 52 40 53Z" fill="#f2a9b8" ${ST}/>`,
    hairB: `<circle cx="17" cy="14" r="9.6" fill="#bdb0a3" ${ST}/><circle cx="47" cy="14" r="9.6" fill="#bdb0a3" ${ST}/><circle cx="17" cy="14" r="5.4" fill="#f9a8c0"/><circle cx="47" cy="14" r="5.4" fill="#f9a8c0"/>`,
    noBlush: true, mouth: 'none',
    lower: `<path d="M26 31 Q32 26 38 31 Q36 40 32 40 Q28 40 26 31Z" fill="#e8dfd5" ${ST}/><circle cx="32" cy="38.6" r="2.6" fill="#f472b6" ${S(1.2)}/><path d="M27 36 L12 33 M27 38 L13 42 M37 36 L52 33 M37 38 L51 42" stroke="#faf6f2" stroke-width="1.1" stroke-linecap="round"/><rect x="29.6" y="40" width="2.2" height="3.6" rx=".8" fill="#fff" ${S(.9)}/><rect x="32.2" y="40" width="2.2" height="3.6" rx=".8" fill="#fff" ${S(.9)}/>`,
  }),

  brute: hero({
    b1: '#8a5a32', b2: '#4e2e14', boots: '#3a2412', s1: '#f2b19a', s2: '#b8624a',
    hairB: `<path d="M17 19 L9 8 L24 13Z" fill="#c9785f" ${ST}/><path d="M47 19 L55 8 L40 13Z" fill="#c9785f" ${ST}/>`,
    chest: `<path d="M22 38 L32 44 L42 38 L44 56 Q32 61 20 56Z" fill="#6b3f1f" ${ST}/><path d="M24 45 L22 41 L26 43Z M40 45 L42 41 L38 43Z M32 52 l-2 -4 4 0z" fill="#d1d5db" ${S(1)}/>`,
    hold: `<g transform="rotate(20 52 50)"><rect x="49.6" y="26" width="5" height="34" rx="2.4" fill="#7a4a21" ${ST}/><path d="M52 26 C42 26 40 38 44 42 L52 38Z" fill="#cbd5e1" ${ST}/><path d="M52 26 C62 26 62 38 58 42 L52 38Z" fill="#94a3b8" ${ST}/></g>`,
    head: `<ellipse cx="32" cy="27" rx="16" ry="13.6" fill="url(#sk)" ${ST}/>`, angry: true, noBlush: true, mouth: 'none', eyeY: 24.6, eye: '#3a0d0d',
    lower: `<ellipse cx="32" cy="33.4" rx="9.4" ry="6.6" fill="#ffc3d2" ${ST}/><ellipse cx="28.4" cy="33.4" rx="1.8" ry="2.6" fill="#9d174d"/><ellipse cx="35.6" cy="33.4" rx="1.8" ry="2.6" fill="#9d174d"/><path d="M22 36 C17 36 14 30 15 24 C18 30 20 31 24 32Z" fill="#fffbeb" ${ST}/><path d="M42 36 C47 36 50 30 49 24 C46 30 44 31 40 32Z" fill="#fffbeb" ${ST}/>`,
  }),

  knight: hero({
    b1: '#e8edf5', b2: '#6c7a90', boots: '#3a4252', defs: L('sh', '#5b8cff', '#2a4fc0'),
    chest: `<path d="M22 39 H42 L40 53 Q32 57 24 53Z" fill="#cfd7e3" ${ST}/><path d="M32 40 V55" stroke="#8a95a6" stroke-width="1.6"/>`,
    hold: `<circle cx="14" cy="49" r="9.6" fill="url(#sh)" ${ST}/><circle cx="14" cy="49" r="4.4" fill="#fbbf24" ${S(1.2)}/><path d="M14 44.6 V53.4 M9.6 49 H18.4" stroke="#fde68a" stroke-width="1.2"/><g transform="rotate(10 52 46)"><rect x="50" y="20" width="4.4" height="30" rx="1.6" fill="#e8edf5" ${ST}/><rect x="45.6" y="48" width="13.2" height="4" rx="1.8" fill="#fbbf24" ${ST}/><rect x="50.4" y="52" width="3.6" height="7" rx="1.6" fill="#7a4a21" ${ST}/></g>`,
    noFace: true,
    head: `<path d="M17.6 27 C17 12 25 8 32 8 C39 8 47 12 46.4 27 L46.4 38 C44 41 20 41 17.6 38Z" fill="#d5dde9" ${ST}/><path d="M32 8 V40" stroke="#9aa6b8" stroke-width="2"/>`,
    hat: `<path d="M20 25 H44 V32 H20Z" fill="#1f2937" ${ST}/><ellipse cx="26" cy="28.6" rx="2.6" ry="1.8" fill="#67e8f9"/><ellipse cx="38" cy="28.6" rx="2.6" ry="1.8" fill="#67e8f9"/><path d="M30 8.6 C23 1 33 -1 40 3 C45 6 38 11 34 9.6Z" fill="#e0334e" ${ST}/>`,
  }),

  wraith: wrap(L('gh', '#fbf7ff', '#9b7bf0') + Rg('ey', '#ffffff', '#22d3ee', .5, .5, .5) + L('arm', '#f3ecff', '#a78bfa'), `
    <path d="M9 56 C9 34 14 14 32 14 C50 14 55 34 55 56 L48 50 L42 60 L36 51 L30 61 L24 51 L18 60 L14 50Z" fill="url(#gh)" opacity=".95" ${ST}/>
    <path d="M10 38 C4 40 3 50 8 52 C9 46 12 44 15 43Z M54 38 C60 40 61 50 56 52 C55 46 52 44 49 43Z" fill="url(#arm)" ${ST}/>
    <ellipse cx="23.6" cy="31" rx="6.4" ry="8" fill="#1e1b4b"/><ellipse cx="40.4" cy="31" rx="6.4" ry="8" fill="#1e1b4b"/>
    <ellipse cx="23.6" cy="32" rx="2.8" ry="3.8" fill="url(#ey)"/><ellipse cx="40.4" cy="32" rx="2.8" ry="3.8" fill="url(#ey)"/>
    <ellipse cx="32" cy="45" rx="4.4" ry="5.6" fill="#1e1b4b"/>
    <path d="M17 22 C19 18 23 16 27 16" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`),

  shaman: hero({
    robe: true, b1: '#46b862', b2: '#1c6234', defs: Rg('or', '#e9ffc8', '#65a30d', .4, .35, .75),
    head: `<circle cx="32" cy="27" r="13" fill="#10230f" ${ST}/>`, glow: '#bef264', noBlush: true, mouth: 'none', eyeY: 27, angry: true,
    chest: `<path d="M20 44 Q32 52 44 44" fill="none" stroke="#f1f5f9" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 4"/><path d="M14 58 Q32 64 50 58" fill="none" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round"/>`,
    hold: `<path d="M54 63 V16" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M54 63 V16" stroke="#8b5a2b" stroke-width="2.6" stroke-linecap="round"/><circle cx="54" cy="12" r="7" fill="url(#or)" ${ST}/><path d="M54 5 v-3 M60 8 l3 -2 M48 8 l-3 -2" stroke="#bef264" stroke-width="2" stroke-linecap="round"/><circle cx="49.4" cy="52" r="3.3" fill="#7bd05a" ${ST}/>`,
    hat: `<path d="M15 33 C12 12 22 6.4 32 6.4 C42 6.4 52 12 49 33 C47 22.6 40 15.4 32 15.4 C24 15.4 17 22.6 15 33Z" fill="#2f9a50" ${ST}/><path d="M40 8 C46 0 52 3 52 8 C49 6 47 8 45 11Z M45 8 C52 1 58 5 57 11 C54 8 52 9 50 12Z" fill="#ef4444" ${ST}/><path d="M26 37 l-1.2 4 M38 37 l1.2 4" stroke="#f1f5f9" stroke-width="2.2" stroke-linecap="round"/>`,
  }),

  colossus: hero({
    b1: '#e8706a', b2: '#a02a34', boots: '#4a1a1e', s1: '#f08070', s2: '#b02e3a',
    hairB: `<path d="M17 20 C4 20 0 8 6 0 C8 8 14 10 22 12Z" fill="#fef3c7" ${ST}/><path d="M47 20 C60 20 64 8 58 0 C56 8 50 10 42 12Z" fill="#fef3c7" ${ST}/>`,
    chest: `<path d="M18 40 L46 40 L44 56 Q32 61 20 56Z" fill="#8b95a8" ${ST}/><path d="M24 44 H40 M23 50 H41" stroke="#4b5565" stroke-width="2"/><circle cx="32" cy="47" r="3.2" fill="#fbbf24" ${S(1.2)}/>`,
    hold: club(52, 54, 14).replace('#8b5a2b', '#6b7280').replace('#a8703a', '#4b5563'),
    head: `<ellipse cx="32" cy="27" rx="16.4" ry="14" fill="url(#sk)" ${ST}/>`, angry: true, noBlush: true, mouth: 'none', eyeY: 25.4, glow: '#ffd24a',
    lower: `<path d="M21 34 Q32 44 43 34 L41 39 Q32 46 23 39Z" fill="#4a0f14" ${ST}/><path d="M24 36 l2 -6 2.6 6 M40 36 l-2 -6 -2.6 6" fill="#fffbeb" ${S(1.2)}/><path d="M16 14 L22 22 L18 24 M48 13 L43 21" fill="none" stroke="#7f1d1d" stroke-width="1.4" opacity=".7"/>`,
  }),

  lich: hero({
    robe: true, b1: '#4a3a8c', b2: '#1a1244', defs: Rg('or', '#f0fdf4', '#16a34a', .4, .35, .75),
    head: `<circle cx="32" cy="27" r="13" fill="#f4efe0" ${ST}/>`, noFace: true,
    back: `<path d="M12 58 L14 38 C16 46 18 50 22 52Z M52 58 L50 38 C48 46 46 50 42 52Z" fill="#2a1d5c" ${ST}/>`,
    chest: `<path d="M24 40 H40 M25 45 H39 M26 50 H38" stroke="#e5ddc6" stroke-width="2.6" stroke-linecap="round"/><path d="M14 57 Q32 63 50 57" fill="none" stroke="#4ade80" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>`,
    hold: `<path d="M54 63 V18" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M54 63 V18" stroke="#6b7280" stroke-width="2.6" stroke-linecap="round"/><circle cx="54" cy="13" r="7.6" fill="url(#or)" ${ST}/><circle cx="52" cy="12" r="1.8" fill="${O}"/><circle cx="56.4" cy="12" r="1.8" fill="${O}"/><path d="M52.4 16.4 h3" stroke="${O}" stroke-width="1.4"/><circle cx="49.4" cy="52" r="3.3" fill="#f4efe0" ${ST}/>`,
    hat: `<ellipse cx="25.6" cy="27" rx="4.4" ry="5" fill="#1c1033"/><ellipse cx="38.4" cy="27" rx="4.4" ry="5" fill="#1c1033"/><circle cx="25.6" cy="27.6" r="2.1" fill="#86efac"/><circle cx="38.4" cy="27.6" r="2.1" fill="#86efac"/><path d="M32 31.6 L30 35 H34Z" fill="#1c1033"/><path d="M26 37.6 V35.4 M29 38.4 V36 M32 38.6 V36 M35 38.4 V36 M38 37.6 V35.4" stroke="${O}" stroke-width="1.4" stroke-linecap="round"/><path d="M18 14 L20 3 L26 10 L32 1 L38 10 L44 3 L46 14Z" fill="#fbbf24" ${ST}/><circle cx="32" cy="7" r="2" fill="#a855f7" stroke="${O}" stroke-width="1"/>`,
  }),

  dragon: hero({
    b1: '#ffd166', b2: '#e8902a', boots: '#e8902a', s1: '#ffd980', s2: '#e8902a',
    back: `<path d="M16 40 C2 36 0 20 4 8 C10 16 14 18 20 20Z" fill="#ef5b3a" ${ST}/><path d="M48 40 C62 36 64 20 60 8 C54 16 50 18 44 20Z" fill="#ef5b3a" ${ST}/><path d="M42 58 C60 60 63 46 58 38 C56 46 50 52 40 53Z" fill="#f5a23a" ${ST}/><path d="M56 44 l5 -2 -2 5z" fill="#fff3d0" ${S(1)}/>`,
    hairB: `<path d="M20 18 L14 3 L27 12Z" fill="#fff3d0" ${ST}/><path d="M44 18 L50 3 L37 12Z" fill="#fff3d0" ${ST}/>`,
    chest: `<path d="M26 40 Q32 38 38 40 L38 55 Q32 59 26 55Z" fill="#fff3c8" ${ST}/><path d="M26 45 H38 M26 50 H38" stroke="#f0cd80" stroke-width="1.4"/>`,
    angry: true, noBlush: true, mouth: 'none', eye: '#7a1d10', eyeY: 25.4,
    lower: `<ellipse cx="32" cy="33.6" rx="9.6" ry="6.6" fill="#ffe7a6" ${ST}/><ellipse cx="28.6" cy="32.6" rx="1.2" ry="1.8" fill="#9a3412"/><ellipse cx="35.4" cy="32.6" rx="1.2" ry="1.8" fill="#9a3412"/><path d="M26.6 36.4 Q32 39.6 37.4 36.4" fill="none" stroke="${O}" stroke-width="1.5" stroke-linecap="round"/><path d="M28.4 36.8 l1 2.6 1.2-2.2 M35.6 36.8 l-1 2.6 -1.2-2.2" fill="#fff" ${S(.8)}/><path d="M32 12 L29.6 18 H34.4Z M27 14 L25.6 19 H29Z M37 14 L38.4 19 H35Z" fill="#ef5b3a" ${S(1)}/>`,
  }),
};

// ───────────────────────── ИКОНКИ ИНТЕРФЕЙСА ─────────────────────────
export const UI_ART = {
  heart: wrap(L('h', '#fda4af', '#e11d48'), `
    <path d="M32 58 C4 40 4 14 21 11 C27 10 31 14 32 19 C33 14 37 10 43 11 C60 14 60 40 32 58Z" fill="url(#h)" ${ST}/>
    ${shine('M14 18 C16 14 20 14 22 17 C18 17 15 20 14 26 C12 24 12 20 14 18Z', .6)}`),
  drop: wrap(L('d', '#a5f3fc', '#0284c7'), `
    <path d="M32 4 C44 22 53 31 53 42 C53 54 44 61 32 61 C20 61 11 54 11 42 C11 31 20 22 32 4Z" fill="url(#d)" ${ST}/>
    ${shine('M22 40 C22 34 25 30 29 26 C26 31 26 36 27 41 C27 46 29 48 31 50 C25 50 22 46 22 40Z', .6)}`),
  star: wrap(L('s', '#fff3a0', '#f59e0b'), `<path d="M32 4 L40 24 L61 25 L45 38 L50 59 L32 47 L14 59 L19 38 L3 25 L24 24Z" fill="url(#s)" ${ST}/>`),
};

// Моноцветные иконки кнопок (наследуют color)
const ui = d => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const GLYPH = {
  pause: ui('<path d="M8 5v14M16 5v14"/>'),
  play: ui('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>'),
  close: ui('<path d="M5 5l14 14M19 5L5 19"/>'),
  dice: ui('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor"/>'),
  gear: ui('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>'),
  flask: ui('<path d="M9 3h6M10 3v6L4.5 19a1.6 1.6 0 0 0 1.4 2.4h12.2a1.6 1.6 0 0 0 1.4-2.4L14 9V3"/><path d="M7.5 15h9"/>'),
  swords: ui('<path d="M4 4l9 9M20 4l-9 9M11 15l-4 4M13 15l4 4M3 21l3-3M21 21l-3-3"/>'),
  trash: ui('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
};

// ───────────────────────── загрузка и доступ ─────────────────────────
const SRC = { card: CARD_ART, enemy: ENEMY_ART, ui: UI_ART };
const urls = {}, imgs = {};
export function url(kind, id) {
  const k = kind + ':' + id;
  return urls[k] || (urls[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SRC[kind][id]));
}
export const img = (kind, id, cls = 'ic') => `<img class="${cls}" src="${url(kind, id)}" alt="" draggable="false">`;
export function get(kind, id) { return imgs[kind + ':' + id] || null; }
export function preload() {
  const jobs = [];
  for (const kind of Object.keys(SRC)) for (const id of Object.keys(SRC[kind])) {
    const im = new Image();
    im.src = url(kind, id);
    jobs.push(im.decode().then(() => { imgs[kind + ':' + id] = im; }).catch(() => {}));
  }
  return Promise.all(jobs);
}

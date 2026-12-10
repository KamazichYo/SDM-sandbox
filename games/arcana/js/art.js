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

// ───────────────────────── КАРТЫ ─────────────────────────
export const CARD_ART = {
  archer: wrap(L('w', '#d9985a', '#7a4a21') + L('h', '#f8fafc', '#94a3b8') + L('f', '#bbf7d0', '#16a34a'), `
    <path d="M24 5 C-2 22 -2 42 24 59" fill="none" stroke="${O}" stroke-width="8.5" stroke-linecap="round"/>
    <path d="M24 5 C-2 22 -2 42 24 59" fill="none" stroke="url(#w)" stroke-width="5.2" stroke-linecap="round"/>
    <path d="M24 5 V59" stroke="#e2e8f0" stroke-width="1.3" opacity=".85"/>
    <path d="M9 56 L50 14" stroke="${O}" stroke-width="6" stroke-linecap="round"/>
    <path d="M9 56 L50 14" stroke="#f3e3bd" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M60 4 L47 8.5 L55.5 17 Z" fill="url(#h)" ${ST}/>
    <path d="M9 56 L5 46 L15 51 Z" fill="url(#f)" ${ST}/>
    <path d="M9 56 L19 60 L15 51 Z" fill="url(#f)" ${ST}/>
    <path d="M15 51 L11 41 L21 46 Z" fill="url(#f)" ${ST}/>`),

  pyro: wrap(L('o', '#fb923c', '#dc2626') + L('i', '#fef08a', '#fb923c'), `
    <path d="M32 3 C37 15 53 21 53 40 C53 52 44 60 32 60 C20 60 11 52 11 40 C11 30 18 25 21 15 C26 21 28 24 30 27 C32 19 29 11 32 3Z" fill="url(#o)" ${ST}/>
    <path d="M32 27 C36 34 44 37 44 46 C44 53 39 57 32 57 C25 57 20 53 20 46 C20 39 28 35 32 27Z" fill="url(#i)" stroke="#9a3412" stroke-width="1.2"/>
    <path d="M32 42 C34 46 37 47 37 51 C37 54 35 55 32 55 C29 55 27 54 27 51 C27 47 30 46 32 42Z" fill="#fff7c2"/>
    ${shine('M18 38 C17 30 21 27 23 22 C22 30 22 34 18 38Z', .4)}`),

  frost: wrap(L('c', '#ecfeff', '#22d3ee') + Rg('g', '#a5f3fc', '#0891b2', .4, .35, .8), `
    ${[0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a} 32 32)"><path d="M32 32 V6 M32 17 L24.5 9.5 M32 17 L39.5 9.5 M32 26 L26 20 M32 26 L38 20" fill="none" stroke="${O}" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('')}
    ${[0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a} 32 32)"><path d="M32 32 V6 M32 17 L24.5 9.5 M32 17 L39.5 9.5 M32 26 L26 20 M32 26 L38 20" fill="none" stroke="url(#c)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('')}
    <polygon points="32,22 41,27 41,37 32,42 23,37 23,27" fill="url(#g)" ${ST}/>
    <polygon points="32,25 38,28.5 38,35.5 32,39 26,35.5 26,28.5" fill="#fff" opacity=".35"/>`),

  poison: wrap(L('b', '#bef264', '#4d7c0f') + L('bl', '#fef9c3', '#a3e635'), `
    <path d="M16 57 C2 53 8 41 24 41 C46 41 52 30 38 25 C30 22 28 16 33 12" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"/>
    <path d="M16 57 C2 53 8 41 24 41 C46 41 52 30 38 25 C30 22 28 16 33 12" fill="none" stroke="url(#b)" stroke-width="9" stroke-linecap="round"/>
    <path d="M16 57 C2 53 8 41 24 41 C46 41 52 30 38 25 C30 22 28 16 33 12" fill="none" stroke="url(#bl)" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 6" opacity=".9"/>
    <path d="M28 14 C26 5 42 3 44 10 C46 16 36 21 30 19Z" fill="url(#b)" ${ST}/>
    <ellipse cx="36" cy="10.5" rx="2.6" ry="2.2" fill="#fde047" stroke="${O}" stroke-width="1.2"/><rect x="35.4" y="8.8" width="1.4" height="3.4" rx=".6" fill="${O}"/>
    <path d="M44 11 L52 9.5 M50 10 L54 6.5 M50 10 L54 13" stroke="#ef4444" stroke-width="1.6" stroke-linecap="round" fill="none"/>`),

  bomber: wrap(Rg('bo', '#6b7280', '#111827', .35, .3, .8) + L('cp', '#fcd34d', '#b45309'), `
    <circle cx="29" cy="40" r="20" fill="url(#bo)" ${ST}/>
    <ellipse cx="22" cy="32" rx="6" ry="3.6" transform="rotate(-35 22 32)" fill="#fff" opacity=".35"/>
    <rect x="22" y="14" width="14" height="9" rx="2.5" fill="url(#cp)" ${ST}/>
    <path d="M35 15 C41 6 47 9 50 5" fill="none" stroke="${O}" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M35 15 C41 6 47 9 50 5" fill="none" stroke="#d6b88a" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 2"/>
    <path d="M54 1 L55.5 6 L60.5 7 L55.5 8.5 L54 13.5 L52.5 8.5 L47.5 7 L52.5 6Z" fill="#fde047" stroke="#f97316" stroke-width="1.2" stroke-linejoin="round"/>`),

  thunder: wrap(L('t', '#fff7a8', '#f59e0b') + Rg('gl', 'rgba(253,224,71,.55)', 'rgba(253,224,71,0)'), `
    <circle cx="32" cy="32" r="28" fill="url(#gl)"/>
    <polygon points="38,2 12,36 27,36 22,62 52,24 35,24" fill="url(#t)" ${ST}/>
    <polygon points="36,8 20,32 31,32 28,50 43,28 31,28" fill="#fff" opacity=".4"/>`),

  sniper: wrap(L('r', '#f5e8ff', '#c084fc'), `
    <circle cx="32" cy="32" r="19" fill="none" stroke="${O}" stroke-width="7" />
    <circle cx="32" cy="32" r="19" fill="none" stroke="url(#r)" stroke-width="3.4"/>
    <path d="M32 3 V19 M32 45 V61 M3 32 H19 M45 32 H61" stroke="${O}" stroke-width="6" stroke-linecap="round"/>
    <path d="M32 3 V19 M32 45 V61 M3 32 H19 M45 32 H61" stroke="url(#r)" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="32" cy="32" r="9" fill="none" stroke="#c084fc" stroke-width="1.4" stroke-dasharray="3 3"/>
    <circle cx="32" cy="32" r="4.6" fill="#f43f5e" ${ST}/><circle cx="30.6" cy="30.6" r="1.4" fill="#fff" opacity=".8"/>`),

  gunner: wrap(L('br', '#fde68a', '#b45309') + L('tp', '#fdba74', '#9a3412') + L('sb', '#cbd5e1', '#475569'), (() => {
    const bullet = (x, y) => `
      <rect x="${x}" y="${y}" width="12" height="26" rx="2" fill="url(#br)" ${ST}/>
      <path d="M${x} ${y} C${x} ${y - 9} ${x + 6} ${y - 15} ${x + 6} ${y - 15} C${x + 6} ${y - 15} ${x + 12} ${y - 9} ${x + 12} ${y}Z" fill="url(#tp)" ${ST}/>
      <rect x="${x}" y="${y + 21}" width="12" height="5" rx="1.5" fill="url(#sb)" ${ST}/>
      <rect x="${x + 2.2}" y="${y + 2}" width="2.2" height="16" rx="1" fill="#fff" opacity=".45"/>`;
    return bullet(5, 28) + bullet(26, 22) + bullet(47, 28).replace(/x="47"/, 'x="47"');
  })()),

  bard: wrap(L('p', '#fbcfe8', '#ec4899') + Rg('pg', 'rgba(244,114,182,.5)', 'rgba(244,114,182,0)'), `
    <circle cx="32" cy="34" r="28" fill="url(#pg)"/>
    <path d="M25 46 V14 L50 8 V40" fill="none" stroke="${O}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M25 46 V14 L50 8 V40" fill="none" stroke="url(#p)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M25 22 L50 16" stroke="url(#p)" stroke-width="5" /><path d="M25 22 L50 16" stroke="${O}" stroke-width="1" opacity=".5"/>
    <ellipse cx="18" cy="48" rx="9" ry="6.5" transform="rotate(-20 18 48)" fill="url(#p)" ${ST}/>
    <ellipse cx="43" cy="42" rx="9" ry="6.5" transform="rotate(-20 43 42)" fill="url(#p)" ${ST}/>
    <path d="M52 52 l1.4 3.4 3.6 1.4 -3.6 1.4 -1.4 3.6 -1.4 -3.6 -3.6 -1.4 3.6 -1.4z" fill="#fff" opacity=".9"/>`),

  banner: wrap(L('fl', '#fda4af', '#e11d48', 0, 0, 1, 1) + L('gd', '#fde68a', '#d97706') + L('pl', '#e2e8f0', '#64748b', 0, 0, 1, 0), `
    <rect x="13" y="6" width="5.4" height="54" rx="2.7" fill="url(#pl)" ${ST}/>
    <circle cx="15.7" cy="6" r="4.4" fill="url(#gd)" ${ST}/>
    <path d="M18.4 10 C30 5 36 16 54 9 L54 38 C36 45 30 34 18.4 40Z" fill="url(#fl)" ${ST}/>
    <path d="M36.5 17 l2.6 5.4 5.9 .8 -4.3 4.2 1 5.9 -5.2 -2.8 -5.2 2.8 1 -5.9 -4.3 -4.2 5.9 -.8z" fill="url(#gd)" stroke="#92400e" stroke-width="1.2" stroke-linejoin="round"/>
    ${shine('M20 14 C28 11 32 17 40 14 L40 17 C32 20 28 14 20 17Z', .25)}`),

  reaper: wrap(L('hd', '#c08a56', '#6b3d18', 0, 0, 1, 1) + L('bd', '#f1f5f9', '#94a3b8') + Rg('rg', 'rgba(232,121,249,.45)', 'rgba(232,121,249,0)'), `
    <circle cx="32" cy="32" r="28" fill="url(#rg)"/>
    <path d="M12 60 L40 12" stroke="${O}" stroke-width="7" stroke-linecap="round"/>
    <path d="M12 60 L40 12" stroke="url(#hd)" stroke-width="4" stroke-linecap="round"/>
    <path d="M38 12 C48 2 62 8 60 28 C56 18 50 16 44 18 C48 22 46 28 40 30 C44 26 42 20 36 18 Z" fill="url(#bd)" ${ST}/>
    <path d="M42 11 C50 7 57 10 58 19" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
    <circle cx="40" cy="14" r="3" fill="#e879f9" ${ST}/>`),

  joker: wrap(L('y', '#fde68a', '#f59e0b') + L('m', '#f9a8d4', '#db2777') + L('cy', '#a5f3fc', '#0891b2') + Rg('bg', '#fff7ad', '#d97706', .35, .3, .8), `
    <path d="M12 50 C6 38 6 26 5 14 C16 18 24 26 30 36 Z" fill="url(#m)" ${ST}/>
    <path d="M52 50 C58 38 58 26 59 14 C48 18 40 26 34 36 Z" fill="url(#cy)" ${ST}/>
    <path d="M18 50 C18 34 26 20 32 8 C38 20 46 34 46 50 Z" fill="url(#y)" ${ST}/>
    <path d="M10 46 Q32 56 54 46 L52 56 Q32 66 12 56 Z" fill="#7c3aed" ${ST}/>
    <circle cx="32" cy="8" r="5" fill="url(#bg)" ${ST}/><circle cx="5" cy="14" r="4.6" fill="url(#bg)" ${ST}/><circle cx="59" cy="14" r="4.6" fill="url(#bg)" ${ST}/>
    <path d="M26 30 l3 6 -6 0z M38 30 l3 6 -6 0z M32 40 l3 6 -6 0z" fill="#7c3aed" opacity=".7"/>`),

  alchemist: wrap(L('li', '#67e8f9', '#0e7490') + L('gl', '#f0f9ff', '#bae6fd') + Rg('lg', 'rgba(56,189,248,.45)', 'rgba(56,189,248,0)'), `
    <circle cx="32" cy="38" r="26" fill="url(#lg)"/>
    <path d="M25 6 H39 V8 H36 V22 C50 28 56 38 52 48 C49 57 41 60 32 60 C23 60 15 57 12 48 C8 38 14 28 28 22 V8 H25Z" fill="url(#gl)" opacity=".92" ${ST}/>
    <path d="M14 42 C20 38 26 46 32 42 C38 38 46 46 51 42 C52 56 44 60 32 60 C21 60 12 56 14 42Z" fill="url(#li)"/>
    <path d="M25 6 H39 V8 H36 V22 C50 28 56 38 52 48 C49 57 41 60 32 60 C23 60 15 57 12 48 C8 38 14 28 28 22 V8 H25Z" fill="none" ${ST}/>
    <circle cx="26" cy="48" r="3" fill="#fff" opacity=".8"/><circle cx="38" cy="52" r="2" fill="#fff" opacity=".8"/><circle cx="34" cy="14" r="2.2" fill="#67e8f9" ${ST}/><circle cx="31" cy="4" r="1.6" fill="#67e8f9" opacity=".8"/>
    ${shine('M17 40 C18 34 21 31 25 29 C21 33 20 37 20 41Z', .55)}`),

  chrono: wrap(L('sd', '#99f6e4', '#0d9488') + L('fr', '#fde68a', '#b45309') + L('gl', '#f0fdfa', '#99f6e4'), `
    <path d="M17 10 H47 C47 26 40 29 36 32 C40 35 47 38 47 54 H17 C17 38 24 35 28 32 C24 29 17 26 17 10Z" fill="url(#gl)" opacity=".85" ${ST}/>
    <path d="M20 12 H44 C43 21 38 24 34 27 L32 32 L30 27 C26 24 21 21 20 12Z" fill="url(#sd)"/>
    <path d="M32 33 L38 52 H26Z" fill="url(#sd)"/><path d="M32 30 V42" stroke="#ccfbf1" stroke-width="1.4"/>
    <path d="M17 10 H47 C47 26 40 29 36 32 C40 35 47 38 47 54 H17 C17 38 24 35 28 32 C24 29 17 26 17 10Z" fill="none" ${ST}/>
    <rect x="11" y="5" width="42" height="7" rx="3" fill="url(#fr)" ${ST}/><rect x="11" y="52" width="42" height="7" rx="3" fill="url(#fr)" ${ST}/>
    <path d="M54 22 l1.4 3.4 3.6 1.4 -3.6 1.4 -1.4 3.6 -1.4 -3.6 -3.6 -1.4 3.6 -1.4z" fill="#5eead4"/>`),

  hexer: wrap(L('ey', '#faf5ff', '#c4b5fd') + Rg('ir', '#e9d5ff', '#6d28d9', .4, .35, .75) + Rg('hg', 'rgba(167,139,250,.5)', 'rgba(167,139,250,0)'), `
    <circle cx="32" cy="32" r="29" fill="url(#hg)"/>
    <path d="M3 32 Q32 5 61 32 Q32 59 3 32Z" fill="url(#ey)" ${ST}/>
    <circle cx="32" cy="32" r="13" fill="url(#ir)" ${ST}/>
    <ellipse cx="32" cy="32" rx="3.4" ry="10" fill="${O}"/>
    <circle cx="27" cy="26" r="3" fill="#fff" opacity=".85"/>
    <path d="M10 24 L5 18 M22 15 L19 8 M42 15 L45 8 M54 24 L59 18" stroke="#a78bfa" stroke-width="2.4" stroke-linecap="round"/>`),
};

// ───────────────────────── ВРАГИ ─────────────────────────
export const ENEMY_ART = {
  grunt: wrap(L('sk', '#bbf7a0', '#3f9b3f') + L('ear', '#86d96b', '#2f7d32'), `
    <path d="M16 32 L1 20 L12 46Z" fill="url(#ear)" ${ST}/><path d="M48 32 L63 20 L52 46Z" fill="url(#ear)" ${ST}/>
    <ellipse cx="32" cy="36" rx="19" ry="19" fill="url(#sk)" ${ST}/>
    <ellipse cx="23" cy="32" rx="5.6" ry="4.6" fill="#fef08a" ${ST}/><ellipse cx="41" cy="32" rx="5.6" ry="4.6" fill="#fef08a" ${ST}/>
    <rect x="22.2" y="29.4" width="2" height="5.4" rx="1" fill="${O}"/><rect x="40" y="29.4" width="2" height="5.4" rx="1" fill="${O}"/>
    <path d="M15 26 L28 30 M49 26 L36 30" stroke="${O}" stroke-width="3" stroke-linecap="round"/>
    <path d="M30 37 L32 42 L34 37" fill="none" stroke="#2f7d32" stroke-width="2" stroke-linecap="round"/>
    <path d="M20 46 Q32 54 44 46 Q32 49 20 46Z" fill="#3b0d0d" ${ST}/>
    <path d="M24 47 L26 52 L28 48 M40 47 L38 52 L36 48" fill="#fff" ${S(1.4)}/>`),

  runner: wrap(L('fur', '#cbd5e1', '#64748b') + L('mz', '#fff7ed', '#fdba74'), `
    <path d="M10 22 L18 4 L28 18Z" fill="url(#fur)" ${ST}/><path d="M54 22 L46 4 L36 18Z" fill="url(#fur)" ${ST}/>
    <path d="M14 24 L18 11 L24 20Z" fill="#fda4af" opacity=".8"/><path d="M50 24 L46 11 L40 20Z" fill="#fda4af" opacity=".8"/>
    <path d="M9 26 C9 18 16 15 22 17 L32 20 L42 17 C48 15 55 18 55 26 C55 38 48 48 38 55 L32 59 L26 55 C16 48 9 38 9 26Z" fill="url(#fur)" ${ST}/>
    <path d="M32 32 C40 32 46 38 42 47 C40 54 36 57 32 57 C28 57 24 54 22 47 C18 38 24 32 32 32Z" fill="url(#mz)" ${ST}/>
    <path d="M27 38 L32 43 L37 38 Q32 35 27 38Z" fill="${O}"/>
    <path d="M17 28 L27 31 L25 35 L16 33Z M47 28 L37 31 L39 35 L48 33Z" fill="#fde047" ${S(1.6)}/>
    <circle cx="22" cy="32.4" r="1.4" fill="${O}"/><circle cx="42" cy="32.4" r="1.4" fill="${O}"/>
    <path d="M26 50 L28 55 L30 50 M34 50 L36 55 L38 50" fill="#fff" ${S(1.2)}/>`),

  swarm: wrap(L('rf', '#d6d3d1', '#78716c'), `
    <circle cx="13" cy="21" r="11" fill="url(#rf)" ${ST}/><circle cx="51" cy="21" r="11" fill="url(#rf)" ${ST}/>
    <circle cx="13" cy="21" r="6.4" fill="#fda4af"/><circle cx="51" cy="21" r="6.4" fill="#fda4af"/>
    <ellipse cx="32" cy="36" rx="18" ry="17" fill="url(#rf)" ${ST}/>
    <path d="M24 42 C24 36 40 36 40 42 C40 50 36 56 32 56 C28 56 24 50 24 42Z" fill="#e7e5e4" ${ST}/>
    <circle cx="32" cy="52" r="3.4" fill="#f472b6" ${ST}/>
    <circle cx="23" cy="32" r="3.4" fill="${O}"/><circle cx="41" cy="32" r="3.4" fill="${O}"/><circle cx="22" cy="30.8" r="1.1" fill="#fff"/><circle cx="40" cy="30.8" r="1.1" fill="#fff"/>
    <path d="M24 46 L8 42 M24 48 L9 51 M40 46 L56 42 M40 48 L55 51" stroke="#fafaf9" stroke-width="1.2" stroke-linecap="round"/>
    <rect x="29" y="55" width="3" height="5" rx="1" fill="#fff" ${S(1.2)}/><rect x="32.4" y="55" width="3" height="5" rx="1" fill="#fff" ${S(1.2)}/>`),

  brute: wrap(L('bk', '#f0a98f', '#a8523a') + L('sn', '#fecdd3', '#f472b6'), `
    <path d="M12 22 L4 10 L22 16Z" fill="url(#bk)" ${ST}/><path d="M52 22 L60 10 L42 16Z" fill="url(#bk)" ${ST}/>
    <ellipse cx="32" cy="34" rx="25" ry="21" fill="url(#bk)" ${ST}/>
    <ellipse cx="32" cy="44" rx="14" ry="10.5" fill="url(#sn)" ${ST}/>
    <ellipse cx="27" cy="44" rx="2.6" ry="3.6" fill="#9d174d"/><ellipse cx="37" cy="44" rx="2.6" ry="3.6" fill="#9d174d"/>
    <path d="M17 46 C10 44 8 34 12 26 C15 34 19 38 22 42Z" fill="#fffbeb" ${ST}/><path d="M47 46 C54 44 56 34 52 26 C49 34 45 38 42 42Z" fill="#fffbeb" ${ST}/>
    <circle cx="22" cy="29" r="3.4" fill="#fde047" ${ST}/><circle cx="42" cy="29" r="3.4" fill="#fde047" ${ST}/>
    <circle cx="22" cy="29.4" r="1.3" fill="${O}"/><circle cx="42" cy="29.4" r="1.3" fill="${O}"/>
    <path d="M14 22 L27 27 M50 22 L37 27" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`),

  knight: wrap(L('st', '#e2e8f0', '#64748b', 0, 0, 1, 0) + L('pl', '#fb7185', '#be123c')+ L('dk', '#475569', '#1e293b'), `
    <path d="M32 18 C20 6 26 -1 38 1 C46 3 44 12 36 17Z" fill="url(#pl)" ${ST}/>
    <path d="M13 34 C13 22 21 15 32 15 C43 15 51 22 51 34 L51 54 L40 58 L32 56 L24 58 L13 54Z" fill="url(#st)" ${ST}/>
    <path d="M32 15 V56" stroke="#f8fafc" stroke-width="3" opacity=".55"/><path d="M32 15 V56" stroke="${O}" stroke-width="1" opacity=".5"/>
    <path d="M16 30 H48 V39 H16Z" fill="url(#dk)" ${ST}/>
    <circle cx="23" cy="34.5" r="2.4" fill="#67e8f9"/><circle cx="41" cy="34.5" r="2.4" fill="#67e8f9"/>
    <circle cx="18" cy="48" r="1.8" fill="#cbd5e1" ${S(1)}/><circle cx="46" cy="48" r="1.8" fill="#cbd5e1" ${S(1)}/>
    <path d="M22 46 H28 M36 46 H42 M24 51 H29 M35 51 H40" stroke="${O}" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>`),

  wraith: wrap(L('gh', '#faf5ff', '#8b5cf6') + Rg('ey', '#ffffff', '#22d3ee', .5, .5, .5), `
    <path d="M10 56 L10 28 C10 12 20 4 32 4 C44 4 54 12 54 28 L54 56 L46 49 L39 58 L32 49 L25 58 L18 49Z" fill="url(#gh)" opacity=".94" ${ST}/>
    <ellipse cx="23" cy="28" rx="6.5" ry="8" fill="#1e1b4b"/><ellipse cx="41" cy="28" rx="6.5" ry="8" fill="#1e1b4b"/>
    <ellipse cx="23" cy="29" rx="2.6" ry="3.6" fill="url(#ey)"/><ellipse cx="41" cy="29" rx="2.6" ry="3.6" fill="url(#ey)"/>
    <ellipse cx="32" cy="42" rx="4.6" ry="6" fill="#1e1b4b"/>
    <path d="M16 16 C18 12 22 10 26 10" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>`),

  shaman: wrap(L('hd', '#4ade80', '#14532d') + Rg('or', '#dcfce7', '#16a34a', .4, .35, .75) + L('wd', '#d9985a', '#6b3d18'), `
    <path d="M57 62 V16" stroke="${O}" stroke-width="6" stroke-linecap="round"/><path d="M57 62 V16" stroke="url(#wd)" stroke-width="3" stroke-linecap="round"/>
    <circle cx="57" cy="12" r="6" fill="url(#or)" ${ST}/>
    <path d="M6 60 C6 32 12 8 30 8 C46 8 52 32 52 60Z" fill="url(#hd)" ${ST}/>
    <path d="M16 58 C16 40 20 22 30 22 C40 22 44 40 44 58Z" fill="#0b1b10" ${ST}/>
    <ellipse cx="24.5" cy="38" rx="3.4" ry="2.6" fill="#bef264"/><ellipse cx="36.5" cy="38" rx="3.4" ry="2.6" fill="#bef264"/>
    <ellipse cx="24.5" cy="38" rx="1" ry="2.2" fill="${O}"/><ellipse cx="36.5" cy="38" rx="1" ry="2.2" fill="${O}"/>
    <path d="M24 49 Q30.5 54 37 49" fill="none" stroke="#bef264" stroke-width="2" stroke-linecap="round"/>
    <path d="M12 20 C16 12 22 9 28 9" fill="none" stroke="#bbf7d0" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>
    <path d="M24 56 L22 62 M30 57 V63 M36 56 L38 62" stroke="#e7e5e4" stroke-width="2" stroke-linecap="round"/>`),

  colossus: wrap(L('rd', '#fda4af', '#9f1239') + L('hn', '#fef3c7', '#b45309') + Rg('ey', '#fffbeb', '#f97316', .5, .5, .5), `
    <path d="M14 24 C2 22 0 10 6 2 C8 10 14 12 22 14Z" fill="url(#hn)" ${ST}/><path d="M50 24 C62 22 64 10 58 2 C56 10 50 12 42 14Z" fill="url(#hn)" ${ST}/>
    <path d="M7 34 C7 18 17 10 32 10 C47 10 57 18 57 34 C57 48 49 58 32 58 C15 58 7 48 7 34Z" fill="url(#rd)" ${ST}/>
    <path d="M10 30 L28 34 L26 40 L12 37Z M54 30 L36 34 L38 40 L52 37Z" fill="${O}"/>
    <ellipse cx="21" cy="36.5" rx="3.6" ry="2.6" fill="url(#ey)"/><ellipse cx="43" cy="36.5" rx="3.6" ry="2.6" fill="url(#ey)"/>
    <path d="M32 40 L29 47 H35Z" fill="#7f1d1d" opacity=".8"/>
    <path d="M16 50 Q32 62 48 50 L46 54 Q32 60 18 54Z" fill="#3b0d0d" ${S(1.6)}/>
    <path d="M20 52 L22 44 L26 52 M38 52 L42 44 L44 52" fill="#fffbeb" ${S(1.6)}/>
    <path d="M24 16 L22 24 L26 22 M42 18 L44 26" fill="none" stroke="#7f1d1d" stroke-width="1.4" opacity=".7"/>`),

  lich: wrap(L('sk', '#fafaf9', '#a8a29e') + L('cr', '#fef08a', '#d97706') + Rg('eg', '#f5d0fe', '#a855f7', .5, .5, .5), `
    <path d="M17 18 L19 3 L26 12 L32 1 L38 12 L45 3 L47 18Z" fill="url(#cr)" ${ST}/>
    <circle cx="32" cy="8" r="2.2" fill="#a855f7" stroke="${O}" stroke-width="1"/>
    <path d="M12 32 C12 18 21 14 32 14 C43 14 52 18 52 32 C52 38 49 41 46 43 L46 52 L18 52 L18 43 C15 41 12 38 12 32Z" fill="url(#sk)" ${ST}/>
    <ellipse cx="23" cy="32" rx="6.4" ry="7" fill="#1c1033"/><ellipse cx="41" cy="32" rx="6.4" ry="7" fill="#1c1033"/>
    <circle cx="23" cy="32.6" r="2.6" fill="url(#eg)"/><circle cx="41" cy="32.6" r="2.6" fill="url(#eg)"/>
    <path d="M32 38 L28.6 45 H35.4Z" fill="#1c1033"/>
    <path d="M23 52 V45 M28 52 V47 M32 52 V47 M36 52 V47 M41 52 V45" stroke="${O}" stroke-width="2" stroke-linecap="round"/>
    <path d="M16 24 C17 20 20 18 24 17" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>`),

  dragon: wrap(L('dg', '#fde68a', '#d97706') + L('sn', '#fef3c7', '#f59e0b') + L('hn', '#fecaca', '#9f1239') + Rg('ey', '#fff', '#ef4444', .5, .5, .5), `
    <path d="M16 22 C6 18 2 8 6 1 C12 6 18 8 24 12Z" fill="url(#hn)" ${ST}/><path d="M48 22 C58 18 62 8 58 1 C52 6 46 8 40 12Z" fill="url(#hn)" ${ST}/>
    <path d="M26 12 L32 1 L38 12Z" fill="url(#hn)" ${ST}/>
    <path d="M8 34 C8 20 18 12 32 12 C46 12 56 20 56 34 C56 44 50 52 44 54 L20 54 C14 52 8 44 8 34Z" fill="url(#dg)" ${ST}/>
    <path d="M18 40 C18 34 24 32 32 32 C40 32 46 34 46 40 L46 52 C46 57 40 60 32 60 C24 60 18 57 18 52Z" fill="url(#sn)" ${ST}/>
    <ellipse cx="26.5" cy="44" rx="2.4" ry="3.2" fill="#9a3412"/><ellipse cx="37.5" cy="44" rx="2.4" ry="3.2" fill="#9a3412"/>
    <path d="M12 28 L26 33 L25 37 L13 34Z M52 28 L38 33 L39 37 L51 34Z" fill="url(#ey)" ${S(1.8)}/>
    <rect x="17.6" y="29.6" width="1.8" height="3.6" rx=".8" transform="rotate(20 18.5 31)" fill="${O}"/><rect x="44.6" y="29.6" width="1.8" height="3.6" rx=".8" transform="rotate(-20 45.5 31)" fill="${O}"/>
    <path d="M22 54 L24 59 L26 55 M38 55 L40 59 L42 54" fill="#fff" ${S(1.4)}/>
    <path d="M14 38 l2 0 M12 43 l2 0 M50 38 l2 0 M50 43 l2 0" stroke="#b45309" stroke-width="2" stroke-linecap="round"/>`),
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

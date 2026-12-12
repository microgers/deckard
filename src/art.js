/**
 * Deckard's illustration set: small isometric scenes drawn in code.
 *
 * Every shape is an extruded block, a coin or a faceted gem, each with a light
 * top, a mid left face and a dark right face, so the whole set reads as one
 * family of chunky 3D objects. Colours are fixed (not theme variables) because
 * the three tones of each colour are what make a block look solid.
 */
export const PALETTE = {
  green:  ['#4BEA98', '#19BE6B', '#0E8E4F'],
  yellow: ['#FFE066', '#F5B81F', '#C88A07'],
  purple: ['#B49BFF', '#7C5CF2', '#5536C6'],
  orange: ['#FFA873', '#F4702F', '#C24A14'],
  blue:   ['#7CCBFF', '#2F9BF0', '#1B6DBE'],
  pink:   ['#FF9BC8', '#F0569A', '#BD2D70'],
  white:  ['#FFFFFF', '#DCE2EA', '#B4BDCA'],
  slate:  ['#566074', '#3A4252', '#272D39']
};
const C = PALETTE;

/** An isometric drawing surface: origin (ox, oy) on screen, `s` pixels per unit. */
function iso(ox, oy, s) {
  const P = (x, y, z) => [+(ox + (x - y) * 0.866 * s).toFixed(1), +(oy + (x + y) * 0.5 * s - z * s).toFixed(1)];
  const poly = (pts, fill, extra) => '<polygon points="' + pts.map((p) => p.join(',')).join(' ') + '" fill="' + fill + '"' + (extra || '') + '/>';
  /** A box at (x,y,z) measuring w × d × h. Draw far boxes first. */
  const box = (x, y, z, w, d, h, c) => {
    const k = C[c];
    return poly([P(x, y + d, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x, y + d, z)], k[1]) +
      poly([P(x + w, y, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x + w, y, z)], k[2]) +
      poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], k[0]);
  };
  /** A coin or cylinder centred on (x,y), base at z, radius r, height h. */
  const coin = (x, y, z, r, h, c, mark) => {
    const k = C[c], t = P(x, y, z + h), b = P(x, y, z), rx = +(r * s * 1.2247).toFixed(1), ry = +(r * s * 0.7071).toFixed(1);
    return '<ellipse cx="' + b[0] + '" cy="' + b[1] + '" rx="' + rx + '" ry="' + ry + '" fill="' + k[2] + '"/>' +
      '<rect x="' + (b[0] - rx) + '" y="' + t[1] + '" width="' + rx + '" height="' + (b[1] - t[1]).toFixed(1) + '" fill="' + k[1] + '"/>' +
      '<rect x="' + b[0] + '" y="' + t[1] + '" width="' + rx + '" height="' + (b[1] - t[1]).toFixed(1) + '" fill="' + k[2] + '"/>' +
      '<ellipse cx="' + t[0] + '" cy="' + t[1] + '" rx="' + rx + '" ry="' + ry + '" fill="' + k[0] + '"/>' +
      (mark ? '<ellipse cx="' + t[0] + '" cy="' + t[1] + '" rx="' + (rx * 0.62).toFixed(1) + '" ry="' + (ry * 0.62).toFixed(1) + '" fill="none" stroke="' + k[1] + '" stroke-width="2.5"/>' : '');
  };
  /** A stroke drawn through projected points (for ticks, arrows, ropes). */
  const line = (pts, color, w) => '<polyline points="' + pts.map((p) => P(p[0], p[1], p[2]).join(',')).join(' ') +
    '" fill="none" stroke="' + color + '" stroke-width="' + (w || 4) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const face = (pts, fill) => poly(pts.map((p) => P(p[0], p[1], p[2])), fill);
  return { P, box, coin, line, face };
}

/** A cut gem, drawn flat-on with six shaded facets. */
function gem(cx, cy, w, c) {
  const k = C[c];
  const A = [cx - w, cy - w * 0.2], B = [cx + w, cy - w * 0.2], T1 = [cx - w * 0.55, cy - w * 0.78], T2 = [cx + w * 0.55, cy - w * 0.78];
  const M1 = [cx - w * 0.36, cy - w * 0.2], M2 = [cx + w * 0.36, cy - w * 0.2], Bt = [cx, cy + w * 1.05];
  const f = (pts, fill) => '<polygon points="' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" fill="' + fill + '"/>';
  return f([A, T1, M1], k[1]) + f([T1, T2, M2, M1], k[0]) + f([T2, B, M2], k[2]) +
    f([A, M1, Bt], k[1]) + f([M1, M2, Bt], k[0]) + f([M2, B, Bt], k[2]) +
    '<polygon points="' + [T1, T2, M2, M1].map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" fill="#fff" opacity=".28"/>';
}
const shadow = (cx, cy, rx) => '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + (rx * 0.22).toFixed(1) + '" fill="#000" opacity=".22"/>';
const spark = (x, y, r, c) => '<path d="M' + x + ' ' + (y - r) + 'L' + (x + r * 0.28) + ' ' + (y - r * 0.28) + 'L' + (x + r) + ' ' + y + 'L' + (x + r * 0.28) + ' ' + (y + r * 0.28) +
  'L' + x + ' ' + (y + r) + 'L' + (x - r * 0.28) + ' ' + (y + r * 0.28) + 'L' + (x - r) + ' ' + y + 'L' + (x - r * 0.28) + ' ' + (y - r * 0.28) + 'Z" fill="' + c + '"/>';

/** A blocky little person standing at (x,y,z). */
function person(g, x, y, z, shirt) {
  return g.box(x, y, z, 0.42, 0.5, 0.75, 'slate') + g.box(x + 0.58, y, z, 0.42, 0.5, 0.75, 'slate') +
    g.box(x - 0.05, y - 0.05, z + 0.75, 1.1, 0.6, 1.0, shirt) + g.box(x + 0.15, y, z + 1.85, 0.7, 0.55, 0.65, 'yellow');
}

/* ── scenes ───────────────────────────────────────────────────────────────── */
const SCENES = {
  /** A stepping-stone path that climbs to a flag. */
  flow() {
    const g = iso(92, 92, 17);
    let h = shadow(170, 166, 124);
    const steps = [[0, 4, 'blue'], [2, 3, 'purple'], [4, 2, 'pink'], [6, 1, 'orange'], [8, 0, 'yellow']];
    steps.forEach((t, i) => { h += g.box(t[0], t[1], 0, 1.7, 1.7, 0.5 + i * 0.55, t[2]); });
    h += g.box(10, -1, 0, 2, 2, 3.4, 'green');
    h += g.line([[11, 0, 3.4], [11, 0, 6.2]], '#fff', 4) + g.face([[11, 0, 6.2], [12.6, 0, 5.7], [11, 0, 5.1]], C.pink[1]);
    return h + spark(60, 44, 9, C.yellow[0]) + spark(286, 96, 7, C.blue[0]);
  },
  /** Three kinds of building under a magnifying glass. */
  industries() {
    const g = iso(86, 150, 16);
    let h = shadow(150, 170, 118);
    h += g.box(0, 2.4, 0, 2.2, 2, 2.2, 'blue') + g.box(-0.2, 2.2, 2.2, 2.6, 2.4, 0.35, 'white');
    h += g.box(3, 1.4, 0, 1.8, 1.8, 4.2, 'purple') + g.box(5.6, 0, 0, 2.6, 2.2, 1.6, 'orange') + g.box(6.3, 0.5, 1.6, 0.6, 0.6, 1.6, 'slate');
    h += '<circle cx="196" cy="74" r="40" fill="#7CCBFF" fill-opacity=".18" stroke="' + C.green[1] + '" stroke-width="10"/>' +
      '<path d="M225 104l40 40" stroke="' + C.green[2] + '" stroke-width="16" stroke-linecap="round"/>' +
      '<path d="M180 56a26 26 0 0 1 22-10" stroke="#fff" stroke-opacity=".7" stroke-width="5" fill="none" stroke-linecap="round"/>';
    return h + spark(56, 40, 8, C.yellow[0]) + spark(282, 46, 7, C.pink[0]);
  },
  /** A stack of coins beside three bars. */
  core() {
    const g = iso(150, 112, 17);
    let h = shadow(160, 168, 118);
    h += g.box(0.6, 1.0, 0, 1.7, 1.7, 2.2, 'purple') + g.box(2.5, -0.9, 0, 1.7, 1.7, 3.6, 'pink') + g.box(4.4, -2.8, 0, 1.7, 1.7, 5.0, 'green');
    for (let i = 0; i < 5; i++) h += g.coin(-3.2, 3.0, i * 0.62, 1.5, 0.5, 'yellow', i === 4);
    for (let i = 0; i < 2; i++) h += g.coin(-0.4, 4.6, i * 0.62, 1.2, 0.5, 'orange', i === 1);
    return h + spark(58, 52, 9, C.yellow[0]) + spark(268, 34, 7, C.green[0]);
  },
  /** A checklist board with ticks and a pencil-like bar. */
  scorecard() {
    const g = iso(160, 74, 17);
    let h = shadow(160, 172, 112);
    h += g.box(-3.4, -3.4, 0, 6.8, 8.4, 0.55, 'white') + g.box(-1.4, -3.9, 0.55, 2.8, 1.0, 0.5, 'purple');
    [[-1.5, 'green'], [0.7, 'green'], [2.9, 'yellow']].forEach((r) => {
      h += g.box(-2.6, r[0], 0.55, 1.3, 1.3, 0.35, r[1]) + g.line([[-0.6, r[0] + 0.65, 0.6], [2.6, r[0] + 0.65, 0.6]], C.white[2], 5);
    });
    h += g.line([[-2.35, -0.85, 0.95], [-2.05, -0.5, 0.95], [-1.55, -1.25, 0.95]], '#fff', 3) + g.line([[-2.35, 1.35, 0.95], [-2.05, 1.7, 0.95], [-1.55, 0.95, 0.95]], '#fff', 3);
    h += g.box(4.4, 1.6, 0, 0.7, 4.6, 0.7, 'orange') + g.box(4.4, 0.9, 0, 0.7, 0.7, 0.7, 'pink');
    return h + spark(52, 60, 8, C.pink[0]) + spark(270, 46, 9, C.yellow[0]);
  },
  /** Two cut gems on plinths: the double diamond. */
  diamond() {
    const g = iso(160, 128, 17);
    let h = shadow(160, 172, 120);
    h += g.box(-0.1, -3.1, 0, 3.2, 3.2, 0.8, 'slate') + g.box(-3.3, 0.1, 0, 3.2, 3.2, 0.8, 'slate');
    h += gem(109, 76, 38, 'green') + gem(205, 76, 38, 'purple');
    return h + spark(157, 34, 10, '#fff') + spark(50, 58, 7, C.yellow[0]) + spark(274, 112, 7, C.pink[0]);
  },
  /** Rising blocks with a coin on top and an arrow. */
  model() {
    const g = iso(134, 124, 17);
    let h = shadow(164, 172, 120);
    h += g.box(-2.6, 2.2, 0, 1.8, 1.8, 1.2, 'blue') + g.box(-0.4, 1.1, 0, 1.8, 1.8, 2.4, 'purple') + g.box(1.8, 0, 0, 1.8, 1.8, 3.6, 'pink') + g.box(4, -1.1, 0, 1.8, 1.8, 4.9, 'green');
    h += g.coin(4.9, -0.2, 4.9, 0.8, 0.4, 'yellow', true);
    h += g.line([[-2.4, 4.6, 0.4], [0.4, 4.6, 1.6], [2.6, 4.6, 2.0], [6.2, 4.6, 4.4]], C.yellow[0], 5) +
      g.face([[6.9, 4.6, 4.9], [5.6, 4.6, 4.7], [6.4, 4.6, 3.8]], C.yellow[0]);
    return h + spark(60, 40, 8, C.green[0]) + spark(280, 132, 7, C.blue[0]);
  },
  /** A person on the top step of a podium. */
  operator() {
    const g = iso(150, 132, 17);
    let h = shadow(160, 174, 116);
    h += g.box(-3.6, 1.4, 0, 2.4, 2.4, 1.0, 'blue') + g.box(3.4, -2.2, 0, 2.4, 2.4, 1.6, 'purple') + g.box(-0.4, -0.6, 0, 2.6, 2.6, 2.6, 'green');
    h += person(g, 0.35, 0.4, 2.6, 'orange');
    h += g.line([[5.4, -1.2, 1.6], [5.4, -1.2, 4.0]], '#fff', 3.5) + g.face([[5.4, -1.2, 4.0], [6.8, -1.2, 3.55], [5.4, -1.2, 3.1]], C.yellow[1]);
    return h + spark(62, 48, 8, C.yellow[0]) + spark(266, 40, 8, C.pink[0]);
  },
  /** A small shop with an awning: "a business". */
  shop() {
    const g = iso(150, 116, 17);
    let h = shadow(162, 170, 118);
    h += g.box(-3, -2.4, 0, 6, 5, 3.6, 'white') + g.box(-3.3, -2.7, 3.6, 6.6, 5.6, 0.6, 'purple');
    h += g.face([[-2.2, 2.6, 0], [-0.6, 2.6, 0], [-0.6, 2.6, 2.3], [-2.2, 2.6, 2.3]], C.blue[1]) + g.face([[0.4, 2.6, 1.0], [2.4, 2.6, 1.0], [2.4, 2.6, 2.4], [0.4, 2.6, 2.4]], C.yellow[0]);
    h += g.box(-3.2, 2.6, 2.6, 6.4, 1.1, 0.35, 'pink');
    h += g.coin(5.2, 2.6, 0, 0.9, 0.4, 'yellow', true) + g.coin(5.2, 2.6, 0.5, 0.9, 0.4, 'yellow', true);
    return h + spark(58, 46, 8, C.yellow[0]) + spark(270, 52, 8, C.green[0]);
  },
  /** A folder-like stack of cards: saved companies. */
  companies() {
    const g = iso(160, 96, 17);
    let h = shadow(160, 172, 114);
    [['blue', 0], ['purple', 0.75], ['green', 1.5]].forEach((c, i) => { h += g.box(-3.4 + i * 0.5, -2.6 + i * 0.5, c[1], 6.4, 4.6, 0.6, c[0]); });
    h += g.line([[-1.4, -0.4, 2.15], [2.6, -0.4, 2.15]], '#fff', 5) + g.line([[-1.4, 1.2, 2.15], [1.2, 1.2, 2.15]], C.green[2], 5);
    h += g.coin(5.2, 2.8, 0, 1.0, 0.45, 'yellow', true);
    return h + spark(54, 56, 8, C.pink[0]) + spark(272, 44, 9, C.yellow[0]);
  }
};

/** One illustration as an inline SVG string. */
export function art(name) {
  const f = SCENES[name] || SCENES.shop;
  return '<svg viewBox="0 0 320 190" role="img" aria-hidden="true" class="art3d">' + f() + '</svg>';
}

/**
 * The Home animation: a little buyer walks the whole job, left to right, and
 * each stop lights up as they reach it. Find, score, price, buy; then it loops.
 * All motion is CSS (see .jr-* in styles.css) and stops for reduced-motion.
 */
export function journey() {
  const W = 920, stops = [['Find it', 150, 'blue'], ['Score it', 370, 'purple'], ['Price it', 590, 'yellow'], ['Buy it', 810, 'green']];
  let h = '<svg viewBox="0 0 ' + W + ' 250" role="img" aria-label="Find a business, score it, price it, buy it" class="jr">';
  h += '<path d="M40 196H' + (W - 40) + '" stroke="var(--line2)" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 14"/>';
  stops.forEach((st, i) => {
    const x = st[1];
    let b = '';
    if (i === 0) { const g = iso(x - 6, 136, 15); b = shadow(x, 196, 64) + g.box(-2.4, -2, 0, 4.8, 4, 2.9, 'white') + g.box(-2.7, -2.3, 2.9, 5.4, 4.6, 0.5, 'blue') + g.face([[-1.6, 2, 0], [-0.2, 2, 0], [-0.2, 2, 1.9], [-1.6, 2, 1.9]], C.blue[1]) + g.box(-2.6, 2, 2.1, 5.2, 0.9, 0.3, 'pink'); }
    if (i === 1) { b = shadow(x, 196, 62) + gem(x - 30, 142, 32, 'green') + gem(x + 34, 142, 32, 'purple'); }
    if (i === 2) { const g = iso(x - 6, 164, 15); b = shadow(x, 196, 60); for (let k = 0; k < 5; k++) b += g.coin(-1.2, 0.6, k * 0.62, 1.5, 0.5, 'yellow', k === 4); for (let k = 0; k < 3; k++) b += g.coin(2.2, 1.6, k * 0.62, 1.2, 0.5, 'orange', k === 2); }
    if (i === 3) { const g = iso(x - 8, 136, 15); b = shadow(x, 196, 66) + g.box(-2.4, -2, 0, 4.8, 4, 3.3, 'white') + g.box(-2.7, -2.3, 3.3, 5.4, 4.6, 0.5, 'green') + g.face([[-1.6, 2, 0], [-0.2, 2, 0], [-0.2, 2, 1.9], [-1.6, 2, 1.9]], C.green[2]) + g.face([[0.6, 2, 0.9], [1.9, 2, 0.9], [1.9, 2, 2.0], [0.6, 2, 2.0]], C.yellow[0]) +
      '<g class="jr-flag">' + g.line([[2.6, -2, 3.8], [2.6, -2, 7.2]], '#fff', 3) + g.face([[2.6, -2, 7.2], [4.6, -2, 6.6], [2.6, -2, 6.0]], C.pink[1]) + '</g>'; }
    h += '<g class="jr-stop jr-s' + (i + 1) + '">' + b + '</g>' +
      '<text x="' + x + '" y="232" text-anchor="middle" class="jr-label jr-l' + (i + 1) + '">' + st[0] + '</text>';
  });
  // confetti over the last stop
  h += '<g class="jr-pop">' + spark(748, 62, 10, C.yellow[0]) + spark(866, 44, 9, C.pink[0]) + spark(806, 22, 11, C.green[0]) + spark(890, 104, 8, C.blue[0]) + spark(730, 108, 7, C.purple[0]) + '</g>';
  // the walker
  const g = iso(0, 0, 18);
  h += '<g class="jr-walk"><g class="jr-bob" transform="translate(34 182)">' + '<ellipse cx="8" cy="14" rx="24" ry="6" fill="#000" opacity=".25"/>' +
    '<g class="jr-leg1">' + g.box(0, 0, 0, 0.42, 0.5, 0.75, 'slate') + '</g><g class="jr-leg2">' + g.box(0.58, 0, 0, 0.42, 0.5, 0.75, 'slate') + '</g>' +
    g.box(-0.05, -0.05, 0.75, 1.1, 0.6, 1.0, 'orange') + g.box(0.15, 0, 1.85, 0.7, 0.55, 0.65, 'yellow') +
    '</g></g>';
  return h + '</svg>';
}

/** A blocky worker in a hard hat, standing at the origin of `g`. `arm` adds a raised arm group class. */
function worker(g, vest, armCls) {
  return '<g class="uc-leg1">' + g.box(0, 0, 0, 0.42, 0.5, 0.75, 'slate') + '</g><g class="uc-leg2">' + g.box(0.58, 0, 0, 0.42, 0.5, 0.75, 'slate') + '</g>' +
    g.box(-0.05, -0.05, 0.75, 1.1, 0.6, 1.0, vest) + g.face([[-0.05, 0.55, 1.15], [1.05, 0.55, 1.15], [1.05, 0.55, 1.32], [-0.05, 0.55, 1.32]], C.yellow[0]) +
    g.box(0.15, 0, 1.85, 0.7, 0.55, 0.6, 'white') +
    g.box(0.02, -0.1, 2.42, 0.96, 0.75, 0.16, 'yellow') + g.box(0.18, 0.02, 2.56, 0.64, 0.5, 0.26, 'yellow') +
    (armCls ? '<g class="' + armCls + '">' + g.box(1.05, 0.05, 1.45, 0.3, 0.4, 0.95, vest) + g.box(1.0, 0.0, 2.35, 0.5, 0.5, 0.22, 'slate') + '</g>' : '');
}

/** The "still under construction" banner art: a crane, a rising building and a small crew at work. */
export function construction() {
  let h = '<svg viewBox="0 0 580 220" role="img" aria-label="A small crew building Deckard" class="uc-svg">';
  h += '<defs><pattern id="ucstripe" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="16" fill="#F5B81F"/><rect x="8" width="8" height="16" fill="#1A1D24"/></pattern></defs>';
  h += '<path d="M10 206H570" stroke="var(--line2)" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 13"/>';
  // crane: a striped mast, a long jib and a hoist that lowers a block onto the building
  const cr = iso(48, 206, 12);
  h += shadow(58, 207, 30);
  for (let k = 0; k < 13; k++) h += cr.box(0, 0, k, 1, 1, 1, k % 2 ? 'yellow' : 'orange');
  h += cr.box(-2.4, 0, 12.4, 1.5, 1, 0.7, 'slate') + cr.box(-2.2, 0.15, 13, 11.6, 0.7, 0.6, 'yellow') + cr.box(0.1, 0.1, 13.6, 0.8, 0.8, 0.9, 'blue');
  const tip = cr.P(8.6, 0.5, 13);
  h += '<g class="uc-hoist"><rect class="uc-cable" x="' + (tip[0] - 1) + '" y="' + tip[1] + '" width="2" height="16" fill="#B4BDCA"/>' +
    '<g class="uc-load"><path d="M' + (tip[0] - 7) + ' ' + (tip[1] + 22) + 'L' + tip[0] + ' ' + (tip[1] + 16) + 'L' + (tip[0] + 7) + ' ' + (tip[1] + 22) + '" stroke="#B4BDCA" stroke-width="2" fill="none"/>' +
    iso(tip[0] - 9, tip[1] + 36, 12).box(0, 0, 0, 1.5, 1.2, 1.1, 'yellow') + '</g></g>';
  // the building rises one floor at a time
  const b = iso(tip[0] - 16, 206, 15);
  h += shadow(tip[0] + 2, 208, 58) + b.box(-0.5, -0.5, 0, 4.4, 3.2, 0.3, 'slate');
  ['green', 'purple', 'pink', 'blue'].forEach((c, k) => {
    const z = 0.3 + k * 1.1;
    h += '<g class="uc-fl uc-f' + (k + 1) + '">' + b.box(0, 0, z, 3.4, 2.2, 1.1, c) +
      b.face([[0.6, 2.2, z + 0.3], [1.4, 2.2, z + 0.3], [1.4, 2.2, z + 0.85], [0.6, 2.2, z + 0.85]], C[c][2]) +
      b.face([[2.0, 2.2, z + 0.3], [2.8, 2.2, z + 0.3], [2.8, 2.2, z + 0.85], [2.0, 2.2, z + 0.85]], C[c][2]) + '</g>';
  });
  // a worker hammering at the base of the building, with sparks on each hit
  h += '<g transform="translate(262 178)"><g class="uc-ham">' + worker(iso(0, 0, 21), 'orange', 'uc-arm') + '</g></g>' +
    '<g class="uc-hit">' + spark(250, 150, 9, C.yellow[0]) + spark(238, 138, 6, C.orange[0]) + '</g>';
  // a worker carrying a block back and forth
  h += '<g transform="translate(330 182)"><g class="uc-carry"><g class="uc-bob"><ellipse cx="12" cy="20" rx="24" ry="6" fill="#000" opacity=".22"/>' +
    worker(iso(0, 0, 21), 'green') + iso(-2, -58, 15).box(0, 0, 0, 1.6, 1.2, 0.9, 'blue') + '</g></g></g>';
  // a striped barrier and two cones
  const cone = (x) => '<polygon points="' + x + ',168 ' + (x - 15) + ',204 ' + (x + 15) + ',204" fill="' + C.orange[1] + '"/>' +
    '<polygon points="' + (x - 7) + ',186 ' + (x + 7) + ',186 ' + (x + 9.5) + ',193 ' + (x - 9.5) + ',193" fill="#fff"/>' +
    '<rect x="' + (x - 19) + '" y="202" width="38" height="6" rx="2" fill="' + C.orange[2] + '"/>';
  h += '<rect x="476" y="152" width="5" height="54" fill="#8A94A8"/><rect x="556" y="152" width="5" height="54" fill="#8A94A8"/>' +
    '<rect x="468" y="144" width="100" height="18" rx="3" fill="url(#ucstripe)"/>' + cone(500) + cone(540);
  h += '<g class="uc-pop">' + spark(196, 40, 7, C.pink[0]) + spark(420, 64, 6, C.blue[0]) + spark(310, 30, 5, C.green[0]) + '</g>';
  return h + '</svg>';
}

/** The banner shown at the top of the main pages. */
export function constructionBanner() {
  return '<div class="uc"><div class="uc-txt"><span class="uc-tag">Under construction</span>' +
    '<b>Deckard is still being built.</b>' +
    '<p>Our crew is adding to it every day, so some pages may change or look unfinished.</p></div>' +
    '<div class="uc-art">' + construction() + '</div></div>';
}

/* Drawing helpers, shared with the animated logo scenes in logomark.js. */
export { iso, gem, spark, shadow, person };

/**
 * The Deckard mark in the header comes alive on hover.
 *
 * At rest it is the two-diamond mark. On hover (or keyboard focus) it morphs into
 * one of five tiny moving scenes about buying a small business, taking the next
 * one in turn so every hover shows something new. Each scene moves for about ten
 * seconds and then settles on a still final frame; leaving morphs back to the mark.
 * Scenes are inline SVG animated with CSS (see "Logo hover scenes" in styles.css).
 * Only devices that can hover get this; phones keep the plain mark.
 */
import { PALETTE as C, iso, gem, spark, shadow, person } from './art.js';

const svg = (body) => '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + body + '</svg>';
const g_ = (cls, body, style) => '<g class="' + cls + '"' + (style ? ' style="' + style + '"' : '') + '>' + body + '</g>';
const check = (cx, cy, r) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + C.green[1] + '"/>' +
  '<path d="M' + (cx - r * 0.45) + ' ' + cy + 'l' + (r * 0.32) + ' ' + (r * 0.34) + 'l' + (r * 0.6) + ' -' + (r * 0.7) + '" fill="none" stroke="#fff" stroke-width="' + (r * 0.32).toFixed(2) + '" stroke-linecap="round" stroke-linejoin="round"/>';
/** A little shop: walls, a roof slab, a door and a window on the front face. */
function shop(g, x, y, w, d, h, wall, roof) {
  return g.box(x, y, 0, w, d, h, wall) + g.box(x - 0.3, y - 0.3, h, w + 0.6, d + 0.6, 0.8, roof) +
    g.face([[x + w * 0.22, y + d, 0], [x + w * 0.46, y + d, 0], [x + w * 0.46, y + d, h * 0.62], [x + w * 0.22, y + d, h * 0.62]], C.slate[2]) +
    g.face([[x + w * 0.6, y + d, h * 0.32], [x + w * 0.84, y + d, h * 0.32], [x + w * 0.84, y + d, h * 0.66], [x + w * 0.6, y + d, h * 0.66]], C.blue[0]);
}

const SCENES = [
  /** 1 · A buyer walks up to a little shop, and it is sold. */
  () => {
    const g = iso(20, 31, 3.1);
    const buyer = person(iso(22, 39, 4), 0, 0, 0, 'green');   // a touch larger than the shop's scale, so he reads
    return svg(shadow(24, 37, 16) + shop(g, 0, -4, 6, 5, 4.6, 'blue', 'orange') +
      g_('lm-walk', g_('lm-bob', buyer)) +
      g_('lm-pop', check(37, 9, 5.2)) +
      g_('lm-tw', spark(30, 4, 2.2, C.yellow[0]), 'animation-delay:1.5s') +
      g_('lm-tw', spark(44, 15, 1.8, C.pink[0]), 'animation-delay:1.8s'));
  },
  /** 2 · Coins rain into three bars that keep climbing. */
  () => {
    const g = iso(18, 34, 3.2);
    const bar = (x, y, h, c, delay) => g_('lm-grow', g.box(x, y, 0, 2, 2, h, c), 'animation-delay:' + delay + 's');
    // Each coin rides down with its bar's top as the bar grows, so it always lands on it.
    const ride = (h) => (0.8 * (h + 2) * 3.2).toFixed(1) + 'px';
    const coin = (x, y, h, delay) => g_('lm-ride', g_('lm-drop', g.coin(x + 1, y + 1, h + 0.1, 0.8, 0.35, 'yellow', true), 'animation-delay:' + (delay * 1.3) + 's'),
      '--ride:' + ride(h) + ';animation-delay:' + delay + 's');
    return svg(shadow(24, 40, 17) +
      bar(0, 2, 3.5, 'purple', 0) + bar(2.6, -0.6, 5.5, 'pink', 0.3) + bar(5.2, -3.2, 7.5, 'green', 0.6) +
      coin(0, 2, 3.5, 0) + coin(2.6, -0.6, 5.5, 0.3) + coin(5.2, -3.2, 7.5, 0.6) +
      g_('lm-tw', spark(41, 6, 2.2, C.yellow[0]), 'animation-delay:.6s') +
      g_('lm-tw', spark(8, 14, 1.8, C.blue[0]), 'animation-delay:1.1s'));
  },
  /** 3 · A magnifying glass scans a row of shops, then picks one. */
  () => {
    const g = iso(10, 27, 2.6);
    const shops = shop(g, 8.2, -5.4, 2.8, 2.6, 2.6, 'orange', 'white') + shop(g, 4.2, -1.4, 2.8, 2.6, 3.4, 'purple', 'yellow') +
      shop(g, 0.2, 2.6, 2.8, 2.6, 2.4, 'blue', 'pink');
    const glass = '<circle cx="0" cy="0" r="6.4" fill="#7CCBFF" fill-opacity=".22" stroke="' + C.green[1] + '" stroke-width="2.4"/>' +
      '<path d="M4.6 4.6l5 5" stroke="' + C.green[2] + '" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M-3.6-1.6a4 4 0 0 1 2.6-2.4" stroke="#fff" stroke-opacity=".75" stroke-width="1.3" fill="none" stroke-linecap="round"/>';
    return svg(shadow(24, 39, 18) + shops +
      g_('lm-scan', g_('lm-hover', '<g transform="translate(23 17)">' + glass + '</g>')) +
      g_('lm-pick', check(34, 8, 4.6)) +
      g_('lm-tw', spark(42, 15, 2, C.yellow[0]), 'animation-delay:2.6s;animation-iteration-count:6') +
      g_('lm-tw', spark(27, 3, 1.7, C.pink[0]), 'animation-delay:3.1s;animation-iteration-count:5'));
  },
  /** 4 · A key turns, the door is yours, and the OPEN sign swings. */
  () => {
    const g = iso(16, 34, 3.3);
    const key = '<circle cx="0" cy="0" r="2.6" fill="none" stroke="' + C.yellow[1] + '" stroke-width="1.8"/>' +
      '<path d="M2.6 0h7.4M8 0v2.4M10 0v1.8" stroke="' + C.yellow[1] + '" stroke-width="1.8" stroke-linecap="round"/>';
    const sign = '<path d="M-5 -6 0 -10 5 -6" fill="none" stroke="#fff" stroke-width=".9" stroke-linejoin="round"/>' +
      '<rect x="-7.5" y="-6" width="15" height="7.5" rx="1.6" fill="' + C.green[1] + '"/>' +
      '<rect x="-7.5" y="-.8" width="15" height="2.3" rx="1" fill="' + C.green[2] + '"/>' +
      '<text x="0" y="-.9" text-anchor="middle" font-size="5" font-weight="800" fill="#fff" font-family="-apple-system,system-ui,sans-serif" letter-spacing=".2">OPEN</text>';
    return svg(shadow(24, 41, 17) + shop(g, 0, -4.4, 7, 5, 5.2, 'pink', 'purple') +
      g_('lm-key', '<g transform="translate(10.5 33.5)">' + key + '</g>') +
      g_('lm-swing', '<g transform="translate(33 16)">' + g_('lm-flip', sign) + '</g>') +
      g_('lm-tw', spark(41, 5, 2, C.yellow[0]), 'animation-delay:1.2s') +
      g_('lm-tw', spark(6, 12, 1.7, C.blue[0]), 'animation-delay:1.6s'));
  },
  /** 5 · The mark's two diamonds become cut gems: Deckard's Double Diamond. */
  () => svg(shadow(24, 41, 15) +
    g_('lm-bob2', g_('lm-spin', gem(14, 21, 8.5, 'blue'))) +
    g_('lm-bob2', g_('lm-spin', gem(34, 21, 8.5, 'green')), 'animation-delay:-.6s') +
    g_('lm-tw', spark(24, 7, 2.4, C.yellow[0]), 'animation-delay:.3s') +
    g_('lm-tw', spark(5, 34, 1.8, C.pink[0]), 'animation-delay:.9s') +
    g_('lm-tw', spark(44, 34, 1.8, C.purple[0]), 'animation-delay:1.4s'))
];

export function initLogoMark() {
  const btn = document.getElementById('homelink');
  const mark = btn && btn.querySelector('svg');
  if (!mark) return;
  const wrap = document.createElement('span');
  wrap.className = 'lm';
  mark.classList.add('lm-mark');
  mark.replaceWith(wrap);
  const scene = document.createElement('span');
  scene.className = 'lm-scene';
  wrap.append(mark, scene);

  const canHover = window.matchMedia('(hover: hover)');
  let next = 0, clearT = 0;
  const show = () => {
    if (!canHover.matches || wrap.classList.contains('on')) return;
    clearTimeout(clearT);
    scene.innerHTML = SCENES[next]();   // a fresh copy restarts every animation from the top
    next = (next + 1) % SCENES.length;
    void scene.offsetWidth;             // let the start state paint so the morph transitions in
    wrap.classList.add('on');
  };
  // Stay open while either the pointer or keyboard focus is still on the logo.
  const hide = (e) => {
    if (!wrap.classList.contains('on')) return;
    if (e.type === 'mouseleave' ? btn.matches(':focus-visible') : btn.matches(':hover')) return;
    wrap.classList.remove('on');
    clearTimeout(clearT);
    clearT = setTimeout(() => { if (!wrap.classList.contains('on')) scene.innerHTML = ''; }, 500);
  };
  btn.addEventListener('mouseenter', show);
  btn.addEventListener('mouseleave', hide);
  btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) show(); });
  btn.addEventListener('blur', hide);
}

/* Exposed for checks in the browser console. */
export const LOGO_SCENE_COUNT = SCENES.length;

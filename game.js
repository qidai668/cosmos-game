/* 宇宙升级 · Cosmic Ascension — single-file canvas engine (no dependencies) */
'use strict';
(() => {
// ============================================================ utils
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
const rgbs = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const QS = new URLSearchParams(location.search);

// ============================================================ noise (tileable value noise)
const PERM = new Uint8Array(512);
(() => { const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; })();
function vnoise(x, y, p) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % p) + p) % p, x1 = (x0 + 1) % p, y0 = ((iy % p) + p) % p, y1 = (y0 + 1) % p;
  const a = PERM[(PERM[x0 & 255] + (y0 & 255))], b = PERM[(PERM[x1 & 255] + (y0 & 255))];
  const c = PERM[(PERM[x0 & 255] + (y1 & 255))], d = PERM[(PERM[x1 & 255] + (y1 & 255))];
  return ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v) / 255;
}
function fbm(x, y, oct, p) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f + i * 7.13, y * f + i * 3.71, p * f); n += a; a *= 0.5; f *= 2; }
  return s / n;
}
function pal3(pal, t) {
  t = clamp(t, 0, 0.9999) * (pal.length - 1);
  const i = Math.floor(t), f = t - i, a = pal[i], b = pal[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
function kelvin(T) {
  const t = T / 100; let r, g, b;
  if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; }
  else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; }
  return [clamp(r, 0, 255) | 0, clamp(g, 0, 255) | 0, clamp(b, 0, 255) | 0];
}

// ============================================================ astrophysics tables
const G = 250;
const STAGES = [
  { name: '星尘团', en: 'DUST CLUMP', m: 0, kind: 'rock', rf: 1.0, fact: '大爆炸约 1 亿年后，第一代恒星死亡抛出的重元素凝结成尘埃。微米级颗粒靠静电力与碰撞粘合，开始了一切行星的起点。' },
  { name: '小行星', en: 'ASTEROID', m: 4, kind: 'rock', rf: 1.0, fact: '直径数百米到数百公里的「星子」。此时自身引力仍很弱，外形不规则，像土豆一样翻滚——如灶神星、司琴星。' },
  { name: '矮行星', en: 'DWARF PLANET', m: 15, kind: 'rock', rf: 1.0, fact: '质量足以让自身引力克服岩石强度，将天体塑造成球形（流体静力平衡），但尚未清空轨道——如谷神星、冥王星。' },
  { name: '岩质行星', en: 'TERRESTRIAL PLANET', m: 50, kind: 'rock', rf: 1.0, fact: '引力已能清除轨道附近的天体。内部开始分层：铁镍下沉成核，硅酸盐上浮成幔与壳——如火星、水星。' },
  { name: '类地行星', en: 'EARTH-LIKE WORLD', m: 150, kind: 'rock', rf: 1.0, fact: '约 1 个地球质量。足够的引力留住大气，液态金属外核产生磁场，抵御恒星风——生命可能在此萌芽。' },
  { name: '超级地球', en: 'SUPER-EARTH', m: 400, kind: 'rock', rf: 1.05, fact: '质量为地球 2–10 倍的岩质行星。太阳系里没有，但在银河系中极为普遍（开普勒望远镜发现了上千颗）。' },
  { name: '冰巨星', en: 'ICE GIANT', m: 1000, kind: 'gas', rf: 1.5, fact: '约 10 倍地球质量时，核心引力开始俘获周围的氢、氦与水、氨、甲烷冰——如海王星、天王星。' },
  { name: '气态巨行星', en: 'GAS GIANT', m: 2500, kind: 'gas', rf: 1.9, fact: '失控吸积：引力越强吸气越快，形成巨厚的氢氦包层。有趣的是，质量继续增加时半径几乎不再变大——如木星。' },
  { name: '褐矮星', en: 'BROWN DWARF', m: 6000, kind: 'bd', rf: 1.7, fact: '超过 13 倍木星质量，核心可短暂进行氘聚变，自身发出暗红光。介于行星与恒星之间的「失败的恒星」。' },
  { name: '红矮星', en: 'RED DWARF', m: 14000, kind: 'star', rf: 1.6, temp: 3200, fact: '质量达到太阳的 8%，核心温度突破 400 万 K —— 氢核聚变点燃！红矮星是银河系最常见的恒星，寿命可达万亿年。' },
  { name: '黄矮星', en: 'MAIN SEQUENCE · G', m: 35000, kind: 'star', rf: 2.0, temp: 5800, fact: '类太阳主序星，表面温度约 5800 K。光度 ∝ 质量^3.5：质量越大，燃烧越猛烈，寿命越短。' },
  { name: '蓝巨星', en: 'BLUE GIANT', m: 90000, kind: 'star', rf: 2.4, temp: 22000, fact: '超过 10 倍太阳质量，表面温度可达 30000 K，光度是太阳的数万倍，寿命只有几百万年。' },
  { name: '红超巨星', en: 'RED SUPERGIANT', m: 200000, kind: 'star', rf: 3.6, temp: 3500, fact: '核心氢耗尽后外壳急剧膨胀，半径可达太阳的上千倍（如参宿四）。核心正在合成铁——超过约 25 倍太阳质量时将坍缩！' },
];
const SN_MASS = 400000;
const BH_STAGES = [
  { name: '恒星级黑洞', en: 'STELLAR BLACK HOLE', m: 0, fact: '铁核无法再聚变，在不到一秒内坍缩。引力强到连光都无法逃逸。事件视界半径 Rs = 2GM/c²，太阳质量约对应 3 公里。' },
  { name: '中等质量黑洞', en: 'INTERMEDIATE BLACK HOLE', m: 1.5e6, fact: '数百至数十万倍太阳质量，可能由黑洞反复并合而成。靠近视界时，潮汐力会把天体拉成「意大利面」。' },
  { name: '超大质量黑洞', en: 'SUPERMASSIVE BLACK HOLE', m: 2e7, fact: '位于星系中心，质量达数百万至数十亿倍太阳质量，如银河系中心的人马座 A*（约 400 万倍太阳质量）。' },
  { name: '类星体', en: 'QUASAR', m: 3e8, fact: '超大质量黑洞剧烈吸积，吸积盘和喷流的亮度可超过整个星系数千倍，是可观测宇宙中最明亮的天体。' },
];
const NORMAL_TAB = [[1, 1e12], [4, 1e16], [15, 1e21], [50, 3e23], [150, 6e24], [400, 3e25], [1000, 1e26], [2500, 1.9e27], [6000, 2.5e28], [14000, 1.6e29], [35000, 2e30], [90000, 2e31], [200000, 4e31], [400000, 5e31]];
const BH_TAB = [[1.6e5, 2e31], [1.5e6, 2e33], [2e7, 2e36], [3e8, 2e39], [5e9, 2e42]];
function interpLog(tab, m) {
  const lm = Math.log10(Math.max(m, 1e-9)); let i = 0;
  while (i < tab.length - 2 && lm > Math.log10(tab[i + 1][0])) i++;
  const a = Math.log10(tab[i][0]), b = Math.log10(tab[i + 1][0]);
  const ka = Math.log10(tab[i][1]), kb = Math.log10(tab[i + 1][1]);
  return Math.pow(10, ka + (lm - a) / (b - a) * (kb - ka));
}
const kgOf = (m, bh) => interpLog(bh ? BH_TAB : NORMAL_TAB, m);
function stageOf(m) { let i = 0; while (i < STAGES.length - 1 && m >= STAGES[i + 1].m) i++; return i; }
function bhStageOf(m) { let i = 0; while (i < BH_STAGES.length - 1 && m >= BH_STAGES[i + 1].m) i++; return i; }

const PAL = {
  rock: [[48, 46, 45], [112, 106, 98], [180, 172, 160]],
  dark: [[24, 23, 26], [62, 58, 60], [112, 106, 102]],
  tan: [[66, 54, 40], [142, 118, 86], [210, 188, 148]],
  mars: [[74, 30, 18], [164, 76, 40], [218, 148, 98]],
  ice: [[96, 118, 146], [180, 200, 220], [240, 246, 252]],
  lava: [[18, 12, 10], [52, 32, 26], [92, 58, 46]],
  earth: [[10, 40, 90], [40, 100, 60], [230, 235, 240]],
  ocean: [[8, 30, 80], [30, 90, 160], [200, 230, 250]],
  jupiter: [[150, 100, 65], [215, 185, 145], [240, 228, 205], [185, 125, 80], [225, 205, 170]],
  saturn: [[180, 150, 100], [220, 198, 148], [238, 222, 180], [200, 170, 115]],
  hotjup: [[60, 30, 70], [140, 70, 110], [210, 120, 120], [90, 40, 80]],
  neptune: [[26, 54, 140], [60, 110, 210], [110, 160, 235], [45, 85, 180]],
  uranus: [[110, 175, 190], [160, 215, 225], [190, 235, 240]],
  bd: [[46, 10, 20], [110, 30, 40], [170, 60, 50], [80, 20, 35]],
};
const ATM = { earth: '120,180,255', ocean: '110,170,255', gas: '200,220,255', ice: '190,220,255', bd: '255,110,80', mars: '255,170,130' };

// ============================================================ canvas
const cvs = document.getElementById('game');
const ctx = cvs.getContext('2d');
let W = 1, H = 1, DPR = 1, MINWH = 1, mmCss = 196;
const bloomA = mk(1, 1), bA = bloomA.getContext('2d');
const bloomB = mk(1, 1), bB = bloomB.getContext('2d');
const bloomC = mk(1, 1), bC = bloomC.getContext('2d');
const lensC = mk(8, 8), lctx = lensC.getContext('2d');
let vignette = null, grainPattern = null;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  W = innerWidth; H = innerHeight; MINWH = Math.min(W, H);
  cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR);
  bloomA.width = Math.ceil(W / 4); bloomA.height = Math.ceil(H / 4);
  bloomB.width = Math.ceil(W / 8); bloomB.height = Math.ceil(H / 8);
  bloomC.width = Math.ceil(W / 16); bloomC.height = Math.ceil(H / 16);
  vignette = mk(W, H); const v = vignette.getContext('2d');
  const g = v.createRadialGradient(W / 2, H / 2, MINWH * 0.38, W / 2, H / 2, Math.hypot(W, H) * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.68)');
  v.fillStyle = g; v.fillRect(0, 0, W, H);
  if (typeof resizeMinimap === 'function') resizeMinimap();
}
addEventListener('resize', resize);
resize();
(() => {
  const gc = mk(256, 256), g = gc.getContext('2d'), id = g.createImageData(256, 256);
  for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); grainPattern = ctx.createPattern(gc, 'repeat');
})();

// ============================================================ sprites
const glowCache = new Map();
function getGlow(c) {
  const key = ((c[0] >> 3) << 10) | ((c[1] >> 3) << 5) | (c[2] >> 3);
  let s = glowCache.get(key); if (s) return s;
  const n = 128; s = mk(n, n); const g = s.getContext('2d');
  const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  const w = [(c[0] + 255 * 2) / 3, (c[1] + 255 * 2) / 3, (c[2] + 255 * 2) / 3];
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.07, rgbs(w, 0.9));
  gr.addColorStop(0.22, rgbs(c, 0.38)); gr.addColorStop(0.5, rgbs(c, 0.09)); gr.addColorStop(1, rgbs(c, 0));
  g.fillStyle = gr; g.fillRect(0, 0, n, n); glowCache.set(key, s); return s;
}
const softCache = new Map();
function getSoft(c) {
  const key = ((c[0] >> 3) << 10) | ((c[1] >> 3) << 5) | (c[2] >> 3);
  let s = softCache.get(key); if (s) return s;
  const n = 64; s = mk(n, n); const g = s.getContext('2d');
  const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, rgbs(c, 0.55)); gr.addColorStop(0.5, rgbs(c, 0.2)); gr.addColorStop(1, rgbs(c, 0));
  g.fillStyle = gr; g.fillRect(0, 0, n, n); softCache.set(key, s); return s;
}
const HEAT_SPR = []; const HEAT_RGB = [];
for (let i = 0; i < 24; i++) { const c = kelvin(900 + (i / 23) * 8500); HEAT_RGB.push(c); HEAT_SPR.push(getGlow(c)); }
const heatSpr = (h) => HEAT_SPR[clamp((h * 23) | 0, 0, 23)];
const ENERGY_SPR = getGlow([110, 210, 255]);

// accretion disk texture
const DISK = (() => {
  const n = 512, c = mk(n, n), g = c.getContext('2d'), id = g.createImageData(n, n), d = id.data;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (x - n / 2) / (n / 2), dy = (y - n / 2) / (n / 2), r = Math.hypot(dx, dy);
    const i = (y * n + x) * 4; if (r < 0.24 || r > 1) { d[i + 3] = 0; continue; }
    const th = (Math.atan2(dy, dx) / TAU + 0.5);
    const nz = fbm(th * 24 + r * 3, r * 9, 4, 24);
    const f = smooth(0.24, 0.3, r) * (1 - smooth(0.45, 1.0, r));
    const t = (r - 0.24) / 0.76;
    const col = t < 0.25 ? [255, 248, 230] : t < 0.55 ? pal3([[255, 248, 230], [255, 190, 110], [255, 130, 50]], (t - 0.25) / 0.3) : pal3([[255, 130, 50], [180, 50, 15], [80, 15, 5]], (t - 0.55) / 0.45);
    const br = f * (0.35 + 1.1 * Math.pow(nz, 1.6));
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = clamp(br * 255, 0, 255);
  }
  g.putImageData(id, 0, 0); return c;
})();

// ============================================================ background
const BG = { neb: null, layers: [] };
function genBackground() {
  const S = 512, P = 4, c = mk(S, S), g = c.getContext('2d'), id = g.createImageData(S, S), d = id.data;
  const sets = [
    [[30, 50, 120], [120, 40, 110], [230, 120, 70]],
    [[20, 70, 110], [70, 30, 120], [200, 90, 140]],
    [[40, 40, 100], [150, 60, 60], [240, 170, 90]],
    [[20, 60, 90], [40, 120, 130], [180, 120, 200]],
  ];
  const ps = pick(sets);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S * P, v = y / S * P;
    const wx = fbm(u + 3.1, v + 1.7, 3, P), wy = fbm(u + 8.3, v + 2.8, 3, P);
    const n = fbm(u + wx * 1.6, v + wy * 1.6, 5, P);
    const c2 = fbm(u + 11, v + 5, 3, P);
    const dark = fbm(u * 2 + 20, v * 2 + 7, 4, P * 2);
    let dens = Math.pow(clamp((n - 0.36) / 0.45, 0, 1), 2.4);
    dens *= 1 - 0.85 * smooth(0.48, 0.68, dark);
    const col = pal3(ps, clamp(c2 * 1.4 - 0.2 + n * 0.3, 0, 1));
    const k = dens * 0.75, i = (y * S + x) * 4;
    d[i] = col[0] * k + 2; d[i + 1] = col[1] * k + 3; d[i + 2] = col[2] * k + 8; d[i + 3] = 255;
  }
  g.putImageData(id, 0, 0); BG.neb = c;
  const specs = [{ n: 1800, s: 1024, max: 0.9, gal: 14 }, { n: 520, s: 1024, max: 1.6, gal: 0 }, { n: 110, s: 1024, max: 3.2, gal: 0 }];
  BG.layers = specs.map((sp) => {
    const lc = mk(sp.s, sp.s), lg = lc.getContext('2d');
    for (let i = 0; i < sp.gal; i++) {
      const x = rand(0, sp.s), y = rand(0, sp.s), r = rand(4, 11);
      lg.save(); lg.translate(x, y); lg.rotate(rand(0, TAU)); lg.scale(1, rand(0.25, 0.6)); lg.globalAlpha = rand(0.25, 0.55);
      lg.drawImage(getGlow(pick([[255, 230, 190], [190, 210, 255], [255, 210, 170]])), -r, -r, r * 2, r * 2); lg.restore();
    }
    lg.globalCompositeOperation = 'lighter';
    for (let i = 0; i < sp.n; i++) {
      const x = rand(0, sp.s), y = rand(0, sp.s), mag = Math.pow(Math.random(), 5);
      const col = kelvin(rand(2800, 14000));
      if (mag < 0.25) { lg.fillStyle = rgbs(col, 0.25 + mag * 2.6); lg.fillRect(x, y, sp.max > 1.5 ? 1.5 : 1, sp.max > 1.5 ? 1.5 : 1); }
      else {
        const r = 1.5 + mag * sp.max * 4; lg.globalAlpha = 0.5 + mag * 0.5; lg.drawImage(getGlow(col), x - r, y - r, r * 2, r * 2);
        if (mag > 0.7 && sp.max > 3) {
          lg.strokeStyle = rgbs(col, 0.35); lg.lineWidth = 0.7; const L = r * 3.5;
          lg.beginPath(); lg.moveTo(x - L, y); lg.lineTo(x + L, y); lg.moveTo(x, y - L); lg.lineTo(x, y + L); lg.stroke();
        }
        lg.globalAlpha = 1;
      }
    }
    return lc;
  });
}
const bgOff = { x: 0, y: 0 };
function tileDraw(img, size, ox, oy) {
  const x0 = -(((ox % size) + size) % size), y0 = -(((oy % size) + size) % size);
  for (let x = x0; x < W; x += size) for (let y = y0; y < H; y += size) ctx.drawImage(img, x, y, size, size);
}
function drawBackground(alpha) {
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.fillStyle = '#010206'; ctx.fillRect(0, 0, W, H);
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  tileDraw(BG.neb, 1500, bgOff.x * 0.015, bgOff.y * 0.015);
  ctx.globalCompositeOperation = 'lighter';
  tileDraw(BG.layers[0], 1024, bgOff.x * 0.03, bgOff.y * 0.03);
  tileDraw(BG.layers[1], 1024, bgOff.x * 0.06, bgOff.y * 0.06);
  tileDraw(BG.layers[2], 1024, bgOff.x * 0.11, bgOff.y * 0.11);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}

// ============================================================ bodies
let nextId = 1;
class Body {
  constructor(m, x, y, vx = 0, vy = 0, o = {}) {
    this.id = nextId++; this.m = m; this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.seed = Math.random() * 1000; this.frag = !!o.frag; this.energy = !!o.energy;
    this.hot = o.hot || 0; this.forceKind = o.kind || null; this.rot = Math.random() * TAU;
    this.spin = rand(0.05, 0.22) * (Math.random() < 0.5 ? -1 : 1);
    this.stress = 0; this.stressAng = 0; this.sat = false; this.trail = null; this.dead = false;
    this.life = o.life || 1e9; this.nc = o.nc || 0; this.tilt = rand(-0.6, 0.6);
    this.tex = null; this.texH = 0; this.isPlayer = false; this.rgb = o.rgb || [150, 140, 130];
    this.stage = -99; this.kind = null; this.ring = false; this.shape = null; this.collapse = 0;
    this.pspin = rand(2.5, 5); this.diskSpin = rand(0.25, 0.5) * (Math.random() < 0.5 ? -1 : 1);
    this.updateKind();
  }
  setMass(m) { this.m = Math.max(m, 1e-6); this.updateKind(); }
  updateKind() {
    if (this.frag) { this.kind = 'frag'; this.R = 4 * Math.cbrt(this.m); return; }
    let st, kind;
    if (this.forceKind === 'bh') { kind = 'bh'; st = bhStageOf(this.m); }
    else if (this.forceKind === 'ns') { kind = 'ns'; st = 0; }
    else { st = stageOf(this.m); kind = STAGES[st].kind; }
    const changed = st !== this.stage || kind !== this.kind;
    this.stage = st; this.kind = kind;
    const base = 4 * Math.cbrt(this.m);
    this.R = kind === 'bh' ? base * 0.9 : kind === 'ns' ? base * 0.22 : base * STAGES[st].rf;
    if (changed) this.restyle();
  }
  restyle() {
    const k = this.kind, st = this.stage; this.tex = null; this.texH = 0; this.ring = false; this.shape = null; this.pal = null;
    if (k === 'rock') {
      let opts;
      if (st <= 1) opts = ['rock', 'rock', 'dark', 'tan'];
      else if (st === 2) opts = ['rock', 'ice', 'tan', 'dark'];
      else if (st === 3) opts = ['rock', 'mars', 'lava', 'ice', 'tan'];
      else opts = ['earth', 'earth', 'mars', 'lava', 'ice', 'ocean', 'rock'];
      this.style = (this.isPlayer && st === 4) ? 'earth' : pick(opts);
      this.pal = PAL[this.style];
      this.rgb = this.style === 'earth' ? [70, 110, 150] : this.style === 'ocean' ? [50, 100, 170] : this.pal[1].slice();
      if (st <= 1) { const n = 11; this.shape = []; for (let i = 0; i < n; i++) this.shape.push(rand(0.72, 1.12)); }
    } else if (k === 'gas') {
      this.style = 'gas';
      this.pal = st === 6 ? pick([PAL.neptune, PAL.uranus]) : pick([PAL.jupiter, PAL.saturn, PAL.hotjup, PAL.jupiter]);
      this.ring = Math.random() < (st === 6 ? 0.3 : 0.5); this.bandF = rand(10, 22); this.rgb = this.pal[1].slice();
    } else if (k === 'bd') {
      this.style = 'bd'; this.pal = PAL.bd; this.bandF = rand(8, 14); this.rgb = [190, 70, 50];
    } else if (k === 'star') {
      this.temp = STAGES[st].temp * rand(0.9, 1.1); this.rgb = kelvin(this.temp); this.style = 'star';
    } else if (k === 'ns') { this.rgb = [180, 210, 255]; this.style = 'ns'; }
    else if (k === 'bh') { this.rgb = [255, 170, 90]; this.style = 'bh'; }
    if (this.ring) { this.ringBands = []; for (let i = 0; i < 16; i++) this.ringBands.push(Math.random() < 0.15 ? 0.03 : rand(0.15, 0.6)); this.ringCol = pick(['230,215,180', '210,200,190', '200,210,230']); }
  }
}
function nameOf(b) { if (!b) return '未知天体'; if (b.kind === 'bh') return BH_STAGES[b.stage].name; if (b.kind === 'ns') return '脉冲星'; if (b.kind === 'frag') return '碎片'; return STAGES[b.stage].name; }

// ---------------- planet / star surface textures
function genTex(b, h) {
  const w0 = h * 2, c = mk(h * 3, h), g = c.getContext('2d');
  const id = g.createImageData(w0, h), d = id.data;
  const P = 6, ox = b.seed % 50, oy = (b.seed * 0.37) % 50;
  const st = b.style, pal = b.pal;
  for (let y = 0; y < h; y++) {
    const lat = (y + 0.5) / h, polar = Math.abs(lat - 0.5) * 2;
    for (let x = 0; x < w0; x++) {
      const u = x / w0 * P + ox, v = y / h * P * 0.5 + oy;
      let col;
      if (st === 'star') {
        const n = fbm(u * 2, v * 2, 4, P * 2), cell = vnoise(u * 8, v * 8, P * 8);
        const br = 0.78 + 0.3 * n + 0.18 * (cell - 0.5);
        col = [b.rgb[0] * br + 30, b.rgb[1] * br + 20, b.rgb[2] * br + 10];
      } else if (st === 'gas' || st === 'bd') {
        const t = lat * b.bandF + (fbm(u * 0.5, v * 3, 4, 3) - 0.5) * 6;
        const s = Math.sin(t) * 0.5 + 0.5;
        col = pal3(pal, s);
        const streak = fbm(u * 2, v * 10, 3, P * 2);
        const k = 0.82 + 0.36 * streak; col = [col[0] * k, col[1] * k, col[2] * k];
        if (st === 'bd') { const glow = Math.pow(fbm(u, v * 2, 3, P), 2) * 120; col[0] += glow; col[1] += glow * 0.3; }
      } else if (st === 'earth' || st === 'ocean') {
        const e = fbm(u, v, 6, P), th = st === 'ocean' ? 0.6 : 0.53;
        if (e > th) {
          col = pal3([[54, 92, 44], [96, 110, 58], [168, 142, 96], [200, 190, 170]], smooth(th, th + 0.2, e) * 0.8 + polar * 0.25);
        } else col = pal3([[6, 22, 60], [14, 50, 110], [30, 95, 150]], smooth(0.3, th, e));
        if (polar > 0.82 + fbm(u * 3, v * 3, 2, P * 3) * 0.1) col = [235, 240, 248];
        const cl = fbm(u * 2 + 30, v * 2 + 10, 5, P * 2), ca = smooth(0.5, 0.72, cl) * 0.92;
        col = [lerp(col[0], 245, ca), lerp(col[1], 248, ca), lerp(col[2], 252, ca)];
      } else if (st === 'lava') {
        const n = fbm(u, v, 5, P); col = pal3(pal, n);
        const cr = Math.abs(fbm(u * 2 + 9, v * 2, 4, P * 2) - 0.5), gl = smooth(0.045, 0, cr);
        col = [col[0] + 255 * gl, col[1] + 110 * gl, col[2] + 20 * gl];
      } else if (st === 'ice') {
        const n = fbm(u, v, 5, P); col = pal3(pal, n * 1.2 - 0.1);
        const l = Math.abs(fbm(u * 1.5 + 3, v * 1.5, 4, 9) - 0.5);
        if (l < 0.018) col = [col[0] * 0.55, col[1] * 0.65, col[2] * 0.8];
      } else {
        const n = fbm(u, v, 5, P), n2 = fbm(u * 2 + 5, v * 2 + 5, 3, P * 2);
        col = pal3(pal, clamp(n * 1.35 - 0.18 + (n2 - 0.5) * 0.35, 0, 1));
        if (fbm(u * 0.5 + 9, v * 0.5, 3, 3) > 0.56) col = [col[0] * 0.72, col[1] * 0.72, col[2] * 0.72];
        if (st === 'mars' && polar > 0.86) col = [230, 225, 220];
      }
      const i = (y * w0 + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
  }
  g.putImageData(id, 0, 0);
  if (st === 'rock' || st === 'dark' || st === 'tan' || st === 'mars' || st === 'ice' || st === 'lava') {
    const n = Math.round(h * (b.stage <= 2 ? 0.6 : 0.3));
    for (let i = 0; i < n; i++) {
      const cx = rand(0, w0), cy = rand(h * 0.12, h * 0.88), r = Math.pow(Math.random(), 2.5) * h * 0.14 + 0.8;
      for (const ox2 of [0, -w0, w0]) {
        const gr = g.createRadialGradient(cx + ox2, cy, 0, cx + ox2, cy, r);
        gr.addColorStop(0, 'rgba(0,0,0,0.38)'); gr.addColorStop(0.75, 'rgba(0,0,0,0.18)');
        gr.addColorStop(0.9, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(cx + ox2 - r, cy - r, r * 2, r * 2);
      }
    }
  }
  if (st === 'gas' && Math.random() < 0.7) {
    const cx = rand(0, w0 - h * 0.3), cy = rand(h * 0.3, h * 0.7), rw = h * rand(0.08, 0.16), rh = rw * 0.55;
    g.save(); g.translate(cx, cy); g.scale(1, rh / rw);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rw);
    const sc = Math.random() < 0.5 ? '200,90,60' : '245,240,230';
    gr.addColorStop(0, `rgba(${sc},0.9)`); gr.addColorStop(0.6, `rgba(${sc},0.6)`); gr.addColorStop(1, `rgba(${sc},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rw, 0, TAU); g.fill(); g.restore();
  }
  if (st === 'star') {
    for (let i = 0; i < 4; i++) {
      const cx = rand(0, w0 - 10), cy = rand(h * 0.3, h * 0.7), r = rand(1, h * 0.05);
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      gr.addColorStop(0, 'rgba(20,5,0,0.7)'); gr.addColorStop(1, 'rgba(20,5,0,0)'); g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  }
  g.drawImage(c, 0, 0, h, h, w0, 0, h, h);
  return c;
}
let texBudget = 0;
function ensureTex(b, sr) {
  const px = sr * DPR;
  const want = px < 32 ? 64 : px < 110 ? 128 : 256;
  if ((!b.tex || b.texH < want) && (texBudget > 0 || b.isPlayer)) { texBudget--; b.tex = genTex(b, want); b.texH = want; }
}

// ============================================================ game state
let state = 'menu';
let bodies = [], frags = [], ships = [], parts = [], rings = [], popups = [], lasers = [], foils = [];
let player = null, lastStageKey = 0;
const cam = { x: 0, y: 0 }; let zoom = 1, shake = 0, flash = 0, timeScale = 1, slowT = 0, shX = 0, shY = 0;
let gameTime = 0, realTime = 0, playTime = 0, satCountVal = 0, tidalInfo = null;
let attractors = [], lights = [];
const events = { fleet: 30, drop: 95, photoid: 35, foil: 110 };
const stats = { eaten: 0, maxKg: 0, maxName: '' };
const MAXF = 800, MAXP = 4200;
const mouse = { x: 0, y: 0, down: false, active: false };
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0, dx: 0, dy: 0, mag: 0, active: false };
let touchBoost = false, boostTouchId = null;
const keys = {};
const DEFAULT_L = [-0.6, -0.8, 0.82];

const viewRadius = () => Math.hypot(W, H) / 2 / zoom;
const w2sx = (x) => (x - cam.x) * zoom + W / 2 + shX;
const w2sy = (y) => (y - cam.y) * zoom + H / 2 + shY;
function sndPos(x, y) {
  const sx = w2sx(x), sy = w2sy(y);
  const d = Math.hypot(sx - W / 2, sy - H / 2) / MINWH;
  return { pan: clamp((sx - W / 2) / (W / 2), -1, 1) * 0.8, vol: d > 2.5 ? 0 : 1 / (1 + d * d * 2.5) };
}
function viewRFor(p) { return p.R * (p.kind === 'bh' ? 1.7 : p.kind === 'star' ? 1.35 : 1); }
function targetZoom() { return player ? MINWH * 0.046 / viewRFor(player) : 1; }

// ============================================================ particles & fx
function addP(o) { if (parts.length < MAXP) parts.push(o); }
function addRing(x, y, r, vr, life, w, rgb) { rings.push({ x, y, r, vr, life, max: life, w, rgb }); }
function addPopup(x, y, text, color = '#bfe6ff', size = 14) { popups.push({ x, y, text, color, size, t: 0 }); }
function sparks(x, y, vx, vy, n, speed, size, heat = 1, life = 1.2) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), s = speed * Math.pow(Math.random(), 0.6);
    addP({ type: 'spark', x, y, vx: vx + Math.cos(a) * s, vy: vy + Math.sin(a) * s, life: life * rand(0.4, 1), max: life, size: size * rand(0.5, 1.4), heat: heat * rand(0.7, 1), drag: 1.2 });
  }
}
function smokeP(x, y, vx, vy, n, speed, size, rgb, life = 3) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), s = speed * Math.random();
    addP({ type: 'smoke', x, y, vx: vx + Math.cos(a) * s, vy: vy + Math.sin(a) * s, life: life * rand(0.6, 1), max: life, size: size * rand(0.6, 1.3), grow: size * 0.8, drag: 0.8, rgb });
  }
}
function impactFX(x, y, vx, vy, size, ratio, rgb, involvesPlayer) {
  addP({ type: 'flash', x, y, vx, vy, life: 0.5, max: 0.5, size: size * (3 + ratio * 6), rgb: [255, 230, 200] });
  sparks(x, y, vx, vy, Math.round(25 + ratio * 90), size * rand(3, 7), size * 0.12, 1, 1.4);
  smokeP(x, y, vx, vy, Math.round(8 + ratio * 26), size * 1.6, size * 0.6, rgb.map((c) => c * 0.6), 4);
  addRing(x, y, size * 0.4, size * (5 + ratio * 6), 1.3, size * 0.25, [255, 220, 180]);
  if (ratio > 0.3) addRing(x, y, size * 0.2, size * 3, 1.8, size * 0.5, [140, 180, 255]);
  const sp = sndPos(x, y);
  const near = involvesPlayer ? 1 : sp.vol;
  if (near > 0.03) {
    shake = Math.max(shake, (6 + ratio * 26) * near);
    if (involvesPlayer) { flash = Math.max(flash, ratio * 0.35); if (ratio > 0.35) { timeScale = 0.35; slowT = 0.45; } }
    AudioSys.impact(clamp(0.2 + ratio * 0.8 + (involvesPlayer ? 0.1 : 0), 0, 1), sp.pan, involvesPlayer ? 1 : sp.vol);
  }
}
function spawnFragments(x, y, vx, vy, total, count, speed, dx, dy, spread, rgb, hot, nc = 0.5) {
  const room = MAXF - frags.length; count = Math.min(count, Math.max(0, room));
  if (count <= 0) return false;
  const base = (dx || dy) ? Math.atan2(dy, dx) : null;
  for (let i = 0; i < count; i++) {
    const a = base === null ? rand(0, TAU) : base + rand(-spread, spread);
    const s = speed * rand(0.25, 1.1), m = total / count * rand(0.5, 1.5);
    const f = new Body(m, x + rand(-1, 1) * 0.1, y + rand(-1, 1) * 0.1, vx + Math.cos(a) * s, vy + Math.sin(a) * s, { frag: true, rgb: rgb.slice(), hot, life: rand(50, 80), nc });
    f.x += Math.cos(a) * f.R * 2; f.y += Math.sin(a) * f.R * 2;
    frags.push(f);
  }
  return true;
}

// ============================================================ physics
function buildAttractors() {
  attractors.length = 0;
  const P = player ? player.m : 1;
  for (const b of bodies) if (!b.dead && b.m >= P * 0.015) attractors.push(b);
  if (attractors.length > 40) {
    attractors.sort((a, b) => b.m - a.m); attractors.length = 40;
    if (player && !player.dead && attractors.indexOf(player) < 0) attractors.push(player);
  }
}
function gravity(list, dt, isFrag) {
  const na = attractors.length;
  for (let k = 0; k < list.length; k++) {
    const b = list[k]; if (b.dead) continue;
    let ax = 0, ay = 0;
    for (let j = 0; j < na; j++) {
      const a = attractors[j]; if (a === b || a.dead) continue;
      const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy, s = a.R * 0.5, r2 = d2 + s * s;
      const f = G * a.m / (r2 * Math.sqrt(r2)); ax += dx * f; ay += dy * f;
      if (isFrag && a.kind === 'bh' && d2 < a.R * a.R * 64) {
        const k2 = Math.min(1, 0.45 * dt); b.vx += (a.vx - b.vx) * k2; b.vy += (a.vy - b.vy) * k2; if (b.hot < 0.95) b.hot = 0.95;
      }
    }
    b.vx += ax * dt; b.vy += ay * dt;
  }
}
function integrate(dt) {
  for (const b of bodies) { if (!b.dead) { b.x += b.vx * dt; b.y += b.vy * dt; } }
  for (const f of frags) { if (!f.dead) { f.x += f.vx * dt; f.y += f.vy * dt; } }
}
function kill(B, A, reason) {
  if (B.dead) return; B.dead = true;
  if (A && A.isPlayer) stats.eaten++;
  if (B.isPlayer) gameOver(reason || `被「${nameOf(A)}」吞噬`);
}
function resolve(A, B) {
  if (A.dead || B.dead) return;
  if (B.kind === 'bh' && A.kind !== 'bh') { const t = A; A = B; B = t; }
  if ((B.isPlayer || A.isPlayer) && player.invuln > 0 && !(A.isPlayer)) return;
  const involves = A.isPlayer || B.isPlayer;
  const ratio = B.m / A.m;
  if (A.kind === 'bh') {
    const mv = B.m * 0.95;
    A.vx = (A.m * A.vx + mv * B.vx) / (A.m + mv); A.vy = (A.m * A.vy + mv * B.vy) / (A.m + mv);
    A.setMass(A.m + mv);
    addP({ type: 'flash', x: A.x, y: A.y, vx: A.vx, vy: A.vy, life: 0.6, max: 0.6, size: A.R * (2 + ratio * 8), rgb: [255, 200, 150] });
    addRing(A.x, A.y, A.R * 1.1, A.R * 4, 1, A.R * 0.15, [255, 190, 140]);
    const sp = sndPos(A.x, A.y); if (sp.vol > 0.05 || involves) AudioSys.impact(clamp(0.3 + ratio, 0, 1), sp.pan, involves ? 0.9 : sp.vol * 0.7);
    if (A.isPlayer) addPopup(A.x, A.y - A.R * 1.5, `吞噬 ${nameOf(B)}`, '#ffd1a0');
    kill(B, A, `坠入了「${nameOf(A)}」的事件视界`);
    return;
  }
  if (ratio < 0.08) {
    A.vx = (A.m * A.vx + B.m * B.vx) / (A.m + B.m); A.vy = (A.m * A.vy + B.m * B.vy) / (A.m + B.m);
    A.setMass(A.m + B.m);
    sparks(B.x, B.y, A.vx, A.vy, 10, B.R * 4, B.R * 0.3, 0.8, 0.8);
    if (A.isPlayer) { AudioSys.blip(); }
    kill(B, A); return;
  }
  const eject = 0.22 + 0.35 * ratio, keep = B.m * (1 - eject);
  A.vx = (A.m * A.vx + keep * B.vx) / (A.m + keep); A.vy = (A.m * A.vy + keep * B.vy) / (A.m + keep);
  const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
  const cx = A.x + nx * A.R, cy = A.y + ny * A.R;
  A.setMass(A.m + keep);
  const vesc = Math.sqrt(2 * G * A.m / A.R);
  spawnFragments(cx, cy, A.vx, A.vy, B.m * eject, clamp(Math.round(10 + ratio * 40), 10, 45), vesc * 0.95, nx, ny, 1.35, B.rgb, 1);
  A.hot = Math.min(1, A.hot + ratio * 1.6);
  impactFX(cx, cy, A.vx, A.vy, B.R, ratio, B.rgb, involves);
  if (A.isPlayer) addPopup(A.x, A.y - A.R * 1.4, `+${(keep / (A.m - keep) * 100).toFixed(0)}% 质量`, '#ffe3a8', 16);
  kill(B, A);
}
function collisions() {
  const n = bodies.length;
  for (let i = 0; i < n; i++) {
    const a = bodies[i]; if (a.dead) continue;
    for (let j = i + 1; j < n; j++) {
      const b = bodies[j]; if (b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const big = a.R > b.R ? a.R : b.R, sm = a.R > b.R ? b.R : a.R;
      const lim = big + sm * 0.35;
      if (dx > lim || dx < -lim || dy > lim || dy < -lim) continue;
      if (dx * dx + dy * dy < lim * lim) { if (a.m >= b.m) resolve(a, b); else resolve(b, a); if (a.dead) break; }
    }
  }
  for (const f of frags) {
    if (f.dead || f.nc > 0) continue;
    for (const a of attractors) {
      if (a.dead) continue;
      const dx = f.x - a.x, dy = f.y - a.y, lim = a.R + f.R;
      if (dx * dx + dy * dy < lim * lim) { eatFrag(a, f); break; }
    }
  }
}
let combo = 0, comboT = 0;
function eatFrag(a, f) {
  a.setMass(a.m + f.m); f.dead = true;
  if (a.isPlayer) {
    combo++; comboT = 0.7;
    if (f.energy) { a.energy = Math.min(100, a.energy + 7); }
    AudioSys.blip(combo);
    addP({ type: 'glow', x: f.x, y: f.y, vx: a.vx, vy: a.vy, life: 0.35, max: 0.35, size: Math.max(f.R * 5, a.R * 0.15), rgb: f.energy ? [120, 220, 255] : [255, 210, 160] });
  } else if (a.kind === 'bh') {
    addP({ type: 'glow', x: f.x, y: f.y, vx: a.vx, vy: a.vy, life: 0.3, max: 0.3, size: f.R * 8, rgb: [255, 200, 150] });
  }
}
function tidal(dt) {
  for (const b of bodies) { b._t = 0; b._ta = null; }
  for (const a of attractors) {
    if (a.dead) continue;
    const k = a.kind === 'bh' ? 6.5 : a.kind === 'star' ? 1.9 : a.kind === 'ns' ? 14 : 2.4;
    const roche = a.R * k;
    for (const b of bodies) {
      if (b === a || b.dead || b.m > a.m * 0.2) continue;
      const dx = b.x - a.x, dy = b.y - a.y, lim = roche + b.R;
      if (dx > lim || dx < -lim || dy > lim || dy < -lim) continue;
      const d = Math.sqrt(dx * dx + dy * dy); if (d >= lim) continue;
      const inten = lim / Math.max(d, 1e-6);
      if (inten > b._t) { b._t = inten; b._ta = a; }
    }
  }
  tidalInfo = null;
  for (const b of bodies) {
    if (b.dead) continue;
    if (b._t > 0) {
      const a = b._ta; b.stressAng = Math.atan2(a.y - b.y, a.x - b.x);
      if (b.isPlayer) playerTidal(b, a, dt);
      else { b.stress += dt * 0.75 * b._t; if (b.stress >= 1) disrupt(b, a); }
    } else if (b.stress > 0) b.stress = Math.max(0, b.stress - dt * 0.5);
  }
}
function playerTidal(p, a, dt) {
  if (p.invuln > 0) return;
  tidalInfo = a;
  p.stress = Math.min(0.55, p.stress + dt);
  const lost = p.m * 0.07 * p._t * dt; p.setMass(p.m - lost);
  p.tidalAcc = (p.tidalAcc || 0) + lost;
  if (p.tidalAcc > p.m * 0.006) {
    const ux = Math.cos(p.stressAng), uy = Math.sin(p.stressAng), each = p.tidalAcc / 2;
    for (const s of [1, -1]) {
      const fx = p.x + ux * s * p.R * 1.1, fy = p.y + uy * s * p.R * 1.1;
      if (frags.length < MAXF) frags.push(new Body(each, fx, fy, p.vx + ux * s * p.R * 0.6 - uy * p.R * 0.3, p.vy + uy * s * p.R * 0.6 + ux * p.R * 0.3, { frag: true, rgb: p.rgb.slice(), hot: 0.8, nc: 0.8, life: 60 }));
    }
    p.tidalAcc = 0;
  }
}
function disrupt(b, a) {
  const P = player ? player.m : b.m;
  const n = clamp(Math.round(8 + Math.log2(1 + b.m / (P * 0.01)) * 2), 8, 26);
  const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, ux = (a.x - b.x) / d, uy = (a.y - b.y) / d, px = -uy, py = ux;
  const plasma = b.kind === 'star' || b.kind === 'bd';
  const vs = Math.sqrt(G * b.m / b.R);
  for (let i = 0; i < n && frags.length < MAXF; i++) {
    const s = (i / (n - 1)) * 2 - 1, off = s * b.R * 1.6, jit = rand(-0.4, 0.4) * b.R;
    const f = new Body(b.m / n * rand(0.6, 1.4), b.x + ux * off + px * jit, b.y + uy * off + py * jit,
      b.vx + px * rand(-0.15, 0.15) * vs, b.vy + py * rand(-0.15, 0.15) * vs, { frag: true, rgb: b.rgb.slice(), hot: plasma ? 1 : 0.55, nc: 0.6, life: rand(50, 80) });
    frags.push(f);
  }
  smokeP(b.x, b.y, b.vx, b.vy, 14, b.R * 0.8, b.R * 0.7, b.rgb.map((c) => c * 0.7), 4);
  sparks(b.x, b.y, b.vx, b.vy, 30, b.R * 2, b.R * 0.12, plasma ? 1 : 0.7, 1.5);
  const sp = sndPos(b.x, b.y);
  if (sp.vol > 0.05) { AudioSys.impact(0.45, sp.pan, sp.vol * 0.8); AudioSys.tearBurst(sp.pan, sp.vol); addPopup(b.x, b.y - b.R * 2, '潮汐瓦解 · 洛希极限', '#ffcfa0', 12); }
  b.dead = true;
}
let satTimer = 0;
function satellites(dt) {
  const p = player; if (!p || p.dead) return;
  satTimer -= dt; const check = satTimer <= 0; if (check) satTimer = 0.2;
  let count = 0;
  for (const b of bodies) {
    if (b === p || b.dead) continue;
    const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (check) {
      if (b.m < p.m * 0.25 && d < p.R * 40) { const dvx = b.vx - p.vx, dvy = b.vy - p.vy; b.sat = 0.5 * (dvx * dvx + dvy * dvy) - G * p.m / d < 0; }
      else b.sat = false;
      if (b.sat && !b.trail) b.trail = []; if (!b.sat) { b.trail = null; b.harvest = false; }
    }
    if (b.sat) {
      count++; b.trailT = (b.trailT || 0) - dt;
      if (b.trailT <= 0) { b.trailT = 0.06; b.trail.push(dx, dy); if (b.trail.length > 240) b.trail.splice(0, 2); }
    }
    if (b.harvest || (!b.sat && b.m < p.m * 0.15 && d < p.R * 15)) {
      const k = b.harvest ? 2.4 : 0.22, f = Math.min(1, k * dt);
      b.vx += (p.vx - b.vx) * f; b.vy += (p.vy - b.vy) * f;
      if (b.harvest) { const pull = p.R * 7 * dt / d; b.vx -= dx * pull; b.vy -= dy * pull; }
    }
  }
  satCountVal = count;
}

// ============================================================ spawning
function spawnBody(vr, near) {
  const p = player, P = p.m;
  const sp = Math.hypot(p.vx, p.vy);
  const a = (sp > p.R * 0.5 && Math.random() < 0.6) ? Math.atan2(p.vy, p.vx) + rand(-1.2, 1.2) : rand(0, TAU);
  const dist = near ? rand(vr * 0.4, vr * 2.4) : rand(vr * 1.1, vr * 2.4);
  const x = p.x + Math.cos(a) * dist, y = p.y + Math.sin(a) * dist;
  const r = Math.random(); let lr;
  if (r < 0.6) lr = rand(-2.1, -0.7); else if (r < 0.85) lr = rand(-0.7, -0.08); else lr = rand(0.08, 0.8);
  let m = P * Math.pow(10, lr); const o = {};
  if (P >= 12000 && Math.random() < 0.06) { o.kind = 'bh'; m = P * rand(1.5, 5); }
  else if (P >= 5000 && Math.random() < 0.05) { o.kind = 'ns'; m = P * rand(1.2, 3); }
  if (m >= SN_MASS && !o.kind) { o.kind = 'bh'; }
  if (near && m > P * 0.9) { m = P * rand(0.05, 0.5); if (m < SN_MASS) delete o.kind; }
  const spd = p.R * rand(0.1, 0.9), va = rand(0, TAU);
  let vx = p.vx * 0.3 + Math.cos(va) * spd, vy = p.vy * 0.3 + Math.sin(va) * spd;
  if (m > P && Math.random() < 0.5) { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); vx = dx / d * p.R * 0.7; vy = dy / d * p.R * 0.7; }
  const b = new Body(m, x, y, vx, vy, o); bodies.push(b);
  if ((b.kind === 'star' && Math.random() < 0.75) || (b.kind === 'gas' && Math.random() < 0.5) || (b.kind === 'bh' && Math.random() < 0.4) || (b.kind === 'rock' && b.stage >= 3 && Math.random() < 0.25)) spawnSystem(b);
  return b;
}
function spawnSystem(h) {
  const n = randi(1, h.kind === 'star' ? 6 : 3);
  let d = h.R * (h.kind === 'bh' ? 9 : rand(3.2, 4.2));
  const dir = Math.random() < 0.85 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const m = h.m * Math.pow(10, rand(-3, -1.3)), a = rand(0, TAU), v = Math.sqrt(G * h.m / d) * rand(0.97, 1.03);
    const b = new Body(m, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, h.vx - Math.sin(a) * v * dir, h.vy + Math.cos(a) * v * dir, m >= SN_MASS ? { kind: 'bh' } : {});
    bodies.push(b); d = d * rand(1.4, 1.8) + b.R * 3;
  }
}
function spawnEnergy(vr, near) {
  const p = player, a = rand(0, TAU), dist = near ? rand(vr * 0.15, vr * 2.4) : rand(vr * 1.05, vr * 2.4);
  const f = new Body(p.m * rand(0.004, 0.012), p.x + Math.cos(a) * dist, p.y + Math.sin(a) * dist, rand(-1, 1) * p.R * 0.2, rand(-1, 1) * p.R * 0.2, { frag: true, energy: true, rgb: [120, 220, 255], life: 1e9 });
  frags.push(f);
}
function spawnUpdate() {
  const p = player; if (!p) return; const vr = viewRadius(), lim2 = vr * vr * 12.25;
  let nb = 0;
  for (const b of bodies) {
    if (b === p || b.dead) continue;
    const dx = b.x - p.x, dy = b.y - p.y;
    if (!b.sat && dx * dx + dy * dy > lim2) { b.dead = true; continue; }
    nb++;
  }
  if (state === 'play') { let t = 0; while (nb < 55 && t < 2) { spawnBody(vr, false); nb++; t++; } }
  let ne = 0; for (const f of frags) if (f.energy && !f.dead) ne++;
  let t2 = 0; while (ne < 70 && t2 < 4 && frags.length < MAXF) { spawnEnergy(vr, false); ne++; t2++; }
}
function updateFrags(dt) {
  const p = player, alive = p && !p.dead, vr = viewRadius(), lim2 = vr * vr * 12.25;
  for (const f of frags) {
    if (f.dead) continue;
    f.life -= dt; if (f.nc > 0) f.nc -= dt; if (f.hot > 0) f.hot *= Math.exp(-0.45 * dt);
    if (alive && f.nc <= 0) {
      const dx = p.x - f.x, dy = p.y - f.y, d2 = dx * dx + dy * dy, lim = p.R * 6;
      if (d2 < lim * lim) { const d = Math.sqrt(d2) || 1, k = p.R * 2.4 * (1 - d / lim) * dt / d; f.vx += dx * k; f.vy += dy * k; }
    }
    if (f.life <= 0) f.dead = true;
    else if (p) { const dx = f.x - p.x, dy = f.y - p.y; if (dx * dx + dy * dy > lim2) f.dead = true; }
  }
}

// ============================================================ supernova
function supernova(b, isPlayer) {
  const x = b.x, y = b.y, R = b.R, m = b.m, sp = sndPos(x, y);
  AudioSys.supernova(isPlayer ? 1 : Math.max(sp.vol, 0.12));
  addP({ type: 'flash', x, y, vx: b.vx, vy: b.vy, life: 2.8, max: 2.8, size: R * 40, rgb: [210, 225, 255] });
  addRing(x, y, R, R * 14, 1.8, R * 0.6, [255, 255, 255]);
  addRing(x, y, R, R * 8, 2.6, R * 1.0, [170, 205, 255]);
  addRing(x, y, R, R * 4.5, 3.6, R * 1.4, [255, 170, 110]);
  for (let i = 0; i < 520; i++) {
    const a = rand(0, TAU), s = R * rand(1, 12);
    addP({ type: 'spark', x, y, vx: b.vx + Math.cos(a) * s, vy: b.vy + Math.sin(a) * s, life: rand(1.5, 4), max: 4, size: R * rand(0.05, 0.22), heat: 1, drag: 0.35 });
  }
  const nebc = [[255, 80, 60], [80, 200, 255], [255, 200, 120], [180, 90, 255], [255, 120, 180]];
  for (let i = 0; i < 170; i++) {
    const a = rand(0, TAU), s = R * rand(1.5, 4.5);
    addP({ type: 'smoke', x, y, vx: b.vx + Math.cos(a) * s, vy: b.vy + Math.sin(a) * s, life: rand(9, 15), max: 15, size: R * rand(1, 2.6), grow: R * 0.7, drag: 0.18, rgb: pick(nebc), add: true });
  }
  spawnFragments(x, y, b.vx, b.vy, m * 0.55, 55, R * 7, 0, 0, Math.PI, b.rgb, 1, 1.0);
  for (const o of bodies) {
    if (o === b || o.dead) continue;
    const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1; if (d > R * 60) continue;
    const imp = R * 10 / (1 + d / (R * 3)) * Math.min(1, (m / o.m) * 0.3);
    o.vx += dx / d * imp; o.vy += dy / d * imp; if (d < R * 15) o.hot = 1;
  }
  const near = isPlayer ? 1 : sp.vol;
  flash = Math.max(flash, near * (isPlayer ? 1 : 0.6)); shake = Math.max(shake, 40 * near);
  if (near > 0.2) { timeScale = 0.25; slowT = 1.2; }
  if (isPlayer) {
    b.forceKind = 'bh'; b.collapse = 0; b.setMass(m * 0.4); b.invuln = 3;
    banner('超新星爆发', 'SUPERNOVA · 核心坍缩');
  } else {
    b.forceKind = Math.random() < 0.5 ? 'ns' : 'bh'; b.setMass(m * 0.25);
    addPopup(x, y - R * 3, '超新星爆发！', '#ffd6a0', 18);
  }
}

// ============================================================ ships & cosmic events
function spawnFleet() {
  const p = player, vr = viewRadius(), a = rand(0, TAU);
  const sx = p.x + Math.cos(a) * vr * 1.4, sy = p.y + Math.sin(a) * vr * 1.4;
  const off = rand(-0.4, 0.4) * vr, tx = p.x - Math.sin(a) * off, ty = p.y + Math.cos(a) * off;
  const dd = Math.hypot(tx - sx, ty - sy), dx = (tx - sx) / dd, dy = (ty - sy) / dd, px = -dy, py = dx;
  const speed = p.R * rand(2.2, 3.2), size = p.R * 0.13, n = randi(5, 11), hostile = Math.random() < 0.6;
  for (let i = 0; i < n; i++) {
    const back = ((i + 1) >> 1) * size * 3.2, side = i === 0 ? 0 : (i % 2 ? 1 : -1) * ((i + 1) >> 1) * size * 2.6;
    ships.push({ type: 'ship', x: sx - dx * back + px * side, y: sy - dy * back + py * side, vx: dx * speed, vy: dy * speed, ang: Math.atan2(dy, dx), size, t: 0, cool: rand(1, 3), hostile, warp: 0, ph: rand(0, TAU) });
  }
  showWarning(hostile ? '◈ 发现人类舰队 · 他们正在向你开火' : '◈ 一支星际舰队正在穿越你的星域', 3.2, '#8fd8ff');
}
function startDroplet() {
  const p = player, vr = viewRadius(), a = rand(0, TAU);
  ships.push({ type: 'drop', x: p.x + Math.cos(a) * vr * 1.6, y: p.y + Math.sin(a) * vr * 1.6, vx: 0, vy: 0, size: p.R * 0.3, phase: 'wait', wait: 2.8, t: 0, passes: 0, trail: [], hitCd: 0, dir: a + Math.PI });
  showWarning('⚠ 检测到强互作用力探测器「水滴」', 4.5, '#ff6a5a');
  AudioSys.alarm();
}
function photoidStrike() {
  const p = player, vr = viewRadius();
  const cands = bodies.filter((b) => !b.dead && !b.isPlayer && b.kind === 'star' && Math.hypot(b.x - p.x, b.y - p.y) < vr * 1.4);
  if (!cands.length) return false;
  const t = pick(cands), a = rand(0, TAU);
  ships.push({ type: 'photoid', x: t.x + Math.cos(a) * vr * 2.2, y: t.y + Math.sin(a) * vr * 2.2, target: t, speed: p.R * 30, trail: [], t: 0 });
  showWarning('✦ 黑暗森林打击 · 「光粒」正在逼近一颗恒星', 4, '#ffd27a');
  AudioSys.warp(0.6);
  return true;
}
function startFoil() {
  const p = player, vr = viewRadius(), a = rand(0, TAU);
  foils.push({ x: p.x + Math.cos(a) * vr * 0.9, y: p.y + Math.sin(a) * vr * 0.9, r: 0, grow: p.R * 1.25, t: 0, life: 48, smears: [] });
  showWarning('⚠ 二向箔 —— 空间正在跌落至二维，快逃！', 5, '#9fe0ff');
  AudioSys.foil();
}
function updateEvents(dt) {
  const p = player; if (!p || p.dead) return;
  const st = p.kind === 'bh' ? 13 + p.stage : p.stage;
  events.fleet -= dt; if (events.fleet <= 0) { if (st >= 2 && st < 13) spawnFleet(); events.fleet = rand(40, 75); }
  events.drop -= dt; if (events.drop <= 0) { if (st >= 4) startDroplet(); events.drop = rand(100, 160); }
  events.photoid -= dt; if (events.photoid <= 0) { const ok = st >= 9 && photoidStrike(); events.photoid = ok ? rand(55, 90) : 8; }
  events.foil -= dt; if (events.foil <= 0) { if (st >= 10) startFoil(); events.foil = rand(150, 230); }
}
function shatter(b, dx, dy, speed) {
  spawnFragments(b.x, b.y, b.vx, b.vy, b.m * 0.9, clamp(Math.round(12 + b.R / player.R * 10), 12, 26), speed, dx, dy, 1.4, b.rgb, 1, 0.5);
  impactFX(b.x, b.y, b.vx, b.vy, b.R, 0.6, b.rgb, false);
  b.dead = true;
}
function updateShips(dt) {
  const p = player, alive = p && !p.dead, vr = viewRadius();
  for (const s of ships) {
    if (s.dead) continue; s.t += dt;
    if (s.type === 'ship') {
      if (s.warp > 0) { s.warp += dt; s.vx *= 1 + dt * 9; s.vy *= 1 + dt * 9; s.x += s.vx * dt; s.y += s.vy * dt; if (s.warp > 1.2) s.dead = true; continue; }
      s.ph += dt; const wob = Math.sin(s.ph * 1.3) * s.size * 0.6;
      s.x += s.vx * dt - Math.sin(s.ang) * wob * dt; s.y += s.vy * dt + Math.cos(s.ang) * wob * dt;
      s.ang = Math.atan2(s.vy, s.vx);
      if (!alive) { if (s.t > 40) s.dead = true; continue; }
      const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
      if ((p.kind === 'star' || p.kind === 'bh' || p.kind === 'bd') && d < p.R * 9) {
        s.warp = 0.01; AudioSys.warp(sndPos(s.x, s.y).vol * 0.6);
        addP({ type: 'glow', x: s.x, y: s.y, vx: 0, vy: 0, life: 0.4, max: 0.4, size: s.size * 6, rgb: [160, 210, 255] }); continue;
      }
      if (s.hostile && d < p.R * 10 && p.invuln <= 0) {
        s.cool -= dt;
        if (s.cool <= 0) {
          s.cool = rand(1.4, 2.8);
          const tx = p.x - dx / d * p.R * 0.9 + rand(-0.3, 0.3) * p.R, ty = p.y - dy / d * p.R * 0.9 + rand(-0.3, 0.3) * p.R;
          lasers.push({ s, tx, ty, t: 0.2 });
          const loss = p.m * 0.004; p.setMass(p.m - loss);
          if (frags.length < MAXF) frags.push(new Body(loss, tx, ty, p.vx - dx / d * p.R, p.vy - dy / d * p.R, { frag: true, rgb: p.rgb.slice(), hot: 1, nc: 0.8, life: 40 }));
          sparks(tx, ty, p.vx, p.vy, 12, p.R * 1.5, p.R * 0.05, 1, 0.6);
          const sp = sndPos(s.x, s.y); AudioSys.laser(sp.pan, Math.max(0.3, sp.vol));
        }
      }
      if (d < p.R + s.size) {
        p.setMass(p.m * 1.012); s.dead = true; stats.eaten++;
        sparks(s.x, s.y, p.vx, p.vy, 25, s.size * 8, s.size * 0.4, 1, 1);
        addP({ type: 'flash', x: s.x, y: s.y, vx: p.vx, vy: p.vy, life: 0.3, max: 0.3, size: s.size * 10, rgb: [200, 230, 255] });
        AudioSys.blip(combo + 5); addPopup(s.x, s.y, '+ 舰船', '#9fe0ff'); continue;
      }
      for (const a of attractors) { if (a === p || a.dead) continue; if (Math.hypot(a.x - s.x, a.y - s.y) < a.R) { s.dead = true; sparks(s.x, s.y, 0, 0, 20, s.size * 6, s.size * 0.4, 1, 0.8); break; } }
      if (d > vr * 4 || s.t > 70) s.dead = true;
    } else if (s.type === 'drop') {
      updateDrop(s, dt, alive, vr);
    } else if (s.type === 'photoid') {
      const t = s.target; if (!t || t.dead) { s.dead = true; continue; }
      const dx = t.x - s.x, dy = t.y - s.y, d = Math.hypot(dx, dy);
      s.vx = dx / d * s.speed; s.vy = dy / d * s.speed; s.x += s.vx * dt; s.y += s.vy * dt;
      s.trail.push(s.x, s.y); if (s.trail.length > 40) s.trail.splice(0, 2);
      if (d < t.R + s.speed * dt) { s.dead = true; supernova(t, false); showWarning('✦ 恒星被摧毁 —— 黑暗森林法则', 3, '#ffd27a'); }
    }
  }
  ships = ships.filter((s) => !s.dead);
  for (const l of lasers) l.t -= dt; lasers = lasers.filter((l) => l.t > 0 && !l.s.dead);
}
function updateDrop(s, dt, alive, vr) {
  const p = player; s.hitCd = Math.max(0, s.hitCd - dt);
  if (!alive) s.phase = 'leave';
  const speed = (alive ? p.R : s.size * 3) * 15;
  if (s.phase === 'wait') {
    s.wait -= dt; if (alive) s.dir = Math.atan2(p.y - s.y, p.x - s.x);
    if (s.wait <= 0) { s.phase = 'attack'; s.go = 0; }
  } else if (s.phase === 'attack') {
    const tx = p.x + p.vx * 0.35, ty = p.y + p.vy * 0.35;
    const want = Math.atan2(ty - s.y, tx - s.x);
    let da = ((want - s.dir + Math.PI * 3) % TAU) - Math.PI;
    const turn = (s.passes > 0 && s.go < 0.25 ? 9 : 2.8) * dt;
    s.dir += clamp(da, -turn, turn);
    if (Math.hypot(p.x - s.x, p.y - s.y) < p.R * 3.5) { s.phase = 'pass'; s.passT = 1.3; }
  } else if (s.phase === 'pass') {
    s.passT -= dt; if (s.passT <= 0) { s.passes++; s.phase = s.passes >= 3 ? 'leave' : 'attack'; s.go = 0; }
  }
  if (s.phase !== 'wait') {
    s.go = (s.go || 0) + dt; const v = speed * Math.min(1, 0.25 + s.go * 1.5);
    s.vx = Math.cos(s.dir) * v; s.vy = Math.sin(s.dir) * v; s.x += s.vx * dt; s.y += s.vy * dt;
  }
  s.trail.push(s.x, s.y); if (s.trail.length > 36) s.trail.splice(0, 2);
  if (s.phase === 'leave' && (!alive || Math.hypot(p.x - s.x, p.y - s.y) > vr * 3)) { s.dead = true; return; }
  if (s.phase === 'wait') return;
  for (const b of bodies) {
    if (b.dead || b.isPlayer) continue;
    const lim = b.R + s.size; const dx = b.x - s.x, dy = b.y - s.y;
    if (dx > lim || dx < -lim || dy > lim || dy < -lim || dx * dx + dy * dy > lim * lim) continue;
    if (b.kind === 'bh') { s.dead = true; addP({ type: 'flash', x: b.x, y: b.y, vx: 0, vy: 0, life: 0.6, max: 0.6, size: b.R * 4, rgb: [200, 220, 255] }); showWarning('水滴坠入了黑洞的事件视界', 2.5, '#9fe0ff'); return; }
    if (b.kind === 'star' || b.m > p.m * 3) { if (!b._dhit || b._dhit < realTime) { b._dhit = realTime + 0.5; const l = b.m * 0.08; b.setMass(b.m - l); spawnFragments(s.x, s.y, b.vx, b.vy, l, 12, speed * 0.3, s.vx, s.vy, 0.5, b.rgb, 1); } continue; }
    shatter(b, s.vx, s.vy, speed * 0.25);
  }
  if (alive && s.hitCd <= 0 && Math.hypot(p.x - s.x, p.y - s.y) < p.R + s.size) {
    if (p.kind === 'bh') {
      s.dead = true; addP({ type: 'flash', x: p.x, y: p.y, vx: 0, vy: 0, life: 0.8, max: 0.8, size: p.R * 5, rgb: [200, 220, 255] });
      showWarning('「水滴」坠入了你的事件视界', 3, '#9fe0ff'); AudioSys.impact(0.6, 0, 0.8); return;
    }
    if (p.invuln > 0) return;
    const loss = p.kind === 'star' ? 0.25 : 0.32;
    spawnFragments(p.x, p.y, p.vx, p.vy, p.m * loss, 40, speed * 0.25, s.vx, s.vy, 0.9, p.rgb, 1, 0.8);
    p.setMass(p.m * (1 - loss)); p.invuln = 1.5; s.hitCd = 1.5;
    impactFX(p.x, p.y, p.vx, p.vy, p.R, 1, p.rgb, true);
    flash = 0.6; shake = 32; showWarning(`被「水滴」贯穿 · 损失 ${Math.round(loss * 100)}% 质量`, 2.5, '#ff7a6a');
  }
}
function updateFoils(dt) {
  const p = player, alive = p && !p.dead;
  for (const f of foils) {
    f.t += dt; if (f.t > 2.2 && f.t < 40) f.r += f.grow * dt;
    if (f.t > f.life + 8) { f.dead = true; continue; }
    if (f.r <= 0) continue;
    const r2 = f.r * f.r;
    for (const b of bodies) {
      if (b.dead) continue; const dx = b.x - f.x, dy = b.y - f.y; if (dx * dx + dy * dy > r2) continue;
      if (b.isPlayer) { if (alive) { flattenFX(f, b); gameOver('跌入了二向箔 —— 被二维化，成为一幅永恒的画'); } continue; }
      flattenFX(f, b); b.dead = true;
    }
    for (const fr of frags) { if (!fr.dead) { const dx = fr.x - f.x, dy = fr.y - f.y; if (dx * dx + dy * dy < r2) fr.dead = true; } }
    for (const s of ships) { if (!s.dead && Math.hypot(s.x - f.x, s.y - f.y) < f.r) s.dead = true; }
  }
  foils = foils.filter((f) => !f.dead);
}
function flattenFX(f, b) {
  if (f.smears.length < 220) f.smears.push({ x: b.x, y: b.y, r: b.R * rand(2.2, 3.4), rgb: b.rgb.slice(), kind: b.kind, a: rand(0, TAU), sq: rand(0.6, 1) });
  const sp = sndPos(b.x, b.y); if (sp.vol > 0.05) AudioSys.ting(sp.pan, sp.vol);
}

// ============================================================ player
function updatePlayer(dt) {
  const p = player; if (!p || p.dead) return;
  let ix = 0, iy = 0, mag = 0;
  if (keys.KeyW || keys.ArrowUp) iy -= 1; if (keys.KeyS || keys.ArrowDown) iy += 1;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
  if (ix || iy) { const l = Math.hypot(ix, iy); ix /= l; iy /= l; mag = 1; }
  else if (joy.active && joy.mag > 0.04) { ix = joy.dx; iy = joy.dy; mag = joy.mag; }
  else if (mouse.active) { const mx = mouse.x - W / 2, my = mouse.y - H / 2, d = Math.hypot(mx, my); if (d > 10) { ix = mx / d; iy = my / d; mag = clamp(d / (MINWH * 0.28), 0, 1); } }
  const boost = (mouse.down || keys.Space || touchBoost) && p.energy > 1 && mag > 0;
  if (boost) p.energy -= 30 * dt; else p.energy = Math.min(100, p.energy + 7 * dt);
  const k = (boost ? 4.2 : 1.9) * p.R * (p.kind === 'bh' ? 0.75 : p.kind === 'star' ? 0.85 : 1) * (p.collapse > 0 ? 0.25 : 1);
  p.vx += ix * mag * k * dt; p.vy += iy * mag * k * dt;
  const damp = Math.exp(-0.55 * dt); p.vx *= damp; p.vy *= damp;
  if (boost && Math.random() < 0.8) {
    const c = p.kind === 'bh' ? [160, 120, 255] : p.kind === 'star' ? p.rgb : [130, 200, 255];
    addP({ type: 'glow', x: p.x - ix * p.R, y: p.y - iy * p.R, vx: p.vx - ix * p.R * 3 + rand(-1, 1) * p.R * 0.4, vy: p.vy - iy * p.R * 3 + rand(-1, 1) * p.R * 0.4, life: 0.6, max: 0.6, size: p.R * 0.5, rgb: c, drag: 1 });
  }
  if (p.invuln > 0) p.invuln -= dt;
  if (!tidalInfo && p.stress > 0) p.stress = Math.max(0, p.stress - dt);
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  // stellar evolution
  if (p.kind !== 'bh' && p.m >= SN_MASS && !p.collapse) {
    p.collapse = 3; showWarning('☢ 铁核形成 · 引力坍缩开始！', 3, '#ffa060'); AudioSys.collapse();
  }
  if (p.collapse > 0) {
    p.collapse -= dt;
    if (Math.random() < 0.5) sparks(p.x + rand(-1, 1) * p.R, p.y + rand(-1, 1) * p.R, p.vx, p.vy, 2, p.R * 0.5, p.R * 0.08, 1, 0.6);
    shake = Math.max(shake, 6);
    if (p.collapse <= 0) supernova(p, true);
  }
  const key = (p.kind === 'bh' ? 100 : 0) + p.stage;
  if (key !== lastStageKey) {
    if (key > lastStageKey) onLevelUp(); else banner('退化 · ' + nameOf(p), '质量流失');
    lastStageKey = key; AudioSys.setStage(key);
  }
  const kg = kgOf(p.m, p.kind === 'bh'); if (kg > stats.maxKg) { stats.maxKg = kg; stats.maxName = nameOf(p); }
  if (tidalInfo) { showWarning(`⚠ 潮汐撕裂中 · 你已进入「${nameOf(tidalInfo)}」的洛希极限`, 0.3, '#ff7a5a'); AudioSys.setTear(clamp(p._t - 1, 0.2, 1)); }
  else AudioSys.setTear(0);
}
function onLevelUp() {
  const p = player, isBH = p.kind === 'bh';
  const s = isBH ? BH_STAGES[p.stage] : STAGES[p.stage];
  let sub = s.en;
  if (!isBH && p.stage === 9) sub = '氢核聚变点燃 · IGNITION';
  banner(s.name, sub);
  AudioSys.levelUp();
  addRing(p.x, p.y, p.R, p.R * 6, 1.6, p.R * 0.2, [140, 200, 255]);
  addRing(p.x, p.y, p.R, p.R * 3.5, 2.2, p.R * 0.35, [255, 220, 170]);
  flash = Math.max(flash, 0.25);
}
function harvest() {
  const p = player; if (!p || p.dead) return; let n = 0;
  for (const b of bodies) if (b.sat && !b.dead) { b.harvest = true; n++; }
  if (n) { showWarning(`收割 ${n} 颗卫星`, 1.5, '#9fe0ff'); AudioSys.warp(0.5); }
}

// ============================================================ game flow
function resetWorld() {
  bodies = []; frags = []; ships = []; parts = []; rings = []; popups = []; lasers = []; foils = [];
  events.fleet = 30; events.drop = 95; events.photoid = 35; events.foil = 110;
  stats.eaten = 0; stats.maxKg = 0; stats.maxName = '';
}
function newGame() {
  resetWorld();
  const m0 = parseFloat(QS.get('mass')) || 1.5;
  player = new Body(m0, 0, 0, 0, 0, QS.get('bh') ? { kind: 'bh' } : {});
  player.isPlayer = true; player.restyle(); player.energy = 100; player.invuln = 4;
  bodies.push(player);
  lastStageKey = (player.kind === 'bh' ? 100 : 0) + player.stage;
  cam.x = 0; cam.y = 0; zoom = targetZoom(); playTime = 0;
  const vr = viewRadius();
  for (let i = 0; i < 48; i++) spawnBody(vr, true);
  for (let i = 0; i < 70; i++) spawnEnergy(vr, true);
  state = 'play';
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('gameover').classList.add('hidden');
  document.getElementById('menu').classList.add('hidden');
  AudioSys.setStage(lastStageKey);
  const ev = QS.get('ev');
  if (ev) setTimeout(() => { if (ev === 'drop') startDroplet(); if (ev === 'foil') startFoil(); if (ev === 'fleet') spawnFleet(); if (ev === 'photoid') photoidStrike(); if (ev === 'sn') player.setMass(SN_MASS); }, 1500);
}
function gameOver(reason) {
  if (state !== 'play') return;
  const p = player; state = 'dead'; p.dead = true;
  spawnFragments(p.x, p.y, p.vx, p.vy, p.m * 0.5, 40, p.R * 4, 0, 0, Math.PI, p.rgb, 1, 0.3);
  impactFX(p.x, p.y, p.vx, p.vy, p.R, 1, p.rgb, true);
  AudioSys.setTear(0);
  document.getElementById('goReason').textContent = reason;
  const t = Math.floor(playTime);
  document.getElementById('goStats').innerHTML =
    `<span>最高形态</span><b>${stats.maxName}</b><span>最大质量</span><b>${fmtKg(stats.maxKg)}</b>` +
    `<span>吞噬天体</span><b>${stats.eaten}</b><span>存活时间</span><b>${Math.floor(t / 60)} 分 ${t % 60} 秒</b>`;
  setTimeout(() => { document.getElementById('gameover').classList.remove('hidden'); document.getElementById('hud').classList.add('hidden'); }, 2200);
}

// ============================================================ intro (big bang)
let introT = 0, introParts = [], introIdx = -1;
const INTRO = [[0.2, 't = 0', '奇点 · 一切的开始'], [1.1, '10⁻³⁶ 秒', '宇宙暴胀 · 空间以超光速膨胀'], [2.3, '10⁻⁶ 秒', '夸克 – 胶子等离子体'], [3.5, '3 分钟', '原初核合成 · 氢与氦诞生'], [4.7, '38 万年', '光子退耦 · 宇宙第一次变得透明'], [5.9, '1 亿年', '引力开始聚集物质……'], [7.1, '你是一粒星尘', '吞噬 · 成长 · 进化']];
function startIntro() {
  AudioSys.init(); AudioSys.bigBang();
  document.getElementById('menu').classList.add('hidden');
  state = 'intro'; introT = 0; introIdx = -1; introParts = [];
  for (let i = 0; i < 2400; i++) {
    const a = rand(0, TAU), s = Math.pow(Math.random(), 0.5) * MINWH * rand(0.15, 1.7);
    introParts.push({ x: 0, y: 0, vx: Math.cos(a) * s, vy: Math.sin(a) * s, h: rand(0.8, 1), s: rand(0.6, 3), k: rand(0.6, 1.4) });
  }
  flash = 1;
}
function updateIntro(dt) {
  introT += dt;
  for (const q of introParts) { const d = Math.exp(-0.7 * dt); q.vx *= d; q.vy *= d; q.x += q.vx * dt; q.y += q.vy * dt; }
  let idx = -1; for (let i = 0; i < INTRO.length; i++) if (introT >= INTRO[i][0]) idx = i;
  const el = document.getElementById('introText');
  if (idx !== introIdx) {
    introIdx = idx; el.classList.remove('show');
    if (idx >= 0) setTimeout(() => { el.querySelector('.i1').textContent = INTRO[idx][1]; el.querySelector('.i2').textContent = INTRO[idx][2]; el.classList.add('show'); }, 120);
  }
  if (introT > 8.6) { el.classList.remove('show'); newGame(); introFade = 1; }
}
let introFade = 0;
function drawIntroParts(alpha) {
  if (alpha <= 0) return;
  const t = introT, cool = clamp(1 - t / 5.5, 0, 1);
  ctx.globalCompositeOperation = 'lighter';
  const cg = getGlow([255, 240, 220]);
  const ca = Math.max(0, 1 - t / 2.2) * alpha;
  if (ca > 0) { const s = MINWH * (0.3 + t * 1.6); ctx.globalAlpha = ca; ctx.drawImage(cg, W / 2 - s, H / 2 - s, s * 2, s * 2); }
  for (const q of introParts) {
    const h = clamp(cool * q.h * q.k, 0, 1), sz = q.s * (1.5 + (1 - cool) * 1.5);
    ctx.globalAlpha = alpha * (0.35 + 0.65 * (cool > 0.05 ? 1 : cool * 20)) * 0.8;
    ctx.drawImage(heatSpr(Math.max(h, 0.05)), W / 2 + q.x - sz * 3, H / 2 + q.y - sz * 3, sz * 6, sz * 6);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// ============================================================ rendering: bodies
function lightDir(b) {
  let best = null, bi = 0;
  for (const l of lights) {
    if (l === b) continue; const dx = l.x - b.x, dy = l.y - b.y, d2 = dx * dx + dy * dy + 1;
    const lum = l.kind === 'bh' ? l.m * 0.3 : l.kind === 'ns' ? l.m * 0.4 : l.m;
    const I = lum * lum / d2; if (I > bi) { bi = I; best = l; }
  }
  if (!best) return DEFAULT_L;
  const dx = best.x - b.x, dy = best.y - b.y, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d, 1];
}
function shapePath(s, sr) {
  const n = s.length, P = (i) => [Math.cos(i / n * TAU) * s[((i % n) + n) % n] * sr, Math.sin(i / n * TAU) * s[((i % n) + n) % n] * sr];
  const p0 = P(n - 1), p1 = P(0); ctx.beginPath(); ctx.moveTo((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
  for (let i = 0; i < n; i++) { const a = P(i), c = P(i + 1); ctx.quadraticCurveTo(a[0], a[1], (a[0] + c[0]) / 2, (a[1] + c[1]) / 2); }
  ctx.closePath();
}
function shade(sr, lx, ly, k) {
  const g = ctx.createRadialGradient(lx * sr * 0.55, ly * sr * 0.55, sr * 0.05, lx * sr * 0.3, ly * sr * 0.3, sr * 1.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.42, `rgba(0,0,0,${0.1 * k})`);
  g.addColorStop(0.62, `rgba(0,0,0,${0.72 * k})`); g.addColorStop(1, `rgba(0,0,0,${0.96 * k})`);
  ctx.fillStyle = g; ctx.fillRect(-sr * 1.3, -sr * 1.3, sr * 2.6, sr * 2.6);
  const h = ctx.createRadialGradient(lx * sr * 0.45, ly * sr * 0.45, 0, lx * sr * 0.45, ly * sr * 0.45, sr * 0.7);
  h.addColorStop(0, 'rgba(255,250,240,0.12)'); h.addColorStop(1, 'rgba(255,250,240,0)');
  ctx.fillStyle = h; ctx.fillRect(-sr, -sr, sr * 2, sr * 2);
}
function drawRing(b, sr, back) {
  ctx.save(); ctx.rotate(b.tilt * 0.6); ctx.scale(1, 0.3);
  ctx.beginPath(); if (back) ctx.rect(-sr * 3, -sr * 3, sr * 6, sr * 3); else ctx.rect(-sr * 3, 0, sr * 6, sr * 3); ctx.clip();
  const n = b.ringBands.length, lw = sr * 0.07;
  for (let i = 0; i < n; i++) {
    ctx.strokeStyle = `rgba(${b.ringCol},${b.ringBands[i]})`; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.arc(0, 0, sr * (1.35 + i * 0.065), 0, TAU); ctx.stroke();
  }
  ctx.restore();
}
function drawPlanet(b, sx, sy, sr) {
  if (sr < 1.3) { ctx.fillStyle = rgbs(b.rgb); ctx.fillRect(sx - 1, sy - 1, 2, 2); return; }
  ensureTex(b, sr);
  const L = lightDir(b); let lx = L[0], ly = L[1];
  ctx.save(); ctx.translate(sx, sy);
  if (b.stress > 0.02) {
    const s = Math.min(b.stress, 1.2); ctx.rotate(b.stressAng); ctx.scale(1 + s * 0.9, 1 / (1 + s * 0.35));
    const c = Math.cos(-b.stressAng), si = Math.sin(-b.stressAng); const nx = lx * c - ly * si; ly = lx * si + ly * c; lx = nx;
  }
  if (b.shape) { ctx.rotate(b.rot); const c = Math.cos(-b.rot), si = Math.sin(-b.rot); const nx = lx * c - ly * si; ly = lx * si + ly * c; lx = nx; }
  if (b.ring) drawRing(b, sr, true);
  const atm = ATM[b.style];
  if (atm && sr > 3) {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, sr * 0.92, 0, 0, sr * 1.22);
    g.addColorStop(0, `rgba(${atm},0.32)`); g.addColorStop(1, `rgba(${atm},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, sr * 1.22, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.save();
  if (b.shape) shapePath(b.shape, sr); else { ctx.beginPath(); ctx.arc(0, 0, sr, 0, TAU); }
  ctx.clip();
  if (b.tex) {
    const h = b.texH, w0 = h * 2;
    const off = b.shape ? 0 : ((((b.rot / TAU) % 1) + 1) % 1) * w0;
    ctx.drawImage(b.tex, off, 0, h, h, -sr * 1.15, -sr * 1.15, sr * 2.3, sr * 2.3);
  } else { ctx.fillStyle = rgbs(b.rgb); ctx.fillRect(-sr * 1.2, -sr * 1.2, sr * 2.4, sr * 2.4); }
  shade(sr, lx, ly, b.kind === 'bd' ? 0.6 : L[2]);
  if (b.kind === 'bd') {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, sr); g.addColorStop(0, 'rgba(255,80,40,0.18)'); g.addColorStop(1, 'rgba(255,60,30,0.05)');
    ctx.fillStyle = g; ctx.fillRect(-sr, -sr, sr * 2, sr * 2);
  }
  if (b.hot > 0.02) {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, sr);
    g.addColorStop(0, `rgba(255,140,50,${b.hot * 0.15})`); g.addColorStop(1, `rgba(255,90,20,${b.hot * 0.75})`);
    ctx.fillStyle = g; ctx.fillRect(-sr * 1.2, -sr * 1.2, sr * 2.4, sr * 2.4);
  }
  ctx.restore();
  if (atm && sr > 4) {
    ctx.globalCompositeOperation = 'lighter';
    const la = Math.atan2(ly, lx);
    ctx.strokeStyle = `rgba(${atm},0.5)`; ctx.lineWidth = Math.max(1, sr * 0.05);
    ctx.beginPath(); ctx.arc(0, 0, sr * 0.985, la - 1.2, la + 1.2); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  if (b.ring) drawRing(b, sr, false);
  ctx.restore();
}
function spikes(sx, sy, sr, c, t, seed, scale = 1) {
  const L = sr * (6 + 1.5 * Math.sin(t * 0.9 + seed)) * scale, w = Math.max(0.8, sr * 0.07);
  ctx.save(); ctx.translate(sx, sy);
  for (let k = 0; k < 8; k++) {
    const main = k < 6, ang = main ? k * Math.PI / 3 + Math.PI / 2 : (k === 6 ? 0 : Math.PI), len = main ? L : L * 0.55;
    ctx.save(); ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, `rgba(255,255,255,${main ? 0.7 : 0.4})`); g.addColorStop(0.25, rgbs(c, main ? 0.25 : 0.12)); g.addColorStop(1, rgbs(c, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -w); ctx.lineTo(len, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
function drawStar(b, sx, sy, sr, t) {
  const c = b.rgb, gl = getGlow(c);
  const pul = 1 + 0.025 * Math.sin(t * 2.3 + b.seed) + (b.collapse > 0 ? 0.12 * Math.sin(t * 30) : 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.3; ctx.drawImage(gl, sx - sr * 10, sy - sr * 10, sr * 20, sr * 20);
  ctx.globalAlpha = 0.85; ctx.drawImage(gl, sx - sr * 3.2 * pul, sy - sr * 3.2 * pul, sr * 6.4 * pul, sr * 6.4 * pul);
  ctx.save(); ctx.translate(sx, sy);
  for (let i = 0; i < 5; i++) {
    ctx.save(); ctx.rotate(b.seed + i * 1.257 + t * 0.03 * (i % 2 ? 1 : -1));
    ctx.globalAlpha = 0.22 + 0.1 * Math.sin(t * 0.8 + i); ctx.drawImage(gl, -sr * 3.6, -sr * 0.45, sr * 7.2, sr * 0.9); ctx.restore();
  }
  ctx.restore();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (sr < 1.5) return;
  ensureTex(b, sr);
  ctx.save(); ctx.beginPath(); ctx.arc(sx, sy, sr * pul, 0, TAU); ctx.clip();
  if (b.tex) { const h = b.texH, off = ((((b.rot / TAU) % 1) + 1) % 1) * h * 2; ctx.drawImage(b.tex, off, 0, h, h, sx - sr * 1.1, sy - sr * 1.1, sr * 2.2, sr * 2.2); }
  else { ctx.fillStyle = rgbs(c); ctx.fill(); }
  const lg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * pul);
  lg.addColorStop(0, 'rgba(255,255,255,0.3)'); lg.addColorStop(0.6, 'rgba(255,255,255,0)'); lg.addColorStop(1, `rgba(${c[0] * 0.5 | 0},${c[1] * 0.25 | 0},${c[2] * 0.15 | 0},0.7)`);
  ctx.fillStyle = lg; ctx.fillRect(sx - sr * 1.2, sy - sr * 1.2, sr * 2.4, sr * 2.4);
  ctx.restore();
  ctx.globalCompositeOperation = 'lighter';
  spikes(sx, sy, sr, c, t, b.seed);
  ctx.globalCompositeOperation = 'source-over';
}
function drawPulsar(b, sx, sy, sr, t) {
  const r = Math.max(sr, 1.5);
  ctx.globalCompositeOperation = 'lighter';
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * b.pspin + b.seed);
  for (const s of [1, -1]) {
    const L = r * 70, g = ctx.createLinearGradient(0, 0, L * s, 0);
    g.addColorStop(0, 'rgba(190,220,255,0.55)'); g.addColorStop(0.4, 'rgba(120,160,255,0.15)'); g.addColorStop(1, 'rgba(100,140,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L * s, -L * 0.07); ctx.lineTo(L * s, L * 0.07); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const gl = getGlow([170, 200, 255]); ctx.globalAlpha = 0.9; ctx.drawImage(gl, sx - r * 8, sy - r * 8, r * 16, r * 16); ctx.globalAlpha = 1;
  spikes(sx, sy, r * 1.2, [170, 200, 255], t, b.seed, 1.2);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#eef4ff'; ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
}
function lens(sx, sy, rs) {
  const R = Math.min(rs * 3.2, 700), size = Math.min(1024, Math.ceil(R * 2 * DPR));
  if (lensC.width !== size) { lensC.width = size; lensC.height = size; }
  lctx.globalCompositeOperation = 'copy';
  lctx.drawImage(cvs, (sx - R) * DPR, (sy - R) * DPR, R * 2 * DPR, R * 2 * DPR, 0, 0, size, size);
  lctx.globalCompositeOperation = 'destination-in';
  const g = lctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  lctx.fillStyle = g; lctx.fillRect(0, 0, size, size);
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.PI);
  ctx.globalAlpha = 0.85; ctx.drawImage(lensC, -R * 0.8, -R * 0.8, R * 1.6, R * 1.6);
  ctx.globalAlpha = 1; ctx.restore();
  // darkening toward the shadow
  const dg = ctx.createRadialGradient(sx, sy, rs, sx, sy, rs * 2.4);
  dg.addColorStop(0, 'rgba(0,0,0,0.85)'); dg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(sx, sy, rs * 2.4, 0, TAU); ctx.fill();
}
function diskHalf(D, spin, back) {
  ctx.save(); ctx.beginPath();
  if (back) ctx.rect(-D * 1.1, -D * 1.1, D * 2.2, D * 1.1); else ctx.rect(-D * 1.1, 0, D * 2.2, D * 1.1);
  ctx.clip();
  ctx.save(); ctx.scale(1, 0.24); ctx.rotate(spin); ctx.drawImage(DISK, -D, -D, D * 2, D * 2); ctx.restore();
  ctx.beginPath(); ctx.rect(-D * 1.1, -D * 1.1, D * 1.1, D * 2.2); ctx.clip();
  ctx.globalAlpha = 0.55; ctx.scale(1, 0.24); ctx.rotate(spin); ctx.drawImage(DISK, -D, -D, D * 2, D * 2); ctx.globalAlpha = 1;
  ctx.restore();
}
function drawBH(b, sx, sy, rs, t) {
  if (rs > 2.5) lens(sx, sy, rs);
  const D = rs * 4, spin = t * b.diskSpin, big = b.stage >= 2;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(b.tilt * 0.35);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = big ? 0.5 : 0.32; ctx.drawImage(getGlow([255, 150, 70]), -D * 1.6, -D * 0.8, D * 3.2, D * 1.6); ctx.globalAlpha = 1;
  diskHalf(D, spin, true);
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, rs * 2.3, 0, TAU); ctx.arc(0, 0, rs * 1.02, 0, TAU, true); ctx.clip('evenodd');
  ctx.rotate(spin * 0.5); ctx.globalAlpha = 0.78; ctx.drawImage(DISK, -rs * 2.35, -rs * 2.35, rs * 4.7, rs * 4.7); ctx.restore();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,228,190,0.95)'; ctx.lineWidth = Math.max(1, rs * 0.05);
  ctx.beginPath(); ctx.arc(0, 0, rs * 1.05, 0, TAU); ctx.stroke();
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(0, 0, rs, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  diskHalf(D, spin, false);
  if (big) {
    for (const s of [1, -1]) {
      const L = rs * (b.stage >= 3 ? 40 : 22) * (0.9 + 0.1 * Math.sin(t * 7)), g = ctx.createLinearGradient(0, 0, 0, L * s);
      g.addColorStop(0, 'rgba(200,220,255,0.75)'); g.addColorStop(0.3, 'rgba(120,150,255,0.25)'); g.addColorStop(1, 'rgba(90,110,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-rs * 0.15, 0); ctx.lineTo(-rs * 0.6, L * s); ctx.lineTo(rs * 0.6, L * s); ctx.lineTo(rs * 0.15, 0); ctx.closePath(); ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}
function drawFrags(t) {
  const m = 30;
  ctx.globalCompositeOperation = 'lighter';
  for (const f of frags) {
    if (f.dead) continue; const sx = w2sx(f.x), sy = w2sy(f.y); if (sx < -m || sy < -m || sx > W + m || sy > H + m) continue;
    const sr = Math.max(f.R * zoom, 0.7);
    if (f.energy) {
      const p = 1 + 0.25 * Math.sin(t * 4 + f.seed), s = Math.max(sr * 7, 6) * p;
      ctx.globalAlpha = 0.9; ctx.drawImage(ENERGY_SPR, sx - s / 2, sy - s / 2, s, s);
    } else if (f.hot > 0.04) {
      const s = sr * (4 + 6 * f.hot); ctx.globalAlpha = Math.min(1, f.hot * 1.4); ctx.drawImage(heatSpr(f.hot), sx - s / 2, sy - s / 2, s, s);
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const f of frags) {
    if (f.dead || f.energy) continue; const sx = w2sx(f.x), sy = w2sy(f.y); if (sx < -m || sy < -m || sx > W + m || sy > H + m) continue;
    const sr = Math.max(f.R * zoom, 0.7), h = f.hot;
    const hc = HEAT_RGB[clamp((h * 23) | 0, 0, 23)];
    ctx.fillStyle = rgbs([lerp(f.rgb[0], hc[0], h), lerp(f.rgb[1], hc[1], h), lerp(f.rgb[2], hc[2], h)]);
    if (sr < 1.6) ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    else { ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill(); }
  }
}
function drawParticles() {
  for (const q of parts) {
    const sx = w2sx(q.x), sy = w2sy(q.y), s = Math.max(q.size * zoom, 0.8), a = q.life / q.max;
    if (sx < -s * 3 || sy < -s * 3 || sx > W + s * 3 || sy > H + s * 3) continue;
    if (q.type === 'spark') { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a * 1.6); const z = s * 4; ctx.drawImage(heatSpr(q.heat * a), sx - z / 2, sy - z / 2, z, z); }
    else if (q.type === 'glow') { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(getGlow(q.rgb), sx - s, sy - s, s * 2, s * 2); }
    else if (q.type === 'flash') { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * a; ctx.drawImage(getGlow(q.rgb), sx - s, sy - s, s * 2, s * 2); }
    else if (q.type === 'smoke') { ctx.globalCompositeOperation = q.add ? 'lighter' : 'source-over'; ctx.globalAlpha = Math.min(1, a * 1.5) * (q.add ? 0.5 : 0.8); ctx.drawImage(getSoft(q.rgb), sx - s, sy - s, s * 2, s * 2); }
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const r of rings) {
    const sx = w2sx(r.x), sy = w2sy(r.y), sr = r.r * zoom, a = r.life / r.max;
    if (sr < 0.5) continue;
    ctx.globalAlpha = a * 0.8; ctx.strokeStyle = rgbs(r.rgb); ctx.lineWidth = Math.max(1, r.w * zoom * a);
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.stroke();
    ctx.globalAlpha = a * 0.25; ctx.lineWidth = Math.max(2, r.w * zoom * 3 * a); ctx.beginPath(); ctx.arc(sx, sy, sr * 0.96, 0, TAU); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function updateParticles(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i]; q.life -= dt;
    if (q.life <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
    if (q.drag) { const d = Math.exp(-q.drag * dt); q.vx *= d; q.vy *= d; }
    q.x += q.vx * dt; q.y += q.vy * dt; if (q.grow) q.size += q.grow * dt;
  }
  for (const r of rings) { r.life -= dt; r.r += r.vr * dt; }
  rings = rings.filter((r) => r.life > 0);
  for (const p of popups) p.t += dt; popups = popups.filter((p) => p.t < 1.8);
}
function drawShips(t) {
  for (const s of ships) {
    const sx = w2sx(s.x), sy = w2sy(s.y);
    if (s.type === 'drop') { drawDrop(s, sx, sy, t); continue; }
    if (sx < -300 || sy < -300 || sx > W + 300 || sy > H + 300) continue;
    if (s.type === 'ship') drawShip(s, sx, sy, t);
    else if (s.type === 'photoid') {
      ctx.globalCompositeOperation = 'lighter';
      trailLine(s.trail, 'rgba(255,240,210,', 3);
      const z = 26 + 6 * Math.sin(t * 30); ctx.drawImage(getGlow([255, 240, 220]), sx - z, sy - z, z * 2, z * 2);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const l of lasers) {
    const x1 = w2sx(l.s.x), y1 = w2sy(l.s.y), x2 = w2sx(l.tx), y2 = w2sy(l.ty);
    ctx.strokeStyle = `rgba(255,90,80,${l.t * 5 * 0.35})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = `rgba(255,220,210,${l.t * 5})`; ctx.lineWidth = 1.4; ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}
function trailLine(tr, col, width) {
  const n = tr.length / 2; if (n < 2) return;
  for (let i = 1; i < n; i++) {
    ctx.strokeStyle = col + (i / n) * 0.8 + ')'; ctx.lineWidth = width * (i / n);
    ctx.beginPath(); ctx.moveTo(w2sx(tr[(i - 1) * 2]), w2sy(tr[(i - 1) * 2 + 1])); ctx.lineTo(w2sx(tr[i * 2]), w2sy(tr[i * 2 + 1])); ctx.stroke();
  }
}
function drawShip(s, sx, sy, t) {
  const sz = Math.max(s.size * zoom, 2.5);
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(s.ang);
  ctx.globalCompositeOperation = 'lighter';
  const tl = s.warp > 0 ? sz * 80 * s.warp : sz * 5;
  const g = ctx.createLinearGradient(-sz * 0.6, 0, -sz * 0.6 - tl, 0);
  g.addColorStop(0, 'rgba(150,205,255,0.85)'); g.addColorStop(1, 'rgba(60,120,255,0)');
  ctx.fillStyle = g; ctx.fillRect(-sz * 0.6 - tl, -sz * 0.1, tl, sz * 0.2);
  const f = 1 + 0.2 * Math.sin(t * 40 + s.ph * 10); ctx.globalAlpha = 0.9;
  ctx.drawImage(getGlow([120, 180, 255]), -sz * 0.6 - sz * f, -sz * f, sz * 2 * f, sz * 2 * f); ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath(); ctx.moveTo(sz * 1.3, 0); ctx.lineTo(sz * 0.2, sz * 0.2); ctx.lineTo(-sz * 0.7, sz * 0.38); ctx.lineTo(-sz * 0.5, 0); ctx.lineTo(-sz * 0.7, -sz * 0.38); ctx.lineTo(sz * 0.2, -sz * 0.2); ctx.closePath();
  const hg = ctx.createLinearGradient(0, -sz * 0.4, 0, sz * 0.4); hg.addColorStop(0, '#d8dee8'); hg.addColorStop(0.5, '#6c7583'); hg.addColorStop(1, '#22262e');
  ctx.fillStyle = hg; ctx.fill();
  if (sz > 5) { ctx.fillStyle = Math.sin(t * 6 + s.ph) > 0 ? '#ff4a4a' : '#3a1010'; ctx.fillRect(-sz * 0.62, sz * 0.28, sz * 0.09, sz * 0.09); ctx.fillStyle = '#c4ecff'; ctx.fillRect(sz * 0.45, -sz * 0.04, sz * 0.28, sz * 0.08); }
  ctx.restore();
}
function drawDrop(s, sx, sy, t) {
  ctx.globalCompositeOperation = 'lighter';
  if (s.phase !== 'wait') trailLine(s.trail, 'rgba(170,215,255,', Math.max(2, s.size * zoom * 0.9));
  ctx.globalCompositeOperation = 'source-over';
  if (sx < -200 || sy < -200 || sx > W + 200 || sy > H + 200) {
    // edge indicator
    const a = Math.atan2(sy - H / 2, sx - W / 2), ex = W / 2 + Math.cos(a) * (W / 2 - 40), ey = H / 2 + Math.sin(a) * (H / 2 - 40);
    ctx.fillStyle = `rgba(200,230,255,${0.6 + 0.4 * Math.sin(t * 10)})`; ctx.beginPath(); ctx.arc(clamp(ex, 30, W - 30), clamp(ey, 30, H - 30), 6, 0, TAU); ctx.fill();
    return;
  }
  const sz = Math.max(s.size * zoom, 4);
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(s.dir);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5;
  ctx.drawImage(getGlow([170, 210, 255]), -sz * 3, -sz * 2, sz * 5, sz * 4); ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath(); ctx.arc(0, 0, sz, -Math.PI / 2, Math.PI / 2, false);
  ctx.quadraticCurveTo(-sz * 1.3, sz * 0.85, -sz * 3.4, 0); ctx.quadraticCurveTo(-sz * 1.3, -sz * 0.85, 0, -sz); ctx.closePath();
  const g = ctx.createLinearGradient(0, -sz, 0, sz);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, '#c9d6e6'); g.addColorStop(0.45, '#2a3240'); g.addColorStop(0.62, '#8a98ac'); g.addColorStop(0.85, '#f2f6ff'); g.addColorStop(1, '#9aa6b8');
  ctx.fillStyle = g; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.ellipse(sz * 0.25, -sz * 0.45, sz * 0.35, sz * 0.12, -0.2, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawFoils(t) {
  for (const f of foils) {
    const sx = w2sx(f.x), sy = w2sy(f.y), sr = f.r * zoom;
    const fade = f.t > f.life ? clamp(1 - (f.t - f.life) / 8, 0, 1) : 1;
    if (f.t < 3) {
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 0.6); ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(getGlow([200, 230, 255]), -30, -30, 60, 60);
      ctx.fillStyle = 'rgba(235,245,255,0.95)'; ctx.fillRect(-7, -4.5, 14, 9); ctx.restore(); ctx.globalCompositeOperation = 'source-over';
    }
    if (sr < 1) continue;
    ctx.save(); ctx.globalAlpha = fade; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.clip();
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    g.addColorStop(0, 'rgba(30,40,70,0.75)'); g.addColorStop(0.8, 'rgba(50,70,120,0.55)'); g.addColorStop(1, 'rgba(120,170,230,0.45)');
    ctx.fillStyle = g; ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    ctx.strokeStyle = 'rgba(160,200,255,0.07)'; ctx.lineWidth = 1;
    const step = Math.max(8, sr / 14);
    for (let r = step; r < sr; r += step) { ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.stroke(); }
    for (const s of f.smears) {
      const x = w2sx(s.x), y = w2sy(s.y), r = s.r * zoom; if (r < 0.8) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(s.a); ctx.scale(1, s.sq);
      const layers = s.kind === 'star' ? [[255, 255, 240], s.rgb, [255, 170, 90], [255, 240, 200]] : s.kind === 'bh' ? [[0, 0, 0], [255, 170, 90], [30, 10, 5], [255, 220, 180]] : [[255, 170, 60], [200, 90, 40], s.rgb, [120, 170, 230]];
      for (let i = 0; i < 4; i++) {
        const rr = r * (1 - i * 0.22); ctx.fillStyle = rgbs(layers[3 - i], 0.85);
        ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(180,230,255,${0.9 * fade})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.stroke();
    ctx.strokeStyle = `rgba(120,190,255,${0.25 * fade})`; ctx.lineWidth = 10 + 4 * Math.sin(t * 5); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
}
function drawSatTrails() {
  const p = player; if (!p || p.dead) return;
  const px = w2sx(p.x), py = w2sy(p.y);
  ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 1;
  for (const b of bodies) {
    if (!b.sat || !b.trail || b.dead) continue; const tr = b.trail, n = tr.length / 2; if (n < 3) continue;
    const seg = 8;
    for (let s0 = 0; s0 < n - 1; s0 += seg) {
      const e = Math.min(n - 1, s0 + seg);
      ctx.strokeStyle = `rgba(140,200,255,${0.05 + 0.4 * (e / n)})`;
      ctx.beginPath(); ctx.moveTo(px + tr[s0 * 2] * zoom, py + tr[s0 * 2 + 1] * zoom);
      for (let i = s0 + 1; i <= e; i++) ctx.lineTo(px + tr[i * 2] * zoom, py + tr[i * 2 + 1] * zoom);
      ctx.stroke();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}
function renderWorld(t) {
  const vr = viewRadius(), P = player ? player.m : 1;
  lights = [];
  for (const b of bodies) if (!b.dead && (b.kind === 'star' || b.kind === 'ns' || b.kind === 'bh')) lights.push(b);
  drawFoils(t);
  drawSatTrails();
  const vis = [];
  for (const b of bodies) {
    if (b.dead) continue;
    const sx = w2sx(b.x), sy = w2sy(b.y), sr = b.R * zoom;
    const m = sr * (b.kind === 'star' ? 10 : b.kind === 'bh' ? 6 : b.kind === 'ns' ? 70 : 1.6) + 4;
    if (sx < -m || sy < -m || sx > W + m || sy > H + m) continue;
    vis.push(b); b._sx = sx; b._sy = sy; b._sr = sr;
  }
  vis.sort((a, b) => b.m - a.m);
  for (const b of vis) {
    if (b.kind === 'star') drawStar(b, b._sx, b._sy, b._sr, t);
    else if (b.kind === 'bh') drawBH(b, b._sx, b._sy, b._sr, t);
    else if (b.kind === 'ns') drawPulsar(b, b._sx, b._sy, b._sr, t);
    else drawPlanet(b, b._sx, b._sy, b._sr);
  }
  drawFrags(t);
  // danger rings
  const p = player;
  if (p && !p.dead) {
    ctx.setLineDash([4, 7]); ctx.lineWidth = 1.2;
    for (const b of vis) {
      if (b === p || b.m < P * 1.05) continue;
      const d = Math.hypot(b.x - p.x, b.y - p.y); if (d > p.R * 16 + b.R) continue;
      ctx.strokeStyle = `rgba(255,90,70,${0.45 * (1 - d / (p.R * 16 + b.R))})`;
      ctx.beginPath(); ctx.arc(b._sx, b._sy, b._sr * (b.kind === 'bh' ? 1.6 : 1.15) + 5, 0, TAU); ctx.stroke();
    }
    ctx.setLineDash([]);
    const a = Math.min(0.35, 0.15 + (p.invuln > 0 ? 0.3 * Math.abs(Math.sin(t * 8)) : 0));
    ctx.strokeStyle = `rgba(140,220,255,${a})`; ctx.lineWidth = 1;
    const pr = p.R * zoom * (p.kind === 'bh' ? 1.5 : p.kind === 'star' ? 1.25 : 1.18) + 6;
    ctx.beginPath(); ctx.arc(p._sx || w2sx(p.x), p._sy || w2sy(p.y), pr, t * 0.6, t * 0.6 + Math.PI * 0.7); ctx.stroke();
    ctx.beginPath(); ctx.arc(p._sx || w2sx(p.x), p._sy || w2sy(p.y), pr, t * 0.6 + Math.PI, t * 0.6 + Math.PI * 1.7); ctx.stroke();
  }
  drawShips(t);
  drawParticles();
  for (const q of popups) {
    const a = q.t < 0.2 ? q.t / 0.2 : 1 - (q.t - 0.2) / 1.6;
    ctx.globalAlpha = clamp(a, 0, 1); ctx.fillStyle = q.color; ctx.font = `300 ${q.size}px -apple-system,"PingFang SC",sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(q.text, w2sx(q.x), w2sy(q.y) - q.t * 30);
  }
  ctx.globalAlpha = 1;
}
function postFX() {
  bA.globalCompositeOperation = 'copy'; bA.drawImage(cvs, 0, 0, bloomA.width, bloomA.height);
  bA.globalCompositeOperation = 'multiply'; bA.drawImage(bloomA, 0, 0); bA.drawImage(bloomA, 0, 0);
  bB.globalCompositeOperation = 'copy'; bB.drawImage(bloomA, 0, 0, bloomB.width, bloomB.height);
  bC.globalCompositeOperation = 'copy'; bC.drawImage(bloomB, 0, 0, bloomC.width, bloomC.height);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = 0.26; ctx.drawImage(bloomA, 0, 0, cvs.width, cvs.height);
  ctx.globalAlpha = 0.24; ctx.drawImage(bloomB, 0, 0, cvs.width, cvs.height);
  ctx.globalAlpha = 0.18; ctx.drawImage(bloomC, 0, 0, cvs.width, cvs.height);
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  if (flash > 0.01) { ctx.fillStyle = `rgba(255,248,236,${Math.min(1, flash)})`; ctx.fillRect(0, 0, W, H); }
  ctx.drawImage(vignette, 0, 0, W, H);
  ctx.save(); ctx.globalAlpha = 0.022; ctx.fillStyle = grainPattern; ctx.translate(-Math.random() * 256, -Math.random() * 256); ctx.fillRect(0, 0, W + 256, H + 256); ctx.restore();
}
function drawJoystick() {
  if (!joy.active) return;
  const R = 56, kx = joy.ox + joy.dx * joy.mag * R, ky = joy.oy + joy.dy * joy.mag * R;
  ctx.save();
  ctx.strokeStyle = 'rgba(150,210,255,0.32)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(joy.ox, joy.oy, R, 0, TAU); ctx.stroke();
  ctx.fillStyle = 'rgba(80,150,255,0.08)'; ctx.fill();
  ctx.strokeStyle = 'rgba(150,220,255,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(joy.ox, joy.oy); ctx.lineTo(kx, ky); ctx.stroke();
  ctx.fillStyle = touchBoost ? 'rgba(110,245,235,0.85)' : 'rgba(160,220,255,0.75)';
  ctx.beginPath(); ctx.arc(kx, ky, 20, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}
function drawThreats(t) {
  const p = player; if (!p || p.dead) return; const vr = viewRadius();
  for (const b of bodies) {
    if (b.dead || b === p || (b.m < p.m * 1.05 && (b.kind !== 'bh' || p.kind === 'bh'))) continue;
    const sx = w2sx(b.x), sy = w2sy(b.y); if (sx > -20 && sy > -20 && sx < W + 20 && sy < H + 20) continue;
    const d = Math.hypot(b.x - p.x, b.y - p.y); if (d > vr * 2.6) continue;
    const a = Math.atan2(sy - H / 2, sx - W / 2);
    const k = Math.min((W / 2 - 34) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - 34) / Math.abs(Math.sin(a) || 1e-6));
    const ex = W / 2 + Math.cos(a) * k, ey = H / 2 + Math.sin(a) * k;
    const al = clamp(1.4 - d / (vr * 2), 0.2, 1);
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
    ctx.fillStyle = b.kind === 'bh' ? `rgba(190,120,255,${al})` : `rgba(255,90,70,${al})`;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill(); ctx.restore();
  }
}

// ============================================================ HUD
const $ = (id) => document.getElementById(id);
const hud = {
  stageName: $('stageName'), stageEn: $('stageEn'), massText: $('massText'), equivText: $('equivText'),
  progFill: $('progFill'), nextText: $('nextText'), factText: $('factText'), satCount: $('satCount'),
  eatCount: $('eatCount'), timeText: $('timeText'), energyFill: $('energyFill'),
  harvestBadge: $('harvestBadge'), boostArc: $('boostArc'), boostPct: $('boostPct'), btnMute: $('btnMute'),
};
function fmtKg(kg) { if (!kg) return '—'; const e = Math.floor(Math.log10(kg)), m = kg / Math.pow(10, e); return `${m.toFixed(2)} × 10<sup>${e}</sup> kg`; }
function fmtNum(x) { if (x >= 1e8) return (x / 1e8).toFixed(2) + ' 亿'; if (x >= 1e4) return (x / 1e4).toFixed(2) + ' 万'; if (x >= 100) return Math.round(x).toString(); if (x >= 1) return x.toFixed(2); return x.toPrecision(2); }
function equiv(kg) {
  if (kg < 1e19) return `≈ ${fmtNum(kg / 1e11)} 亿吨`;
  if (kg < 3e24) return `≈ ${fmtNum(kg / 7.35e22)} 个月球质量`;
  if (kg < 6e26) return `≈ ${fmtNum(kg / 5.97e24)} 个地球质量`;
  if (kg < 1.5e29) return `≈ ${fmtNum(kg / 1.9e27)} 个木星质量`;
  return `≈ ${fmtNum(kg / 1.99e30)} 个太阳质量`;
}
let hudT = 0, lastFactKey = -1;
function updateHUD(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = 0.1;
  const p = player; if (!p) return;
  const isBH = p.kind === 'bh', kg = kgOf(p.m, isBH);
  const S = isBH ? BH_STAGES[p.stage] : STAGES[p.stage];
  hud.stageName.textContent = S.name; hud.stageEn.textContent = S.en;
  hud.massText.innerHTML = fmtKg(kg);
  let extra = '';
  if (isBH) extra = ` · 视界半径 ${fmtNum(kg / 1.99e30 * 2.95)} km`;
  else if (p.kind === 'star') extra = ` · 表面 ${Math.round(p.temp)} K`;
  hud.equivText.textContent = equiv(kg) + extra;
  let frac, next;
  if (!isBH) {
    const cur = Math.max(STAGES[p.stage].m, 1), nm = p.stage < STAGES.length - 1 ? STAGES[p.stage + 1].m : SN_MASS;
    next = p.stage < STAGES.length - 1 ? '下一阶段：' + STAGES[p.stage + 1].name : '下一阶段：超新星爆发 → 黑洞';
    frac = Math.log(Math.max(p.m, 1) / cur) / Math.log(nm / cur);
  } else if (p.stage < BH_STAGES.length - 1) {
    const cur = Math.max(BH_STAGES[p.stage].m, 1.6e5), nm = BH_STAGES[p.stage + 1].m;
    next = '下一阶段：' + BH_STAGES[p.stage + 1].name; frac = Math.log(p.m / cur) / Math.log(nm / cur);
  } else { next = '∞ 无尽吞噬'; frac = (Math.log10(p.m) % 1); }
  hud.progFill.style.width = (clamp(frac, 0, 1) * 100).toFixed(1) + '%';
  hud.nextText.textContent = next;
  const fk = (isBH ? 100 : 0) + p.stage; if (fk !== lastFactKey) { hud.factText.textContent = S.fact; lastFactKey = fk; }
  hud.satCount.textContent = satCountVal; hud.eatCount.textContent = stats.eaten;
  const t = Math.floor(playTime); hud.timeText.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  const eng = clamp(p.energy, 0, 100);
  hud.energyFill.style.width = eng + '%';
  if (hud.harvestBadge) {
    hud.harvestBadge.textContent = satCountVal;
    hud.harvestBadge.classList.toggle('zero', satCountVal === 0);
  }
  if (hud.boostArc) hud.boostArc.style.strokeDashoffset = (263.9 * (1 - eng / 100)).toFixed(1);
  if (hud.boostPct) hud.boostPct.textContent = Math.round(eng) + '%';
  drawMinimap();
}
const mm = $('minimap'), mctx = mm.getContext('2d');
function resizeMinimap() {
  const el = document.getElementById('minimap');
  if (!el) return;
  const rect = el.getBoundingClientRect();
  mmCss = Math.round(rect.width) || (innerWidth <= 900 ? 102 : 196);
  const px = Math.round(mmCss * DPR);
  if (el.width !== px || el.height !== px) { el.width = px; el.height = px; }
}
resizeMinimap();
function drawMinimap() {
  const p = player; if (!p) return;
  resizeMinimap();
  const n = mmCss, c = n / 2, vr = viewRadius(), sc = c / (vr * 3);
  mctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  mctx.clearRect(0, 0, n, n);
  mctx.strokeStyle = 'rgba(150,190,255,0.16)'; mctx.lineWidth = 1;
  for (const r of [1, 2, 3]) { mctx.beginPath(); mctx.arc(c, c, vr * r * sc, 0, TAU); mctx.stroke(); }
  mctx.strokeStyle = 'rgba(150,190,255,0.32)'; mctx.strokeRect(c - W / 2 / zoom * sc, c - H / 2 / zoom * sc, W / zoom * sc, H / zoom * sc);
  for (const f of foils) { mctx.strokeStyle = 'rgba(160,220,255,0.85)'; mctx.beginPath(); mctx.arc(c + (f.x - p.x) * sc, c + (f.y - p.y) * sc, Math.max(2, f.r * sc), 0, TAU); mctx.stroke(); }
  for (const b of bodies) {
    if (b.dead || b === p) continue; const x = c + (b.x - p.x) * sc, y = c + (b.y - p.y) * sc;
    if ((x - c) ** 2 + (y - c) ** 2 > c * c) continue;
    const r = clamp(b.R * sc * 1.2, 1.2, 5.5);
    mctx.fillStyle = b.kind === 'bh' ? '#b878ff' : b.m > p.m * 1.05 ? '#ff5a46' : b.kind === 'star' ? '#ffd88a' : b.sat ? '#8fd8ff' : 'rgba(200,220,255,0.75)';
    mctx.beginPath(); mctx.arc(x, y, r, 0, TAU); mctx.fill();
  }
  for (const s of ships) { mctx.fillStyle = s.type === 'drop' ? '#ffffff' : '#7fd0ff'; mctx.fillRect(c + (s.x - p.x) * sc - 1.2, c + (s.y - p.y) * sc - 1.2, 2.4, 2.4); }
  mctx.fillStyle = '#7ff0ff'; mctx.beginPath(); mctx.arc(c, c, 3, 0, TAU); mctx.fill();
}
const warnEl = $('warning'); let warnT = 0;
function showWarning(text, dur, color) { warnEl.textContent = text; warnEl.style.color = color || '#ff6a5a'; warnEl.classList.add('show'); warnT = Math.max(warnT, dur); if (dur < 0.5) warnT = dur; }
const bannerEl = $('banner'), bannerQ = []; let bannerT = 0, bannerGap = 0;
function banner(a, b) { bannerQ.push([a, b]); }
function updateUI(dt) {
  if (warnT > 0) { warnT -= dt; if (warnT <= 0) warnEl.classList.remove('show'); }
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) { bannerEl.classList.remove('show'); bannerGap = 0.7; } }
  else if (bannerGap > 0) bannerGap -= dt;
  else if (bannerQ.length) { const [a, b] = bannerQ.shift(); bannerEl.querySelector('.b1').textContent = a; bannerEl.querySelector('.b2').textContent = b; bannerEl.classList.add('show'); bannerT = 2.8; }
}

// ============================================================ audio (procedural Web Audio)
const AudioSys = {
  ctx: null, muted: false, lastImpact: 0, lastBlip: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.85;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.3;
    this.master.connect(comp); comp.connect(c.destination);
    this.rev = c.createConvolver(); this.rev.buffer = this.impulse(4, 2.4);
    const rg = c.createGain(); rg.gain.value = 0.55; this.rev.connect(rg); rg.connect(this.master);
    const len = c.sampleRate * 2, nb = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = nb;
    const bb = c.createBuffer(1, len, c.sampleRate), bd = bb.getChannelData(0);
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = last * 3.5; }
    this.brown = bb;
    this.startAmbient(); this.startTear();
  },
  impulse(sec, decay) {
    const c = this.ctx, len = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  },
  out(pan, rev, vol) {
    const c = this.ctx, g = c.createGain(); g.gain.value = vol;
    let node = g;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); node = p; }
    node.connect(this.master);
    if (rev > 0) { const s = c.createGain(); s.gain.value = rev; node.connect(s); s.connect(this.rev); }
    return g;
  },
  src(buf) { const s = this.ctx.createBufferSource(); s.buffer = buf || this.noise; s.loop = true; return s; },
  env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); },
  impact(size, pan = 0, vol = 1) {
    if (!this.ctx || vol < 0.02) return; const c = this.ctx, now = c.currentTime;
    if (now - this.lastImpact < 0.06 && size < 0.7) return; this.lastImpact = now;
    const out = this.out(pan, 0.3 + size * 0.5, vol), dur = 0.7 + size * 3.2;
    const n = this.src(), lp = c.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(500 + size * 4000, now); lp.frequency.exponentialRampToValueAtTime(45, now + dur); lp.Q.value = 0.8;
    const ng = c.createGain(); this.env(ng, now, 0.006, 0.45 + size * 0.6, dur);
    n.connect(lp); lp.connect(ng); ng.connect(out); n.start(now, Math.random()); n.stop(now + dur + 0.1);
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(70 + (1 - size) * 90, now); o.frequency.exponentialRampToValueAtTime(20, now + dur * 0.7);
    const og = c.createGain(); this.env(og, now, 0.01, 0.4 + size * 1.0, dur * 0.85);
    o.connect(og); og.connect(out); o.start(now); o.stop(now + dur);
    if (size > 0.35) {
      const n2 = this.src(), hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500;
      const g2 = c.createGain(); this.env(g2, now, 0.002, 0.55 * size, 0.35);
      n2.connect(hp); hp.connect(g2); g2.connect(out); n2.start(now, Math.random()); n2.stop(now + 0.4);
    }
    if (size > 0.6) {
      const n3 = this.src(this.brown), lp3 = c.createBiquadFilter(); lp3.type = 'lowpass'; lp3.frequency.value = 160;
      const g3 = c.createGain(); g3.gain.setValueAtTime(0.0001, now); g3.gain.exponentialRampToValueAtTime(0.9 * size, now + 0.3); g3.gain.exponentialRampToValueAtTime(0.0001, now + 5 * size);
      n3.connect(lp3); lp3.connect(g3); g3.connect(out); n3.start(now, Math.random()); n3.stop(now + 5.2);
    }
  },
  blip(combo = 0) {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime; if (now - this.lastBlip < 0.035) return; this.lastBlip = now;
    const sc = [0, 2, 4, 7, 9], i = combo % 15, note = 69 + sc[i % 5] + 12 * Math.floor(i / 5);
    const f = 440 * Math.pow(2, (note - 69) / 12) * (player && player.kind === 'bh' ? 0.5 : 1);
    const out = this.out(rand(-0.3, 0.3), 0.35, 0.09), o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = f; this.env(g, now, 0.004, 1, 0.22); o.connect(g); g.connect(out); o.start(now); o.stop(now + 0.25);
  },
  levelUp() {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime, notes = [60, 64, 67, 71, 74, 79, 83, 86];
    notes.forEach((n, i) => {
      const t = now + i * 0.08, f = 220 * Math.pow(2, (n - 57) / 12), out = this.out(rand(-0.5, 0.5), 0.9, 0.07);
      for (const type of ['sine', 'triangle']) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f * (type === 'triangle' ? 2.001 : 1); this.env(g, t, 0.02, 1, 2.4); o.connect(g); g.connect(out); o.start(t); o.stop(t + 2.5); }
    });
    const out = this.out(0, 0.8, 0.25), o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(55, now); o.frequency.exponentialRampToValueAtTime(110, now + 2);
    this.env(g, now, 0.3, 0.8, 3); o.connect(g); g.connect(out); o.start(now); o.stop(now + 3.1);
  },
  alarm() {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime;
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.32, out = this.out(0, 0.3, 0.06), o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
      o.type = 'square'; o.frequency.value = i % 2 ? 660 : 880; lp.type = 'lowpass'; lp.frequency.value = 2200;
      this.env(g, t, 0.01, 1, 0.26); o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
    }
  },
  laser(pan, vol) {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime, out = this.out(pan, 0.25, 0.05 * vol), o = c.createOscillator(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(1800, now); o.frequency.exponentialRampToValueAtTime(220, now + 0.18);
    this.env(g, now, 0.003, 1, 0.2); o.connect(g); g.connect(out); o.start(now); o.stop(now + 0.22);
  },
  warp(vol = 0.5) {
    if (!this.ctx || vol < 0.02) return; const c = this.ctx, now = c.currentTime, out = this.out(0, 0.6, 0.12 * vol);
    const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(80, now); o.frequency.exponentialRampToValueAtTime(2400, now + 0.7);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000;
    this.env(g, now, 0.05, 1, 0.8); o.connect(lp); lp.connect(g); g.connect(out); o.start(now); o.stop(now + 0.85);
  },
  ting(pan, vol) {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime, out = this.out(pan, 0.9, 0.05 * vol);
    for (const f of [1760, 2637, 3520]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * rand(0.98, 1.02); this.env(g, now, 0.003, 1, 1.4); o.connect(g); g.connect(out); o.start(now); o.stop(now + 1.5); }
  },
  foil() {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime, out = this.out(0, 1, 0.08);
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'sine'; o.frequency.value = f; lfo.frequency.value = 4 + i; lg.gain.value = f * 0.01; lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.5, now + 1 + i * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, now + 6);
      o.connect(g); g.connect(out); o.start(now); lfo.start(now); o.stop(now + 6.1); lfo.stop(now + 6.1);
    });
  },
  collapse() {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime, out = this.out(0, 0.6, 0.6);
    const n = this.src(this.brown), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(60, now); lp.frequency.exponentialRampToValueAtTime(900, now + 3);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(1, now + 2.9); g.gain.exponentialRampToValueAtTime(0.0001, now + 3.1);
    n.connect(lp); lp.connect(g); g.connect(out); n.start(now); n.stop(now + 3.2);
  },
  supernova(vol) {
    if (!this.ctx) return; this.impact(1, 0, vol); const c = this.ctx, now = c.currentTime, out = this.out(0, 1, vol * 0.7);
    const n = this.src(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3000, now); lp.frequency.exponentialRampToValueAtTime(60, now + 8);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.7, now + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, now + 9);
    n.connect(lp); lp.connect(g); g.connect(out); n.start(now); n.stop(now + 9.1);
    const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(45, now); o.frequency.exponentialRampToValueAtTime(18, now + 6);
    this.env(og, now, 0.02, 1.2, 7); o.connect(og); og.connect(out); o.start(now); o.stop(now + 7.1);
  },
  bigBang() {
    if (!this.ctx) return; this.supernova(1);
    const c = this.ctx, now = c.currentTime, out = this.out(0, 1, 0.15);
    [55, 82.5, 110, 165].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(200, now + 3); lp.frequency.exponentialRampToValueAtTime(1600, now + 8); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.25, now + 4 + i * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, now + 10); o.connect(lp); lp.connect(g); g.connect(out); o.start(now); o.stop(now + 10.1); });
  },
  tearBurst(pan, vol) {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime, out = this.out(pan, 0.4, 0.3 * vol);
    const n = this.src(), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.setValueAtTime(900, now); bp.frequency.exponentialRampToValueAtTime(120, now + 1.2);
    const g = c.createGain(); this.env(g, now, 0.05, 1, 1.3); n.connect(bp); bp.connect(g); g.connect(out); n.start(now, Math.random()); n.stop(now + 1.4);
  },
  startAmbient() {
    const c = this.ctx, now = c.currentTime;
    this.amb = c.createGain(); this.amb.gain.setValueAtTime(0.0001, now); this.amb.gain.exponentialRampToValueAtTime(0.07, now + 6);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 2;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.06; lg.gain.value = 140; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    this.ambOsc = [];
    for (const [type, mul, gain] of [['sawtooth', 1, 0.5], ['sawtooth', 1.006, 0.5], ['sine', 0.5, 0.8], ['triangle', 1.5, 0.25]]) {
      const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = 55 * mul; g.gain.value = gain; o.connect(g); g.connect(lp); o.start(); this.ambOsc.push([o, mul]);
    }
    lp.connect(this.amb); this.amb.connect(this.master);
    const s = c.createGain(); s.gain.value = 0.6; this.amb.connect(s); s.connect(this.rev);
    const n = this.src(), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.6;
    const ng = c.createGain(); ng.gain.value = 0.012; n.connect(bp); bp.connect(ng); ng.connect(this.master); n.start();
  },
  setStage(key) {
    if (!this.ctx || !this.ambOsc) return; const lvl = key >= 100 ? 14 + (key - 100) * 2 : key;
    const base = 55 * Math.pow(2, -lvl / 18), now = this.ctx.currentTime;
    for (const [o, mul] of this.ambOsc) o.frequency.setTargetAtTime(base * mul, now, 2);
  },
  startTear() {
    const c = this.ctx, n = this.src(this.brown), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 220; bp.Q.value = 1.5;
    this.tearG = c.createGain(); this.tearG.gain.value = 0; n.connect(bp); bp.connect(this.tearG); this.tearG.connect(this.master); n.start();
  },
  setTear(v) { if (this.tearG) this.tearG.gain.setTargetAtTime(v * 0.6, this.ctx.currentTime, 0.12); },
  toggleMute() {
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    this.muted = !this.muted;
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.05);
    if (hud.btnMute) hud.btnMute.textContent = this.muted ? '🔇' : '🔊';
    showWarning(this.muted ? '已静音' : '声音开启', 1, '#9fe0ff');
  },
};

// ============================================================ input (mouse + keyboard + iOS touch)
function enableTouchUI() { document.body.classList.add('touch-ui'); }
addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; });
addEventListener('mousedown', (e) => { if (e.button === 0 && e.target === cvs) mouse.down = true; AudioSys.init(); });
addEventListener('mouseup', (e) => { if (e.button === 0) mouse.down = false; });
addEventListener('contextmenu', (e) => e.preventDefault());

// Virtual joystick on canvas for iOS / mobile
cvs.addEventListener('touchstart', (e) => {
  e.preventDefault(); enableTouchUI(); AudioSys.init(); mouse.active = false;
  for (const t of e.changedTouches) {
    if (joy.id === null) {
      joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY;
      joy.x = t.clientX; joy.y = t.clientY; joy.dx = 0; joy.dy = 0; joy.mag = 0; joy.active = true;
    } else if (boostTouchId === null) {
      boostTouchId = t.identifier; touchBoost = true; $('btnBoost').classList.add('pressed');
    }
  }
}, { passive: false });
cvs.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) {
      joy.x = t.clientX; joy.y = t.clientY;
      const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy);
      if (d > 6) {
        joy.dx = dx / d; joy.dy = dy / d; joy.mag = clamp(d / 56, 0, 1);
        if (d > 78) { joy.ox = joy.x - joy.dx * 78; joy.oy = joy.y - joy.dy * 78; }
      } else { joy.mag = 0; }
    }
  }
}, { passive: false });
function endCanvasTouch(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) { joy.id = null; joy.active = false; joy.mag = 0; }
    if (t.identifier === boostTouchId) { boostTouchId = null; touchBoost = false; $('btnBoost').classList.remove('pressed'); }
  }
}
cvs.addEventListener('touchend', endCanvasTouch, { passive: false });
cvs.addEventListener('touchcancel', endCanvasTouch, { passive: false });

// Dedicated touch buttons
const btnBoost = $('btnBoost'), btnHarvest = $('btnHarvest'), btnPause = $('btnPause'), btnMute = $('btnMute'), btnFact = $('btnFact'), factPanel = $('factPanel');
btnBoost.addEventListener('touchstart', (e) => {
  e.preventDefault(); e.stopPropagation(); enableTouchUI(); AudioSys.init();
  if (boostTouchId === null && e.changedTouches.length) boostTouchId = e.changedTouches[0].identifier;
  touchBoost = true; btnBoost.classList.add('pressed');
}, { passive: false });
function endBoostBtn(e) {
  e.preventDefault(); e.stopPropagation();
  touchBoost = false; boostTouchId = null; btnBoost.classList.remove('pressed');
}
btnBoost.addEventListener('touchend', endBoostBtn, { passive: false });
btnBoost.addEventListener('touchcancel', endBoostBtn, { passive: false });
btnBoost.addEventListener('mousedown', (e) => { e.stopPropagation(); touchBoost = true; btnBoost.classList.add('pressed'); });
btnBoost.addEventListener('mouseup', (e) => { e.stopPropagation(); touchBoost = false; btnBoost.classList.remove('pressed'); });

btnHarvest.addEventListener('touchstart', (e) => {
  e.preventDefault(); e.stopPropagation(); enableTouchUI(); AudioSys.init();
  btnHarvest.classList.add('pressed'); if (state === 'play') harvest();
}, { passive: false });
btnHarvest.addEventListener('touchend', (e) => { e.preventDefault(); e.stopPropagation(); btnHarvest.classList.remove('pressed'); }, { passive: false });
btnHarvest.addEventListener('click', (e) => { e.stopPropagation(); if (state === 'play') harvest(); });

btnPause.addEventListener('click', (e) => { e.stopPropagation(); if (state === 'play' || state === 'paused') togglePause(); });
btnMute.addEventListener('click', (e) => { e.stopPropagation(); AudioSys.toggleMute(); });
btnFact.addEventListener('click', (e) => {
  e.stopPropagation();
  const open = factPanel.classList.toggle('mobile-open');
  btnFact.classList.toggle('active', open);
});
$('pause').addEventListener('click', () => { if (state === 'paused') togglePause(); });

addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Space') e.preventDefault();
  if (e.code === 'KeyE' && state === 'play') harvest();
  if (e.code === 'KeyM') AudioSys.toggleMute();
  if (e.code === 'KeyF') { if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.exitFullscreen(); }
  if ((e.code === 'KeyP' || e.code === 'Escape') && (state === 'play' || state === 'paused')) togglePause();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { mouse.down = false; touchBoost = false; joy.active = false; joy.id = null; for (const k in keys) keys[k] = false; if (state === 'play') togglePause(); });
function togglePause() { state = state === 'play' ? 'paused' : 'play'; $('pause').classList.toggle('hidden', state !== 'paused'); }
$('startBtn').addEventListener('click', (e) => { e.stopPropagation(); startIntro(); });
$('restartBtn').addEventListener('click', (e) => { e.stopPropagation(); AudioSys.init(); AudioSys.bigBang(); flash = 1; newGame(); });

// ============================================================ main loop
const demoBH = { tilt: 0.25, diskSpin: 0.32, stage: 0 };
let last = performance.now();
function frame(now) {
  const dtReal = Math.min(0.05, (now - last) / 1000); last = now; realTime += dtReal;
  if (slowT > 0) { slowT -= dtReal; if (slowT <= 0) slowT = 0; } else timeScale = Math.min(1, timeScale + dtReal * 1.5);
  const dt = dtReal * timeScale;
  texBudget = 3;
  if (state === 'intro') updateIntro(dtReal);
  if (state === 'play' || state === 'dead') {
    if (state === 'play') playTime += dt;
    gameTime += dt;
    updatePlayer(dt);
    if (state === 'play') updateEvents(dt);
    buildAttractors();
    const n = clamp(Math.ceil(dt * 120), 1, 4), h = dt / n;
    for (let i = 0; i < n; i++) { gravity(bodies, h, false); gravity(frags, h, true); integrate(h); }
    for (const b of bodies) { b.rot += b.spin * dt; if (b.hot > 0) b.hot = Math.max(0, b.hot - dt * 0.4); }
    updateFrags(dt); collisions(); tidal(dt); satellites(dt); updateShips(dt); updateFoils(dt);
    bodies = bodies.filter((b) => !b.dead); frags = frags.filter((f) => !f.dead);
    spawnUpdate();
    // camera
    const p = player;
    if (p) {
      const tz = targetZoom(); zoom *= Math.pow(tz / zoom, Math.min(1, dtReal * 1.6));
      const px = cam.x, py = cam.y, k = Math.min(1, dtReal * 5);
      cam.x += (p.x + p.vx * 0.25 - cam.x) * k; cam.y += (p.y + p.vy * 0.25 - cam.y) * k;
      bgOff.x += (cam.x - px) * zoom; bgOff.y += (cam.y - py) * zoom;
    }
  }
  if (state !== 'paused') updateParticles(dt);
  shake *= Math.exp(-5 * dtReal); flash *= Math.exp(-2.6 * dtReal);
  shX = (Math.random() - 0.5) * shake; shY = (Math.random() - 0.5) * shake;
  // render
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (state === 'menu') {
    bgOff.x += dtReal * 6; bgOff.y += dtReal * 2;
    drawBackground(1);
    drawBH(demoBH, W / 2, H / 2 + MINWH * 0.02, MINWH * 0.07, realTime);
    postFX();
  } else if (state === 'intro') {
    drawBackground(smooth(4.2, 7.5, introT));
    drawIntroParts(1);
    postFX();
  } else {
    drawBackground(1);
    renderWorld(realTime);
    if (introFade > 0) { introT += dtReal; introFade = Math.max(0, introFade - dtReal * 0.6); drawIntroParts(introFade); }
    postFX();
    drawThreats(realTime);
    drawJoystick();
    if (state === 'play' || state === 'paused') updateHUD(dtReal);
  }
  updateUI(dtReal);
  requestAnimationFrame(frame);
}
genBackground();
if (QS.get('skip')) { newGame(); }
requestAnimationFrame(frame);
window.__game = { get player() { return player; }, get bodies() { return bodies; }, get frags() { return frags; }, startDroplet, startFoil, spawnFleet, photoidStrike };
})();

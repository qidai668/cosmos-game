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
  { name: '小行星', en: 'ASTEROID', m: 6, kind: 'rock', rf: 1.0, fact: '直径数百米到数百公里的「星子」。此时自身引力仍很弱，外形不规则，像土豆一样翻滚——如灶神星、司琴星。' },
  { name: '矮行星', en: 'DWARF PLANET', m: 28, kind: 'rock', rf: 1.0, fact: '质量足以让自身引力克服岩石强度，将天体塑造成球形（流体静力平衡），但尚未清空轨道——如谷神星、冥王星。' },
  { name: '岩质行星', en: 'TERRESTRIAL PLANET', m: 120, kind: 'rock', rf: 1.0, fact: '引力已能清除轨道附近的天体。内部开始分层：铁镍下沉成核，硅酸盐上浮成幔与壳——如火星、水星。' },
  { name: '类地行星', en: 'EARTH-LIKE WORLD', m: 480, kind: 'rock', rf: 1.0, fact: '约 1 个地球质量。足够的引力留住大气，液态金属外核产生磁场，抵御恒星风——生命可能在此萌芽。' },
  { name: '超级地球', en: 'SUPER-EARTH', m: 1800, kind: 'rock', rf: 1.06, fact: '质量为地球 2–10 倍的岩质行星。太阳系里没有，但在银河系中极为普遍（开普勒望远镜发现了上千颗）。' },
  { name: '冰巨星', en: 'ICE GIANT', m: 6200, kind: 'gas', rf: 1.48, fact: '约 10 倍地球质量时，核心引力开始俘获周围的氢、氦与水、氨、甲烷冰——如海王星、天王星。' },
  { name: '气态巨行星', en: 'GAS GIANT', m: 22000, kind: 'gas', rf: 1.85, fact: '失控吸积：引力越强吸气越快，形成巨厚的氢氦包层。有趣的是，质量继续增加时半径几乎不再变大——如木星。' },
  { name: '褐矮星', en: 'BROWN DWARF', m: 76000, kind: 'bd', rf: 1.72, fact: '超过 13 倍木星质量，核心可短暂进行氘聚变，自身发出暗红光。介于行星与恒星之间的「失败的恒星」。' },
  { name: '红矮星', en: 'RED DWARF', m: 260000, kind: 'star', rf: 1.75, temp: 3200, fact: '质量达到太阳的 8%，核心温度突破 400 万 K —— 氢核聚变点燃！红矮星是银河系最常见的恒星，寿命可达万亿年。' },
  { name: '黄矮星', en: 'MAIN SEQUENCE · G', m: 900000, kind: 'star', rf: 2.15, temp: 5800, fact: '类太阳主序星，表面温度约 5800 K。光度 ∝ 质量^3.5：质量越大，燃烧越猛烈，寿命越短。' },
  { name: '蓝巨星', en: 'BLUE GIANT', m: 3.1e6, kind: 'star', rf: 2.55, temp: 22000, fact: '超过 10 倍太阳质量，表面温度可达 30000 K，光度是太阳的数万倍，寿命只有几百万年。' },
  { name: '红超巨星', en: 'RED SUPERGIANT', m: 1.05e7, kind: 'star', rf: 3.3, temp: 3500, fact: '核心氢耗尽后外壳急剧膨胀，半径可达太阳的上千倍（如参宿四）。核心正在合成铁——即将迎来剧烈的引力坍缩！' },
];
const SN_MASS = 3.2e7;
const BH_STAGES = [
  { name: '恒星级黑洞', en: 'STELLAR BLACK HOLE', m: 0, fact: '铁核无法再聚变，在不到一秒内坍缩。引力强到连光都无法逃逸，事件视界半径 Rs = 2GM/c²。' },
  { name: '中等质量黑洞', en: 'INTERMEDIATE BLACK HOLE', m: 1.2e8, fact: '数百至数十万倍太阳质量，由黑洞反复并合而成。靠近视界时，潮汐力会把恒星撕裂成发光的「意大利面」流。' },
  { name: '超大质量黑洞', en: 'SUPERMASSIVE BLACK HOLE', m: 1.1e9, fact: '潜伏在星系核心的引力巨兽，质量达数百万至数十亿倍太阳质量——如银河系中心的人马座 A*。' },
  { name: '类星体', en: 'QUASAR', m: 1.0e10, fact: '超大质量黑洞剧烈吸积气体与恒星，双极相对论喷流与吸积盘的亮度可超过整个星系数千倍。' },
  { name: '旋涡星系', en: 'SPIRAL GALAXY', m: 9.5e10, fact: '你的巨大引力场凝聚起数千亿颗恒星、尘埃与暗物质晕，化作横跨十万光年的璀璨旋涡星系！' },
  { name: '巨椭圆星系团', en: 'GALAXY CLUSTER', m: 9.0e11, fact: '吞并周边星系形成星系团核心（cD 巨星系），引力牵引着上千个星系与绵延百万光年的炽热星系际气体。' },
  { name: '超星系团 · 巨引源', en: 'GREAT ATTRACTOR', m: 8.5e12, fact: '如同拉尼亚凯亚超星系团中心的「巨引源」，以千万倍于银河系的引力拉扯着整片宇宙流域。' },
  { name: '宇宙暗物质网', en: 'COSMIC WEB', m: 8.0e13, fact: '暗物质与重子物质沿纤维丝状网络汇聚，你是宇宙最大尺度的骨架——连接着无数星系团节点的引力主宰。' },
  { name: '宇宙奇点 · 大反弹', en: 'OMEGA SINGULARITY', m: 7.5e14, fact: '质量突破宇宙临界密度，引发大挤压（Big Crunch）与大反弹！你已超越时间与空间，可继续无尽吞噬。' },
];
const NORMAL_TAB = [[1, 1e12], [6, 1e16], [28, 1e21], [120, 3e23], [480, 6e24], [1800, 3e25], [6200, 1e26], [22000, 1.9e27], [76000, 2.5e28], [260000, 1.6e29], [900000, 2e30], [3.1e6, 2e31], [1.05e7, 4e31], [3.2e7, 5.5e31]];
const BH_TAB = [[1.28e7, 2e31], [1.2e8, 2e33], [1.1e9, 2e36], [1.0e10, 2e39], [9.5e10, 2e42], [9.0e11, 2e45], [8.5e12, 2e47], [8.0e13, 2e50], [7.5e14, 1.5e53]];
const TRAITS = {
  ringed: { name: '璀璨星环', icon: '🪐', desc: '凝聚行星环：碎片吸力 +22%，可格挡 1 次致命擦伤', diet: 'ice' },
  ironCore: { name: '致密铁镍核', icon: '🛡️', desc: '高金属核心：潮汐与碰撞质量损耗 -32%', diet: 'rock' },
  cryoGlide: { name: '冰壳低阻滑行', icon: '❄️', desc: '挥发冰层推进：移动速度 +18%，能量回复更快', diet: 'ice' },
  solarFlare: { name: '活跃日冕耀斑', icon: '🔥', desc: '高能辐射脉冲：周期性炙烤附近小天体并剥离碎片', diet: 'lava' },
  magnetosphere: { name: '强磁层护盾', icon: '🧲', desc: '双极磁场护盾：偏转敌舰激光，战斗卫星上限 +2', diet: 'gas' },
  deepWell: { name: '深层引力井', icon: '🌀', desc: '曲率增强：引力捕获范围 +22%，冷却 -30%', diet: 'star' },
  pulsarSpin: { name: '高速自转共振', icon: '⚡', desc: '角动量守恒：卫星开火频率 +35%，逃脱推力更强', diet: 'star' },
  darkHalo: { name: '暗物质光晕', icon: '🌌', desc: '暗物质包裹：黑洞/星系移速 +20%，免疫弱潮汐撕裂', diet: 'bh' },
};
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
  const specs = [
    { n: 1800, s: 1024, max: 0.9, gal: 14 },
    { n: 520, s: 1024, max: 1.6, gal: 0 },
    { n: 120, s: 1024, max: 3.2, gal: 0 },
    { n: 260, s: 1024, max: 0.85, gal: 0, dust: true },
  ];
  BG.layers = specs.map((sp) => {
    const lc = mk(sp.s, sp.s), lg = lc.getContext('2d');
    if (sp.dust) {
      for (let i = 0; i < sp.n; i++) {
        const x = rand(0, sp.s), y = rand(0, sp.s), r = rand(0.6, 1.7);
        lg.fillStyle = `rgba(195,220,255,${rand(0.14, 0.36)})`;
        lg.beginPath(); lg.arc(x, y, r, 0, TAU); lg.fill();
      }
      return lc;
    }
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
  // Distant nebula drifts gently; layered starfields & foreground dust give unmistakable parallax motion
  tileDraw(BG.neb, 1500, bgOff.x * 0.08, bgOff.y * 0.08);
  ctx.globalCompositeOperation = 'lighter';
  tileDraw(BG.layers[0], 1024, bgOff.x * 0.14, bgOff.y * 0.14);
  tileDraw(BG.layers[1], 1024, bgOff.x * 0.26, bgOff.y * 0.26);
  tileDraw(BG.layers[2], 1024, bgOff.x * 0.44, bgOff.y * 0.44);
  if (BG.layers[3]) { ctx.globalAlpha = alpha * 0.72; tileDraw(BG.layers[3], 1024, bgOff.x * 0.76, bgOff.y * 0.76); }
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
    this.stress = 0; this.stressAng = 0; this.sat = false; this.captured = false; this.orbitR = 0; this.orbitDir = 1; this.fireCd = rand(0.6, 1.6);
    this.dyson = !!o.dyson; this.trail = null; this.dead = false;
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
let bodies = [], frags = [], ships = [], parts = [], rings = [], popups = [], lasers = [], foils = [], satBolts = [], grbs = [], kilonovas = [], whiteHoles = [], darkWaves = [];
let player = null, lastStageKey = 0, captureCd = 0, overdriveT = 0, bhFall = null, tidalBreakup = null;
let playerTraits = [], diet = { rock: 0, ice: 0, lava: 0, gas: 0, star: 0, bh: 0 }, ringShield = 0, flareCd = 6;
let playerTrail = [], rocheDuel = null, slingshotCharge = 0, bhWarnCd = 0, universeCycle = 1;
const cam = { x: 0, y: 0 }; let zoom = 1, shake = 0, flash = 0, timeScale = 1, slowT = 0, shX = 0, shY = 0;
let gameTime = 0, realTime = 0, playTime = 0, satCountVal = 0, tidalInfo = null, bhPullInfo = null;
let attractors = [], lights = [];
const events = { fleet: 32, drop: 95, photoid: 48, foil: 145, meteor: 26, kilonova: 78, grb: 105, whiteHole: 95, darkWave: 75 };
const stats = { eaten: 0, maxKg: 0, maxName: '', dodgedDrop: 0, capturedTotal: 0, slingshots: 0, rocheEscapes: 0 };
const MAXF = 950, MAXP = 4600;
const mouse = { x: 0, y: 0, down: false, active: false };
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0, dx: 0, dy: 0, mag: 0, active: false };
let touchBoost = false, boostTouchId = null;
const keys = {};
const DEFAULT_L = [-0.6, -0.8, 0.82];

const hasTrait = (id) => playerTraits.indexOf(id) >= 0;
function recordDiet(b) {
  if (!b) return;
  if (b.kind === 'bh') diet.bh += 3;
  else if (b.kind === 'star' || b.kind === 'ns') diet.star += 2;
  else if (b.kind === 'gas' || b.kind === 'bd') diet.gas += 2;
  else if (b.style === 'ice' || b.style === 'ocean') diet.ice += 2;
  else if (b.style === 'lava') diet.lava += 2;
  else diet.rock += 1;
}
function awardTrait(lvl) {
  const pool = [];
  const add = (id, w) => { if (!hasTrait(id)) for (let i = 0; i < w; i++) pool.push(id); };
  if (lvl >= 2 && lvl <= 8) {
    add('ringed', 2 + Math.min(4, Math.floor(diet.ice / 2)));
    add('ironCore', 2 + Math.min(5, Math.floor(diet.rock / 3)));
    add('cryoGlide', 2 + Math.min(5, Math.floor(diet.ice / 2)));
  }
  if (lvl >= 4) {
    add('magnetosphere', 2 + Math.min(4, Math.floor(diet.gas / 2)));
    add('solarFlare', 2 + Math.min(5, Math.floor((diet.lava + diet.star) / 2)));
    add('deepWell', 2 + Math.min(4, Math.floor((diet.gas + diet.star) / 2)));
  }
  if (lvl >= 9) add('pulsarSpin', 3 + Math.min(4, Math.floor(diet.star / 2)));
  if (lvl >= 13) add('darkHalo', 5 + Math.min(4, diet.bh));
  if (!pool.length) return;
  const chosen = pick(pool);
  playerTraits.push(chosen);
  const tr = TRAITS[chosen];
  if (chosen === 'ringed' && player) {
    player.ring = true;
    if (!player.ringBands) { player.ringBands = []; for (let i = 0; i < 16; i++) player.ringBands.push(Math.random() < 0.15 ? 0.04 : rand(0.18, 0.62)); player.ringCol = '215,230,255'; }
    ringShield = 1;
  }
  updateTraitUI();
  showWarning(`🧬 特性觉醒 ${tr.icon}「${tr.name}」· ${tr.desc}`, 4.2, '#ffe08a');
  if (player) addPopup(player.x, player.y - player.R * 2.2, `${tr.icon} 觉醒：${tr.name}`, '#ffe48a', 16);
}
function updateTraitUI() {
  const el = $('traitRow'); if (!el) return;
  el.innerHTML = playerTraits.map((id) => `<span class="traitPill" title="${TRAITS[id].desc}">${TRAITS[id].icon}${TRAITS[id].name}</span>`).join('');
}

const viewRadius = () => Math.hypot(W, H) / 2 / zoom;
const w2sx = (x) => (x - cam.x) * zoom + W / 2 + shX;
const w2sy = (y) => (y - cam.y) * zoom + H / 2 + shY;
function sndPos(x, y) {
  const sx = w2sx(x), sy = w2sy(y);
  const d = Math.hypot(sx - W / 2, sy - H / 2) / MINWH;
  return { pan: clamp((sx - W / 2) / (W / 2), -1, 1) * 0.8, vol: d > 2.5 ? 0 : 1 / (1 + d * d * 2.5) };
}
function playerLevel(p) { return !p ? 0 : (p.kind === 'bh' ? 13 + p.stage : p.stage); }
function targetZoom() {
  if (!player) return 1;
  const p = player;
  let frac = 0.048;
  if (p.kind === 'rock') frac = 0.048 + p.stage * 0.0018;
  else if (p.kind === 'gas' || p.kind === 'bd') frac = 0.060 + (p.stage - 6) * 0.0025;
  else if (p.kind === 'star') frac = 0.072 + (p.stage - 9) * 0.0045;
  else if (p.kind === 'bh') frac = 0.056 + Math.min(p.stage, 6) * 0.0028;
  return MINWH * frac / p.R;
}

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
function scaleOf(b) {
  if (!b) return 0.35;
  const lvl = b.kind === 'bh' ? 14 + Math.min(b.stage, 6) : b.kind === 'ns' ? 13 : b.stage;
  return clamp(lvl / 14, 0, 1);
}
function impactFX(x, y, vx, vy, size, ratio, rgb, involvesPlayer, scale = 0.45) {
  addP({ type: 'flash', x, y, vx, vy, life: 0.5, max: 0.5, size: size * (3 + ratio * 6), rgb: [255, 230, 200] });
  sparks(x, y, vx, vy, Math.round(25 + ratio * 90), size * rand(3, 7), size * 0.12, 1, 1.4);
  smokeP(x, y, vx, vy, Math.round(8 + ratio * 26), size * 1.6, size * 0.6, rgb.map((c) => c * 0.6), 4);
  addRing(x, y, size * 0.4, size * (5 + ratio * 6), 1.3, size * 0.25, [255, 220, 180]);
  if (ratio > 0.3) addRing(x, y, size * 0.2, size * 3, 1.8, size * 0.5, [140, 180, 255]);
  const sp = sndPos(x, y);
  const near = involvesPlayer ? 1 : sp.vol;
  if (near > 0.03) {
    shake = Math.max(shake, (6 + ratio * 24) * near);
    if (involvesPlayer) { flash = Math.max(flash, ratio * 0.3); if (ratio > 0.35) { timeScale = 0.38; slowT = 0.4; } }
    AudioSys.impact(clamp(0.2 + ratio * 0.8 + (involvesPlayer ? 0.08 : 0), 0, 1), sp.pan, involvesPlayer ? 1 : sp.vol, scale);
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
  const p = player;
  const pLvl = playerLevel(p);
  const traitWell = hasTrait('deepWell') ? 1.22 : 1;
  const pPullScale = p ? (0.85 + Math.min(pLvl, 18) * 0.09) * traitWell * (overdriveT > 0 ? 1.35 : 1) * (1 + Math.min(combo, 15) * 0.015) : 1;
  for (let k = 0; k < list.length; k++) {
    const b = list[k]; if (b.dead) continue;
    let ax = 0, ay = 0;
    for (let j = 0; j < na; j++) {
      const a = attractors[j]; if (a === b || a.dead) continue;
      if (b.captured && a !== p) continue;
      const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy, s = a.R * 0.5, r2 = d2 + s * s;
      // Realistic mutual gravity (massive BH isn't dragged by a lighter planet/star!)
      let f = G * a.m / (r2 * Math.sqrt(r2));
      if (b.kind === 'bh' && a.kind !== 'bh') f *= 0.08;
      // Progressive gravity pull — STRICTLY NEVER pulls Black Holes (unless player is a larger BH) or heavier bodies!
      const canPullByPlayer = a.isPlayer && !b.captured && b.m < a.m * 0.38 && (b.kind !== 'bh' || (a.kind === 'bh' && a.m > b.m * 1.25));
      if (canPullByPlayer) {
        const pullLim = a.R * (a.kind === 'bh' ? 12.5 : a.kind === 'star' ? 9.8 : 7.0) * traitWell * (overdriveT > 0 ? 1.18 : 1);
        if (d2 < pullLim * pullLim) {
          const d = Math.sqrt(d2) || 1;
          const t = 1 - d / pullLim;
          const extra = a.R * (isFrag ? 3.2 : 1.25) * pPullScale * (0.28 + t * t * 1.65) / d;
          ax += dx * extra; ay += dy * extra;
          if (!isFrag) b._pulled = 1;
        }
      } else if (a.kind === 'bh' && b.m < a.m * 0.92) {
        // Non-player BH has a clean outer warning zone; strong pull only kicks in closer
        const bhLim = a.R * (b.isPlayer ? 8.5 : 10.5);
        if (d2 < bhLim * bhLim) {
          const d = Math.sqrt(d2) || 1;
          const t = 1 - d / bhLim;
          const extra = a.R * (b.isPlayer ? 2.1 : 2.8) * (0.18 + t * t * 2.6) / d;
          ax += dx * extra; ay += dy * extra;
        }
      }
      ax += dx * f; ay += dy * f;
      if (isFrag && a.kind === 'bh' && d2 < a.R * a.R * 72) {
        const k2 = Math.min(1, 0.52 * dt); b.vx += (a.vx - b.vx) * k2; b.vy += (a.vy - b.vy) * k2; if (b.hot < 0.95) b.hot = 0.95;
      }
    }
    // During Roche Limit tug-of-war, keep unrelated nearby bodies from barging in and ruining the duel
    if (!isFrag && rocheDuel && p && !p.dead && b !== p && b !== rocheDuel.host && !b.captured) {
      const dx = b.x - p.x, dy = b.y - p.y, d2 = dx * dx + dy * dy, safe = p.R * 9;
      if (d2 < safe * safe) {
        const d = Math.sqrt(d2) || 1;
        ax += (dx / d) * p.R * 7; ay += (dy / d) * p.R * 7;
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
  // Don't accidentally eat manually captured satellites unless harvesting them
  if ((A.isPlayer && B.captured && !B.harvest) || (B.isPlayer && A.captured && !A.harvest)) return;
  if (B.kind === 'bh' && A.kind !== 'bh') { const t = A; A = B; B = t; }
  if ((B.isPlayer || A.isPlayer) && player.invuln > 0 && !(A.isPlayer)) return;
  const involves = A.isPlayer || B.isPlayer;
  const ratio = B.m / A.m;
  if (A.isPlayer) recordDiet(B);
  if (A.kind === 'bh') {
    if (B.isPlayer) { startBHFall(A); return; }
    const mv = B.m * 0.92;
    A.vx = (A.m * A.vx + mv * B.vx) / (A.m + mv); A.vy = (A.m * A.vy + mv * B.vy) / (A.m + mv);
    A.setMass(A.m + mv);
    const mergedBH = B.kind === 'bh';
    addP({ type: 'flash', x: A.x, y: A.y, vx: A.vx, vy: A.vy, life: 0.75, max: 0.75, size: A.R * (2.5 + ratio * 9), rgb: mergedBH ? [185, 165, 255] : [255, 200, 150] });
    addRing(A.x, A.y, A.R * 1.1, A.R * (mergedBH ? 9 : 4.5), mergedBH ? 1.8 : 1.0, A.R * 0.18, mergedBH ? [190, 155, 255] : [255, 190, 140]);
    if (mergedBH) {
      // LIGO quadrupole gravitational wave ripples!
      addRing(A.x, A.y, A.R * 0.9, A.R * 6.5, 2.3, A.R * 0.25, [130, 210, 255]);
      if (A.isPlayer) { AudioSys.gwChirp(); addPopup(A.x, A.y - A.R * 2.0, `〰 黑洞并合 · 释放引力波！(LIGO Chirp)`, '#c6a4ff', 16); }
    } else if (A.isPlayer && B.kind === 'star') {
      A.energy = Math.min(100, A.energy + 25);
      addPopup(A.x, A.y - A.R * 1.6, '✦ 吞噬恒星 · 吸积盘耀斑！', '#ffd596', 15);
    } else if (A.isPlayer) {
      if (B.dyson) { A.energy = 100; A.setMass(A.m + B.m * 0.3); addPopup(A.x, A.y - A.R * 1.9, '✦ 吞噬戴森球 · 能量与质量暴涨！', '#ffe680', 16); }
      else addPopup(A.x, A.y - A.R * 1.5, `吞噬 ${nameOf(B)}`, '#ffd1a0');
    }
    if (A.isPlayer && A.stage >= 4 && B.stage >= 4 && mergedBH) {
      // Galaxy collision starburst!
      sparks(A.x, A.y, A.vx, A.vy, 75, A.R * 7, A.R * 0.2, 0.9, 1.8);
      addPopup(A.x, A.y - A.R * 2.4, '🌌 星系并合 · 触发恒星诞生的星暴！', '#9ee6ff', 17);
    }
    const sp = sndPos(A.x, A.y); if (sp.vol > 0.05 || involves) AudioSys.impact(clamp(0.35 + ratio, 0, 1), sp.pan, involves ? 0.95 : sp.vol * 0.7, scaleOf(A));
    kill(B, A, `坠入了「${nameOf(A)}」的事件视界`);
    return;
  }
  if (ratio < 0.08) {
    A.vx = (A.m * A.vx + B.m * B.vx) / (A.m + B.m); A.vy = (A.m * A.vy + B.m * B.vy) / (A.m + B.m);
    A.setMass(A.m + B.m);
    sparks(B.x, B.y, A.vx, A.vy, 10, B.R * 4, B.R * 0.3, 0.8, 0.8);
    if (A.isPlayer) { AudioSys.blip(combo, scaleOf(A)); }
    kill(B, A); return;
  }
  const eject = 0.24 + 0.34 * ratio, keep = B.m * (1 - eject);
  A.vx = (A.m * A.vx + keep * B.vx) / (A.m + keep); A.vy = (A.m * A.vy + keep * B.vy) / (A.m + keep);
  const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
  const cx = A.x + nx * A.R, cy = A.y + ny * A.R;
  A.setMass(A.m + keep);
  const vesc = Math.sqrt(2 * G * A.m / A.R);
  spawnFragments(cx, cy, A.vx, A.vy, B.m * eject, clamp(Math.round(10 + ratio * 38), 10, 42), vesc * 0.92, nx, ny, 1.35, B.rgb, 1);
  A.hot = Math.min(1, A.hot + ratio * 1.4);
  impactFX(cx, cy, A.vx, A.vy, B.R, ratio, B.rgb, involves, scaleOf(A));
  if (A.isPlayer) {
    if (B.dyson) { A.energy = 100; A.setMass(A.m + B.m * 0.3); addPopup(A.x, A.y - A.R * 1.9, '✦ 吞噬戴森球 · 收获高级文明恒星能！', '#ffe680', 16); }
    else addPopup(A.x, A.y - A.R * 1.4, `+${(keep / (A.m - keep) * 100).toFixed(0)}% 质量`, '#ffe3a8', 16);
  }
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
  for (const b of bodies) { b._t = 0; b._ta = null; b._roche = 0; }
  for (const a of attractors) {
    if (a.dead) continue;
    const k = a.kind === 'bh' ? 5.2 : a.kind === 'star' ? 2.1 : a.kind === 'ns' ? 12 : 2.55;
    const roche = a.R * k;
    for (const b of bodies) {
      if (b === a || b.dead || b.m > a.m * 0.25) continue;
      if (b.captured && a.isPlayer) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const outer = b.isPlayer && a.kind !== 'bh' ? roche * 1.95 + b.R : roche + b.R;
      if (dx > outer || dx < -outer || dy > outer || dy < -outer) continue;
      const d = Math.sqrt(dx * dx + dy * dy); if (d >= outer) continue;
      const inten = (roche + b.R) / Math.max(d, 1e-6);
      if (inten > b._t) { b._t = inten; b._ta = a; b._roche = roche; }
    }
  }
  tidalInfo = null;
  const prevDuel = rocheDuel;
  rocheDuel = null;
  for (const b of bodies) {
    if (b.dead) continue;
    if (b._t > 0) {
      const a = b._ta; b.stressAng = Math.atan2(a.y - b.y, a.x - b.x);
      if (b.isPlayer) playerTidal(b, a, b._roche, dt);
      else if (b._t >= 1) { b.stress += dt * 0.72 * b._t; if (b.stress >= 1) disrupt(b, a); }
    } else if (b.stress > 0) b.stress = Math.max(0, b.stress - dt * 0.55);
  }
  // Reward clean escape from a Roche Limit tug-of-war!
  if (prevDuel && !rocheDuel && state === 'play' && player && !player.dead && !prevDuel.host.dead) {
    const d = Math.hypot(player.x - prevDuel.host.x, player.y - prevDuel.host.y);
    if (d > prevDuel.roche * 1.85) {
      stats.rocheEscapes++;
      player.energy = Math.min(100, player.energy + 35);
      player.invuln = Math.max(player.invuln, 1.8);
      addPopup(player.x, player.y - player.R * 2, '✨ 成功挣脱洛希极限！(+35% 能量)', '#8cffd8', 16);
      AudioSys.levelUp();
    }
  }
}
function rocheCounterPush() {
  const p = player; if (!p || p.dead || state !== 'play') return false;
  const host = (rocheDuel && rocheDuel.host) || (bhPullInfo && bhPullInfo.bh);
  if (!host || host.dead) return false;
  const dx = p.x - host.x, dy = p.y - host.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  // Use captured satellites to ram-push the giant host away!
  const mySats = bodies.filter((b) => b.captured && !b.dead);
  const satBoost = mySats.length > 0;
  if (satBoost) {
    const ram = mySats[0];
    ram.captured = false; ram.sat = false; ram.dead = true;
    const kick = p.R * (hasTrait('pulsarSpin') ? 10.5 : 8.2);
    p.vx += ux * kick; p.vy += uy * kick;
    host.vx -= ux * kick * 0.45; host.vy -= uy * kick * 0.45;
    p.stress = Math.max(0, p.stress - 0.45);
    addRing(host.x + ux * host.R, host.y + uy * host.R, ram.R, host.R * 3.2, 1.1, ram.R * 0.45, [110, 245, 255]);
    sparks(host.x + ux * host.R, host.y + uy * host.R, -ux * kick, -uy * kick, 36, ram.R * 6, ram.R * 0.25, 1, 1.1);
    AudioSys.impact(0.65, 0, 0.85, scaleOf(p));
    showWarning('🛰️ 卫星舍身撞击推开巨星 · 动量反推脱离！', 2.2, '#7ff8ff');
    addPopup(p.x, p.y - p.R * 2, '卫星撞击反推！', '#7ff8ff', 16);
    return true;
  }
  // Emergency crust/plasma ejection recoil even without satellites!
  if (p.m > 2) {
    const shed = p.m * 0.03; p.setMass(p.m - shed);
    const kick = p.R * 6.0;
    p.vx += ux * kick; p.vy += uy * kick;
    p.stress = Math.max(0, p.stress - 0.28);
    spawnFragments(p.x - ux * p.R, p.y - uy * p.R, p.vx - ux * kick * 1.4, p.vy - uy * kick * 1.4, shed, 10, p.R * 3, -ux, -uy, 0.5, p.rgb, 1, 0.6);
    AudioSys.warp(0.5);
    showWarning('💨 紧急抛射外壳反推（质量 -3%）！', 1.6, '#ffd88a');
    return true;
  }
  return false;
}
function playerTidal(p, a, roche, dt) {
  if (p.invuln > 0) return;
  if (a.kind === 'bh') return; // Black hole has its own Slingshot & Event Horizon sequence!
  const resist = (hasTrait('ironCore') ? 0.68 : 1) * (hasTrait('darkHalo') ? 0.55 : 1);
  rocheDuel = { host: a, roche, inside: p._t >= 1, inten: p._t };
  if (p._t < 1) {
    // Tug-of-war zone BEFORE crossing Roche Limit — tense, playable, interactive!
    p.stress = Math.min(0.42, p.stress + dt * 0.25 * resist);
    // Automatic satellite ram assistance if player has satellites and gets very close
    if (p._t > 0.78) {
      const sat = bodies.find((b) => b.captured && !b.dead && (!b._ramCd || b._ramCd < realTime));
      if (sat) {
        sat._ramCd = realTime + 2.4;
        const dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy) || 1;
        a.vx -= (dx / d) * p.R * 1.8; a.vy -= (dy / d) * p.R * 1.8;
        p.vx += (dx / d) * p.R * 2.2; p.vy += (dy / d) * p.R * 2.2;
        addRing(a.x + (dx / d) * a.R, a.y + (dy / d) * a.R, sat.R, a.R * 2.2, 0.7, sat.R * 0.35, [110, 245, 255]);
        addPopup(sat.x, sat.y, '🛰️ 卫星撞击顶开主星！', '#8cf5ff', 13);
      }
    }
    return;
  }
  // Inside Roche Limit — active tidal shredding!
  tidalInfo = a;
  p.stress = Math.min(1.05, p.stress + dt * 0.42 * p._t * resist);
  const lost = p.m * 0.045 * p._t * resist * dt; p.setMass(p.m - lost);
  p.tidalAcc = (p.tidalAcc || 0) + lost;
  if (p.tidalAcc > p.m * 0.008) {
    const ux = Math.cos(p.stressAng), uy = Math.sin(p.stressAng), each = p.tidalAcc / 2;
    for (const s of [1, -1]) {
      const fx = p.x + ux * s * p.R * 1.1, fy = p.y + uy * s * p.R * 1.1;
      if (frags.length < MAXF) frags.push(new Body(each, fx, fy, p.vx + ux * s * p.R * 0.6 - uy * p.R * 0.3, p.vy + uy * s * p.R * 0.6 + ux * p.R * 0.3, { frag: true, rgb: p.rgb.slice(), hot: 0.85, nc: 0.8, life: 60 }));
    }
    p.tidalAcc = 0;
  }
  // If tidal stress hits 100%, trigger the full authentic Tidal Disruption Event!
  if (p.stress >= 1.0) startTidalBreakup(a);
}
function startTidalBreakup(host) {
  if (state !== 'play') return;
  const p = player; state = 'tidalBreakup';
  AudioSys.setTear(0); AudioSys.supernova(0.65);
  const dx = p.x - host.x, dy = p.y - host.y, ang = Math.atan2(dy, dx), dist = Math.max(Math.hypot(dx, dy), host.R * 1.5);
  const chunks = [];
  const isGas = p.kind === 'gas' || p.kind === 'bd', isStar = p.kind === 'star';
  const count = isStar ? 95 : isGas ? 85 : 58;
  for (let i = 0; i < count; i++) {
    const s = (i / (count - 1)) * 2 - 1;
    chunks.push({
      s, rOff: rand(-0.35, 0.35), size: rand(0.06, 0.24) * (1 - Math.abs(s) * 0.45),
      col: isStar ? p.rgb.slice() : isGas ? (Math.abs(s) < 0.25 ? [210, 180, 150] : p.rgb.slice()) : (Math.random() < 0.35 ? [255, 130, 50] : p.rgb.slice()),
      angOff: s * 0.14, speedMul: 1 + s * 0.42, hot: isStar ? 1 : rand(0.4, 1),
    });
  }
  tidalBreakup = {
    host, t: 0, dur: 5.2, ang, dist0: dist, pR: p.R, pKind: p.kind, pStyle: p.style,
    pRgb: p.rgb.slice(), hostName: nameOf(host), pName: nameOf(p), chunks, phaseIdx: -1,
  };
  document.getElementById('hud').classList.add('hidden');
  warnEl.classList.remove('show');
}
function updateTidalBreakup(dt) {
  const tb = tidalBreakup; if (!tb) return;
  tb.t += dt;
  const host = tb.host;
  tb.ang += dt * (0.9 + tb.t * 0.35);
  cam.x = lerp(cam.x, host.x + Math.cos(tb.ang) * tb.dist0 * 0.45, Math.min(1, dt * 3));
  cam.y = lerp(cam.y, host.y + Math.sin(tb.ang) * tb.dist0 * 0.45, Math.min(1, dt * 3));
  const tz = MINWH * 0.11 / Math.max(host.R, tb.pR * 2);
  zoom = lerp(zoom, tz, Math.min(1, dt * 1.8));
  shake = Math.max(shake, tb.t < 3.0 ? 8 * (1 - tb.t / 3.5) : 0);
  const isStar = tb.pKind === 'star', isGas = tb.pKind === 'gas' || tb.pKind === 'bd';
  const caps = isStar ? [
    [0.05, '洛希瓣溢出 · ROCHE LOBE OVERFLOW', '恒星外层等离子体冲破拉格朗日 L1 点，如炽热桥梁倾泻向主星'],
    [1.8, '潮汐瓦解耀斑 · TIDAL DISRUPTION EVENT', '整颗恒星被拉扯成螺旋炽热吸积流，亮度瞬间暴增数亿倍'],
    [3.5, '化作吸积盘余烬', `你的物质最终融入了「${tb.hostName}」的炽热吸积盘`],
  ] : isGas ? [
    [0.05, '大气剥离 · ATMOSPHERIC STRIPPING', '气态氢氦包层在强大潮汐力下被率先剥离，形成双极气尾'],
    [1.8, '致密岩核暴露与解体', '失去外层包裹的高压金属氢与岩核在潮汐剪切力下崩解'],
    [3.5, '星环诞生', `你的星体碎片沿轨道铺展，成为环绕「${tb.hostName}」的壮丽行星环`],
  ] : [
    [0.05, '超越刚体洛希极限 · CRUSTAL FRACTURE', '潮汐引力差超过岩石自身引力与抗拉强度，地壳裂开岩浆裂谷'],
    [1.8, '苏梅克-列维式碎片珍珠链', '星球沿引力梯度彻底解体，碎裂成一长串炽热翻滚的碎片带'],
    [3.5, '土星环的诞生原理', `碎片在轨道差速旋转中逐渐铺开，化作环绕「${tb.hostName}」的永恒行星环`],
  ];
  let pi = -1; for (let i = 0; i < caps.length; i++) if (tb.t >= caps[i][0]) pi = i;
  const el = $('introText');
  if (pi !== tb.phaseIdx) {
    tb.phaseIdx = pi; el.classList.remove('show');
    if (pi >= 0) setTimeout(() => { el.querySelector('.i1').textContent = caps[pi][1]; el.querySelector('.i2').textContent = caps[pi][2]; el.classList.add('show'); }, 80);
  }
  if (tb.t >= tb.dur) {
    el.classList.remove('show');
    const reason = `坠入「${tb.hostName}」的洛希极限 —— 被真实潮汐力瓦解为行星环碎片`;
    tidalBreakup = null;
    finishBHFall(reason);
  }
}
function drawTidalBreakup(t) {
  const tb = tidalBreakup; if (!tb) return;
  drawBackground(1);
  const host = tb.host;
  const hx = w2sx(host.x), hy = w2sy(host.y), hr = host.R * zoom;
  // Draw host celestial body
  if (host.kind === 'star') drawStar(host, hx, hy, hr, t);
  else if (host.kind === 'ns') drawPulsar(host, hx, hy, hr, t);
  else drawPlanet(host, hx, hy, hr);
  // Draw glowing Roche Limit circle
  ctx.save(); ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(255,155,85,0.45)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(hx, hy, tb.dist0 * zoom * 1.15, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  // Stage 1: fracturing planet/star core fades out as Stage 2/3 tidal stream spreads into a ring!
  const p1 = smooth(0, 1.8, tb.t), p2 = smooth(1.3, 4.5, tb.t);
  const px = hx + Math.cos(tb.ang) * tb.dist0 * zoom * (1 - p2 * 0.25);
  const py = hy + Math.sin(tb.ang) * tb.dist0 * zoom * (1 - p2 * 0.25);
  const pr = tb.pR * zoom;
  if (p1 < 0.92 && player) {
    ctx.save(); ctx.globalAlpha = 1 - p1;
    player.stress = 0.6 + p1 * 2.2; player.stressAng = Math.atan2(hy - py, hx - px);
    if (tb.pKind === 'star') drawStar(player, px, py, pr * (1 - p1 * 0.35), t);
    else drawPlanet(player, px, py, pr * (1 - p1 * 0.35));
    // Glowing magma fracture cracks across rocky planet
    if (tb.pKind === 'rock') {
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,130,45,${p1})`; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6 + tb.ang;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * pr * 1.1, py + Math.sin(a) * pr * 1.1); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }
  // Stage 2 & 3: Tidal pearl-string chunks spreading along differential Keplerian orbits into a ring!
  ctx.save();
  for (const ch of tb.chunks) {
    const spreadAng = tb.ang + ch.angOff * (1 + p2 * 18 * ch.speedMul) + ch.s * p2 * 2.6;
    const rad = tb.dist0 * zoom * (1 + ch.rOff * 0.14 * (1 + p2 * 1.2) - p2 * 0.18 + ch.s * 0.08 * p2);
    const cx = hx + Math.cos(spreadAng) * rad, cy = hy + Math.sin(spreadAng) * rad;
    const cr = Math.max(1.2, pr * ch.size * (1 - p2 * 0.25));
    ctx.globalCompositeOperation = 'lighter';
    const gs = cr * (3.5 + ch.hot * 3.5);
    ctx.globalAlpha = 0.5 + 0.45 * ch.hot;
    ctx.drawImage(heatSpr(clamp(ch.hot * (1 - p2 * 0.35), 0.1, 1)), cx - gs / 2, cy - gs / 2, gs, gs);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.92;
    ctx.fillStyle = rgbs(ch.col);
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, TAU); ctx.fill();
  }
  ctx.restore(); ctx.globalAlpha = 1;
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
function maxCapturedSats() { return clamp(6 + Math.floor(playerLevel(player) / 3) + (hasTrait('magnetosphere') ? 2 : 0), 6, 14); }
function captureSatellites() {
  const p = player; if (!p || p.dead || state !== 'play') return;
  // If in Roche Limit tug-of-war or Black Hole suction danger, trigger emergency Satellite Ram-Push!
  if ((rocheDuel || bhPullInfo) && rocheCounterPush()) return;
  if (captureCd > 0) { showWarning(`引力捕获充能中 (${captureCd.toFixed(1)}s)`, 0.8, '#8fd8ff'); return; }
  captureCd = hasTrait('deepWell') ? 1.55 : 2.2;
  const capR = p.R * (hasTrait('deepWell') ? 15.2 : 12.5);
  addRing(p.x, p.y, p.R * 1.1, capR * 1.4, 0.85, p.R * 0.16, [90, 235, 255]);
  addRing(p.x, p.y, p.R * 0.9, capR * 0.95, 1.0, p.R * 0.1, [160, 255, 220]);
  AudioSys.capture();
  let cur = 0; for (const b of bodies) if (b.captured && !b.dead) cur++;
  const capMax = maxCapturedSats();
  const cands = [];
  for (const b of bodies) {
    if (b === p || b.dead || b.captured) continue;
    if (b.kind === 'bh' && p.kind !== 'bh') continue;
    if (b.m >= p.m * 0.36) continue;
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < capR && d > p.R * 1.15) cands.push({ b, d });
  }
  cands.sort((a, b) => a.d - b.d);
  let added = 0;
  for (const item of cands) {
    if (cur >= capMax) break;
    const b = item.b;
    b.captured = true; b.sat = true; b.harvest = false; b.trail = b.trail || [];
    const dx = b.x - p.x, dy = b.y - p.y, d = item.d || p.R * 3;
    const cross = dx * (b.vy - p.vy) - dy * (b.vx - p.vx);
    b.orbitDir = cross >= 0 ? 1 : -1;
    b.orbitR = clamp(d, p.R * (2.6 + (cur % 5) * 0.85), p.R * 8.5);
    const tx = -dy / d * b.orbitDir, ty = dx / d * b.orbitDir;
    const vOrb = Math.sqrt(G * p.m / b.orbitR) * 1.05;
    b.vx = p.vx + tx * vOrb; b.vy = p.vy + ty * vOrb;
    b.fireCd = rand(0.4, 1.2);
    sparks(b.x, b.y, p.vx, p.vy, 14, b.R * 3, b.R * 0.25, 0.5, 0.7);
    cur++; added++; stats.capturedTotal++;
  }
  if (added > 0) {
    addPopup(p.x, p.y - p.R * 1.8, `✦ 捕获 ${added} 颗战斗卫星 (${cur}/${capMax})`, '#7ff5ff', 15);
  } else if (cur >= capMax) {
    showWarning(`卫星编队已满 (${cur}/${capMax}) · 按 E / 收割可吸收`, 1.8, '#ffe08a');
  } else {
    showWarning('附近暂无可捕获的小天体，靠近小星球后再试', 1.6, '#9fe0ff');
  }
}
function satellites(dt) {
  const p = player; if (!p || p.dead) return;
  satTimer -= dt; const check = satTimer <= 0; if (check) satTimer = 0.2;
  let count = 0, slotIdx = 0;
  for (const b of bodies) {
    if (b === p || b.dead) continue;
    const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (b.captured) {
      if (b.m >= p.m * 0.65) { b.captured = false; b.sat = false; continue; }
      b.sat = true; if (!b.trail) b.trail = [];
      if (!b.harvest) {
        // Persistent dynamic elliptical orbit that adapts smoothly as player accelerates
        const desiredR = clamp(Math.max(b.orbitR, p.R * (2.7 + (slotIdx % 6) * 0.78)), p.R * 2.5, p.R * 9.5);
        b.orbitR = lerp(b.orbitR || desiredR, desiredR, Math.min(1, dt * 1.2));
        const ux = dx / d, uy = dy / d, tx = -uy * b.orbitDir, ty = ux * b.orbitDir;
        const vOrb = Math.max(Math.sqrt(G * p.m / Math.max(d, p.R * 2)), p.R * (2.6 + (slotIdx % 3) * 0.35));
        const tvx = p.vx + tx * vOrb - ux * clamp((d - b.orbitR) * 1.65, -p.R * 6, p.R * 6);
        const tvy = p.vy + ty * vOrb - uy * clamp((d - b.orbitR) * 1.65, -p.R * 6, p.R * 6);
        const follow = Math.min(1, dt * 2.8);
        b.vx += (tvx - b.vx) * follow; b.vy += (tvy - b.vy) * follow;
        // Soft safety repulsion if too close to player surface so captured moons don't get eaten by mistake
        if (d < p.R * 1.9 + b.R) {
          const push = (p.R * 1.9 + b.R - d) * 6 * dt;
          b.vx += ux * push; b.vy += uy * push;
        }
        // Combat: satellite fires kinetic/plasma bolts at nearby enemies & threats!
        b.fireCd -= dt;
        if (b.fireCd <= 0) {
          b.fireCd = rand(1.1, 1.8) * (hasTrait('pulsarSpin') ? 0.65 : 1);
          fireSatWeapon(b, p);
        }
      }
      slotIdx++;
    } else if (check) {
      if (b.m < p.m * 0.25 && d < p.R * 36) { const dvx = b.vx - p.vx, dvy = b.vy - p.vy; b.sat = 0.5 * (dvx * dvx + dvy * dvy) - G * p.m / d < 0; }
      else b.sat = false;
      if (b.sat && !b.trail) b.trail = []; if (!b.sat) { b.trail = null; b.harvest = false; }
    }
    if (b.sat) {
      count++; b.trailT = (b.trailT || 0) - dt;
      if (b.trailT <= 0) { b.trailT = 0.055; b.trail.push(dx, dy); if (b.trail.length > 220) b.trail.splice(0, 2); }
    }
    if (b.harvest) {
      const f = Math.min(1, 3.2 * dt);
      b.vx += (p.vx - b.vx) * f; b.vy += (p.vy - b.vy) * f;
      const pull = p.R * 9.5 * dt / d; b.vx -= dx * pull; b.vy -= dy * pull;
    } else if (!b.sat && !b.captured && b.m < p.m * 0.2 && d < p.R * 15) {
      const f = Math.min(1, 0.28 * dt);
      b.vx += (p.vx - b.vx) * f; b.vy += (p.vy - b.vy) * f;
    }
  }
  satCountVal = count;
  updateSatBolts(dt);
}
function fireSatWeapon(sat, p) {
  const range = p.R * 16;
  let best = null, bestScore = 1e18, bestType = null;
  // Priority 1: hostile ships & Droplet
  for (const s of ships) {
    if (s.dead || (s.type === 'ship' && !s.hostile) || s.type === 'photoid') continue;
    const d = Math.hypot(s.x - sat.x, s.y - sat.y);
    if (d < range && d * 0.5 < bestScore) { best = s; bestScore = d * 0.5; bestType = 'ship'; }
  }
  // Priority 2: nearby non-captured celestial bodies
  if (!best) {
    for (const o of bodies) {
      if (o === p || o === sat || o.dead || o.captured) continue;
      if (o.kind === 'bh' && p.kind !== 'bh') continue;
      const d = Math.hypot(o.x - sat.x, o.y - sat.y);
      if (d < range && d < bestScore) { best = o; bestScore = d; bestType = 'body'; }
    }
  }
  if (!best) return;
  const dx = best.x - sat.x, dy = best.y - sat.y, d = Math.hypot(dx, dy) || 1;
  const spd = p.R * 22;
  satBolts.push({
    x: sat.x, y: sat.y, vx: dx / d * spd + sat.vx * 0.2, vy: dy / d * spd + sat.vy * 0.2,
    target: best, targetType: bestType, power: Math.max(sat.m * 0.45, p.m * 0.035),
    life: 1.0, size: Math.max(sat.R * 0.35, p.R * 0.08), rgb: sat.kind === 'star' ? sat.rgb : [110, 235, 255],
  });
  const sp = sndPos(sat.x, sat.y);
  if (sp.vol > 0.1) AudioSys.satShot(sp.pan, sp.vol * 0.45);
}
function updateSatBolts(dt) {
  const p = player;
  for (const b of satBolts) {
    b.life -= dt;
    if (b.life <= 0) { b.dead = true; continue; }
    // gentle tracking
    if (b.target && !b.target.dead) {
      const dx = b.target.x - b.x, dy = b.target.y - b.y, d = Math.hypot(dx, dy) || 1;
      const spd = Math.hypot(b.vx, b.vy) || (p ? p.R * 20 : 100);
      b.vx = lerp(b.vx, dx / d * spd, Math.min(1, dt * 6));
      b.vy = lerp(b.vy, dy / d * spd, Math.min(1, dt * 6));
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.target && !b.target.dead) {
      const hitR = (b.target.R || b.target.size || 4) + b.size * 1.4;
      const dx = b.target.x - b.x, dy = b.target.y - b.y;
      if (dx * dx + dy * dy < hitR * hitR) {
        b.dead = true;
        if (b.targetType === 'ship') {
          if (b.target.type === 'ship') {
            b.target.dead = true; stats.eaten++;
            sparks(b.target.x, b.target.y, 0, 0, 22, b.size * 12, b.size * 0.5, 1, 0.9);
            if (p && !p.dead) p.setMass(p.m * 1.015);
            addPopup(b.target.x, b.target.y, '卫星击毁敌舰！', '#8cf5ff', 13);
          } else if (b.target.type === 'drop') {
            // Deflect droplet slightly!
            b.target.dir += rand(-0.35, 0.35);
            sparks(b.target.x, b.target.y, b.target.vx * 0.2, b.target.vy * 0.2, 16, b.size * 10, b.size * 0.4, 1, 0.7);
            addPopup(b.target.x, b.target.y, '卫星干扰水滴弹道！', '#8cf5ff', 12);
          }
        } else {
          const t = b.target;
          const dmg = Math.min(t.m * 0.16, Math.max(b.power, t.m * 0.06));
          t.setMass(t.m - dmg); t.hot = Math.min(1, t.hot + 0.5);
          spawnFragments(b.x, b.y, t.vx, t.vy, dmg * 0.95, randi(4, 8), Math.max(t.R * 2.2, p ? p.R * 1.8 : 40), -b.vx, -b.vy, 1.2, t.rgb, 1, 0.25);
          sparks(b.x, b.y, t.vx, t.vy, 12, t.R * 3, b.size * 0.45, 1, 0.65);
          if (t.m < (p ? p.m * 0.012 : 0.2)) {
            shatter(t, b.vx, b.vy, t.R * 3);
            addPopup(t.x, t.y, '卫星击碎目标！', '#ffe69a', 13);
          }
        }
      }
    }
  }
  satBolts = satBolts.filter((b) => !b.dead);
}

// ============================================================ spawning
function countActiveBHs() { let c = 0; for (const b of bodies) if (!b.dead && !b.isPlayer && b.kind === 'bh') c++; return c; }
function spawnBody(vr, near) {
  const p = player, P = p.m, lvl = playerLevel(p);
  const sp = Math.hypot(p.vx, p.vy);
  const a = (sp > p.R * 0.5 && Math.random() < 0.62) ? Math.atan2(p.vy, p.vx) + rand(-1.25, 1.25) : rand(0, TAU);
  const dist = near ? rand(vr * 0.45, vr * 2.3) : rand(vr * 1.12, vr * 2.3);
  const x = p.x + Math.cos(a) * dist, y = p.y + Math.sin(a) * dist;
  const r = Math.random(); let lr;
  if (lvl >= 9) {
    if (r < 0.54) lr = rand(-1.65, -0.68); else if (r < 0.86) lr = rand(-0.68, -0.14); else lr = rand(0.08, 0.65);
  } else {
    if (r < 0.60) lr = rand(-2.0, -0.72); else if (r < 0.86) lr = rand(-0.72, -0.14); else lr = rand(0.08, 0.68);
  }
  let m = P * Math.pow(10, lr); const o = {};
  // Strict cap on rogue Black Holes so Brown Dwarf / Star era is never flooded!
  const curBH = countActiveBHs();
  const maxBH = lvl >= 13 ? 4 : lvl >= 11 ? 2 : lvl >= 8 ? 1 : 0;
  const bhChance = lvl >= 13 ? 0.14 : lvl >= 11 ? 0.045 : lvl >= 8 ? 0.025 : 0;
  if (!near && curBH < maxBH && bhChance > 0 && Math.random() < bhChance) {
    o.kind = 'bh';
    if (lvl >= 13) m = P * (Math.random() < 0.62 ? rand(0.22, 0.82) : rand(1.35, 3.2));
    else m = Math.max(P * rand(1.8, 3.6), 9e5); // Always heavier than pre-BH player (real physics!)
  } else if (lvl >= 7 && Math.random() < 0.045) {
    o.kind = 'ns'; m = P * rand(0.7, 1.8);
  }
  // Pre-BH era: keep giant stars as Red Supergiants instead of accidentally turning them into extra BHs!
  if (m >= SN_MASS && !o.kind) {
    if (lvl >= 13 && curBH < maxBH) o.kind = 'bh';
    else m = Math.min(m, SN_MASS * 0.92);
  }
  if (near && m > P * 0.85) { m = P * rand(0.08, 0.5); delete o.kind; }
  if (!o.kind && lvl >= 8 && lvl <= 14 && stageOf(m) >= 9 && Math.random() < 0.12) o.dyson = true;
  const spd = p.R * rand(0.1, 0.8), va = rand(0, TAU);
  let vx = p.vx * 0.25 + Math.cos(va) * spd, vy = p.vy * 0.25 + Math.sin(va) * spd;
  if (m > P && o.kind !== 'bh' && Math.random() < 0.35) { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); vx = dx / d * p.R * 0.55; vy = dy / d * p.R * 0.55; }
  const b = new Body(m, x, y, vx, vy, o); bodies.push(b);
  if (b.kind === 'bh' && lvl < 13 && bhWarnCd <= 0) {
    bhWarnCd = 18;
    showWarning('⚠ 远方深空探测到流浪黑洞 · 切勿贸然驶入紫色视界区', 3.6, '#c48eff');
  }
  if ((b.kind === 'star' && Math.random() < 0.78) || (b.kind === 'gas' && Math.random() < 0.52) || (b.kind === 'bh' && Math.random() < 0.5) || (b.kind === 'rock' && b.stage >= 3 && Math.random() < 0.28)) spawnSystem(b);
  return b;
}
function spawnSystem(h) {
  const n = randi(2, h.kind === 'star' ? 5 : h.kind === 'bh' ? 4 : 3);
  let d = h.R * (h.kind === 'bh' ? 6.5 : rand(3.0, 4.0));
  const dir = Math.random() < 0.85 ? 1 : -1;
  const pLvl = playerLevel(player);
  for (let i = 0; i < n; i++) {
    let m = h.m * Math.pow(10, rand(-2.6, -1.1));
    const asBH = m >= SN_MASS && pLvl >= 13 && countActiveBHs() < 4;
    if (m >= SN_MASS && !asBH) m = SN_MASS * 0.85;
    const a = rand(0, TAU), v = Math.sqrt(G * h.m / d) * rand(0.97, 1.03);
    const b = new Body(m, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, h.vx - Math.sin(a) * v * dir, h.vy + Math.cos(a) * v * dir, asBH ? { kind: 'bh' } : {});
    bodies.push(b); d = d * rand(1.38, 1.75) + b.R * 2.8;
  }
}
function spawnEnergy(vr, near) {
  const p = player, a = rand(0, TAU), dist = near ? rand(vr * 0.15, vr * 2.3) : rand(vr * 1.02, vr * 2.3);
  const f = new Body(p.m * rand(0.004, 0.012), p.x + Math.cos(a) * dist, p.y + Math.sin(a) * dist, rand(-1, 1) * p.R * 0.2, rand(-1, 1) * p.R * 0.2, { frag: true, energy: true, rgb: [120, 220, 255], life: 1e9 });
  frags.push(f);
}
function spawnUpdate() {
  const p = player; if (!p) return; const vr = viewRadius(), lim2 = vr * vr * 11.5;
  const lvl = playerLevel(p);
  let nb = 0;
  for (const b of bodies) {
    if (b === p || b.dead) continue;
    const dx = b.x - p.x, dy = b.y - p.y;
    if (!b.sat && !b.captured && dx * dx + dy * dy > lim2) { b.dead = true; continue; }
    nb++;
  }
  const wantBodies = lvl >= 13 ? 92 : lvl >= 9 ? 82 : 60;
  const wantEnergy = lvl >= 9 ? 90 : 72;
  if (state === 'play') { let t = 0; while (nb < wantBodies && t < 4) { spawnBody(vr, false); nb++; t++; } }
  let ne = 0; for (const f of frags) if (f.energy && !f.dead) ne++;
  let t2 = 0; while (ne < wantEnergy && t2 < 5 && frags.length < MAXF) { spawnEnergy(vr, false); ne++; t2++; }
}
function updateFrags(dt) {
  const p = player, alive = p && !p.dead, vr = viewRadius(), lim2 = vr * vr * 12.25;
  const lvl = playerLevel(p);
  const pullMul = (1 + Math.min(lvl, 16) * 0.08) * (hasTrait('ringed') ? 1.22 : 1) * (hasTrait('deepWell') ? 1.18 : 1) * (overdriveT > 0 ? 1.28 : 1);
  for (const f of frags) {
    if (f.dead) continue;
    f.life -= dt; if (f.nc > 0) f.nc -= dt; if (f.hot > 0) f.hot *= Math.exp(-0.45 * dt);
    if (alive && f.nc <= 0) {
      const dx = p.x - f.x, dy = p.y - f.y, d2 = dx * dx + dy * dy, lim = p.R * 6.5 * pullMul;
      if (d2 < lim * lim) { const d = Math.sqrt(d2) || 1, k = p.R * 2.8 * pullMul * (1 - d / lim) * dt / d; f.vx += dx * k; f.vy += dy * k; }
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
  ships.push({
    type: 'drop', x: p.x + Math.cos(a) * vr * 1.45, y: p.y + Math.sin(a) * vr * 1.45,
    vx: 0, vy: 0, size: p.R * 0.28, phase: 'wait', wait: 2.0, aimT: 0, dashT: 0, recT: 0,
    t: 0, passes: 0, hitsPlayer: 0, trail: [], hitCd: 0, dir: a + Math.PI, lockLocked: false,
  });
  showWarning('⚠ 强互作用力探测器「水滴」来袭 · 注意瞄准红线走位躲避！', 4.5, '#ff7a6a');
  AudioSys.alarm();
}
function startMeteorStorm() {
  const p = player, vr = viewRadius(), a = rand(0, TAU), n = randi(16, 24);
  const cx = p.x + Math.cos(a) * vr * 1.6, cy = p.y + Math.sin(a) * vr * 1.6;
  const dir = a + Math.PI + rand(-0.28, 0.28), dx = Math.cos(dir), dy = Math.sin(dir), px = -dy, py = dx;
  for (let i = 0; i < n; i++) {
    const spread = rand(-vr * 0.85, vr * 0.85), lag = rand(0, vr * 0.9);
    const spd = p.R * rand(4.5, 8.2);
    const m = p.m * rand(0.025, 0.09);
    const b = new Body(m, cx + px * spread - dx * lag, cy + py * spread - dy * lag, dx * spd, dy * spd, { rgb: pick([[130, 210, 255], [255, 195, 115], [190, 230, 255]]) });
    b.hot = 0.75; bodies.push(b);
  }
  showWarning('☄ 富矿彗星风暴正在掠过星域 · 把握发育良机！', 3.6, '#8fe8ff');
  AudioSys.warp(0.45);
}
function startKilonova() {
  const p = player, vr = viewRadius(), a = rand(0, TAU);
  const x = p.x + Math.cos(a) * vr * 0.85, y = p.y + Math.sin(a) * vr * 0.85;
  kilonovas.push({ x, y, sep: p.R * 3.8, ang: rand(0, TAU), t: 0, dur: 3.6, baseR: p.R, baseM: p.m });
  showWarning('✧ 观测到双中子星螺旋并合 · 千新星即将爆发！', 4.0, '#ffd478');
  AudioSys.collapse();
}
function startGRB() {
  const p = player, vr = viewRadius(), a = rand(0, TAU);
  const off = rand(-0.35, 0.35) * vr;
  const cx = p.x - Math.sin(a) * off, cy = p.y + Math.cos(a) * off;
  grbs.push({ cx, cy, ang: a, width: p.R * 2.2, t: 0, warnDur: 3.0, fireDur: 1.9, hitCd: 0 });
  showWarning('☢ 伽马射线暴预警 · 立即离开高能光束通道！', 3.4, '#7af5ff');
  AudioSys.alarm();
}
function spawnWhiteHole() {
  const p = player, vr = viewRadius(), a = rand(0, TAU);
  const x = p.x + Math.cos(a) * vr * 0.95, y = p.y + Math.sin(a) * vr * 0.95;
  whiteHoles.push({ x, y, r: p.R * 0.95, t: 0, life: 24, emitT: 0 });
  showWarning('✦ 时空异常 · 附近出现「白洞喷发」，吞噬可获 5 秒引力过载', 4.0, '#b8f4ff');
  AudioSys.levelUp();
}
function startDarkEnergyWave() {
  const p = player, vr = viewRadius(), a = rand(0, TAU);
  const x = p.x + Math.cos(a) * vr * 1.1, y = p.y + Math.sin(a) * vr * 1.1;
  darkWaves.push({ x, y, r: p.R * 1.5, maxR: vr * 1.75, speed: p.R * 2.4, t: 0, life: 14 });
  showWarning('🌌 暗能量真空膨胀波 · 贴近边缘可借势加速！', 3.6, '#c699ff');
  AudioSys.warp(0.5);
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
  foils.push({ x: p.x + Math.cos(a) * vr * 0.9, y: p.y + Math.sin(a) * vr * 0.9, r: 0, grow: p.R * 1.15, t: 0, life: 44, smears: [] });
  showWarning('⚠ 二向箔 —— 空间正在跌落至二维，快逃！', 5, '#9fe0ff');
  AudioSys.foil();
}
function updateEvents(dt) {
  const p = player; if (!p || p.dead) return;
  const st = playerLevel(p);
  events.fleet -= dt; if (events.fleet <= 0) { if (st >= 2 && st < 14) spawnFleet(); events.fleet = rand(45, 76); }
  events.meteor -= dt; if (events.meteor <= 0) { if (st >= 1) startMeteorStorm(); events.meteor = rand(42, 70); }
  events.whiteHole -= dt; if (events.whiteHole <= 0) { if (st >= 3) spawnWhiteHole(); events.whiteHole = rand(105, 155); }
  events.kilonova -= dt; if (events.kilonova <= 0) { if (st >= 5) startKilonova(); events.kilonova = rand(80, 125); }
  events.drop -= dt; if (events.drop <= 0) { if (st >= 4 && st < 17) startDroplet(); events.drop = rand(110, 165); }
  events.grb -= dt; if (events.grb <= 0) { if (st >= 8) startGRB(); events.grb = rand(90, 138); }
  events.photoid -= dt; if (events.photoid <= 0) { const ok = st >= 9 && st < 15 && photoidStrike(); events.photoid = ok ? rand(60, 95) : 12; }
  events.foil -= dt; if (events.foil <= 0) { if (st >= 10) startFoil(); events.foil = rand(165, 240); }
  events.darkWave -= dt; if (events.darkWave <= 0) { if (st >= 14) startDarkEnergyWave(); events.darkWave = rand(55, 88); }
}
function updateExtraEvents(dt) {
  const p = player, alive = p && !p.dead;
  // Kilonova (binary neutron star merger)
  for (const k of kilonovas) {
    k.t += dt;
    const f = clamp(k.t / k.dur, 0, 1);
    k.ang += dt * (4 + f * f * 26);
    k.sep = k.baseR * 3.8 * (1 - f * 0.92);
    if (Math.random() < 0.25) addRing(k.x, k.y, k.sep * 0.6, k.baseR * (6 + f * 6), 1.1, k.baseR * 0.14, [190, 150, 255]);
    if (k.t >= k.dur) {
      k.dead = true;
      addP({ type: 'flash', x: k.x, y: k.y, vx: 0, vy: 0, life: 2.0, max: 2.0, size: k.baseR * 28, rgb: [255, 230, 140] });
      addRing(k.x, k.y, k.baseR, k.baseR * 15, 1.8, k.baseR * 0.55, [255, 220, 120]);
      addRing(k.x, k.y, k.baseR * 0.8, k.baseR * 10, 2.4, k.baseR * 0.7, [195, 145, 255]);
      spawnFragments(k.x, k.y, 0, 0, k.baseM * 0.85, 42, k.baseR * 5.5, 0, 0, Math.PI, [255, 210, 95], 1, 0.35);
      const sp = sndPos(k.x, k.y);
      if (sp.vol > 0.04) { AudioSys.supernova(Math.max(0.35, sp.vol * 0.8)); shake = Math.max(shake, 24 * sp.vol); }
      addPopup(k.x, k.y - k.baseR * 2.5, '✦ 千新星爆发 · 抛射大量重元素碎片！', '#ffe288', 16);
    }
  }
  kilonovas = kilonovas.filter((k) => !k.dead);
  // Gamma-Ray Burst
  for (const g of grbs) {
    g.t += dt; g.hitCd = Math.max(0, g.hitCd - dt);
    const firing = g.t >= g.warnDur && g.t < g.warnDur + g.fireDur;
    if (firing && !g.firedSnd) {
      g.firedSnd = true; AudioSys.grb(); shake = Math.max(shake, 22); flash = Math.max(flash, 0.25);
    }
    if (firing) {
      const ux = Math.cos(g.ang), uy = Math.sin(g.ang), nx = -uy, ny = ux;
      for (const b of bodies) {
        if (b.dead) continue;
        const perp = Math.abs((b.x - g.cx) * nx + (b.y - g.cy) * ny);
        if (perp > g.width + b.R * 0.6) continue;
        if (b.isPlayer) {
          if (alive && p.invuln <= 0 && g.hitCd <= 0) {
            g.hitCd = 0.75;
            const loss = p.m * 0.1; p.setMass(p.m - loss);
            spawnFragments(p.x, p.y, p.vx, p.vy, loss * 0.85, 16, p.R * 3, nx, ny, 1.2, p.rgb, 1, 0.5);
            impactFX(p.x, p.y, p.vx, p.vy, p.R, 0.5, [140, 245, 255], true);
            showWarning('☢ 被伽马射线暴灼伤 · 损失 10% 质量！', 1.8, '#7af5ff');
          }
        } else if (b.kind !== 'bh' && !b.captured) {
          shatter(b, ux, uy, p ? p.R * 4 : 80);
        }
      }
    }
    if (g.t >= g.warnDur + g.fireDur + 0.5) g.dead = true;
  }
  grbs = grbs.filter((g) => !g.dead);
  // White Hole (Balanced 5s Gravity Overdrive buff — controlled, not screen-wiping!)
  for (const wh of whiteHoles) {
    wh.t += dt; wh.emitT -= dt;
    if (wh.emitT <= 0 && frags.length < MAXF && p) {
      wh.emitT = 0.34;
      const a = rand(0, TAU), spd = wh.r * rand(2.2, 4.5);
      frags.push(new Body(p.m * 0.008, wh.x + Math.cos(a) * wh.r, wh.y + Math.sin(a) * wh.r, Math.cos(a) * spd, Math.sin(a) * spd, { frag: true, energy: true, rgb: [180, 245, 255], life: 20 }));
    }
    if (alive && Math.hypot(p.x - wh.x, p.y - wh.y) < p.R + wh.r * 1.2) {
      wh.dead = true;
      overdriveT = 5.0; p.energy = 100; p.setMass(p.m * 1.04);
      addRing(p.x, p.y, p.R, p.R * 7, 1.1, p.R * 0.25, [150, 245, 255]);
      flash = Math.max(flash, 0.25); AudioSys.levelUp();
      showWarning('⚡ 白洞引力过载 5s · 移速与吸力小幅增强 · 无限能量', 3.0, '#7ff8ff');
      addPopup(p.x, p.y - p.R * 2, '+4% 质量 · 5s 引力过载', '#9fffff', 16);
    }
    if (wh.t > wh.life) wh.dead = true;
  }
  whiteHoles = whiteHoles.filter((w) => !w.dead);
  // Dark Energy Expansion Wave (post-Black-Hole cosmic event)
  for (const dw of darkWaves) {
    dw.t += dt; dw.r += dw.speed * dt;
    if (alive) {
      const dx = p.x - dw.x, dy = p.y - dw.y, d = Math.hypot(dx, dy) || 1;
      // Riding the wave rim gives a smooth dark-energy speed surf boost!
      if (Math.abs(d - dw.r) < p.R * 2.5) {
        p.vx += (dx / d) * p.R * 2.4 * dt; p.vy += (dy / d) * p.R * 2.4 * dt;
        p.energy = Math.min(100, p.energy + 20 * dt);
      }
    }
    for (const b of bodies) {
      if (b.dead || b.isPlayer || b.captured) continue;
      const dx = b.x - dw.x, dy = b.y - dw.y, d = Math.hypot(dx, dy) || 1;
      if (Math.abs(d - dw.r) < b.R * 3 + (p ? p.R * 1.5 : 30)) {
        b.vx += (dx / d) * (p ? p.R * 1.8 : 40) * dt; b.vy += (dy / d) * (p ? p.R * 1.8 : 40) * dt;
      }
    }
    if (dw.t > dw.life || dw.r > dw.maxR) dw.dead = true;
  }
  darkWaves = darkWaves.filter((w) => !w.dead);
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
          if (hasTrait('magnetosphere')) {
            sparks(tx, ty, p.vx, p.vy, 8, p.R * 1.5, p.R * 0.05, 0.6, 0.45);
          } else {
            const loss = p.m * 0.004 * (hasTrait('ironCore') ? 0.68 : 1); p.setMass(p.m - loss);
            if (frags.length < MAXF) frags.push(new Body(loss, tx, ty, p.vx - dx / d * p.R, p.vy - dy / d * p.R, { frag: true, rgb: p.rgb.slice(), hot: 1, nc: 0.8, life: 40 }));
            sparks(tx, ty, p.vx, p.vy, 12, p.R * 1.5, p.R * 0.05, 1, 0.6);
          }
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
  const baseR = alive ? p.R : s.size * 3.5;
  const dashSpeed = baseR * 13.5;
  if (s.phase === 'wait') {
    s.wait -= dt;
    if (alive) {
      // Glide into standoff position on screen edge so player clearly sees it
      const d = Math.hypot(p.x - s.x, p.y - s.y) || 1;
      s.dir = Math.atan2(p.y - s.y, p.x - s.x);
      if (d > vr * 0.78) { s.x += Math.cos(s.dir) * baseR * 6 * dt; s.y += Math.sin(s.dir) * baseR * 6 * dt; }
    }
    if (s.wait <= 0) { s.phase = 'aim'; s.aimT = 1.35; s.lockLocked = false; }
  } else if (s.phase === 'aim') {
    s.aimT -= dt;
    // Track player ONLY during first half of aim; then LOCK trajectory so player can sidestep & dodge!
    if (alive && s.aimT > 0.62) {
      const want = Math.atan2(p.y - s.y, p.x - s.x);
      let da = ((want - s.dir + Math.PI * 3) % TAU) - Math.PI;
      s.dir += clamp(da, -4.5 * dt, 4.5 * dt);
    } else if (!s.lockLocked) {
      s.lockLocked = true;
      AudioSys.ting(sndPos(s.x, s.y).pan, 0.45);
    }
    s.vx *= Math.exp(-6 * dt); s.vy *= Math.exp(-6 * dt);
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.aimT <= 0) { s.phase = 'dash'; s.dashT = 1.25; s.go = 0; AudioSys.warp(0.35); }
  } else if (s.phase === 'dash') {
    // Pure straight-line relativistic dash — NO homing! Easily dodgeable by moving sideways!
    s.dashT -= dt; s.go = (s.go || 0) + dt;
    const v = dashSpeed * Math.min(1, 0.45 + s.go * 3.5);
    s.vx = Math.cos(s.dir) * v; s.vy = Math.sin(s.dir) * v;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.dashT <= 0) {
      s.passes++;
      if (s.passes >= 3) {
        s.phase = 'leave';
        if (alive && s.hitsPlayer === 0) {
          stats.dodgedDrop++;
          p.energy = 100; p.setMass(p.m * 1.1);
          showWarning('✨ 完美规避「水滴」突袭 · 能量充满 +10% 质量共振！', 3.2, '#7ff8ff');
          AudioSys.levelUp();
        }
      } else { s.phase = 'aim'; s.aimT = 1.25; s.lockLocked = false; }
    }
  } else if (s.phase === 'leave') {
    s.vx = Math.cos(s.dir) * dashSpeed * 0.9; s.vy = Math.sin(s.dir) * dashSpeed * 0.9;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (!alive || Math.hypot(p.x - s.x, p.y - s.y) > vr * 2.8) { s.dead = true; return; }
  }
  if (s.phase === 'dash' || s.phase === 'leave') {
    s.trail.push(s.x, s.y); if (s.trail.length > 36) s.trail.splice(0, 2);
  } else if (s.trail.length > 0) { s.trail.splice(0, 2); }
  if (s.phase !== 'dash') return;
  for (const b of bodies) {
    if (b.dead || b.isPlayer) continue;
    const lim = b.R + s.size; const dx = b.x - s.x, dy = b.y - s.y;
    if (dx > lim || dx < -lim || dy > lim || dy < -lim || dx * dx + dy * dy > lim * lim) continue;
    if (b.kind === 'bh') { s.dead = true; addP({ type: 'flash', x: b.x, y: b.y, vx: 0, vy: 0, life: 0.6, max: 0.6, size: b.R * 4, rgb: [200, 220, 255] }); showWarning('水滴坠入了黑洞的事件视界', 2.5, '#9fe0ff'); return; }
    if (b.kind === 'star' || b.m > p.m * 3) { if (!b._dhit || b._dhit < realTime) { b._dhit = realTime + 0.5; const l = b.m * 0.08; b.setMass(b.m - l); spawnFragments(s.x, s.y, b.vx, b.vy, l, 12, dashSpeed * 0.25, s.vx, s.vy, 0.5, b.rgb, 1); } continue; }
    shatter(b, s.vx, s.vy, dashSpeed * 0.22);
  }
  if (alive && s.hitCd <= 0 && Math.hypot(p.x - s.x, p.y - s.y) < p.R * 0.92 + s.size) {
    if (p.kind === 'bh') {
      s.dead = true; addP({ type: 'flash', x: p.x, y: p.y, vx: 0, vy: 0, life: 0.8, max: 0.8, size: p.R * 5, rgb: [200, 220, 255] });
      showWarning('「水滴」坠入了你的事件视界 · 被吞噬！', 3, '#9fe0ff'); AudioSys.impact(0.6, 0, 0.8); return;
    }
    if (p.invuln > 0) return;
    if (ringShield > 0) {
      ringShield = 0; p.invuln = 1.6; s.hitCd = 1.4;
      addRing(p.x, p.y, p.R * 1.3, p.R * 4, 0.9, p.R * 0.2, [190, 230, 255]);
      showWarning('🪐 璀璨星环替你格挡了水滴擦伤！', 2.4, '#9fe8ff');
      AudioSys.impact(0.45, 0, 0.8, scaleOf(p));
      return;
    }
    s.hitsPlayer++;
    const loss = (p.kind === 'star' ? 0.08 : 0.12) * (hasTrait('ironCore') ? 0.68 : 1);
    spawnFragments(p.x, p.y, p.vx, p.vy, p.m * loss * 0.9, 24, dashSpeed * 0.18, s.vx, s.vy, 1.1, p.rgb, 1, 0.6);
    p.setMass(p.m * (1 - loss)); p.invuln = 1.6; s.hitCd = 1.4;
    impactFX(p.x, p.y, p.vx, p.vy, p.R, 0.55, p.rgb, true, scaleOf(p));
    flash = 0.3; shake = 18; showWarning(`被「水滴」擦伤 · 损失 ${Math.round(loss * 100)}% 质量（可回收碎片）`, 2.4, '#ff9a7a');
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
  if (captureCd > 0) captureCd = Math.max(0, captureCd - dt);
  if (overdriveT > 0) overdriveT = Math.max(0, overdriveT - dt);
  if (bhWarnCd > 0) bhWarnCd = Math.max(0, bhWarnCd - dt);
  let ix = 0, iy = 0, mag = 0;
  if (keys.KeyW || keys.ArrowUp) iy -= 1; if (keys.KeyS || keys.ArrowDown) iy += 1;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
  if (ix || iy) { const l = Math.hypot(ix, iy); ix /= l; iy /= l; mag = 1; }
  else if (joy.active && joy.mag > 0.04) { ix = joy.dx; iy = joy.dy; mag = joy.mag; }
  else if (mouse.active) { const mx = mouse.x - W / 2, my = mouse.y - H / 2, d = Math.hypot(mx, my); if (d > 10) { ix = mx / d; iy = my / d; mag = clamp(d / (MINWH * 0.28), 0, 1); } }
  const boost = (mouse.down || keys.Space || touchBoost) && (p.energy > 1 || overdriveT > 0) && mag > 0;
  const regenMul = (hasTrait('cryoGlide') ? 1.25 : 1) * (hasTrait('pulsarSpin') ? 1.15 : 1);
  if (overdriveT > 0) p.energy = 100;
  else if (boost) p.energy -= 27 * dt;
  else p.energy = Math.min(100, p.energy + (8.5 + Math.min(combo, 15) * 0.35) * regenMul * dt);
  const traitSpd = (hasTrait('cryoGlide') ? 1.18 : 1) * (hasTrait('darkHalo') && p.kind === 'bh' ? 1.2 : 1);
  const odMul = overdriveT > 0 ? 1.24 : 1;
  const k = (boost ? 4.4 : 2.05) * odMul * traitSpd * p.R * (p.kind === 'bh' ? 0.9 : p.kind === 'star' ? 0.94 : 1) * (p.collapse > 0 ? 0.25 : 1);
  p.vx += ix * mag * k * dt; p.vy += iy * mag * k * dt;
  const damp = Math.exp(-0.55 * dt); p.vx *= damp; p.vy *= damp;
  // Record speed-scaled celestial motion trail & emit dust/plasma wake!
  const spd = Math.hypot(p.vx, p.vy), relSpd = spd / Math.max(p.R, 1e-4);
  playerTrail.push({ x: p.x, y: p.y, spd: relSpd });
  if (playerTrail.length > 34) playerTrail.shift();
  if (relSpd > 0.65 && Math.random() < clamp(relSpd * 0.22, 0.12, 0.92)) {
    const nx = p.vx / (spd || 1), ny = p.vy / (spd || 1), px2 = -ny, py2 = nx;
    const off = rand(-0.65, 0.65) * p.R;
    const wakeCol = overdriveT > 0 ? [120, 250, 255] : p.kind === 'bh' ? [255, 185, 110] : p.kind === 'star' ? p.rgb : p.style === 'ice' ? [165, 225, 255] : [185, 200, 225];
    addP({
      type: boost ? 'glow' : 'smoke',
      x: p.x - nx * p.R * 0.9 + px2 * off, y: p.y - ny * p.R * 0.9 + py2 * off,
      vx: p.vx * 0.18 - nx * p.R * rand(0.6, 1.8) + px2 * rand(-0.4, 0.4) * p.R,
      vy: p.vy * 0.18 - ny * p.R * rand(0.6, 1.8) + py2 * rand(-0.4, 0.4) * p.R,
      life: boost ? 0.55 : 0.9, max: boost ? 0.55 : 0.9,
      size: p.R * (boost ? 0.42 : 0.26) * clamp(relSpd * 0.28, 0.4, 1.5),
      grow: p.R * 0.25, rgb: wakeCol, drag: 1.4, add: true,
    });
  }
  // Solar Flare trait: periodic coronal plasma burst chips nearby smaller bodies
  if (hasTrait('solarFlare')) {
    flareCd -= dt;
    if (flareCd <= 0) {
      flareCd = 6.5;
      addRing(p.x, p.y, p.R * 1.1, p.R * 8, 1.0, p.R * 0.22, [255, 175, 90]);
      for (const b of bodies) {
        if (b === p || b.dead || b.captured || b.m >= p.m * 0.45) continue;
        const d = Math.hypot(b.x - p.x, b.y - p.y);
        if (d < p.R * 7.5) {
          const loss = b.m * 0.18; b.setMass(b.m - loss); b.hot = 1;
          spawnFragments(b.x, b.y, b.vx, b.vy, loss * 0.9, 6, p.R * 2.5, p.x - b.x, p.y - b.y, 0.8, [255, 180, 90], 1, 0.2);
        }
      }
    }
  }
  // Quasar / Supermassive BH boosting surges polar relativistic jets that shred nearby smaller bodies!
  if (boost && p.kind === 'bh' && p.stage >= 2) {
    const jAng = p.tilt * 0.35 + Math.PI / 2, jx = Math.cos(jAng), jy = Math.sin(jAng), jLen = p.R * (p.stage >= 3 ? 28 : 16);
    for (const b of bodies) {
      if (b === p || b.dead || b.captured || b.kind === 'bh' || b.m >= p.m * 0.28) continue;
      const dx = b.x - p.x, dy = b.y - p.y;
      const along = Math.abs(dx * jx + dy * jy), perp = Math.abs(-dx * jy + dy * jx);
      if (along > p.R * 1.5 && along < jLen && perp < p.R * 0.95 + b.R) {
        shatter(b, jx * (dx * jx + dy * jy >= 0 ? 1 : -1), jy * (dx * jx + dy * jy >= 0 ? 1 : -1), p.R * 4.5);
      }
    }
  }
  if (p.invuln > 0) p.invuln -= dt;
  if (!tidalInfo && !rocheDuel && p.stress > 0) p.stress = Math.max(0, p.stress - dt);
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  // Check nearby larger Black Hole — Ergosphere Gravitational Slingshot vs Event Horizon Infall!
  bhPullInfo = null;
  if (p.invuln <= 0) {
    for (const b of attractors) {
      if (b === p || b.dead || b.kind !== 'bh') continue;
      if (p.kind === 'bh' && b.m <= p.m * 1.05) continue;
      const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
      if (d < b.R * 1.85 + p.R * 0.35) {
        startBHFall(b); return;
      } else if (d < b.R * 6.8) {
        const ux = dx / d, uy = dy / d;
        // Tangential velocity (Interstellar Penrose / Oberth slingshot!)
        const tx = -uy, ty = ux;
        const vTan = (p.vx - b.vx) * tx + (p.vy - b.vy) * ty;
        const inputTan = ix * tx + iy * ty;
        const tangSign = vTan >= 0 ? 1 : -1;
        // Build slingshot charge when skimming tangentially with Boost!
        const goodTangent = Math.abs(inputTan) > 0.45 && (boost || mag > 0.6);
        if (goodTangent) {
          slingshotCharge = clamp(slingshotCharge + dt * (boost ? 0.62 : 0.32), 0, 1);
          // Subtle tangential Oberth assist
          p.vx += tx * tangSign * p.R * 2.2 * dt; p.vy += ty * tangSign * p.R * 2.2 * dt;
        } else {
          slingshotCharge = Math.max(0, slingshotCharge - dt * 0.22);
        }
        bhPullInfo = { bh: b, frac: clamp(1 - (d - b.R * 1.85) / (b.R * 4.95), 0, 1), tangSign, charge: slingshotCharge };
        // Execute Gravitational Slingshot Escape when charged to 100%!
        if (slingshotCharge >= 1.0) {
          slingshotCharge = 0; bhPullInfo = null;
          const escX = (ux * 0.68 + tx * tangSign * 0.73), escY = (uy * 0.68 + ty * tangSign * 0.73);
          const kick = p.R * 14.5;
          p.vx = b.vx + escX * kick; p.vy = b.vy + escY * kick;
          p.invuln = 2.6; p.energy = 100; p.setMass(p.m * 1.06); stats.slingshots++;
          addRing(p.x, p.y, p.R, p.R * 10, 1.3, p.R * 0.3, [120, 245, 255]);
          sparks(p.x, p.y, p.vx * 0.3, p.vy * 0.3, 45, p.R * 5, p.R * 0.14, 1, 1.1);
          flash = Math.max(flash, 0.3); AudioSys.levelUp();
          showWarning('🚀 彭罗斯引力弹弓脱险成功！（借黑洞自转角动量弹射 +6% 质量）', 3.6, '#7ff8ff');
          addPopup(p.x, p.y - p.R * 2.2, '🚀 引力弹弓脱险！', '#8cf8ff', 18);
          break;
        }
      }
    }
  }
  if (!bhPullInfo && slingshotCharge > 0) slingshotCharge = Math.max(0, slingshotCharge - dt * 0.5);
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
  if (bhPullInfo) {
    const pct = Math.round(bhPullInfo.charge * 100);
    showWarning(`⚠ 黑洞引力井 · 沿青色切线推进触发「引力弹弓」(${pct}%) 或按 C 卫星反推！`, 0.35, '#c894ff');
    AudioSys.setTear(Math.max(0.3, bhPullInfo.frac));
  } else if (rocheDuel) {
    const msg = rocheDuel.inside
      ? `⚠ 潮汐瓦解中 (${Math.round(p.stress * 100)}%) · 按 C/E 卫星撞击反推或全力推进挣脱！`
      : `⚠ 临近「${nameOf(rocheDuel.host)}」洛希极限 · 推进拉扯或按 C 让卫星撞开对方！`;
    showWarning(msg, 0.35, rocheDuel.inside ? '#ff6a55' : '#ffb960');
    AudioSys.setTear(rocheDuel.inside ? clamp(p.stress, 0.35, 1) : 0.2);
  } else AudioSys.setTear(0);
}
function onLevelUp() {
  const p = player, isBH = p.kind === 'bh', lvl = playerLevel(p);
  const s = isBH ? BH_STAGES[p.stage] : STAGES[p.stage];
  let sub = s.en;
  if (!isBH && p.stage === 9) sub = '氢核聚变点燃 · IGNITION';
  if (isBH && p.stage === 4) sub = '千亿恒星汇聚 · GALACTIC BIRTH';
  if (isBH && p.stage === 8) sub = '终极形态达成 · 可继续无尽吞噬';
  banner(s.name, sub);
  AudioSys.levelUp();
  addRing(p.x, p.y, p.R, p.R * 6, 1.6, p.R * 0.2, [140, 200, 255]);
  addRing(p.x, p.y, p.R, p.R * 3.5, 2.2, p.R * 0.35, [255, 220, 170]);
  flash = Math.max(flash, 0.25);
  // Awaken random diet-influenced evolutionary traits on milestone stages!
  if ([2, 4, 6, 8, 10, 13, 16, 19].indexOf(lvl) >= 0) awardTrait(lvl);
}
function harvest() {
  const p = player; if (!p || p.dead) return;
  if ((rocheDuel || bhPullInfo) && rocheCounterPush()) return;
  let n = 0;
  for (const b of bodies) if ((b.sat || b.captured) && !b.dead) { b.harvest = true; n++; }
  if (n) { showWarning(`收割 ${n} 颗卫星`, 1.5, '#9fe0ff'); AudioSys.warp(0.5); }
}

// ============================================================ Black Hole Event Horizon Interior & Cosmic Epoch Witnessing
function startBHFall(bh) {
  if (state !== 'play') return;
  const p = player;
  state = 'bhfall';
  AudioSys.setTear(0);
  AudioSys.bhFall();
  const dx = p.x - bh.x, dy = p.y - bh.y;
  const dist = Math.max(Math.hypot(dx, dy), bh.R * 1.4);
  const streaks = [], snFlashes = [], miniGals = [];
  for (let i = 0; i < 180; i++) {
    streaks.push({ a: rand(0, TAU), r: rand(0.14, 1.35), spd: rand(0.7, 2.4), col: kelvin(rand(3200, 24000)), w: rand(1, 2.5) });
  }
  for (let i = 0; i < 36; i++) {
    snFlashes.push({ a: rand(0, TAU), r: rand(0.12, 0.82), t0: rand(2.4, 5.8), dur: rand(0.35, 0.85), col: pick([[255, 245, 210], [160, 220, 255], [255, 190, 120]]) });
  }
  for (let i = 0; i < 12; i++) {
    miniGals.push({ a: rand(0, TAU), r: rand(0.15, 0.72), spd: rand(0.4, 1.1) * (i % 2 ? 1 : -1), sz: rand(0.05, 0.13), col: pick([[165, 205, 255], [255, 205, 145], [205, 165, 255]]) });
  }
  bhFall = {
    bh, t: 0, dur: 11.2,
    ang: Math.atan2(dy, dx), dist0: dist, startZoom: zoom,
    bhName: nameOf(bh), pRgb: p.rgb.slice(), pKind: p.kind, pR: p.R,
    streaks, snFlashes, miniGals, phaseIdx: -1,
  };
  document.getElementById('hud').classList.add('hidden');
  warnEl.classList.remove('show');
}
function updateBHFall(dt) {
  const bf = bhFall; if (!bf) return;
  bf.t += dt;
  const bh = bf.bh, p = player;
  // Act 1: Spiral infall & tidal ribbons (0 - 2.6s)
  const spiralF = Math.pow(clamp(bf.t / 2.5, 0, 1), 1.6);
  bf.ang += dt * (2.4 + spiralF * 13);
  const curDist = lerp(bf.dist0, bh.R * 0.12, spiralF);
  if (p) {
    p.x = bh.x + Math.cos(bf.ang) * curDist;
    p.y = bh.y + Math.sin(bf.ang) * curDist;
    p.stress = Math.min(3.5, spiralF * 3.8);
    p.stressAng = Math.atan2(bh.y - p.y, bh.x - p.x);
    if (bf.t < 2.5 && Math.random() < 0.8) sparks(p.x, p.y, (bh.x - p.x) * 2.2, (bh.y - p.y) * 2.2, 3, p.R * 2, p.R * 0.14, 1, 0.7);
  }
  cam.x = lerp(cam.x, bh.x, Math.min(1, dt * 4));
  cam.y = lerp(cam.y, bh.y, Math.min(1, dt * 4));
  zoom = lerp(zoom, bf.startZoom * (1 + Math.pow(clamp(bf.t / 4.5, 0, 1), 2.0) * 14), Math.min(1, dt * 3));
  shake = Math.max(shake, bf.t < 3.0 ? 5 + spiralF * 14 : bf.t > 9.2 ? (1 - (bf.t - 9.2) / 2.0) * 18 : 2.5);
  if (bf.t > 10.1 && bf.t < 10.45) flash = Math.max(flash, 0.95);
  // Scientific & Three-Body poetic captions through external cosmic epochs!
  const caps = [
    [0.1, '告别这个宇宙 · 越过事件视界', 'Rs = 2GM/c² —— 单向时空之门在身后关闭，潮汐力将物质拉成光丝'],
    [2.5, '引力时间膨胀 · 外部 +1000 万年', '回望头顶压缩的蓝移天空：无数恒星在你眼前飞速燃尽，超新星接连绽放'],
    [4.6, '外部宇宙：+100 亿年 · 星系融合纪元', '整个宇宙的亿万年如快进胶片掠过 —— 星系彼此撞击融合，群星渐入红矮星暮色'],
    [6.6, '外部宇宙：+10¹⁰⁰ 年 · 黑洞与热寂纪元', '最后一颗恒星熄灭，宇宙冷却至余烬与霍金辐射的微光……你见证了一个宇宙的终结'],
    [8.6, '视界深处 · 空间化作时间', '奇点并非前方的地点，而是无法回避的未来 —— 所有时空测地线终结于普朗克奇点'],
  ];
  let pi = -1;
  for (let i = 0; i < caps.length; i++) if (bf.t >= caps[i][0]) pi = i;
  const el = $('introText');
  if (pi !== bf.phaseIdx) {
    bf.phaseIdx = pi; el.classList.remove('show');
    if (pi >= 0) setTimeout(() => { el.querySelector('.i1').textContent = caps[pi][1]; el.querySelector('.i2').textContent = caps[pi][2]; el.classList.add('show'); }, 80);
  }
  if (bf.t >= bf.dur) {
    el.classList.remove('show');
    const reason = `穿越「${bf.bhName}」事件视界 —— 在极速时间膨胀中目睹了外部宇宙的亿万年轮回`;
    bhFall = null;
    finishBHFall(reason);
  }
}
function drawBHFall(t) {
  const bf = bhFall; if (!bf) return;
  const cx = W / 2, cy = H / 2, maxR = Math.hypot(W, H) * 0.68;
  const p1 = smooth(0.0, 2.5, bf.t);      // infall & spaghettification
  const p2 = smooth(2.2, 6.8, bf.t);      // external sky window compressing & speeding up
  const pHeat = smooth(6.2, 8.6, bf.t);   // heat-death reddening & Hawking embers
  const pFunnel = smooth(7.6, 10.2, bf.t);// Kruskal spacetime funnel collapse
  // 1. World fades into horizon blackness
  if (p1 < 0.96) {
    ctx.save(); ctx.globalAlpha = 1 - p1 * 0.9;
    drawBackground(1); renderWorld(t);
    if (player && bf.t < 2.5) {
      const sx1 = w2sx(player.x), sy1 = w2sy(player.y), sx2 = w2sx(bf.bh.x), sy2 = w2sy(bf.bh.y);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(sx1, sy1, sx2, sy2);
      g.addColorStop(0, rgbs(bf.pRgb, 0.9)); g.addColorStop(0.5, 'rgba(255,195,115,0.95)'); g.addColorStop(1, 'rgba(255,245,220,0)');
      ctx.strokeStyle = g; ctx.lineWidth = Math.max(3, bf.pR * zoom * (1.2 - p1 * 0.7));
      ctx.beginPath(); ctx.moveTo(sx1, sy1); ctx.quadraticCurveTo((sx1 + sx2) / 2 + Math.sin(t * 9) * 35, (sy1 + sy2) / 2 - Math.cos(t * 9) * 35, sx2, sy2); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  } else {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  }
  // 2. Compressing relativistic sky window showing external universe racing through epochs!
  const skyR = lerp(maxR * 0.9, MINWH * 0.14, p2 * 0.85) * (1 - pFunnel * 0.82);
  if (p1 > 0.15) {
    const abyss = ctx.createRadialGradient(cx, cy, skyR * 0.85, cx, cy, skyR * 1.55);
    abyss.addColorStop(0, 'rgba(0,0,0,0)');
    abyss.addColorStop(0.6, `rgba(0,0,6,${0.9 * p1})`);
    abyss.addColorStop(1, `rgba(0,0,0,${Math.min(1, p1 * 1.25)})`);
    ctx.fillStyle = abyss; ctx.fillRect(0, 0, W, H);
  }
  ctx.save(); ctx.translate(cx, cy);
  ctx.globalCompositeOperation = 'lighter';
  const windowAlpha = clamp(p1 * 1.05, 0, 1) * (1 - smooth(9.9, 10.7, bf.t));
  if (windowAlpha > 0.01 && skyR > 4) {
    // Inside the sky window: fast-forwarding galaxies & supernovae!
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, skyR * 1.05, 0, TAU); ctx.clip();
    // Swirling colliding mini-galaxies (epochs 2.5s - 7.5s)
    const galVis = smooth(2.6, 4.2, bf.t) * (1 - smooth(6.8, 8.4, bf.t));
    if (galVis > 0.01) {
      for (const mg of bf.miniGals) {
        const a = mg.a + bf.t * mg.spd * (1 + p2 * 2.5);
        const r = skyR * mg.r * (1 - p2 * 0.25);
        const gx = Math.cos(a) * r, gy = Math.sin(a) * r, gs = skyR * mg.sz;
        ctx.save(); ctx.translate(gx, gy); ctx.rotate(a * 2.2); ctx.scale(1, 0.45);
        ctx.globalAlpha = galVis * 0.72;
        ctx.drawImage(getGlow(mg.col), -gs * 2, -gs * 2, gs * 4, gs * 4);
        ctx.strokeStyle = rgbs(mg.col, galVis * 0.6); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(0, 0, gs * 0.85, 0, Math.PI * 1.4); ctx.stroke();
        ctx.restore();
      }
    }
    // Popping supernova flashes across the fast-forwarding cosmos!
    for (const sn of bf.snFlashes) {
      const dtSn = bf.t - sn.t0;
      if (dtSn < 0 || dtSn > sn.dur) continue;
      const env = Math.sin((dtSn / sn.dur) * Math.PI);
      const sx = Math.cos(sn.a + bf.t * 0.7) * skyR * sn.r, sy = Math.sin(sn.a + bf.t * 0.7) * skyR * sn.r;
      const sr = skyR * (0.04 + env * 0.14);
      ctx.globalAlpha = env * 0.95;
      ctx.drawImage(getGlow(sn.col), sx - sr, sy - sr, sr * 2, sr * 2);
    }
    ctx.globalAlpha = 1; ctx.restore();
    // Swirling starlight streaks (blueshift -> red heat-death twilight!)
    const ringCol = pHeat > 0.05
      ? [lerp(165, 210, pHeat), lerp(225, 95, pHeat), lerp(255, 65, pHeat)]
      : [lerp(255, 165, p2), lerp(195, 225, p2), lerp(125, 255, p2)];
    for (const s of bf.streaks) {
      const ang = s.a + bf.t * s.spd * (1 + p2 * 5.2);
      const rad = skyR * (0.85 + s.r * (0.38 - p2 * 0.22));
      const arcLen = 0.07 + p1 * 0.18 + p2 * 0.42;
      ctx.strokeStyle = rgbs([lerp(s.col[0], ringCol[0], 0.65), lerp(s.col[1], ringCol[1], 0.65), lerp(s.col[2], ringCol[2], 0.65)], windowAlpha * (0.55 - pHeat * 0.22));
      ctx.lineWidth = s.w * (1 + p2 * 0.6);
      ctx.beginPath(); ctx.arc(0, 0, rad, ang, ang + arcLen); ctx.stroke();
    }
    // Primary glowing Einstein / Photon Ring
    const rg = ctx.createRadialGradient(0, 0, skyR * 0.78, 0, 0, skyR * 1.32);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(0.42, rgbs(ringCol, windowAlpha * (0.9 - pHeat * 0.35)));
    rg.addColorStop(0.54, `rgba(255,255,255,${windowAlpha * (1 - pHeat * 0.45)})`);
    rg.addColorStop(0.72, rgbs(ringCol, windowAlpha * 0.42));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, skyR * 1.34, 0, TAU); ctx.fill();
  }
  // 3. Kruskal-Szekeres Spacetime Funnel Grid (Act 3: Space becomes Time!)
  if (pFunnel > 0.04) {
    const fa = pFunnel * (1 - smooth(10.1, 10.9, bf.t));
    ctx.strokeStyle = `rgba(140,210,255,${fa * 0.38})`; ctx.lineWidth = 1.2;
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16 + bf.t * 0.28;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * skyR * 0.5, Math.sin(a) * skyR * 0.5);
      ctx.lineTo(Math.cos(a + 0.55) * maxR, Math.sin(a + 0.55) * maxR); ctx.stroke();
    }
    for (let k = 1; k <= 8; k++) {
      const phase = ((k / 8 - bf.t * 0.35) % 1 + 1) % 1;
      const rr = Math.pow(phase, 2.1) * maxR;
      ctx.strokeStyle = `rgba(255,215,165,${fa * 0.32 * (1 - phase)})`;
      ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.stroke();
    }
    // Singularity Planck pinpoint
    const pinR = lerp(MINWH * 0.22, 4, pFunnel);
    const pg = ctx.createRadialGradient(0, 0, 0, 0, 0, pinR * 4.5);
    pg.addColorStop(0, `rgba(255,255,255,${fa})`);
    pg.addColorStop(0.28, `rgba(180,230,255,${fa * 0.78})`);
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, pinR * 4.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
  if (bf.t > 3.5 && bf.t < 10.3) {
    ctx.fillStyle = 'rgba(200,220,255,0.45)'; ctx.font = '400 12px -apple-system,"PingFang SC",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('点击屏幕可跳过视界漫游', W / 2, H - 28);
  }
  if (bf.t > 10.3) {
    ctx.fillStyle = `rgba(0,0,0,${clamp((bf.t - 10.3) / 0.8, 0, 1)})`;
    ctx.fillRect(0, 0, W, H);
  }
}
function finishBHFall(reason) {
  state = 'dead';
  if (player) player.dead = true;
  document.getElementById('goReason').textContent = reason;
  const t = Math.floor(playTime);
  document.getElementById('goStats').innerHTML =
    `<span>最高形态</span><b>${stats.maxName}</b><span>最大质量</span><b>${fmtKg(stats.maxKg)}</b>` +
    `<span>吞噬天体</span><b>${stats.eaten}</b><span>捕获卫星</span><b>${stats.capturedTotal}</b>` +
    `<span>引力弹弓 / 脱险</span><b>${stats.slingshots} / ${stats.rocheEscapes}</b><span>存活时间</span><b>${Math.floor(t / 60)} 分 ${t % 60} 秒</b>`;
  document.getElementById('gameover').classList.remove('hidden');
  document.getElementById('hud').classList.add('hidden');
}

// ============================================================ game flow
function resetWorld() {
  bodies = []; frags = []; ships = []; parts = []; rings = []; popups = []; lasers = []; foils = [];
  satBolts = []; grbs = []; kilonovas = []; whiteHoles = []; darkWaves = [];
  bhFall = null; tidalBreakup = null; captureCd = 0; overdriveT = 0; bhPullInfo = null; rocheDuel = null;
  playerTraits = []; diet = { rock: 0, ice: 0, lava: 0, gas: 0, star: 0, bh: 0 }; ringShield = 0; flareCd = 6;
  playerTrail = []; slingshotCharge = 0; bhWarnCd = 0; updateTraitUI();
  events.fleet = 32; events.drop = 95; events.photoid = 48; events.foil = 145;
  events.meteor = 26; events.kilonova = 78; events.grb = 105; events.whiteHole = 95; events.darkWave = 75;
  stats.eaten = 0; stats.maxKg = 0; stats.maxName = ''; stats.dodgedDrop = 0; stats.capturedTotal = 0; stats.slingshots = 0; stats.rocheEscapes = 0;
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
  const initCount = playerLevel(player) >= 9 ? 74 : 54;
  for (let i = 0; i < initCount; i++) spawnBody(vr, true);
  for (let i = 0; i < 75; i++) spawnEnergy(vr, true);
  state = 'play';
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('gameover').classList.add('hidden');
  document.getElementById('menu').classList.add('hidden');
  hudT = 0; updateHUD(0);
  AudioSys.setStage(lastStageKey);
  const ev = QS.get('ev');
  if (ev) setTimeout(() => {
    if (ev === 'drop') startDroplet(); if (ev === 'foil') startFoil(); if (ev === 'fleet') spawnFleet();
    if (ev === 'photoid') photoidStrike(); if (ev === 'sn') player.setMass(SN_MASS);
    if (ev === 'meteor') startMeteorStorm(); if (ev === 'kilonova') startKilonova();
    if (ev === 'grb') startGRB(); if (ev === 'wh') spawnWhiteHole(); if (ev === 'darkwave') startDarkEnergyWave();
    if (ev === 'bhfall') { const bh = new Body(player.m * 8, player.x + player.R * 6, player.y, 0, 0, { kind: 'bh' }); bodies.push(bh); startBHFall(bh); }
    if (ev === 'tde') { const st = new Body(player.m * 18, player.x + player.R * 6, player.y, 0, 0); bodies.push(st); startTidalBreakup(st); }
  }, 900);
}
function gameOver(reason) {
  if (state !== 'play') return;
  const p = player; state = 'dead'; p.dead = true;
  spawnFragments(p.x, p.y, p.vx, p.vy, p.m * 0.5, 40, p.R * 4, 0, 0, Math.PI, p.rgb, 1, 0.3);
  impactFX(p.x, p.y, p.vx, p.vy, p.R, 1, p.rgb, true, scaleOf(p));
  AudioSys.setTear(0);
  document.getElementById('goReason').textContent = reason;
  const t = Math.floor(playTime);
  document.getElementById('goStats').innerHTML =
    `<span>最高形态</span><b>${stats.maxName}</b><span>最大质量</span><b>${fmtKg(stats.maxKg)}</b>` +
    `<span>吞噬天体</span><b>${stats.eaten}</b><span>捕获卫星</span><b>${stats.capturedTotal}</b>` +
    `<span>引力弹弓 / 脱险</span><b>${stats.slingshots} / ${stats.rocheEscapes}</b><span>存活时间</span><b>${Math.floor(t / 60)} 分 ${t % 60} 秒</b>`;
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
  if (b.dyson && sr > 4) {
    ctx.save(); ctx.translate(sx, sy);
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.rotate(t * (0.28 + i * 0.14) * (i % 2 ? -1 : 1) + i * 1.05);
      ctx.scale(1, 0.34 + i * 0.12);
      ctx.strokeStyle = 'rgba(255,218,110,0.85)'; ctx.lineWidth = Math.max(1.2, sr * 0.06);
      ctx.setLineDash([sr * 0.28, sr * 0.14]);
      ctx.beginPath(); ctx.arc(0, 0, sr * (1.26 + i * 0.14), 0, TAU); ctx.stroke();
      ctx.restore();
    }
    ctx.setLineDash([]); ctx.restore();
  }
  // Dark Energy Expansion Waves
  for (const dw of darkWaves) {
    const sx = w2sx(dw.x), sy = w2sy(dw.y), sr = dw.r * zoom;
    const fade = clamp(1 - dw.t / dw.life, 0, 1);
    ctx.strokeStyle = `rgba(195,140,255,${0.55 * fade})`; ctx.lineWidth = Math.max(2, 6 * fade);
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.stroke();
    ctx.strokeStyle = `rgba(120,210,255,${0.25 * fade})`; ctx.lineWidth = 14 * fade;
    ctx.beginPath(); ctx.arc(sx, sy, sr * 0.96, 0, TAU); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}
function drawPlayerTrail() {
  const p = player; if (!p || p.dead || playerTrail.length < 3) return;
  const curSpd = Math.hypot(p.vx, p.vy) / Math.max(p.R, 1e-4);
  if (curSpd < 0.35) return;
  const strength = clamp((curSpd - 0.3) / 4.2, 0.1, 1);
  const col = overdriveT > 0 ? [120, 250, 255] : p.kind === 'bh' ? [255, 175, 100] : p.kind === 'star' ? p.rgb : p.style === 'ice' ? [165, 225, 255] : [185, 205, 235];
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const n = playerTrail.length;
  for (let i = 1; i < n; i++) {
    const f = i / n;
    const a = playerTrail[i - 1], b = playerTrail[i];
    const w = Math.max(1.2, p.R * zoom * (0.18 + 0.72 * f) * strength);
    ctx.strokeStyle = rgbs(col, f * f * 0.34 * strength);
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(w2sx(a.x), w2sy(a.y)); ctx.lineTo(w2sx(b.x), w2sy(b.y)); ctx.stroke();
  }
  ctx.restore();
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
  // Post-Quasar cosmic stages (4: Spiral Galaxy, 5: Cluster, 6: Great Attractor, 7: Cosmic Web, 8: Omega Singularity)
  if (b.stage >= 4) {
    ctx.save(); ctx.scale(1, 0.52); ctx.rotate(t * 0.18);
    const arms = b.stage >= 6 ? 6 : 4;
    const armLen = rs * (5.2 + Math.min(b.stage - 4, 4) * 1.15);
    const armCol = b.stage === 4 ? [150, 195, 255] : b.stage === 5 ? [255, 210, 150] : b.stage === 6 ? [190, 155, 255] : b.stage === 7 ? [120, 235, 255] : [255, 240, 220];
    for (let a = 0; a < arms; a++) {
      const base = a * TAU / arms;
      ctx.strokeStyle = rgbs(armCol, 0.36); ctx.lineWidth = Math.max(2, rs * 0.55);
      ctx.beginPath();
      for (let k = 0; k <= 24; k++) {
        const f = k / 24, r = rs * 1.4 + f * armLen, th = base + f * 2.45;
        const px = Math.cos(th) * r, py = Math.sin(th) * r;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      // Star knots along spiral arms
      const gl = getGlow(armCol);
      for (let k = 3; k <= 22; k += 4) {
        const f = k / 24, r = rs * 1.4 + f * armLen, th = base + f * 2.45;
        const s = rs * (0.9 - f * 0.45);
        ctx.globalAlpha = 0.55 * (1 - f * 0.5);
        ctx.drawImage(gl, Math.cos(th) * r - s, Math.sin(th) * r - s, s * 2, s * 2);
      }
    }
    ctx.globalAlpha = 1; ctx.restore();
    // Cosmic Web filaments & Omega Singularity prismatic halo (stages 7-8)
    if (b.stage >= 7) {
      ctx.save(); ctx.rotate(t * 0.05);
      for (let i = 0; i < 8; i++) {
        const th = i * TAU / 8 + Math.sin(i * 2.3) * 0.25;
        const L = rs * (9 + (i % 3) * 2.5);
        const g = ctx.createLinearGradient(0, 0, Math.cos(th) * L, Math.sin(th) * L);
        g.addColorStop(0, b.stage >= 8 ? 'rgba(255,245,220,0.65)' : 'rgba(130,220,255,0.5)');
        g.addColorStop(0.5, 'rgba(170,130,255,0.22)'); g.addColorStop(1, 'rgba(120,160,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = Math.max(1.5, rs * 0.14);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(th) * L, Math.sin(th) * L); ctx.stroke();
      }
      ctx.restore();
    }
    if (b.stage >= 8) {
      ctx.strokeStyle = `rgba(255,248,225,${0.55 + 0.3 * Math.sin(t * 5)})`; ctx.lineWidth = Math.max(1.5, rs * 0.08);
      ctx.beginPath(); ctx.arc(0, 0, rs * (2.8 + 0.25 * Math.sin(t * 3)), 0, TAU); ctx.stroke();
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
  // Dark Energy Expansion Waves
  for (const dw of darkWaves) {
    const sx = w2sx(dw.x), sy = w2sy(dw.y), sr = dw.r * zoom;
    const fade = clamp(1 - dw.t / dw.life, 0, 1);
    ctx.strokeStyle = `rgba(195,140,255,${0.55 * fade})`; ctx.lineWidth = Math.max(2, 6 * fade);
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.stroke();
    ctx.strokeStyle = `rgba(120,210,255,${0.25 * fade})`; ctx.lineWidth = 14 * fade;
    ctx.beginPath(); ctx.arc(sx, sy, sr * 0.96, 0, TAU); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}
function drawPlayerTrail() {
  const p = player; if (!p || p.dead || playerTrail.length < 3) return;
  const curSpd = Math.hypot(p.vx, p.vy) / Math.max(p.R, 1e-4);
  if (curSpd < 0.35) return;
  const strength = clamp((curSpd - 0.3) / 4.2, 0.1, 1);
  const col = overdriveT > 0 ? [120, 250, 255] : p.kind === 'bh' ? [255, 175, 100] : p.kind === 'star' ? p.rgb : p.style === 'ice' ? [165, 225, 255] : [185, 205, 235];
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const n = playerTrail.length;
  for (let i = 1; i < n; i++) {
    const f = i / n;
    const a = playerTrail[i - 1], b = playerTrail[i];
    const w = Math.max(1.2, p.R * zoom * (0.18 + 0.72 * f) * strength);
    ctx.strokeStyle = rgbs(col, f * f * 0.34 * strength);
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(w2sx(a.x), w2sy(a.y)); ctx.lineTo(w2sx(b.x), w2sy(b.y)); ctx.stroke();
  }
  ctx.restore();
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
  // Draw clear telegraph trajectory line during aim phase so player can dodge!
  if (s.phase === 'aim') {
    const L = Math.hypot(W, H) * 1.4;
    const ex = sx + Math.cos(s.dir) * L, ey = sy + Math.sin(s.dir) * L;
    ctx.save();
    ctx.setLineDash(s.lockLocked ? [14, 8] : [6, 10]);
    ctx.strokeStyle = s.lockLocked ? `rgba(255,85,75,${0.65 + 0.35 * Math.sin(t * 28)})` : 'rgba(130,225,255,0.45)';
    ctx.lineWidth = s.lockLocked ? 2.6 : 1.6;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.setLineDash([]); ctx.restore();
  }
  if (s.phase === 'dash' || s.phase === 'leave') trailLine(s.trail, 'rgba(170,215,255,', Math.max(2, s.size * zoom * 0.9));
  ctx.globalCompositeOperation = 'source-over';
  if (sx < -200 || sy < -200 || sx > W + 200 || sy > H + 200) {
    const a = Math.atan2(sy - H / 2, sx - W / 2), ex = W / 2 + Math.cos(a) * (W / 2 - 40), ey = H / 2 + Math.sin(a) * (H / 2 - 40);
    ctx.fillStyle = `rgba(255,150,130,${0.65 + 0.35 * Math.sin(t * 12)})`; ctx.beginPath(); ctx.arc(clamp(ex, 30, W - 30), clamp(ey, 30, H - 30), 7, 0, TAU); ctx.fill();
    return;
  }
  const sz = Math.max(s.size * zoom, 4.5);
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(s.dir);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = s.lockLocked ? 0.85 : 0.5;
  ctx.drawImage(getGlow(s.lockLocked ? [255, 130, 120] : [170, 210, 255]), -sz * 3, -sz * 2, sz * 5, sz * 4); ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath(); ctx.arc(0, 0, sz, -Math.PI / 2, Math.PI / 2, false);
  ctx.quadraticCurveTo(-sz * 1.3, sz * 0.85, -sz * 3.4, 0); ctx.quadraticCurveTo(-sz * 1.3, -sz * 0.85, 0, -sz); ctx.closePath();
  const g = ctx.createLinearGradient(0, -sz, 0, sz);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, '#c9d6e6'); g.addColorStop(0.45, '#2a3240'); g.addColorStop(0.62, '#8a98ac'); g.addColorStop(0.85, '#f2f6ff'); g.addColorStop(1, '#9aa6b8');
  ctx.fillStyle = g; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.ellipse(sz * 0.25, -sz * 0.45, sz * 0.35, sz * 0.12, -0.2, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawExtraEvents(t) {
  ctx.globalCompositeOperation = 'lighter';
  // Satellite combat bolts
  for (const b of satBolts) {
    const sx = w2sx(b.x), sy = w2sy(b.y), sz = Math.max(b.size * zoom * 3.5, 5);
    ctx.drawImage(getGlow(b.rgb), sx - sz, sy - sz, sz * 2, sz * 2);
    const tx = w2sx(b.x - b.vx * 0.04), ty = w2sy(b.y - b.vy * 0.04);
    ctx.strokeStyle = rgbs(b.rgb, 0.9); ctx.lineWidth = Math.max(1.5, b.size * zoom * 0.65);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
  }
  // White holes
  for (const wh of whiteHoles) {
    const sx = w2sx(wh.x), sy = w2sy(wh.y), sr = Math.max(wh.r * zoom, 8);
    const pul = 1 + 0.12 * Math.sin(t * 7);
    ctx.drawImage(getGlow([140, 240, 255]), sx - sr * 4.2 * pul, sy - sr * 4.2 * pul, sr * 8.4 * pul, sr * 8.4 * pul);
    ctx.strokeStyle = 'rgba(200,250,255,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, sr * (1.25 + 0.18 * Math.sin(t * 9)), 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sx, sy, sr * 0.65, 0, TAU); ctx.fill();
  }
  // Kilonova (binary neutron star inspiral)
  for (const k of kilonovas) {
    const sx = w2sx(k.x), sy = w2sy(k.y), sep = k.sep * zoom;
    const f = clamp(k.t / k.dur, 0, 1);
    ctx.strokeStyle = `rgba(215,175,255,${0.25 + 0.35 * f})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(sx, sy, sep * 1.6, 0, TAU); ctx.stroke();
    for (const s of [1, -1]) {
      const nx = sx + Math.cos(k.ang) * sep * 0.5 * s, ny = sy + Math.sin(k.ang) * sep * 0.5 * s;
      const gSize = Math.max(14, k.baseR * zoom * 1.4);
      ctx.drawImage(getGlow([255, 220, 145]), nx - gSize, ny - gSize, gSize * 2, gSize * 2);
    }
  }
  // Gamma-Ray Burst
  for (const g of grbs) {
    const sx = w2sx(g.cx), sy = w2sy(g.cy), L = Math.hypot(W, H) * 1.6, w = g.width * zoom;
    const dx = Math.cos(g.ang) * L, dy = Math.sin(g.ang) * L;
    ctx.save();
    if (g.t < g.warnDur) {
      const al = 0.25 + 0.35 * Math.abs(Math.sin(t * 14));
      ctx.strokeStyle = `rgba(110,240,255,${al})`; ctx.lineWidth = w * 2;
      ctx.beginPath(); ctx.moveTo(sx - dx, sy - dy); ctx.lineTo(sx + dx, sy + dy); ctx.stroke();
      ctx.setLineDash([16, 12]); ctx.strokeStyle = 'rgba(220,255,255,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx - dx, sy - dy); ctx.lineTo(sx + dx, sy + dy); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      const fade = clamp(1 - Math.max(0, g.t - (g.warnDur + g.fireDur)) / 0.5, 0, 1);
      ctx.strokeStyle = `rgba(90,220,255,${0.45 * fade})`; ctx.lineWidth = w * 2.8;
      ctx.beginPath(); ctx.moveTo(sx - dx, sy - dy); ctx.lineTo(sx + dx, sy + dy); ctx.stroke();
      ctx.strokeStyle = `rgba(240,252,255,${0.95 * fade})`; ctx.lineWidth = Math.max(3, w * 0.85);
      ctx.beginPath(); ctx.moveTo(sx - dx, sy - dy); ctx.lineTo(sx + dx, sy + dy); ctx.stroke();
    }
    ctx.restore();
  }
  // Dark Energy Expansion Waves
  for (const dw of darkWaves) {
    const sx = w2sx(dw.x), sy = w2sy(dw.y), sr = dw.r * zoom;
    const fade = clamp(1 - dw.t / dw.life, 0, 1);
    ctx.strokeStyle = `rgba(195,140,255,${0.55 * fade})`; ctx.lineWidth = Math.max(2, 6 * fade);
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.stroke();
    ctx.strokeStyle = `rgba(120,210,255,${0.25 * fade})`; ctx.lineWidth = 14 * fade;
    ctx.beginPath(); ctx.arc(sx, sy, sr * 0.96, 0, TAU); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}
function drawPlayerTrail() {
  const p = player; if (!p || p.dead || playerTrail.length < 3) return;
  const curSpd = Math.hypot(p.vx, p.vy) / Math.max(p.R, 1e-4);
  if (curSpd < 0.35) return;
  const strength = clamp((curSpd - 0.3) / 4.2, 0.1, 1);
  const col = overdriveT > 0 ? [120, 250, 255] : p.kind === 'bh' ? [255, 175, 100] : p.kind === 'star' ? p.rgb : p.style === 'ice' ? [165, 225, 255] : [185, 205, 235];
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const n = playerTrail.length;
  for (let i = 1; i < n; i++) {
    const f = i / n;
    const a = playerTrail[i - 1], b = playerTrail[i];
    const w = Math.max(1.2, p.R * zoom * (0.18 + 0.72 * f) * strength);
    ctx.strokeStyle = rgbs(col, f * f * 0.34 * strength);
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(w2sx(a.x), w2sy(a.y)); ctx.lineTo(w2sx(b.x), w2sy(b.y)); ctx.stroke();
  }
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
  ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 1.2;
  for (const b of bodies) {
    if (!b.sat || !b.trail || b.dead) continue; const tr = b.trail, n = tr.length / 2; if (n < 3) continue;
    const seg = 8;
    const col = b.captured ? 'rgba(95,245,235,' : 'rgba(140,200,255,';
    for (let s0 = 0; s0 < n - 1; s0 += seg) {
      const e = Math.min(n - 1, s0 + seg);
      ctx.strokeStyle = `${col}${0.08 + 0.45 * (e / n)})`;
      ctx.beginPath(); ctx.moveTo(px + tr[s0 * 2] * zoom, py + tr[s0 * 2 + 1] * zoom);
      for (let i = s0 + 1; i <= e; i++) ctx.lineTo(px + tr[i * 2] * zoom, py + tr[i * 2 + 1] * zoom);
      ctx.stroke();
    }
  }
  // Dark Energy Expansion Waves
  for (const dw of darkWaves) {
    const sx = w2sx(dw.x), sy = w2sy(dw.y), sr = dw.r * zoom;
    const fade = clamp(1 - dw.t / dw.life, 0, 1);
    ctx.strokeStyle = `rgba(195,140,255,${0.55 * fade})`; ctx.lineWidth = Math.max(2, 6 * fade);
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.stroke();
    ctx.strokeStyle = `rgba(120,210,255,${0.25 * fade})`; ctx.lineWidth = 14 * fade;
    ctx.beginPath(); ctx.arc(sx, sy, sr * 0.96, 0, TAU); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}
function drawPlayerTrail() {
  const p = player; if (!p || p.dead || playerTrail.length < 3) return;
  const curSpd = Math.hypot(p.vx, p.vy) / Math.max(p.R, 1e-4);
  if (curSpd < 0.35) return;
  const strength = clamp((curSpd - 0.3) / 4.2, 0.1, 1);
  const col = overdriveT > 0 ? [120, 250, 255] : p.kind === 'bh' ? [255, 175, 100] : p.kind === 'star' ? p.rgb : p.style === 'ice' ? [165, 225, 255] : [185, 205, 235];
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const n = playerTrail.length;
  for (let i = 1; i < n; i++) {
    const f = i / n;
    const a = playerTrail[i - 1], b = playerTrail[i];
    const w = Math.max(1.2, p.R * zoom * (0.18 + 0.72 * f) * strength);
    ctx.strokeStyle = rgbs(col, f * f * 0.34 * strength);
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(w2sx(a.x), w2sy(a.y)); ctx.lineTo(w2sx(b.x), w2sy(b.y)); ctx.stroke();
  }
  ctx.restore();
}
function renderWorld(t) {
  const vr = viewRadius(), P = player ? player.m : 1;
  lights = [];
  for (const b of bodies) if (!b.dead && (b.kind === 'star' || b.kind === 'ns' || b.kind === 'bh')) lights.push(b);
  drawFoils(t);
  drawSatTrails();
  drawPlayerTrail();
  const vis = [];
  for (const b of bodies) {
    if (b.dead) continue;
    const sx = w2sx(b.x), sy = w2sy(b.y), sr = b.R * zoom;
    const m = sr * (b.kind === 'star' ? 10 : b.kind === 'bh' ? 11 : b.kind === 'ns' ? 70 : 1.6) + 4;
    if (sx < -m || sy < -m || sx > W + m || sy > H + m) continue;
    vis.push(b); b._sx = sx; b._sy = sy; b._sr = sr;
  }
  // Subtle gravitational accretion threads when player pulls nearby smaller bodies
  const p = player;
  if (p && !p.dead && (playerLevel(p) >= 6 || overdriveT > 0)) {
    const px = w2sx(p.x), py = w2sy(p.y);
    ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 1;
    for (const b of vis) {
      if (!b._pulled || b === p || b.captured) continue;
      b._pulled = 0;
      const g = ctx.createLinearGradient(b._sx, b._sy, px, py);
      g.addColorStop(0, overdriveT > 0 ? 'rgba(110,250,255,0.28)' : 'rgba(150,205,255,0.16)');
      g.addColorStop(1, 'rgba(150,205,255,0)');
      ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(b._sx, b._sy); ctx.lineTo(px, py); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  vis.sort((a, b) => b.m - a.m);
  for (const b of vis) {
    if (b.kind === 'star') drawStar(b, b._sx, b._sy, b._sr, t);
    else if (b.kind === 'bh') drawBH(b, b._sx, b._sy, b._sr, t);
    else if (b.kind === 'ns') drawPulsar(b, b._sx, b._sy, b._sr, t);
    else drawPlanet(b, b._sx, b._sy, b._sr);
    if (b.captured && b._sr > 1.5) {
      ctx.strokeStyle = 'rgba(100,245,235,0.75)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(b._sx, b._sy, b._sr + 4, t * 2, t * 2 + Math.PI * 1.35); ctx.stroke();
    }
  }
  drawFrags(t);
  // danger rings & black hole event horizon capture boundary
  if (p && !p.dead) {
    ctx.setLineDash([4, 7]); ctx.lineWidth = 1.2;
    for (const b of vis) {
      if (b === p) continue;
      const isThreatBH = b.kind === 'bh' && (p.kind !== 'bh' || b.m > p.m * 1.05);
      if (!isThreatBH && b.m < P * 1.05) continue;
      const d = Math.hypot(b.x - p.x, b.y - p.y); if (d > p.R * 18 + b.R * 6) continue;
      if (isThreatBH) {
        // Show outer Slingshot/Ergosphere ring & inner Event Horizon no-return ring!
        ctx.strokeStyle = `rgba(210,125,255,${0.62 * clamp(1 - d / (b.R * 12), 0.18, 1)})`;
        ctx.beginPath(); ctx.arc(b._sx, b._sy, b._sr * 1.85, 0, TAU); ctx.stroke();
        ctx.strokeStyle = 'rgba(130,220,255,0.28)';
        ctx.beginPath(); ctx.arc(b._sx, b._sy, b._sr * 6.8, 0, TAU); ctx.stroke();
      } else {
        ctx.strokeStyle = `rgba(255,90,70,${0.45 * (1 - d / (p.R * 18 + b.R * 6))})`;
        ctx.beginPath(); ctx.arc(b._sx, b._sy, b._sr * 1.15 + 5, 0, TAU); ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    const psx = p._sx || w2sx(p.x), psy = p._sy || w2sy(p.y);
    const pr = p.R * zoom * (p.kind === 'bh' ? 1.5 : p.kind === 'star' ? 1.2 : 1.18) + 6;
    // Roche Limit Tug-of-War visual indicator & tidal tension beam
    if (rocheDuel && !rocheDuel.host.dead) {
      const h = rocheDuel.host, hx = w2sx(h.x), hy = w2sy(h.y);
      ctx.save(); ctx.setLineDash([7, 6]);
      ctx.strokeStyle = rocheDuel.inside ? 'rgba(255,95,70,0.75)' : 'rgba(255,195,95,0.52)';
      ctx.lineWidth = rocheDuel.inside ? 2 : 1.4;
      ctx.beginPath(); ctx.arc(hx, hy, rocheDuel.roche * zoom, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rocheDuel.inside ? 'rgba(255,115,65,0.55)' : 'rgba(255,195,110,0.32)';
      ctx.lineWidth = Math.max(2, pr * 0.22);
      ctx.beginPath(); ctx.moveTo(psx, psy); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.restore();
    }
    // Black Hole Gravitational Slingshot Tangent Guide + Charge Arc!
    if (bhPullInfo && !bhPullInfo.bh.dead) {
      const bh = bhPullInfo.bh, bx = w2sx(bh.x), by = w2sy(bh.y);
      const dx = psx - bx, dy = psy - by, d = Math.hypot(dx, dy) || 1;
      const tx = -dy / d * bhPullInfo.tangSign, ty = dx / d * bhPullInfo.tangSign;
      const arrowL = Math.max(52, pr * 2.4);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(110,248,255,0.85)'; ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(psx, psy); ctx.lineTo(psx + tx * arrowL, psy + ty * arrowL); ctx.stroke();
      ctx.setLineDash([]);
      // Arrowhead along tangential slingshot path
      const ax = psx + tx * arrowL, ay = psy + ty * arrowL, ang = Math.atan2(ty, tx);
      ctx.fillStyle = '#7ff8ff'; ctx.beginPath(); ctx.moveTo(ax, ay);
      ctx.lineTo(ax - Math.cos(ang - 0.45) * 11, ay - Math.sin(ang - 0.45) * 11);
      ctx.lineTo(ax - Math.cos(ang + 0.45) * 11, ay - Math.sin(ang + 0.45) * 11); ctx.closePath(); ctx.fill();
      if (bhPullInfo.charge > 0.01) {
        ctx.strokeStyle = '#7ff8ff'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(psx, psy, pr + 8, -Math.PI / 2, -Math.PI / 2 + TAU * bhPullInfo.charge); ctx.stroke();
      }
      ctx.restore();
    }
    // Magnetosphere trait dipole field lines
    if (hasTrait('magnetosphere')) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(105,220,255,0.28)'; ctx.lineWidth = 1.2;
      for (const s of [1, -1]) {
        ctx.beginPath(); ctx.ellipse(psx + s * pr * 0.55, psy, pr * 0.72, pr * 1.12, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    }
    // Cosmic Web dynamic dark-matter filaments connecting player to nearby massive nodes (stages 20-21)
    if (p.kind === 'bh' && p.stage >= 7) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const b of vis) {
        if (b === p || b.m < p.m * 0.04) continue;
        const g = ctx.createLinearGradient(psx, psy, b._sx, b._sy);
        g.addColorStop(0, 'rgba(165,225,255,0.34)'); g.addColorStop(1, 'rgba(180,130,255,0.08)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(psx, psy); ctx.lineTo(b._sx, b._sy); ctx.stroke();
      }
      ctx.restore();
    }
    const a = Math.min(0.45, 0.16 + (p.invuln > 0 ? 0.3 * Math.abs(Math.sin(t * 8)) : 0));
    ctx.strokeStyle = overdriveT > 0 ? `rgba(110,255,245,${0.6 + 0.3 * Math.sin(t * 10)})` : `rgba(140,220,255,${a})`;
    ctx.lineWidth = overdriveT > 0 ? 2 : 1;
    ctx.beginPath(); ctx.arc(psx, psy, pr, t * 0.6, t * 0.6 + Math.PI * 0.7); ctx.stroke();
    ctx.beginPath(); ctx.arc(psx, psy, pr, t * 0.6 + Math.PI, t * 0.6 + Math.PI * 1.7); ctx.stroke();
  }
  drawShips(t);
  drawExtraEvents(t);
  drawParticles();
  for (const q of popups) {
    const a = q.t < 0.2 ? q.t / 0.2 : 1 - (q.t - 0.2) / 1.6;
    ctx.globalAlpha = clamp(a, 0, 1); ctx.fillStyle = q.color; ctx.font = `500 ${q.size}px -apple-system,"PingFang SC",sans-serif`; ctx.textAlign = 'center';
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
  capSub: $('capSub'),
};
function fmtKg(kg) { if (!kg) return '—'; const e = Math.floor(Math.log10(kg)), m = kg / Math.pow(10, e); return `${m.toFixed(2)} × 10<sup>${e}</sup> kg`; }
function fmtNum(x) { if (x >= 1e8) return (x / 1e8).toFixed(2) + ' 亿'; if (x >= 1e4) return (x / 1e4).toFixed(2) + ' 万'; if (x >= 100) return Math.round(x).toString(); if (x >= 1) return x.toFixed(2); return x.toPrecision(2); }
function equiv(kg) {
  if (kg < 1e19) return `≈ ${fmtNum(kg / 1e11)} 亿吨`;
  if (kg < 3e24) return `≈ ${fmtNum(kg / 7.35e22)} 个月球质量`;
  if (kg < 6e26) return `≈ ${fmtNum(kg / 5.97e24)} 个地球质量`;
  if (kg < 1.5e29) return `≈ ${fmtNum(kg / 1.9e27)} 个木星质量`;
  if (kg < 2e41) return `≈ ${fmtNum(kg / 1.99e30)} 个太阳质量`;
  if (kg < 2e48) return `≈ ${fmtNum(kg / 3e42)} 个银河系质量`;
  return `≈ ${fmtNum(kg / 1.5e53 * 100)}% 可观测宇宙`;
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
  if (isBH) {
    const rKm = kg / 1.99e30 * 2.95;
    extra = rKm >= 9.46e11 ? ` · 视界 ${fmtNum(rKm / 9.461e12)} 光年` : ` · 视界半径 ${fmtNum(rKm)} km`;
  }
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
  if (hud.boostPct) hud.boostPct.textContent = overdriveT > 0 ? '过载!' : Math.round(eng) + '%';
  if (hud.capSub) hud.capSub.textContent = captureCd > 0 ? `${captureCd.toFixed(1)}s` : '引力';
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
  impact(size, pan = 0, vol = 1, scale = 0.45) {
    if (!this.ctx || vol < 0.02) return; const c = this.ctx, now = c.currentTime;
    if (now - this.lastImpact < 0.06 && size < 0.7) return; this.lastImpact = now;
    // Mass-scaled celestial acoustics: tiny rocks = light crisp clack; planets/stars/BHs = deep seismic low-frequency boom (NO firecracker crack!)
    const sc = clamp(scale, 0, 1);
    const out = this.out(pan, 0.25 + sc * 0.65, vol);
    const dur = 0.32 + sc * 2.2 + size * (0.9 + sc * 1.8);
    // 1. Deep fundamental seismic sub-bass thud (lower frequency as celestial mass grows!)
    const fStart = lerp(180, 44, sc) + (1 - size) * lerp(70, 14, sc);
    const fEnd = lerp(52, 16, sc);
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(fStart, now); o.frequency.exponentialRampToValueAtTime(fEnd, now + dur * 0.75);
    const og = c.createGain(); this.env(og, now, 0.012 + sc * 0.025, (0.35 + size * 0.95) * (0.55 + sc * 0.65), dur * 0.9);
    o.connect(og); og.connect(out); o.start(now); o.stop(now + dur);
    // 2. Warm second harmonic body resonance for planets / stars / BHs
    if (sc >= 0.2) {
      const o2 = c.createOscillator(); o2.type = 'triangle';
      o2.frequency.setValueAtTime(fStart * 1.5, now); o2.frequency.exponentialRampToValueAtTime(fEnd * 1.25, now + dur * 0.6);
      const lp2 = c.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = lerp(420, 110, sc);
      const g2 = c.createGain(); this.env(g2, now, 0.02 + sc * 0.03, 0.38 * size * sc, dur * 0.75);
      o2.connect(lp2); lp2.connect(g2); g2.connect(out); o2.start(now); o2.stop(now + dur * 0.8);
    }
    // 3. Textured rumble: crisp mineral crunch ONLY for tiny asteroids; deep brown-noise tectonic thunder for planets/stars/BHs
    const n = this.src(sc < 0.22 ? this.noise : this.brown);
    const flt = c.createBiquadFilter();
    if (sc < 0.22) {
      flt.type = 'bandpass'; flt.Q.value = 1.4;
      flt.frequency.setValueAtTime(1250 - sc * 2500, now); flt.frequency.exponentialRampToValueAtTime(320, now + 0.22);
      const ng = c.createGain(); this.env(ng, now, 0.004, 0.26 * (0.4 + size * 0.6), 0.26);
      n.connect(flt); flt.connect(ng); ng.connect(out); n.start(now, Math.random()); n.stop(now + 0.3);
    } else {
      flt.type = 'lowpass'; flt.Q.value = 0.7;
      flt.frequency.setValueAtTime(lerp(360, 135, sc), now); flt.frequency.exponentialRampToValueAtTime(34, now + dur);
      const ng = c.createGain(); this.env(ng, now, 0.025 + sc * 0.04, (0.55 + size * 0.65) * (0.7 + sc * 0.45), dur);
      n.connect(flt); flt.connect(ng); ng.connect(out); n.start(now, Math.random()); n.stop(now + dur + 0.12);
    }
  },
  blip(combo = 0, scale = 0.2) {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime; if (now - this.lastBlip < 0.038) return; this.lastBlip = now;
    const sc = [0, 2, 4, 7, 9], i = combo % 15, note = 69 + sc[i % 5] + 12 * Math.floor(i / 5);
    const pScale = player ? scaleOf(player) : scale;
    const pitchMul = lerp(1.0, 0.38, pScale);
    const f = 440 * Math.pow(2, (note - 69) / 12) * pitchMul;
    const out = this.out(rand(-0.3, 0.3), 0.38, 0.085), o = c.createOscillator(), g = c.createGain();
    o.type = pScale > 0.55 ? 'sine' : 'triangle'; o.frequency.value = f; this.env(g, now, 0.006, 1, 0.24 + pScale * 0.15);
    o.connect(g); g.connect(out); o.start(now); o.stop(now + 0.42);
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
  capture() {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime, out = this.out(0, 0.7, 0.22);
    [220, 330, 440, 660].forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(f * 0.6, now + i * 0.04); o.frequency.exponentialRampToValueAtTime(f * 1.4, now + 0.55 + i * 0.04);
      this.env(g, now + i * 0.04, 0.02, 0.4, 0.65); o.connect(g); g.connect(out); o.start(now + i * 0.04); o.stop(now + 0.75 + i * 0.04);
    });
  },
  satShot(pan, vol) {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime, out = this.out(pan, 0.2, 0.07 * vol);
    const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(1350, now); o.frequency.exponentialRampToValueAtTime(360, now + 0.14);
    this.env(g, now, 0.002, 1, 0.16); o.connect(g); g.connect(out); o.start(now); o.stop(now + 0.18);
  },
  grb() {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime, out = this.out(0, 0.85, 0.5);
    const n = this.src(), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(2400, now); bp.frequency.exponentialRampToValueAtTime(280, now + 2.0);
    const g = c.createGain(); this.env(g, now, 0.04, 0.9, 2.2); n.connect(bp); bp.connect(g); g.connect(out); n.start(now); n.stop(now + 2.3);
  },
  gwChirp() {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime, out = this.out(0, 0.8, 0.35);
    const o = c.createOscillator(), g = c.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(42, now); o.frequency.exponentialRampToValueAtTime(340, now + 0.45);
    this.env(g, now, 0.06, 0.9, 0.52); o.connect(g); g.connect(out); o.start(now); o.stop(now + 0.56);
  },
  bhFall() {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime, out = this.out(0, 1, 0.6);
    // Extended 11s haunting Hans Zimmer / Three-Body cosmic time-dilation soundscape
    const o1 = c.createOscillator(), g1 = c.createGain(); o1.type = 'sine';
    o1.frequency.setValueAtTime(110, now); o1.frequency.exponentialRampToValueAtTime(22, now + 10.2);
    g1.gain.setValueAtTime(0.0001, now); g1.gain.exponentialRampToValueAtTime(0.9, now + 2.2); g1.gain.exponentialRampToValueAtTime(0.0001, now + 10.9);
    o1.connect(g1); g1.connect(out); o1.start(now); o1.stop(now + 11.0);
    // Organ-like cosmic farewell chord swelling as external epochs race by
    [110, 165, 220, 261.6].forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass';
      lp.frequency.setValueAtTime(180, now + 1.8); lp.frequency.exponentialRampToValueAtTime(1100, now + 6.5); lp.frequency.exponentialRampToValueAtTime(120, now + 10.4);
      g.gain.setValueAtTime(0.0001, now + 1.8); g.gain.exponentialRampToValueAtTime(0.11, now + 4.8 + i * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, now + 10.6);
      o.connect(lp); lp.connect(g); g.connect(out); o.start(now + 1.8); o.stop(now + 10.8);
    });
    const n = this.src(this.brown), lp = c.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(360, now); lp.frequency.exponentialRampToValueAtTime(48, now + 10.4);
    const ng = c.createGain(); this.env(ng, now, 0.8, 0.72, 10.6); n.connect(lp); lp.connect(ng); ng.connect(out); n.start(now); n.stop(now + 10.8);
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
addEventListener('mousedown', (e) => {
  if (state === 'bhfall' && bhFall && bhFall.t > 3.5) { bhFall.t = bhFall.dur; return; }
  if (e.button === 0 && e.target === cvs) mouse.down = true;
  if (e.button === 2 && state === 'play') captureSatellites();
  AudioSys.init();
});
addEventListener('mouseup', (e) => { if (e.button === 0) mouse.down = false; });
addEventListener('contextmenu', (e) => e.preventDefault());

// Virtual joystick on canvas for iOS / mobile
cvs.addEventListener('touchstart', (e) => {
  e.preventDefault(); enableTouchUI(); AudioSys.init(); mouse.active = false;
  if (state === 'bhfall' && bhFall && bhFall.t > 3.5) { bhFall.t = bhFall.dur; return; }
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
const btnBoost = $('btnBoost'), btnHarvest = $('btnHarvest'), btnCapture = $('btnCapture'), btnPause = $('btnPause'), btnMute = $('btnMute'), btnFact = $('btnFact'), factPanel = $('factPanel');
btnCapture.addEventListener('touchstart', (e) => {
  e.preventDefault(); e.stopPropagation(); enableTouchUI(); AudioSys.init();
  btnCapture.classList.add('pressed'); if (state === 'play') captureSatellites();
}, { passive: false });
btnCapture.addEventListener('touchend', (e) => { e.preventDefault(); e.stopPropagation(); btnCapture.classList.remove('pressed'); }, { passive: false });
btnCapture.addEventListener('click', (e) => { e.stopPropagation(); if (state === 'play') captureSatellites(); });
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
  if (e.code === 'KeyC' && state === 'play') captureSatellites();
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
  if (state === 'bhfall') updateBHFall(dtReal);
  if (state === 'tidalBreakup') updateTidalBreakup(dtReal);
  if (state === 'play' || state === 'dead') {
    if (state === 'play') playTime += dt;
    gameTime += dt;
    updatePlayer(dt);
    if (state === 'play') updateEvents(dt);
    updateExtraEvents(dt);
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
  } else if (state === 'bhfall') {
    drawBHFall(realTime);
    postFX();
  } else if (state === 'tidalBreakup') {
    drawTidalBreakup(realTime);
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
window.__game = { get player() { return player; }, get bodies() { return bodies; }, get frags() { return frags; }, startDroplet, startFoil, spawnFleet, photoidStrike, startMeteorStorm, startKilonova, startGRB, spawnWhiteHole, startDarkEnergyWave, captureSatellites, startBHFall, startTidalBreakup, awardTrait };
})();

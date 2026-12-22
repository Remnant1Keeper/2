/* =====================================================================
   ENGINE — единый пул «атомов» и непрерывный scroll-таймлайн.

   • Существует ровно N атомов. Они не создаются и не удаляются —
     только перемещаются, меняют размер, форму, цвет, подпись и роль.
   • Каждая «сцена» (beat) — раскладка: какое состояние должен иметь каждый
     атом в ключевой точке статьи.
   • Между двумя ключевыми точками положение каждого атома — непрерывная
     функция scrollY. Поверх этого живёт время T: орбиты, «дыхание», мигание.

   ОПТИМИЗАЦИЯ ОТРИСОВКИ (элементы не удаляются):
   – каждое свойство стиля пишется в DOM только если его значение изменилось;
   – размер/цвет/подпись меняются только во время переходов, в покое идут
     лишь transform и opacity (их считает компоновщик, без перекладки);
   – свечение вынесено в отдельный слой, управляемый только прозрачностью;
   – у атома нет box-shadow, который пришлось бы перерисовывать каждый кадр.
   ===================================================================== */

export const VW = 1000;           // виртуальная ширина сцены
export const VH = 760;            // виртуальная высота сцены
export const N = 92;              // количество атомов

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = t => t * t * (3 - 2 * t);

export const DEF = Object.freeze({
  x: 500, y: 380, w: 16, h: 16, rot: 0, r: 1,
  fill: [51, 65, 85, 1], stroke: [0, 0, 0, 0], tc: [226, 232, 240, 1],
  a: 1, fs: 24, glow: 0, sh: 0, lrot: 0, ly: 0, z: 2,
  label: '', mono: 1, bold: 0, anim: null, act: null
});

export const motion = { amount: 1 };

/* ---------- ФОРМАТ СТРАНИЦЫ ---------- */
export const LKEYS = ['sx', 'sy', 'sw', 'sh', 'cx', 'cy', 'cw', 'fs', 'ba', 'rot', 'gx', 'gy', 'ang', 'gs',
  'mx', 'my', 'ms', 'mr', 'ma', 'fa', 'fr', 'ar', 'ag', 'ab'];
export function mixLayout(A, B, t, out) {
  for (let i = 0; i < LKEYS.length; i++) { const k = LKEYS[i]; out[k] = A[k] + (B[k] - A[k]) * t; }
  return out;
}

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* индивидуальные случайные числа атомов (для стаггера переходов) */
const RND = [];
export const DP = [];   // базовые параметры «домашней» позиции атома
const DUST = [];        // скрытое состояние неиспользуемого атома
for (let i = 0; i < N; i++) {
  const r = rng(i * 977 + 31);
  RND.push(r());
  DP.push({ x: -230 + r() * 1460, y: -110 + r() * 980 });
  DUST.push({ ...DEF, w: 8, h: 8, z: 1, a: 0, x: -1200, y: -1200 });
}

/* ---------- Сцена: список «ролей», которые нужно раздать атомам ---------- */
export class Scene {
  constructor() { this.entries = []; this.cap = ''; this.text = ''; this.ext = ''; this.notes = []; }
  put(key, st, from, into) {
    const s = Object.assign({}, DEF, st);
    if (st.rp !== undefined) s.r = Math.min(1, st.rp / (Math.max(1, Math.min(s.w, s.h)) / 2));
    this.entries.push({ key, s, from, into });
    return s;
  }
  /** Подпись-«выноска» к элементу: видна в режиме «Подробно». side: r | l | t | b */
  note(key, text, side = 'r') { this.notes.push({ key, text, side }); }
}

/* ---------- компиляция: раздача ролей атомам ---------- */
export function compile(beats, build) {
  const scenes = beats.map(b => {
    const S = new Scene();
    build(b, S);
    return { beat: b, scene: S };
  });
  const frequency = new Map();
  for (const { scene } of scenes) for (const e of scene.entries)
    frequency.set(e.key, (frequency.get(e.key) || 0) + 1);
  const stableKeys = [...frequency.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, Math.min(48, frequency.size))
    .map(([key]) => key);
  const stableIndex = new Map(stableKeys.map((key, i) => [key, i]));
  const dynamicStart = stableKeys.length;
  const lastPose = new Map();
  let prev = null;

  for (const { beat: b, scene: S } of scenes) {
    const states = new Array(N).fill(null);
    const keys = new Map();
    const used = new Uint8Array(N);
    const rest = [];

    for (const e of S.entries) {
      const fixed = stableIndex.get(e.key);
      if (fixed !== undefined && !used[fixed]) {
        used[fixed] = 1; states[fixed] = e.s; keys.set(e.key, fixed);
        lastPose.set(e.key, e.s);
      } else rest.push(e);
    }

    for (const e of rest) {
      const par = e.from !== undefined
        ? (prev?.keys.get(e.from) ?? stableIndex.get(e.from))
        : undefined;
      let best = -1;
      const old = prev?.keys.get(e.key);
      if (old !== undefined && old >= dynamicStart && !used[old]) best = old;

      for (let pass = 0; pass < 2 && best < 0; pass++) {
        let bd = 1e18;
        for (let i = dynamicStart; i < N; i++) {
          if (used[i]) continue;
          const ps = prev?.states[i];
          if (par !== undefined && pass === 0 && ps) continue;
          let ax, ay;
          const parentPose = par !== undefined ? (prev?.states[par] || lastPose.get(e.from)) : null;
          if (parentPose) { ax = parentPose.x; ay = parentPose.y; }
          else if (ps) { ax = ps.x; ay = ps.y; }
          else { ax = DP[i].x; ay = DP[i].y; }
          let d = Math.hypot(ax - e.s.x, ay - e.s.y);
          if (ps && par === undefined) d *= 0.7;
          if (d < bd) { bd = d; best = i; }
        }
      }
      if (best < 0) { console.warn('Пул атомов исчерпан:', b.id, b.i, e.key); continue; }
      used[best] = 1; states[best] = e.s; keys.set(e.key, best); lastPose.set(e.key, e.s);
      if (par !== undefined && prev && !prev.states[best]) {
        const P = prev.states[par] || lastPose.get(e.from);
        if (P) prev.states[best] = Object.assign({}, P, { a: 0, glow: 0, anim: null, z: Math.max(0, P.z - 0.1) });
      }
    }
    // Слияние: атом сохраняет идентичность, но становится маленькой частью принимающего объекта
    const mergeGroups = new Map();
    for (const e of S.entries) if (e.into) {
      if (!mergeGroups.has(e.into)) mergeGroups.set(e.into, []);
      mergeGroups.get(e.into).push(e);
    }
    for (const [hostKey, children] of mergeGroups) {
      const hostIndex = keys.get(hostKey);
      const host = hostIndex === undefined ? null : states[hostIndex];
      if (!host) continue;
      const diameter = Math.max(5, Math.min(13, host.h * 0.11, host.w / (children.length * 2.2)));
      const gap = diameter * 1.65;
      children.forEach((entry, slot) => {
        const idx = keys.get(entry.key);
        if (idx === undefined || idx === hostIndex) return;
        const atom = states[idx];
        atom.x = host.x + (slot - (children.length - 1) / 2) * gap;
        atom.y = host.y + host.h * 0.37;
        atom.w = diameter; atom.h = diameter; atom.r = 1;
        atom.label = ''; atom.fs = 0; atom.ly = 0; atom.lrot = 0;
        atom.a = host.a; atom.z = host.z + 2; atom.glow = 0.18;
        lastPose.set(entry.key, atom);
      });
    }

    b.states = states; b.keys = keys; b.cap = S.cap; b.text = S.text; b.ext = S.ext; b.notes = S.notes;
    prev = { states, keys };
  }
}

/* ---------- Цвет ---------- */
const colOf = a => a._s || (a._s = `rgba(${a[0] | 0},${a[1] | 0},${a[2] | 0},${a[3].toFixed(3)})`);
const mixCol = (a, b, t) =>
  `rgba(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)},${(a[3] + (b[3] - a[3]) * t).toFixed(3)})`;
const colorAt = (a, b, t) => (a === b || t === 0 ? colOf(a) : t === 1 ? colOf(b) : mixCol(a, b, t));
const mp = (A, B, t, p) => A[p] + (B[p] - A[p]) * t;
const put = (c, st, prop, val) => { if (c[prop] !== val) { c[prop] = val; st[prop] = val; } };

const COPY_KEYS = Object.keys(DEF);

/* ---------- Сцена на экране ---------- */
export class Stage {
  constructor(root) {
    this.root = root;
    this.els = []; this.spans = []; this.gls = []; this.hid = new Uint8Array(N);
    this.cache = [];
    this.k = 1; this.ox = 0; this.oy = 0; this.rect = { x: 0, y: 0, w: 1, h: 1 }; this.lay = {}; this.y = 0; this.T = 0;
    this.scr = [[], [], [], []];
    for (let i = 0; i < N; i++) {
      const el = document.createElement('div');
      el.className = 'atom';
      el.style.visibility = 'hidden';
      const gl = document.createElement('i'); gl.className = 'gl';
      const sp = document.createElement('span');
      el.appendChild(gl); el.appendChild(sp);
      root.appendChild(el);
      this.els.push(el); this.spans.push(sp); this.gls.push(gl);
      this.hid[i] = 1;
      this.cache.push({});
    }
  }

  /** окно, в которое вписывается виртуальная сцена */
  fit(L) {
    const vw = innerWidth, vh = innerHeight;
    const x0 = L.sx * vw, y0 = L.sy * vh, w = Math.max(40, L.sw * vw), h = Math.max(40, L.sh * vh);
    this.k = Math.min(w * 0.97 / VW, h * 0.95 / VH);
    this.ox = x0 + (w - VW * this.k) / 2;
    this.oy = y0 + (h - VH * this.k) / 2;
    this.rect.x = x0; this.rect.y = y0; this.rect.w = w; this.rect.h = h;
    return this.rect;
  }

  /** Состояние атома i в сцене beat; slot — номер рабочей копии для анимаций. */
  getState(beat, i, y, slot) {
    const s = beat.states[i];
    if (!s) return DUST[i];
    if (!s.anim) return s;
    const o = this.scr[slot][i] || (this.scr[slot][i] = {});
    for (let q = 0; q < COPY_KEYS.length; q++) o[COPY_KEYS[q]] = s[COPY_KEYS[q]];
    const r = s.anim(y - beat.anchor, this.T);
    for (const k in r) o[k] = r[k];
    return o;
  }

  /** Атом, которого в соседней сцене «нет»: он не улетает, а проявляется / гаснет на месте. */
  ghost(src, i, slot) {
    const o = this.scr[slot][i] || (this.scr[slot][i] = {});
    for (let q = 0; q < COPY_KEYS.length; q++) o[COPY_KEYS[q]] = src[COPY_KEYS[q]];
    o.a = 0; o.glow = 0; o.act = null;
    return o;
  }

  locate(y, beats) {
    const n = beats.length - 1;
    if (y <= beats[0].anchor) return { a: 0, b: 0, raw: 0, hold: 0.1 };
    if (y >= beats[n].anchor) return { a: n, b: n, raw: 0, hold: 0.1 };
    let lo = 0, hi = n;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (beats[m].anchor <= y) lo = m; else hi = m; }
    const A = beats[lo], B = beats[hi];
    const u = (y - A.anchor) / (B.anchor - A.anchor);
    const hold = Math.min(A.hold, B.hold);
    return { a: lo, b: hi, raw: clamp((u - hold) / (1 - 2 * hold)), hold };
  }

  /**
   * y — положение на таймлайне (для орбит), T — время в секундах.
   * ov — «перелёт»: принудительный сегмент {a, b, raw} между далёкими сценами.
   */
  render(y, beats, T, ov) {
    const seg = ov ? { a: ov.a, b: ov.b, raw: ov.raw, hold: 0.1 } : this.locate(y, beats);
    const A = beats[seg.a], B = beats[seg.b];
    const stag = seg.hold < 0.08 ? 0.18 : 0.45;
    const same = A === B;
    const te = same ? 0 : ease(seg.raw);
    mixLayout(A.lay, B.lay, te, this.lay);
    this.fit(this.lay);
    this.y = y; this.T = motion.amount ? T : 0;
    const settled = same || seg.raw <= 0 || seg.raw >= 1;
    for (let i = 0; i < N; i++) {
      let sa = this.getState(A, i, ov ? ov.ya : y, 0);
      let sb = same ? sa : this.getState(B, i, ov ? ov.yb : y, 1);
      if (!same) {
        // «пустой» атом (его роли нет в сцене) проявляется/гаснет на месте; атомы с явным родителем (from) не трогаем
        if (sa === DUST[i] && sb.a >= 0.02) sa = this.ghost(sb, i, 2);
        else if (sb === DUST[i] && sa.a >= 0.02) sb = this.ghost(sa, i, 3);
      }
      const tr = clamp(seg.raw * (1 + stag) - stag * RND[i]);
      this.paint(i, sa, sb, same ? 0 : ease(tr));
    }
    return { near: seg.raw > 0.5 ? seg.b : seg.a, seg, te, lay: this.lay, rect: this.rect, settled };
  }

  paint(i, A, B, t) {
    const k = this.k, el = this.els[i], c = this.cache[i];
    const w = Math.max(0, mp(A, B, t, 'w')) * k, h = Math.max(0, mp(A, B, t, 'h')) * k, a = mp(A, B, t, 'a');
    if (a < 0.01 || w < 0.5 || h < 0.5) {
      if (!this.hid[i]) { el.style.visibility = 'hidden'; this.hid[i] = 1; }
      return;
    }
    if (this.hid[i]) { el.style.visibility = 'visible'; this.hid[i] = 0; }
    const st = el.style;
    const T = this.T;

    /* «дыхание»: плавная волна по сцене — соседние элементы дышат согласованно */
    const x0 = mp(A, B, t, 'x'), y0 = mp(A, B, t, 'y');
    const amp = motion.amount * Math.min(2.4, 0.9 + Math.min(w, h) * 0.03);
    const ph = T * 0.85 + x0 * 0.0045 + y0 * 0.0065 + this.y * 0.003;
    const x = this.ox + x0 * k + Math.cos(ph) * amp, y = this.oy + y0 * k + Math.sin(ph * 1.17) * amp * 0.8;

    const wS = w.toFixed(1) + 'px', hS = h.toFixed(1) + 'px';
    if (c.w !== wS || c.h !== hS) {
      c.w = wS; c.h = hS; st.width = wS; st.height = hS;
      put(c, st, 'borderWidth', Math.max(1, 1.4 * k).toFixed(2) + 'px');
    }
    st.transform = `translate3d(${(x - w / 2).toFixed(2)}px,${(y - h / 2).toFixed(2)}px,0) rotate(${mp(A, B, t, 'rot').toFixed(2)}deg)`;
    put(c, st, 'opacity', a.toFixed(3));
    put(c, st, 'borderRadius', (mp(A, B, t, 'r') * Math.min(w, h) / 2).toFixed(1) + 'px');
    put(c, st, 'backgroundColor', colorAt(A.fill, B.fill, t));
    put(c, st, 'borderColor', colorAt(A.stroke, B.stroke, t));
    put(c, st, 'zIndex', String(Math.round((t < 0.5 ? A : B).z)));

    /* свечение: отдельный слой, меняется только прозрачность (плюс лёгкая пульсация) */
    const gl = mp(A, B, t, 'glow'), g = this.gls[i];
    if (gl > 0.02) {
      const gc = t < 0.5 ? A.stroke : B.stroke, ga = t < 0.5 ? A.fill : B.fill;
      const base = gc[3] > 0.05 ? gc : ga;
      const col = `rgb(${base[0] | 0},${base[1] | 0},${base[2] | 0})`;
      if (c.glc !== col) { c.glc = col; g.style.color = col; }
      const pulse = 1 + motion.amount * 0.16 * Math.sin(T * 1.7 + i * 0.9);
      const go = Math.min(1, gl * 0.62 * pulse).toFixed(3);
      if (c.glo !== go) { c.glo = go; g.style.opacity = go; }
    } else if (c.glo !== '0') { c.glo = '0'; g.style.opacity = '0'; }

    /* форма «наконечник стрелки» */
    const shp = mp(A, B, t, 'sh');
    put(c, st, 'clipPath', shp > 0.001 ? `polygon(0 0,100% ${(50 * shp).toFixed(1)}%,100% ${(100 - 50 * shp).toFixed(1)}%,0 100%)` : '');

    /* кликабельные атомы (например, «Заново») */
    const act = a > 0.5 ? ((t < 0.5 ? A : B).act || '') : '';
    if (c.act !== act) { c.act = act; el.dataset.act = act; st.pointerEvents = act ? 'auto' : 'none'; }

    /* подпись */
    const sp = this.spans[i];
    const la = A.label, lb = B.label;
    let label, lo = 1;
    if (la === lb) label = la;
    else if (t < 0.5) { label = la; lo = 1 - t * 2; }
    else { label = lb; lo = t * 2 - 1; }
    if (label !== c.label) { c.label = label; sp.textContent = label; }
    if (!label) { if (c.so !== '0') { c.so = '0'; sp.style.opacity = '0'; } return; }
    const side = t < 0.5 ? A : B;
    const ss = sp.style;
    const so = lo.toFixed(3);
    if (c.so !== so) { c.so = so; ss.opacity = so; }
    const fs = (mp(A, B, t, 'fs') * k).toFixed(1) + 'px';
    if (c.fs !== fs) { c.fs = fs; ss.fontSize = fs; }
    const tc = colorAt(A.tc, B.tc, t);
    if (c.tc !== tc) { c.tc = tc; ss.color = tc; }
    const ff = side.mono ? 'var(--mono)' : 'var(--sans)';
    if (c.ff !== ff) { c.ff = ff; ss.fontFamily = ff; }
    const fw = side.bold ? '700' : '500';
    if (c.fw !== fw) { c.fw = fw; ss.fontWeight = fw; }
    const ly = mp(A, B, t, 'ly') * k, lr = mp(A, B, t, 'lrot');
    const lt = (ly || lr) ? `translateY(${ly.toFixed(1)}px) rotate(${lr.toFixed(1)}deg)` : '';
    if (c.lt !== lt) { c.lt = lt; ss.transform = lt; }
  }
}

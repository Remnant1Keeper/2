/* =====================================================================
   SCENES — раскладки единого пула атомов для каждой точки статьи.
   Здесь нет ни одного «нового» объекта: каждая функция только говорит,
   КАК должны выглядеть и ГДЕ стоять уже существующие элементы.
   ===================================================================== */

/* ---------- палитра ---------- */
export const COL = {
  violet: [167, 139, 250], sky: [56, 189, 248], amber: [251, 191, 36], mint: [94, 234, 212],
  coral: [251, 113, 133], pink: [244, 114, 182], slate: [148, 163, 184], white: [241, 245, 249]
};
export const tint = (c, a) => [c[0], c[1], c[2], a];
export const lite = (c, m = 0.6) => [Math.round(c[0] + (255 - c[0]) * m), Math.round(c[1] + (255 - c[1]) * m), Math.round(c[2] + (255 - c[2]) * m), 1];
export const LINE = [148, 163, 184, 0.5];
export const ACT = tint(COL.mint, 0.95);

/* ---------- мини-лексер Python: код собирается из атомов-токенов ---------- */
const KW = new Set(['for', 'in', 'while', 'if', 'else', 'break', 'continue']);
const RE = /"[^"]*"|[A-Za-z_]\w*\(?|\d+|\+=|==|\):?|-\d+|[^\s\w]/g;
function kindOf(t) {
  if (t[0] === '"') return 'str';
  if (/^-?\d/.test(t)) return 'num';
  if (t.endsWith('(')) return 'fn';
  if (KW.has(t)) return 'kw';
  if (/^[A-Za-z_]/.test(t)) return 'id';
  return 'pun';
}
function lex(src) {
  const ind = src.length - src.trimStart().length;
  const toks = (src.trim().match(RE) || []).map(t => ({ t, kind: kindOf(t) }));
  return { ind, toks };
}
export const tokW = (t, fs) => Math.max(fs * 1.15, [...t].length * fs * 0.6 + fs * 0.72);
const KC = { kw: COL.violet, id: COL.sky, num: COL.amber, fn: COL.mint, str: COL.pink, pun: COL.slate };
function tokStyle(kind, hl, override) {
  const c = override || KC[kind];
  const pun = kind === 'pun' && !override;
  return {
    fill: tint(c, hl ? 0.4 : pun ? 0.07 : 0.16),
    stroke: tint(c, hl ? 1 : pun ? 0.22 : 0.5),
    tc: lite(c, pun ? 0.72 : 0.6), glow: hl ? 0.9 : 0
  };
}

/** Код как набор атомов-токенов. */
export function code(S, pre, lines, x, y, fs, o = {}) {
  const lh = o.lh || fs * 1.7, h = fs * 1.5, gap = fs * 0.2, cw = fs * 0.6;
  const pos = {}; let right = 0;
  lines.forEach((src, li) => {
    if (!src) return;
    const { ind, toks } = lex(src);
    const ws = toks.map(t => tokW(t.t, fs));
    const total = ws.reduce((a, b) => a + b, 0) + gap * (toks.length - 1) + ind * cw;
    let cx = o.cx !== undefined ? o.cx - total / 2 + ind * cw : x + ind * cw;
    const cy = y + li * lh;
    toks.forEach((tk, ti) => {
      const id = `${li}.${ti}`;
      const key = (o.keys && o.keys[id]) || `${pre}.${id}`;
      const hl = !!(o.hl && o.hl(li, ti, tk));
      const dim = o.hl && o.dimNon && !hl ? 0.42 : 1;
      const la = o.lineA ? (o.lineA[li] ?? 1) : 1;
      const st = tokStyle(tk.kind, hl, o.recolor && o.recolor[id]);
      S.put(key, { x: cx + ws[ti] / 2, y: cy, w: ws[ti], h, rp: fs * 0.32, label: tk.t, fs, ...st, a: dim * la * (o.a ?? 1), z: hl ? 3 : 2 }, o.from && o.from[id]);
      pos[id] = { x: cx + ws[ti] / 2, y: cy, w: ws[ti], h };
      cx += ws[ti] + gap;
    });
    right = Math.max(right, cx);
  });
  return { pos, right, lh, h };
}

/* ---------- примитивы раскладки ---------- */
export function panel(S, key, x, y, w, h, label, o = {}) {
  const fs = o.fs || 14;
  S.put(key, {
    x, y, w, h, rp: o.rp ?? 18, fill: o.fill || [255, 255, 255, 0.035], stroke: o.stroke || [255, 255, 255, 0.13],
    tc: o.tc || [148, 163, 184, 1], label: label || '', fs, ly: o.center ? 0 : -h / 2 + fs * 1.35 + 6,
    z: 0, a: o.a ?? 1, glow: o.glow || 0, mono: o.mono ?? 1, rot: o.rot || 0
  }, o.from);
}
export function pill(S, key, x, y, w, h, label, c, o = {}) {
  S.put(key, {
    x, y, w, h, rp: o.rp ?? h / 2, fill: tint(c, o.fa ?? 0.16), stroke: tint(c, o.sa ?? 0.6), tc: lite(c, 0.55),
    label, fs: o.fs || 20, glow: o.glow || 0, mono: o.mono ?? 1, a: o.a ?? 1, z: o.z ?? 2, bold: o.bold ?? 0,
    rot: o.rot || 0, lrot: o.lrot || 0
  }, o.from);
}
export function seg(S, key, x1, y1, x2, y2, o = {}) {
  const dx = x2 - x1, dy = y2 - y1, c = o.c || LINE;
  S.put(key, {
    x: (x1 + x2) / 2, y: (y1 + y2) / 2, w: Math.hypot(dx, dy), h: o.th || 3, rot: Math.atan2(dy, dx) * 180 / Math.PI,
    r: 1, fill: c, stroke: [c[0], c[1], c[2], 0], glow: o.glow || 0, z: 1, a: o.a ?? 1, anim: o.anim || null
  }, o.from);
}
export function arrow(S, key, pts, o = {}) {
  const c = o.c || LINE, n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const [x1, y1] = pts[i]; let [x2, y2] = pts[i + 1];
    if (i === n - 2) { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1; x2 -= dx / l * 12; y2 -= dy / l * 12; }
    seg(S, `${key}.s${i}`, x1, y1, x2, y2, o);
  }
  const [px, py] = pts[n - 2], [qx, qy] = pts[n - 1];
  const ang = Math.atan2(qy - py, qx - px);
  S.put(`${key}.h`, {
    x: qx - Math.cos(ang) * 9, y: qy - Math.sin(ang) * 9, w: 18, h: 16, rot: ang * 180 / Math.PI, sh: 1, r: 0,
    fill: c, stroke: [c[0], c[1], c[2], 0], glow: o.glow || 0, z: 1, a: o.a ?? 1, anim: o.anim || null
  });
}
/* ---------- анимации, зависящие от времени ---------- */
const mixArr = (a, b, s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s, a[3] + (b[3] - a[3]) * s];

/** Мигание: заливка плавно переходит между двумя цветами, свечение пульсирует. period — секунд на цикл. */
export function blink(c1, c2, o = {}) {
  const per = o.period || 2, ph = o.phase || 0, g = o.glow ?? 0.7;
  return (d, t) => {
    const s = 0.5 + 0.5 * Math.sin((t / per + ph) * Math.PI * 2);
    return { fill: mixArr(c1, c2, s), glow: s * g, ...(o.a ? { a: o.a * (0.55 + 0.45 * s) } : null) };
  };
}

/** Движение по ломаной: точка бежит по маршруту и повторяет круг каждые period секунд. */
export function pathAnim(pts, period, o = {}) {
  const lens = []; let total = 0;
  for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); lens.push(l); total += l; }
  return (d, t) => {
    const u = (((t / period) + (o.phase || 0)) % 1 + 1) % 1;
    let s = u * total, i = 0;
    while (i < lens.length - 1 && s > lens[i]) { s -= lens[i]; i++; }
    const f = lens[i] ? s / lens[i] : 0;
    const env = Math.min(1, u * 8, (1 - u) * 8);
    return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, a: (o.a ?? 1) * env };
  };
}

/** Шаг между элементами, равномерно раскладывающий m штук по ширине width (но не шире max). */
export const spreadStep = (m, width, max = 170) => (m <= 1 ? 0 : Math.min(max, width / (m - 1)));
export const spreadX = (j, m, cx, width, max = 170) => cx + (j - (m - 1) / 2) * spreadStep(m, width, max);

/* ---------- орбиты ---------- */
/**
 * Кольцо квадратиков. spd — угловая скорость в покое (°/с, + по часовой стрелке),
 * k — как сильно прокрутка страницы раскручивает кольцо при переходе между сценами.
 */
export function ring(S, pre, cx, cy, R, n, o = {}) {
  const cols = [COL.mint, COL.amber, COL.violet, COL.sky, COL.coral, COL.pink];
  const size = o.size || 58, k = o.k ?? 0.12, spd = o.spd ?? 0;
  for (let j = 0; j < n; j++) {
    const c = cols[(j + (o.shift || 0)) % cols.length], a0 = j / n * 360 - 90;
    const lab = o.labels ? o.labels[j] : '';
    const ex = o.each ? o.each(j) : null;
    S.put(`${pre}${j}`, {
      x: cx + R * Math.cos(a0 * Math.PI / 180), y: cy + R * Math.sin(a0 * Math.PI / 180), w: size, h: size, rp: size * 0.3,
      fill: tint(c, 0.2), stroke: tint(c, 0.85), tc: lite(c, 0.6), label: lab, fs: o.fs || 24, glow: o.glow ?? 0.35, z: o.z ?? 2,
      ...ex,
      anim: (d, t) => { const a = (a0 + spd * t + d * k) * Math.PI / 180; return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }; }
    });
  }
}

/** Конфетти: маленькие блоки «статично плавают» — стоят на месте и мягко покачиваются. */
export function confetti(S, pre, n, o = {}) {
  const cols = [COL.mint, COL.amber, COL.violet, COL.sky, COL.coral, COL.pink];
  let s = o.seed || 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let j = 0; j < n; j++) {
    const c = cols[Math.floor(rnd() * cols.length)];
    const x0 = (o.x0 ?? -80) + rnd() * (o.w ?? 1000), y0 = (o.y0 ?? -10) + rnd() * (o.h ?? 780);
    const sz = 9 + rnd() * 15, wide = rnd() > 0.55 ? 0.45 : 1, round = rnd() > 0.65;
    const ph = rnd() * 6.28, ph2 = rnd() * 6.28, sp = 0.35 + rnd() * 0.45, ax = 5 + rnd() * 9, ay = 7 + rnd() * 10, rot0 = rnd() * 90 - 45;
    S.put(`${pre}${j}`, {
      x: x0, y: y0, w: sz, h: sz * wide + (wide < 1 ? 4 : 0), rot: rot0, rp: round ? sz : sz * 0.22,
      fill: tint(c, 0.22 + rnd() * 0.22), stroke: tint(c, 0.55), z: 1, glow: 0, a: 0.85,
      anim: (d, t) => ({ x: x0 + Math.sin(t * sp + ph) * ax, y: y0 + Math.cos(t * sp * 0.8 + ph2) * ay, rot: rot0 + Math.sin(t * sp * 0.7 + ph) * 18 })
    });
  }
}

/* ---------- универсальный «конвейер»: источник → переменная → тело → вывод ---------- */
export function pipeline(S, o) {
  const { top, gap, vals, e, cx = 470, pw = 620, pre = 'pl' } = o;
  const n = vals.length, done = e >= n, active = e >= 0 && e < n;
  const show = o.show || { src: 1, vr: 1, out: 1 };
  const yS = top, yV = top + gap, yB = top + 2 * gap, yO = top + 3 * gap;
  const ac = active ? ACT : LINE, ag = active ? 0.7 : 0;

  if (show.src) {
    panel(S, pre + '.src', cx, yS, pw, 108, done ? 'ИСТОЧНИК ПУСТ · ЦИКЛ ЗАВЕРШЁН' : (o.srcLabel || 'ИСТОЧНИК'), done ? { stroke: tint(COL.coral, 0.5), tc: lite(COL.coral, 0.4) } : {});
    arrow(S, pre + '.a1', [[cx, yS + 56], [cx, yV - 57]], { c: ac, glow: ag, a: done ? 0.4 : 1 });
  }
  if (show.vr) {
    panel(S, pre + '.var', cx, yV, 300, 110, `ПЕРЕМЕННАЯ ЦИКЛА · ${o.varName}`, active ? { stroke: tint(COL.amber, 0.55), glow: 0.25 } : {});
    arrow(S, pre + '.a2', [[cx, yV + 57], [cx, yB - 52]], { c: ac, glow: ag, a: done ? 0.4 : 1 });
  }
  panel(S, pre + '.bodyp', cx, yB, 460, 100, 'ТЕЛО ЦИКЛА', active ? { stroke: tint(COL.mint, 0.75), glow: 0.45 } : {});
  const bl = o.bodyLabel(active ? vals[e] : o.varName);
  S.put(o.bodyKey || (pre + '.body'), {
    x: cx, y: yB + 16, w: tokW(bl, 28), h: 44, rp: 12, fill: tint(COL.mint, active ? 0.34 : 0.16), stroke: tint(COL.mint, active ? 1 : 0.5),
    tc: lite(COL.mint, 0.6), label: bl, fs: 28, glow: active ? 0.9 : 0, z: 3
  });
  if (show.out) {
    panel(S, pre + '.out', cx, yO, pw, 96, 'ВЫВОД');
    arrow(S, pre + '.a3', [[cx, yB + 52], [cx, yO - 50]], { c: ac, glow: ag, a: done ? 0.4 : 1 });
  }
  if (show.src && o.loop !== false) {
    /* стрелка «за следующим элементом»: мигает, и по ней бежит огонёк — цикл возвращается к источнику */
    const xr = cx + pw / 2 + 44;
    const route = [[cx + 230, yB], [xr, yB], [xr, yS], [cx + pw / 2 + 2, yS]];
    const bk = done ? null : blink(LINE, tint(COL.mint, 0.95), { period: 1.9, glow: 0.8 });
    arrow(S, pre + '.lp', route, { c: LINE, a: done ? 0.4 : 1, anim: bk });
    S.put(pre + '.lpl', {
      x: xr + 30, y: (yS + yB) / 2, w: 250, h: 26, rot: -90, r: 0.3, fill: [0, 0, 0, 0], tc: [148, 163, 184, 1], label: 'ЗА СЛЕДУЮЩИМ ЭЛЕМЕНТОМ', fs: 13, z: 1,
      anim: done ? null : (d, t) => { const s = 0.5 + 0.5 * Math.sin(t / 1.9 * Math.PI * 2); return { tc: mixArr([148, 163, 184, 0.8], [140, 245, 225, 1], s) }; }
    });
    S.put(pre + '.lpd', {
      x: route[0][0], y: route[0][1], w: 14, h: 14, r: 1, fill: tint(COL.mint, 0.9), stroke: tint(COL.mint, 0), glow: done ? 0 : 1, z: 4,
      a: done ? 0 : 1, anim: done ? null : pathAnim(route, 2.4, { a: 1 })
    });
    S.note(pre + '.lpl', 'Стрелка возвращает цикл к источнику: «дай следующий элемент».', 'r');
  }
  if (show.src) {
    const nn = Math.max(1, n);
    const slot = j => cx - pw / 2 + (pw / nn) * (j + 0.5);
    const sp = Math.min(86, pw / nn), tw = Math.min(84, pw / nn - 14);
    const outX = j => spreadX(j, nn, cx, pw - 130, 190);       // вывод равномерно распределён по всей ширине окна
    vals.forEach((v, i) => {
      const key = `${pre}.v${i}`;
      const base = { label: v, rp: 16, fill: tint(COL.amber, 0.22), stroke: tint(COL.amber, 0.85), tc: lite(COL.amber, 0.65) };
      if (i < e) S.put(key, { ...base, x: outX(i), y: yO + 16, w: 58, h: 46, fs: 22, glow: 0.15, z: 2 });
      else if (i === e) S.put(key, { ...base, x: cx, y: yV + 18, w: 96, h: 58, fs: 32, glow: 1, z: 3, fill: tint(COL.amber, 0.38) });
      else S.put(key, { ...base, x: slot(i), y: yS + 14, w: Math.min(tw, sp), h: 56, fs: 28, z: 2 });
    });
  }
  if (show.src) S.note(pre + '.src', 'Источник: здесь лежат элементы, которые цикл берёт по одному.', 'l');
  if (show.vr) S.note(pre + '.var', 'Переменная цикла: имя, за которым сейчас стоит текущий элемент.', 'l');
  S.note(pre + '.bodyp', 'Тело цикла: команды, которые выполняются для каждого элемента.', 'l');
  if (show.out) S.note(pre + '.out', 'Вывод: сюда попадает то, что напечатало тело цикла.', 'l');
}

/* ---------- сцены ---------- */
export const LAB = { start: 1, stop: 6, step: 1 };

export function rangeScene(S, o) {
  const { args, start, stop, step, err } = o;
  const vals = [];
  if (!err) {
    if (step > 0) for (let v = start; v < stop && vals.length < 60; v += step) vals.push(v);
    else for (let v = start; v > stop && vals.length < 60; v += step) vals.push(v);
  }
  const { lo, hi } = o, vset = new Set(vals);
  code(S, 'rg', [`for n in range(${args.join(', ')}):`], 0, 90, 30, { cx: 500 });
  const count = hi - lo + 1, gw = Math.min(66, 920 / count), cs = Math.min(54, gw - 8);
  const X = v => 500 + (v - (lo + hi) / 2) * gw, Y = 290;
  const fs = Math.max(11, Math.min(22, cs * 0.42));
  for (let v = lo; v <= hi; v++) {
    if (vset.has(v)) S.put('cell' + v, { x: X(v), y: Y, w: cs * 1.1, h: cs * 1.3, rp: cs * 0.28, fill: tint(COL.amber, 0.3), stroke: tint(COL.amber, 0.95), tc: lite(COL.amber, 0.7), label: String(v), fs, glow: 0.55, z: 3, bold: 1 });
    else if (!err && v === stop) S.put('cell' + v, { x: X(v), y: Y, w: cs, h: cs * 1.1, rp: cs * 0.28, fill: tint(COL.coral, 0.07), stroke: tint(COL.coral, 0.9), tc: lite(COL.coral, 0.45), label: String(v), fs, glow: 0.25, z: 2 });
    else S.put('cell' + v, { x: X(v), y: Y, w: cs * 0.88, h: cs * 0.88, rp: cs * 0.24, fill: tint(COL.slate, 0.06), stroke: tint(COL.slate, 0.22), tc: [148, 163, 184, 0.85], label: String(v), fs, z: 2 });
  }
  if (!err) {
    pill(S, 'tgStart', X(start), Y - 64, 74, 28, 'start', COL.sky, { fs: 15 });
    const near = Math.abs(X(start) - X(stop)) < 80;
    pill(S, 'tgStop', X(stop), Y - (near ? 100 : 64), 74, 28, 'stop', COL.coral, { fs: 15 });
    if (vals.length >= 2) {
      const xa = X(vals[0]), xb = X(vals[vals.length - 1]);
      arrow(S, 'dir', [[xa, Y + 56], [xb, Y + 56]], { c: tint(COL.amber, 0.7) });
      pill(S, 'dirTag', (xa + xb) / 2, Y + 90, 116, 28, `шаг ${step > 0 ? '+' : ''}${step}`, COL.amber, { fs: 15 });
    }
  }
  const m = Math.min(vals.length, 12), total = m + (vals.length > 12 ? 1 : 0);
  for (let j = 0; j < m; j++) {
    S.put('chip' + j, { x: spreadX(j, total, 500, 860, 112), y: 465, w: 50, h: 46, rp: 14, fill: tint(COL.amber, 0.2), stroke: tint(COL.amber, 0.8), tc: lite(COL.amber, 0.7), label: String(vals[j]), fs: 20, z: 2 }, 'cell' + vals[j]);
  }
  if (vals.length > 12) S.put('chip12', { x: spreadX(m, total, 500, 860, 112), y: 465, w: 50, h: 46, rp: 14, fill: tint(COL.slate, 0.1), stroke: tint(COL.slate, 0.4), tc: lite(COL.slate, 0.5), label: '…', fs: 20, z: 2 });
  let seq = err ? '—' : `[${vals.join(', ')}]`;
  if (seq.length > 46) seq = seq.slice(0, 44) + '…]';
  pill(S, 'seq', 500, 552, Math.min(920, Math.max(150, seq.length * 15 + 70)), 54, seq, err || !vals.length ? COL.coral : COL.mint, { fs: 24 });
  pill(S, 'status', 500, 640, 880, 68, o.status, err || !vals.length ? COL.coral : COL.slate, { fs: 19, mono: 0, rp: 22, fa: 0.08 });
  if (!err) {
    S.note('tgStart', 'start — число, с которого начинаем (оно входит).', 't');
    S.note('tgStop', 'stop — граница: до неё доходим, но саму её не берём.', 't');
  }
  S.note('seq', 'Итог: какие числа получит переменная цикла по очереди.', 'l');
  S.note('status', 'Короткий вывод: сколько проходов (итераций) будет.', 't');
}

export function node(S, key, x, y, w, h, label, c, o = {}) {
  pill(S, key, x, y, w, h, label, c, { rp: o.rp ?? 12, fs: o.fs || 22, glow: o.glow || 0, mono: o.mono ?? 1, a: o.a ?? 1, fa: o.fa ?? 0.18 });
}

export const CTRL = [
  { lines: ['for n in range(1, 7):', '    print(n)'], vals: [1, 2, 3, 4, 5, 6], out: [1, 2, 3, 4, 5, 6], cap: 'ОБЫЧНЫЙ РЕЖИМ' },
  { lines: ['for n in range(1, 7):', '    if n == 3:', '        continue', '    print(n)'], vals: [1, 2, 3, 4, 5, 6], skip: 3, out: [1, 2, 4, 5, 6], hl: [2], cap: 'CONTINUE' },
  { lines: ['for n in range(1, 7):', '    if n == 4:', '        break', '    print(n)'], vals: [1, 2, 3, 4, 5, 6], stop: 4, out: [1, 2, 3], hl: [2], cap: 'BREAK' },
  { lines: ['for n in range(3):', '    print(n)', 'else:', '    print("Перебор завершён")'], vals: [0, 1, 2], out: [0, 1, 2], els: true, hl: [2, 3], cap: 'ELSE У ЦИКЛА' }
];

export const BUGS = [
  { before: ['for n in range(1, 5):', '    print(n)'], after: ['for n in range(1, 6):', '    print(n)'], bug: ['0.6'], fix: ['0.6'],
    ob: ['1', '2', '3', '4'], oa: ['1', '2', '3', '4', '5'], vb: '✗  5 не появилась: правая граница не входит', va: '✓  range(1, 6) → 1, 2, 3, 4, 5', cap: 'ПРАВАЯ ГРАНИЦА' },
  { before: ['for n in range(5, 1):', '    print(n)'], after: ['for n in range(5, 0, -1):', '    print(n)'], bug: ['0.6'], fix: ['0.7', '0.8'],
    ob: [], oa: ['5', '4', '3', '2', '1'], vb: '✗  шаг +1 ведёт вверх от 5 — диапазон пуст', va: '✓  отрицательный шаг: 5, 4, 3, 2, 1', cap: 'НАПРАВЛЕНИЕ ШАГА' },
  { before: ['count = 0', 'while count < 3:', '    print(count)'], after: ['count = 0', 'while count < 3:', '    print(count)', '    count += 1'], bug: ['2.0', '2.1', '2.2'], fix: ['3.0', '3.1', '3.2'],
    ob: ['0', '0', '0', '0', '0', '…'], oa: ['0', '1', '2'], vb: '✗  count не меняется — условие всегда истинно', va: '✓  count += 1 приближает конец цикла', cap: 'СОСТОЯНИЕ НЕ МЕНЯЕТСЯ' },
  { before: ['for n in range(3):', '    value = n', 'print(value)'], after: ['for n in range(3):', '    value = n', '    print(value)'], bug: ['2.0', '2.1', '2.2'], fix: ['2.0', '2.1', '2.2'],
    ob: ['2'], oa: ['0', '1', '2'], vb: '✗  print вне цикла: выполнится один раз', va: '✓  отступ ставит print в тело цикла', cap: 'ОТСТУП ОПРЕДЕЛЯЕТ ТЕЛО' }
];


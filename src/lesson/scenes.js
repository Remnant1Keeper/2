/* =====================================================================
   SCENES — раскладки единого пула атомов для каждой точки статьи.
   Здесь нет ни одного «нового» объекта: каждая функция только говорит,
   КАК должны выглядеть и ГДЕ стоять уже существующие элементы.
   ===================================================================== */
import {
  COL, tint, lite, LINE, ACT, code, panel, pill, seg, arrow, ring, confetti, pipeline, node, rangeScene,
  blink, pathAnim, spreadX, spreadStep, LAB, CTRL, BUGS, tokW
} from './kit.js';

export { LAB, COL };

/* ---------- enumerate() и zip(): «как for раздаёт части пары по именам» ---------- */
const PAIR_ENUM = {
  pre: 'en', header: 'for index, color in enumerate(colors):', body: '    print(index, color)',
  colA: COL.amber, colB: COL.pink, src: COL.sky, varA: 'index', varB: 'color',
  rec: { '0.1': COL.amber, '0.3': COL.pink, '0.5': COL.sky, '0.6': COL.sky, '1.1': COL.amber, '1.3': COL.pink },
  hlHead: [1, 3, 5, 6], xs: [200, 500, 800], aw: 58, bw: 124, zip: false,
  pairs: [['0', '"red"'], ['1', '"blue"'], ['2', '"green"']],
  srcLabel: 'colors = ["red", "blue", "green"]',
  cap: ['СПИСОК ЭЛЕМЕНТОВ', 'ENUMERATE ДЕЛАЕТ ПАРЫ', 'ЧИТАЕМ ЗАГОЛОВОК', 'ИТЕРАЦИЯ 1 · ПАРА (0, "red")', 'ИТЕРАЦИЯ 2 · ПАРА (1, "blue")'],
  endNote: 'остаётся ещё одна пара — цикл продолжится, пока пары не кончатся'
};
const PAIR_ZIP = {
  pre: 'zp', header: 'for name, role in zip(names, roles):', body: '    print(name, role)',
  colA: COL.pink, colB: COL.sky, src: COL.amber, varA: 'name', varB: 'role',
  rec: { '0.1': COL.pink, '0.3': COL.sky, '0.5': COL.amber, '0.6': COL.pink, '0.8': COL.sky, '1.1': COL.pink, '1.3': COL.sky },
  hlHead: [1, 3, 5, 6, 8], xs: [280, 720], aw: 112, bw: 190, zip: true,
  pairs: [['"Ada"', '"programmer"'], ['"Linus"', '"engineer"']],
  cap: ['ДВЕ ПОСЛЕДОВАТЕЛЬНОСТИ', 'ZIP СКЛЕИВАЕТ ПО ПОЗИЦИЯМ', 'ЧИТАЕМ ЗАГОЛОВОК', 'ИТЕРАЦИЯ 1 · ПАРА Ada + programmer', 'ИТЕРАЦИЯ 2 · ПАРЫ КОНЧИЛИСЬ'],
  endNote: 'пары закончились — цикл завершён'
};
const unq = s => s.replace(/"/g, '');

function pairScene(S, i, C) {
  const n = C.pairs.length, gap = 16, tot = C.aw + gap + C.bw, cw = tot + 44, PY = 225;
  const slotA = x => x - tot / 2 + C.aw / 2, slotB = x => x + tot / 2 - C.bw / 2;
  const active = i === 3 ? 0 : i === 4 ? 1 : -1;
  const pre = C.pre;
  code(S, pre, [C.header, C.body], 0, 50, 22, {
    cx: 500, lh: 38, recolor: C.rec, dimNon: i >= 2,
    hl: i === 2 ? ((li, ti) => li === 0 && C.hlHead.includes(ti)) : i >= 3 ? ((li) => li === 1) : null
  });
  if (i === 0) {
    if (!C.zip) {
      panel(S, 'pcL1', 500, PY, 800, 128, C.srcLabel, { stroke: tint(C.src, 0.5), tc: lite(C.src, 0.5) });
      C.pairs.forEach((p, j) => pill(S, 'pcB' + j, C.xs[j], PY + 18, C.bw, 52, p[1], C.colB, { fs: 22, rp: 14, z: 3 }));
    } else {
      panel(S, 'pcL1', 500, 180, 820, 112, 'names = ["Ada", "Linus"]', { stroke: tint(C.colA, 0.5), tc: lite(C.colA, 0.5) });
      panel(S, 'pcL2', 500, 318, 820, 112, 'roles = ["programmer", "engineer"]', { stroke: tint(C.colB, 0.5), tc: lite(C.colB, 0.5) });
      C.pairs.forEach((p, j) => {
        pill(S, 'pcA' + j, [330, 590][j], 200, C.aw, 50, p[0], C.colA, { fs: 22, rp: 14, z: 3 });
        pill(S, 'pcB' + j, [310, 650][j], 338, C.bw, 50, p[1], C.colB, { fs: 22, rp: 14, z: 3 });
      });
    }
  } else {
    C.pairs.forEach((p, j) => {
      const on = active === j, dim = active >= 0 && !on ? 0.42 : 1;
      panel(S, 'pcP' + j, C.xs[j], PY, cw, 128, `пара ${j + 1}`, { stroke: tint(on ? COL.mint : COL.slate, on ? 0.8 : 0.3), tc: on ? lite(COL.mint, 0.5) : [148, 163, 184, 1], glow: on ? 0.4 : 0, a: dim });
      pill(S, 'pcA' + j, slotA(C.xs[j]), PY + 14, C.aw, 54, p[0], C.colA, { fs: 22, rp: 14, z: 3, a: dim, glow: on ? 0.8 : i === 1 && !C.zip ? 0.5 : 0, from: C.zip ? undefined : 'pcB' + j });
      pill(S, 'pcB' + j, slotB(C.xs[j]), PY + 14, C.bw, 54, p[1], C.colB, { fs: 22, rp: 14, z: 3, a: dim, glow: on ? 0.8 : 0 });
    });
  }
  if (i === 1) pill(S, 'pcInfo', 500, 430, 780, 74, C.zip ? 'zip(names, roles) берёт элементы с одинаковой позицией\nи склеивает их в пару' : 'enumerate(colors) выдаёт не просто элементы, а пары:\n(номер, значение)', C.src, { fs: 20, mono: 0, rp: 22, fa: 0.1 });
  if (i >= 2) {
    const va = active >= 0 ? C.pairs[active][0] : null, vb = active >= 0 ? C.pairs[active][1] : null;
    panel(S, 'vrP', 500, 432, 800, 134, 'ПЕРЕМЕННЫЕ ЦИКЛА', { stroke: tint(COL.amber, 0.45), tc: lite(COL.amber, 0.5), glow: i >= 3 ? 0.18 : 0 });
    pill(S, 'vrA', 352, 456, 262, 58, active >= 0 ? `${C.varA} = ${va}` : C.varA, C.colA, { fs: 20, glow: active >= 0 ? 0.7 : 0, fa: active >= 0 ? 0.32 : 0.12 });
    pill(S, 'vrB', 648, 456, 262, 58, active >= 0 ? `${C.varB} = ${vb}` : C.varB, C.colB, { fs: 20, glow: active >= 0 ? 0.7 : 0, fa: active >= 0 ? 0.32 : 0.12 });
    const pj = active >= 0 ? active : 0, ax = slotA(C.xs[pj]), bx = slotB(C.xs[pj]);
    const on = active >= 0;
    arrow(S, 'pcArA', [[ax, PY + 44], [352, 424]], { c: tint(C.colA, on ? 0.9 : 0.45), glow: on ? 0.5 : 0 });
    arrow(S, 'pcArB', [[bx, PY + 44], [648, 424]], { c: tint(C.colB, on ? 0.9 : 0.45), glow: on ? 0.5 : 0 });
  }
  if (i >= 3) {
    panel(S, 'ouP', 500, 630, 800, 112, 'ВЫВОД', { stroke: tint(COL.mint, 0.35) });
    arrow(S, 'vrOut', [[500, 502], [500, 570]], { c: ACT, glow: 0.6 });
    for (let j = 0; j <= active; j++)
      pill(S, 'ouJ' + j, spreadX(j, n, 500, 480, 240), 650, 200, 54, `${unq(C.pairs[j][0])} ${unq(C.pairs[j][1])}`, COL.mint, { fs: 21, rp: 16, glow: j === active ? 0.8 : 0.2 });
  }
  if (i === 4) pill(S, 'pcEnd', 500, 724, 700, 34, C.endNote, COL.slate, { fs: 15, mono: 0, rp: 12, fa: 0.06 });
  S.cap = C.cap[i];

  // подписи-выноски (режим «Подробно»)
  S.note(`${pre}.0.1`, `Первое имя получит ПЕРВУЮ часть каждой пары.`, 'b');
  S.note(`${pre}.0.3`, `Второе имя получит ВТОРУЮ часть пары. Запятая между именами = «раздай части по очереди».`, 'b');
  S.note(`${pre}.0.5`, C.zip ? 'zip склеивает две последовательности в пары.' : 'enumerate превращает каждый элемент в пару (номер, значение).', 't');
  if (i >= 1) S.note('pcP0', 'Одна пара — два значения, лежащие вместе. Цикл берёт её целиком.', 'b');
  if (i >= 1) S.note('pcA0', C.zip ? 'Часть 1: элемент из names.' : 'Часть 1: номер (счёт идёт с нуля).', 't');
  if (i >= 1) S.note('pcB0', C.zip ? 'Часть 2: элемент из roles.' : 'Часть 2: само значение из списка.', 't');
  if (i >= 2) S.note('vrA', `Сюда попадает часть 1 пары — под именем ${C.varA}.`, 'l');
  if (i >= 2) S.note('vrB', `Сюда попадает часть 2 пары — под именем ${C.varB}.`, 'r');
  if (i >= 3) S.note('ouJ0', 'Тело цикла напечатало обе переменные.', 'l');
}

export const WS = { step: 25 };

export const SCENES = {
  /* ---------- ВСТУПЛЕНИЕ ---------- */
  hero(S) {
    // Внешняя орбита — положительные числа, по часовой стрелке. Внутренняя — отрицательные, против часовой.
    ring(S, 'r', 500, 390, 255, 12, { labels: [...'123456789'].concat(['10', '11', '12']), k: 0.11, spd: 7 });
    ring(S, 'q', 500, 390, 128, 6, { size: 38, fs: 15, k: -0.2, spd: -12, glow: 0.12, shift: 2, labels: ['−1', '−2', '−3', '−4', '−5', '−6'] });
    pill(S, 'heroFor', 500, 390, 160, 88, 'for', COL.violet, { fs: 46, rp: 24, glow: 0.7, bold: 1, z: 3 });
    S.cap = 'ПОЛОЖИТЕЛЬНЫЕ — ПО ЧАСОВОЙ, ОТРИЦАТЕЛЬНЫЕ — ПРОТИВ';
    S.note('heroFor', 'for — слово Python, которое запускает цикл. Всё остальное «ходит» вокруг него по кругу.', 'b');
    S.note('r0', 'Внешняя орбита: положительные числа 1, 2, 3… идут по часовой стрелке.', 'r');
    S.note('q0', 'Внутренняя орбита: отрицательные числа идут в обратную сторону.', 'l');
  },

  warmup(S) {
    code(S, 'wm', ['value = 3', 'if value > 0:', '    print(value)'], 70, 88, 36, { lh: 64, hl: li => li === 1 });
    panel(S, 'wmState', 500, 460, 880, 220, 'СОСТОЯНИЕ ПЕРЕМЕННОЙ И УСЛОВИЯ', { stroke: tint(COL.sky, 0.5), tc: lite(COL.sky, 0.5) });
    pill(S, 'wmVal', 245, 472, 290, 72, 'value = 3', COL.sky, { fs: 30, glow: 0.35 });
    arrow(S, 'wmArrow', [[398, 472], [572, 472]], { c: tint(COL.mint, 0.8), glow: 0.3 });
    pill(S, 'wmCond', 742, 472, 330, 76, '3 > 0  ·  True', COL.mint, { fs: 28, glow: 0.55 });
    pill(S, 'wmWhy', 500, 650, 800, 54, 'условие истинно → команда с отступом выполнится один раз', COL.slate, { fs: 19, mono: 0, rp: 18, fa: 0.08 });
    S.cap = 'ПЕРЕМЕННАЯ · УСЛОВИЕ · ПОСЛЕДОВАТЕЛЬНОСТЬ';
    S.note('wm.0.0', 'Имя переменной — «ярлык» на значение в памяти.', 'r');
    S.note('wm.1.0', 'if проверяет условие: ответ всегда «да» (True) или «нет» (False).', 'r');
    S.note('wm.2.0', 'Эта команда с отступом выполнится, только если условие истинно.', 'r');
    S.note('wmVal', 'Что сейчас хранится в переменной.', 'b');
    S.note('wmCond', 'Python подставил 3 вместо value и получил ответ: True.', 'b');
  },

  /* ---------- 01 · ЗАЧЕМ ЦИКЛЫ ---------- */
  loopcode(S) {
    // Блок-схема цикла: ученик ещё не знает for — показываем идею стрелкой «назад».
    const cx = 370, route = [[cx, 270], [cx, 458], [cx, 553], [640, 553], [640, 270], [cx, 270]];
    node(S, 'lfS', cx, 54, 170, 44, 'начало', COL.slate, { rp: 22, fs: 19, mono: 0 });
    node(S, 'lfI', cx, 135, 250, 56, 'число = 1', COL.sky, { fs: 22 });
    S.put('lfD', { x: cx, y: 270, w: 100, h: 100, rot: 45, rp: 14, fill: tint(COL.amber, 0.2), stroke: tint(COL.amber, 0.9), tc: lite(COL.amber, 0.7), label: 'число\n≤ 100 ?', fs: 16, lrot: -45, glow: 0.45, z: 3 });
    panel(S, 'lfBody', cx, 497, 340, 214, '', { stroke: tint(COL.mint, 0.4), tc: lite(COL.mint, 0.45) });
    S.put('nv.0.0', { x: cx, y: 458, w: 250, h: 54, rp: 14, fill: tint(COL.mint, 0.22), stroke: tint(COL.mint, 0.9), tc: lite(COL.mint, 0.65), label: 'print(число)', fs: 22, glow: 0.5, z: 3 });
    pill(S, 'lfBT', cx - 108, 391, 132, 22, 'ТЕЛО ЦИКЛА', COL.mint, { fs: 11, mono: 0, fa: 0.3 });
    node(S, 'lfU', cx, 553, 290, 54, 'число = число + 1', COL.sky, { fs: 20 });
    node(S, 'lfE', cx, 690, 170, 44, 'конец', COL.slate, { rp: 22, fs: 19, mono: 0 });
    arrow(S, 'lfA1', [[cx, 77], [cx, 106]], { c: LINE });
    arrow(S, 'lfA2', [[cx, 164], [cx, 198]], { c: LINE });
    arrow(S, 'lfA3', [[cx, 341], [cx, 428]], { c: ACT, glow: 0.4 });
    arrow(S, 'lfA4', [[cx, 486], [cx, 524]], { c: ACT, glow: 0.4 });
    arrow(S, 'lfL', [[cx + 146, 553], [640, 553], [640, 270], [cx + 74, 270]], { c: LINE, anim: blink(LINE, tint(COL.mint, 0.95), { period: 2.4, glow: 0.8 }) });
    arrow(S, 'lfN', [[cx - 74, 270], [cx - 215, 270], [cx - 215, 690], [cx - 87, 690]], { c: tint(COL.coral, 0.7) });
    pill(S, 'lfYes', cx + 36, 366, 54, 26, 'да', COL.mint, { fs: 14 });
    pill(S, 'lfNo', cx - 145, 248, 62, 26, 'нет', COL.coral, { fs: 14 });
    S.put('lfDot', { x: cx, y: 270, w: 15, h: 15, r: 1, fill: tint(COL.amber, 0.95), stroke: tint(COL.amber, 0), glow: 1, z: 4, anim: pathAnim(route, 5.2) });
    pill(S, 'lcTag', 820, 400, 270, 150, '5 блоков\nвместо 100\nкоманд', COL.mint, { fs: 28, mono: 0, rp: 26 });
    S.cap = 'С ЦИКЛОМ · ОДНО ДЕЙСТВИЕ + СТРЕЛКА НАЗАД';
    S.note('lfD', 'Ромб — вопрос. «Да» ведёт в тело цикла, «нет» — к выходу.', 'r');
    S.note('nv.0.0', 'Действие записано один раз, а выполнится столько раз, сколько нужно.', 'l');
    S.note('lfU', 'Число растёт на 1, поэтому цикл когда-нибудь дойдёт до конца.', 'l');
    S.note('lfL.s1', 'Стрелка назад — это и есть повторение: возвращаемся к вопросу.', 'r');
    S.note('lfI', 'Начальное значение: с него всё стартует.', 'l');
  },

  defn(S) {
    pill(S, 'dfTop', 500, 66, 760, 56, 'ЦИКЛ — вся конструкция повторения целиком', COL.violet, { fs: 20, mono: 0, rp: 20, fa: 0.12 });
    S.put('nv.0.0', { x: 500, y: 424, w: 250, h: 86, rp: 22, fill: tint(COL.mint, 0.22), stroke: tint(COL.mint, 1), tc: lite(COL.mint, 0.65), label: 'print(число)', fs: 30, glow: 0.8, z: 3 });
    pill(S, 'dfBT', 500, 366, 170, 28, 'ТЕЛО ЦИКЛА', COL.mint, { fs: 13, mono: 0 });
    ring(S, 'it', 500, 410, 220, 8, { labels: [...'12345678'], size: 54, k: 0.14, spd: 9, fs: 22 });
    pill(S, 'dfTag', 500, 692, 640, 60, 'один проход тела = одна итерация', COL.amber, { fs: 22, mono: 0 });
    S.cap = 'ИТЕРАЦИЯ — ОДИН ПРОХОД ТЕЛА';
    S.note('nv.0.0', 'Тело цикла — команда, которая повторяется.', 'b');
    S.note('it0', 'Каждый квадрат — одна итерация: один проход тела цикла.', 'r');
    S.note('dfTop', 'Цикл — это и тело, и правило, сколько раз его повторять.', 'b');
  },

  naive(S) {
    code(S, 'nv', ['print(1)', 'print(2)', 'print(3)', '⋮', 'print(100)'], 110, 150, 36, { lh: 92 });
    seg(S, 'brk', 470, 128, 470, 548, { th: 5, c: tint(COL.coral, 0.85) });
    seg(S, 'brk1', 470, 128, 448, 128, { th: 5, c: tint(COL.coral, 0.85) });
    seg(S, 'brk2', 470, 548, 448, 548, { th: 5, c: tint(COL.coral, 0.85) });
    pill(S, 'nvTag', 730, 338, 330, 160, '100 повторов\nодно и то же\nдействие', COL.coral, { fs: 27, mono: 0, rp: 26 });
    S.cap = 'БЕЗ ЦИКЛА · 100 КОМАНД';
  },

  model(S, i) {
    const vals = ['10', '20', '30', '40'];
    const e = i <= 1 ? -1 : i - 2;
    pipeline(S, {
      top: 120, gap: 180, cx: 470, pw: 620, vals, e, varName: 'value', bodyLabel: v => `print(${v})`, bodyKey: 'nv.0.0',
      srcLabel: 'ИСТОЧНИК · ПОСЛЕДОВАТЕЛЬНОСТЬ', show: { src: i >= 1, vr: i >= 1, out: i >= 2 }
    });
    S.cap = ['ТЕЛО ЦИКЛА', 'ИСТОЧНИК ЗНАЧЕНИЙ', 'ИТЕРАЦИЯ 1', 'ИТЕРАЦИЯ 2', 'ИТЕРАЦИЯ 3', 'ИТЕРАЦИЯ 4', 'ИСТОЧНИК ПУСТ'][i];
    if (i >= 2 && i <= 5) S.text = `<b>Итерация ${i - 1}.</b> value = ${vals[i - 2]} → выполняется <code>print(${vals[i - 2]})</code>. Затем — следующий элемент.`;
  },

  forhead(S, i) {
    const hl = (li, ti) => (i === 1 && li === 0 && ti === 0) || (i === 2 && li === 0 && ti === 1) ||
      (i === 3 && li === 0 && (ti === 2 || ti === 3)) || (i === 4 && ((li === 0 && ti === 4) || li === 1));
    const L = code(S, 'fh', ['for name in names:', '    print(name)'], 90, 190, 42, { lh: 86, hl: i ? hl : null, dimNon: true });
    const T = ['цикл for: заголовок и тело', 'for — начало конструкции перебора', 'name — переменная цикла:\nна каждой итерации получает новый элемент',
      'in names — источник элементов:\nсписок, строка, кортеж, range…', '«:» завершает заголовок,\nа блок с отступом образует тело цикла'];
    const cc = [COL.slate, COL.violet, COL.sky, COL.amber, COL.mint][i];
    pill(S, 'fhCall', 500, 450, 700, 120, T[i], cc, { fs: 26, mono: 0, rp: 26 });
    if (i) {
      const p = i === 3 ? { x: (L.pos['0.2'].x + L.pos['0.3'].x) / 2, y: 190 } : i === 4 ? L.pos['0.4'] : L.pos['0.' + (i - 1)];
      seg(S, 'fhLn', p.x, p.y + 36, Math.max(190, Math.min(810, p.x)), 388, { c: tint(cc, 0.8), th: 3, glow: 0.4 });
    } else seg(S, 'fhLn', 500, 330, 500, 388, { a: 0 });
    panel(S, 'fhTray', 500, 650, 720, 110, 'names', i === 3 ? { stroke: tint(COL.amber, 0.7), glow: 0.35 } : {});
    ['Ada', 'Linus', 'Grace'].forEach((nm, j) => {
      const lifted = i === 2 && j === 0;
      pill(S, 'nm' + j, lifted ? L.pos['0.1'].x : 300 + j * 200, lifted ? 118 : 668, lifted ? 100 : 130, 50, '"' + nm + '"', COL.pink, { fs: 24, rp: 14, glow: lifted ? 0.9 : 0, z: 3 });
    });
    S.cap = ['ЗАГОЛОВОК И ТЕЛО', 'FOR', 'ПЕРЕМЕННАЯ ЦИКЛА', 'ИСТОЧНИК ЭЛЕМЕНТОВ', 'ДВОЕТОЧИЕ И ОТСТУП'][i];
  },

  letters(S, i) {
    code(S, 'lt', ['for letter in "код":', '    print(letter)'], 110, 70, 30, { lh: 54 });
    pipeline(S, { top: 250, gap: 138, cx: 470, pw: 480, vals: ['к', 'о', 'д'], e: i - 1, varName: 'letter', bodyLabel: v => `print(${v})`, srcLabel: 'СТРОКА "код"' });
    S.cap = ['СТРОКА — ПОСЛЕДОВАТЕЛЬНОСТЬ СИМВОЛОВ', 'ШАГ 1 · «к»', 'ШАГ 2 · «о»', 'ШАГ 3 · «д»', 'СТРОКА ПЕРЕБРАНА'][i];
    if (i >= 1 && i <= 3) S.text = `<b>Шаг ${i}.</b> <code>letter = "${'код'[i - 1]}"</code> — тело получает символ и выводит его.`;
    if (i === 4) S.text = '<b>Готово.</b> Символы закончились — перебор строки завершён.';
  },

  rangeparams(S) {
    const L = code(S, 'rp', ['range(start, stop, step)'], 78, 130, 42, { recolor: { '0.3': COL.coral, '0.5': COL.amber } });
    const cards = [
      { id: '0.1', x: 185, c: COL.sky, t: 'start\n\nс какого числа начать\nпо умолчанию 0' },
      { id: '0.3', x: 500, c: COL.coral, t: 'stop\n\nдо какого числа идти\nне включая его' },
      { id: '0.5', x: 815, c: COL.amber, t: 'step\n\nна сколько менять значение\nпо умолчанию 1' }
    ];
    cards.forEach((c, j) => {
      panel(S, 'rpC' + j, c.x, 440, 290, 220, c.t, { center: true, fs: 19, mono: 0, stroke: tint(c.c, 0.6), fill: tint(c.c, 0.07), tc: lite(c.c, 0.65), glow: 0.15 });
      seg(S, 'rpS' + j, L.pos[c.id].x, 130 + 38, c.x, 330, { c: tint(c.c, 0.7), glow: 0.3 });
    });
    S.cap = 'ТРИ ПАРАМЕТРА RANGE()';
  },

  rangeex(S, i) {
    const D = [
      { args: ['5'], start: 0, stop: 5, step: 1, st: '5 значений · start = 0 по умолчанию' },
      { args: ['2', '6'], start: 2, stop: 6, step: 1, st: '4 значения · stop = 6 не включается' },
      { args: ['10', '0', '-2'], start: 10, stop: 0, step: -2, st: '5 значений · отрицательный шаг идёт вниз' }
    ][i];
    rangeScene(S, { ...D, lo: 0, hi: 10, status: D.st });
    S.cap = `RANGE(${D.args.join(', ')})`;
  },

  rangelab(S) {
    const { start, stop, step } = LAB;
    const bad = [start, stop, step].some(v => !Number.isInteger(v));
    const oor = !bad && (start < -10 || start > 20 || stop < -10 || stop > 20 || Math.abs(step) > 20);
    const err = bad || oor || step === 0;
    let status, a = start, b = stop;
    if (bad) { status = 'ПУСТОЕ ПОЛЕ — нужны целые числа в start, stop и step'; a = 0; b = 10; }
    else if (oor) { status = 'ВНЕ ДИАПАЗОНА ДЕМО: start, stop от −10 до 20, step от −20 до 20'; a = 0; b = 10; }
    else if (step === 0) status = 'ValueError: step не может быть равен 0';
    const lo = Math.min(a, b) - 1, hi = Math.max(a, b) + 1;
    const mid = (lo + hi) / 2, half = Math.max(5, (hi - lo) / 2);
    const args = bad || oor ? ['…'] : (step === 1 ? [String(start), String(stop)] : [String(start), String(stop), String(step)]);
    if (!err) {
      const vals = [];
      if (step > 0) for (let v = start; v < stop && vals.length < 80; v += step) vals.push(v);
      else for (let v = start; v > stop && vals.length < 80; v += step) vals.push(v);
      status = vals.length ? `${vals.length} ${vals.length === 1 ? 'итерация' : vals.length < 5 ? 'итерации' : 'итераций'} · stop = ${stop} не входит` : 'пустой range: тело цикла не выполнится ни разу';
    }
    rangeScene(S, { args, start: bad || oor ? 0 : start, stop: bad || oor ? 10 : stop, step: bad || oor ? 1 : step, lo: Math.round(mid - half), hi: Math.round(mid + half), err, status });
    S.cap = 'ЛАБОРАТОРИЯ RANGE()';
  },

  trace(S, i) {
    const e = i - 1, run = e >= 0 && e < 5;
    code(S, 'tr', ['for number in range(1, 6):', '    print(number)'], 110, 70, 30, { lh: 54, hl: li => (li === 0 && !run) || (li === 1 && run), dimNon: true });
    pipeline(S, { top: 245, gap: 140, cx: 470, pw: 660, vals: ['1', '2', '3', '4', '5'], e, varName: 'number', bodyLabel: v => `print(${v})`, srcLabel: 'range(1, 6)' });
    S.cap = i === 0 ? 'ГОТОВО К ЗАПУСКУ' : i === 6 ? 'ЦИКЛ ЗАВЕРШЁН' : `ИТЕРАЦИЯ ${i} / 5`;
    if (run) S.text = `<b>Итерация ${i} / 5.</b> <code>number = ${i}</code>, выполняется <code>print(${i})</code>. Дальше — следующее значение.`;
    if (i === 6) S.text = '<b>Конец.</b> <code>range(1, 6)</code> больше не выдаёт элементов — Python идёт дальше по программе.';
  },

  while(S, i) {
    const c = [0, 0, 25, 50, 75, 100, 100][i];
    const body = i >= 2 && i <= 5, chk = i === 1 || i === 6;
    code(S, 'wh', ['battery = 0', 'while battery < 100:', '    battery += 25', '    print(battery)'], 60, 62, 27, {
      lh: 42, dimNon: true, hl: li => i === 0 ? li === 0 : chk ? li === 1 : li >= 2
    });
    panel(S, 'whBat', 500, 420, 860, 132, `ЗАРЯД · battery = ${c}`, body ? { stroke: tint(COL.mint, 0.5), glow: 0.2 } : {});
    for (let j = 0; j < 4; j++) {
      const full = (j + 1) * 25 <= c, fresh = body && (j + 1) * 25 === c;
      S.put('whC' + j, {
        x: 500 + (j - 1.5) * 205, y: 436, w: 190, h: 74, rp: 14, label: String((j + 1) * 25), fs: 24,
        fill: full ? tint(COL.mint, 0.42) : tint(COL.slate, 0.05), stroke: full ? tint(COL.mint, 0.95) : tint(COL.slate, 0.22),
        tc: full ? lite(COL.mint, 0.75) : [148, 163, 184, 0.7], glow: fresh ? 1 : full ? 0.25 : 0, z: 2, bold: full ? 1 : 0
      });
    }
    const dc = i === 6 ? COL.coral : chk ? COL.mint : COL.slate;
    S.put('whD', {
      x: 185, y: 625, w: 100, h: 100, rot: 45, rp: 14, fill: tint(dc, chk ? 0.28 : 0.08), stroke: tint(dc, chk ? 1 : 0.4),
      tc: lite(dc, 0.7), label: i === 0 ? 'battery\n< 100 ?' : `${c} < 100\n${c < 100 ? 'True' : 'False'}`, fs: 17, lrot: -45, glow: chk ? 0.9 : 0, z: 3
    });
    const st = ['Нажми «вперёд»: Python сначала проверит условие.', 'Условие истинно: 0 меньше 100 — выполняем тело.',
      'battery += 25 → 25.\nСнова проверка: 25 < 100.', 'battery стала 50. Условие всё ещё истинно.', 'battery стала 75. До границы остался один шаг.',
      'battery стала 100.\nТеперь проверим условие ещё раз.', 'Условие ложно: 100 не меньше 100.\nТело больше не выполняется.'][i];
    pill(S, 'whS', 620, 625, 560, 92, st, chk ? dc : COL.slate, { fs: 20, mono: 0, rp: 20, fa: 0.08 });
    S.cap = ['ПЕРЕД ЗАПУСКОМ', 'ПРОВЕРКА УСЛОВИЯ', 'БАТАРЕЯ 25%', 'БАТАРЕЯ 50%', 'БАТАРЕЯ 75%', 'БАТАРЕЯ 100%', 'УСЛОВИЕ ЛОЖНО · ВЫХОД'][i];
    if (i === 1) S.text = '<b>Проверка.</b> <code>0 &lt; 100</code> — истина. Ромб загорелся зелёным: заходим в тело.';
    if (i === 2) S.text = '<b>Тело.</b> <code>battery += 25</code> — значение растёт и приближается к границе.';
    if (i === 3) S.text = '<b>Проверка → тело.</b> 25 &lt; 100 истинно, battery = 50.';
    if (i === 4) S.text = '<b>Проверка → тело.</b> 50 &lt; 100 истинно, battery = 75.';
    if (i === 5) S.text = '<b>Проверка → тело.</b> 75 &lt; 100 истинно, battery = 100.';
    if (i === 6) S.text = '<b>Выход.</b> <code>100 &lt; 100</code> — ложь. Цикл завершён.';
  },

  control(S, i) {
    const M = CTRL[i], n = M.vals.length;
    code(S, 'cc', M.lines, 60, 58, 26, { lh: 40, hl: M.hl ? ((li) => M.hl.includes(li)) : null, dimNon: true });
    const X = j => n === 6 ? 130 + j * 148 : 280 + j * 220, Y = 340;
    M.vals.forEach((v, j) => {
      const skip = M.skip === v, stop = M.stop === v, after = M.stop && v > M.stop;
      const c = skip || stop ? COL.coral : COL.amber;
      S.put('n' + v, { x: X(j), y: Y, w: 68, h: 68, rp: 18, label: String(v), fs: 28, fill: tint(c, skip || stop ? 0.3 : 0.2), stroke: tint(c, 0.9), tc: lite(c, 0.7), glow: skip || stop ? 0.8 : 0.1, a: after ? 0.28 : 1, z: 3 });
    });
    if (M.stop) S.put('ccBar', { x: X(M.vals.indexOf(M.stop)) + 74, y: Y, w: 8, h: 100, rp: 4, fill: tint(COL.coral, 0.95), stroke: tint(COL.coral, 0), glow: 0.8, z: 3 });
    if (M.skip) pill(S, 'ccTag', X(M.vals.indexOf(M.skip)), Y - 64, 120, 30, 'continue', COL.coral, { fs: 15 });
    else if (M.stop) pill(S, 'ccTag', X(M.vals.indexOf(M.stop)), Y - 64, 100, 30, 'break', COL.coral, { fs: 15 });
    else if (M.els) pill(S, 'ccTag', 500, Y - 64, 330, 30, 'цикл завершился без break', COL.mint, { fs: 15 });
    panel(S, 'ccCon', 500, 555, 900, 118, 'ВЫВОД В КОНСОЛИ');
    const outs = M.out.map(String), extra = M.els ? 1 : 0, tot = outs.length + extra;
    const step = spreadStep(tot, 760, 150);
    outs.forEach((o, j) => {
      S.put('o' + o, { x: 500 + (j - (tot - 1) / 2) * step, y: 568, w: 58, h: 50, rp: 14, label: o, fs: 24, fill: tint(COL.amber, 0.2), stroke: tint(COL.amber, 0.8), tc: lite(COL.amber, 0.7), z: 2 }, 'n' + o);
    });
    if (M.els) pill(S, 'oElse', 500 + (outs.length - (tot - 1) / 2) * step, 568, 250, 50, 'Перебор завершён', COL.mint, { fs: 19, mono: 0, glow: 0.5, rp: 14 });
    pill(S, 'ccRes', 500, 685, 760, 54, M.els ? 'else выполнился: break не сработал' : 'результат: ' + outs.join('  '), M.skip || M.stop ? COL.coral : COL.mint, { fs: 21, mono: 0, fa: 0.1 });
    S.cap = M.cap;
  },

  bug(S, i) {
    const B = BUGS[i >> 1], after = i & 1;
    const lines = after ? B.after : B.before, set = new Set(after ? B.fix : B.bug);
    const c = after ? COL.mint : COL.coral;
    code(S, 'bg', lines, 90, 100, 34, { lh: 62, hl: (li, ti) => set.has(`${li}.${ti}`) });
    panel(S, 'bgOut', 500, 475, 880, 150, after ? 'ВЫВОД · ПОСЛЕ ИСПРАВЛЕНИЯ' : 'ВЫВОД · ЧТО ПОЛУЧИЛОСЬ', { stroke: tint(c, 0.4), tc: lite(c, 0.4) });
    const outs = after ? B.oa : B.ob;
    if (!outs.length) pill(S, 'bo0', 500, 500, 380, 58, 'ничего не выведено · []', COL.coral, { fs: 21, mono: 0, fa: 0.08 });
    outs.forEach((o, j) => pill(S, 'bo' + j, spreadX(j, outs.length, 500, 700, 150), 500, 72, 62, o, o === '…' ? COL.slate : c, { fs: 28, rp: 16, glow: after ? 0.35 : 0.1 }));
    pill(S, 'bgV', 500, 650, 800, 72, after ? B.va : B.vb, c, { fs: 23, mono: 0, rp: 22, fa: 0.1 });
    S.cap = B.cap + (after ? ' · ИСПРАВЛЕНО' : ' · ОШИБКА');
  },

  synth(S, i) {
    const tags = ['КОД', 'БЛОК-СХЕМА', 'ТРАССИРОВКА'];
    tags.forEach((t, j) => pill(S, 'syT' + j, 200 + j * 300, 52, 240, 44, t, [COL.violet, COL.sky, COL.amber][j], { fs: 19, glow: i === j ? 0.9 : 0, fa: i === j ? 0.4 : 0.08, sa: i === j ? 1 : 0.3 }));
    if (i === 0) code(S, 'sy', ['for n in range(1, 4):', '    print(n)'], 120, 330, 44, { lh: 92 });
    else code(S, 'sy', ['for n in range(1, 4):', '    print(n)'], 50, 128, 22, { lh: 34 });
    if (i >= 1) {
      const fx = i === 1 ? 420 : 240;
      node(S, 'fcS', fx, 235, 170, 46, 'начало', COL.slate, { rp: 23, fs: 20 });
      node(S, 'fcI', fx, 335, 230, 62, 'n = 1, 2, 3', COL.sky, { fs: 22 });
      node(S, 'fcB', fx, 445, 230, 62, 'print(n)', COL.mint, { fs: 22 });
      node(S, 'fcE', fx, 575, 170, 46, 'конец', COL.slate, { rp: 23, fs: 20 });
      arrow(S, 'fa1', [[fx, 258], [fx, 304]], { c: LINE });
      arrow(S, 'fa2', [[fx, 366], [fx, 414]], { c: ACT, glow: 0.4 });
      arrow(S, 'fa3', [[fx + 115, 445], [fx + 180, 445], [fx + 180, 335], [fx + 117, 335]], { c: ACT, glow: 0.4 });
      arrow(S, 'fa4', [[fx - 115, 335], [fx - 180, 335], [fx - 180, 575], [fx - 87, 575]], { c: tint(COL.coral, 0.7) });
      pill(S, 'fcY', fx + 34, 392, 54, 26, 'да', COL.mint, { fs: 14 });
      pill(S, 'fcN', fx - 150, 450, 54, 26, 'нет', COL.coral, { fs: 14 });
    }
    if (i >= 2) {
      const cols = [560, 720, 880], head = ['Итерация', 'n', 'Вывод'];
      head.forEach((h, j) => S.put('tbH' + j, { x: cols[j], y: 245, w: 148, h: 52, rp: 12, fill: tint(COL.amber, 0.2), stroke: tint(COL.amber, 0.7), tc: lite(COL.amber, 0.7), label: h, fs: 19, bold: 1, mono: 0 }));
      for (let r = 1; r <= 3; r++) for (let j = 0; j < 3; j++) {
        S.put(`tb${r}${j}`, { x: cols[j], y: 245 + r * 68, w: 148, h: 52, rp: 12, fill: tint(j === 2 ? COL.mint : COL.slate, j === 2 ? 0.2 : 0.07), stroke: tint(j === 2 ? COL.mint : COL.slate, j === 2 ? 0.7 : 0.25), tc: j === 2 ? lite(COL.mint, 0.7) : [203, 213, 225, 1], label: String(r), fs: 23 });
      }
    }
    S.cap = ['ОДИН АЛГОРИТМ · КОД', 'ОДИН АЛГОРИТМ · БЛОК-СХЕМА', 'ОДИН АЛГОРИТМ · ТРАССИРОВКА'][i];
  },

  practice(S, i) {
    const vals = ['2', '4', '6', '8', '10'];
    code(S, 'pr', ['total = 0', 'for number in range(2, 11, 2):', '    total += number', 'print(total)'], 54, 64, 27, { lh: 52, dimNon: i === 0, hl: i === 1 ? (li => li === 1) : i === 2 ? (li => li === 2 || li === 3) : null });
    const sum = [0, 2, 6, 12, 20, 30];
    panel(S, 'prSource', 690, 205, 500, 104, 'ИСТОЧНИК · ЧЁТНЫЕ ЧИСЛА', { stroke: tint(COL.amber, 0.5), tc: lite(COL.amber, 0.5) });
    vals.forEach((v, j) => {
      const active = i === 2 && j === 4;
      const state = { x: 490 + j * 100, y: 220, w: 76, h: 52, rp: 16, label: v, fs: 25,
        fill: tint(COL.amber, 0.3), stroke: tint(COL.amber, 0.9), tc: lite(COL.amber, 0.65), glow: active ? 0.9 : 0.15, z: 3 };
      if (i === 2) S.put('prV' + j, state, undefined, 'prAccumulator');
      else S.put('prV' + j, state, 'prSource');
    });
    panel(S, 'prAccumulator', 690, 420, 500, 180, 'НАКОПИТЕЛЬ · total', { stroke: tint(COL.mint, 0.55), tc: lite(COL.mint, 0.5) });
    pill(S, 'prSum', 690, 430, 190, 58, i === 0 ? '?' : String(sum[i === 1 ? 1 : i === 2 ? 5 : 0]), COL.mint, { fs: 30, glow: i === 2 ? 0.9 : 0.25, bold: 1 });
    arrow(S, 'prFlow', [[690, 262], [690, 345]], { c: tint(COL.amber, 0.8), glow: 0.25 });
    pill(S, 'prNote', 690, 630, 620, 70, i === 0 ? 'СНАЧАЛА ПРЕДСКАЖИ · ПОТОМ ПРОВЕРЬ' : i === 1 ? 'ПОДСКАЗКА · НАЧАЛО + ШАГ + НАКОПЛЕНИЕ' : 'ИТОГ · 2 + 4 + 6 + 8 + 10 = 30', i === 2 ? COL.mint : COL.sky, { fs: 20, mono: 0, rp: 22, glow: i === 2 ? 0.55 : 0.1 });
    S.cap = ['САМОСТОЯТЕЛЬНАЯ ЗАДАЧА', 'РАЗБИРАЕМ НА ТРИ РЕШЕНИЯ', 'ПРОВЕРЯЕМ НАКОПЛЕНИЕ'][i];
  },

  enumerate(S, i) { pairScene(S, i, PAIR_ENUM); },
  zip(S, i) { pairScene(S, i, PAIR_ZIP); },

  /* ---------- range как правило, а не список ---------- */
  rangeobj(S, i) {
    const m = i === 0, py = m ? 250 : 190, ph = m ? 150 : 130;
    code(S, 'ro', [m ? 'r = range(5)' : 'r = list(range(5))'], 0, 70, 34, { cx: 500 });
    panel(S, 'roP', 500, py, 780, ph, 'ОБЪЕКТ RANGE — ХРАНИТ ПРАВИЛО, А НЕ ЧИСЛА', { stroke: tint(COL.sky, 0.5), tc: lite(COL.sky, 0.5), glow: 0.15 });
    [['start = 0', 330], ['stop = 5', 500], ['step = 1', 670]].forEach(([t, x], j) => pill(S, 'roS' + j, x, py + 14, 150, 50, t, COL.sky, { fs: 20, rp: 14 }));
    if (m) {
      // конвейер: числа выходят по одному и бесконечно повторяют показ
      const belt = [[500, 340], [500, 440], [880, 440]];
      arrow(S, 'roBelt', belt, { c: LINE });
      for (let j = 0; j < 5; j++) {
        S.put('roV' + j, {
          x: 500, y: 340, w: 58, h: 52, rp: 16, fill: tint(COL.amber, 0.24), stroke: tint(COL.amber, 0.9), tc: lite(COL.amber, 0.7), label: String(j), fs: 24, glow: 0.4, z: 3,
          anim: pathAnim(belt, 6, { phase: -j / 5 })
        });
      }
      pill(S, 'roTag', 500, 548, 820, 56, 'range выдаёт число только тогда, когда цикл просит «следующее»', COL.sky, { fs: 19, mono: 0, rp: 20, fa: 0.08 });
      pill(S, 'roBig', 500, 650, 820, 62, 'range(1_000_000) тоже хранит всего 3 числа: start, stop, step', COL.amber, { fs: 20, mono: 0, rp: 20, fa: 0.1 });
      S.note('roS0', 'Это всё, что «знает» range: откуда, докуда и с каким шагом.', 't');
      S.note('roV0', 'Числа не лежат готовыми — они «рождаются» по одному на ходу.', 'b');
      S.cap = 'RANGE — ЭТО ПРАВИЛО';
    } else {
      arrow(S, 'roA', [[500, 262], [500, 400]], { c: tint(COL.amber, 0.8), glow: 0.4 });
      pill(S, 'roL', 650, 332, 250, 36, 'list(range(5))', COL.amber, { fs: 18 });
      panel(S, 'roP2', 500, 495, 800, 170, 'СПИСОК — ВСЕ ЗНАЧЕНИЯ ХРАНЯТСЯ СРАЗУ', { stroke: tint(COL.amber, 0.5), tc: lite(COL.amber, 0.5) });
      for (let j = 0; j < 5; j++)
        S.put('roV' + j, { x: spreadX(j, 5, 500, 600, 150), y: 515, w: 100, h: 64, rp: 18, fill: tint(COL.amber, 0.24), stroke: tint(COL.amber, 0.9), tc: lite(COL.amber, 0.7), label: String(j), fs: 28, glow: 0.3, z: 3, bold: 1 });
      pill(S, 'roCmpA', 270, 650, 400, 66, 'range(5): 3 числа в памяти', COL.sky, { fs: 21, mono: 0, rp: 20 });
      pill(S, 'roCmpB', 730, 650, 400, 66, 'list(range(5)): 5 чисел в памяти', COL.amber, { fs: 21, mono: 0, rp: 20 });
      pill(S, 'roBig', 500, 722, 900, 38, 'для 1 000 000: range — всё те же 3 числа, список — миллион', COL.coral, { fs: 16, mono: 0, rp: 12, fa: 0.1 });
      S.note('roL', 'list(...) просит range выдать ВСЕ числа сразу и складывает их в список.', 'r');
      S.note('roV2', 'Теперь каждое число лежит в памяти — и занимает место.', 'b');
      S.cap = 'LIST(RANGE) — ВСЕ ЧИСЛА СРАЗУ';
    }
  },

  /* ---------- while: что происходит с зарядом ---------- */
  whilestate(S) {
    const step = WS.step, vals = [];
    let v = 0; while (v < 100) { vals.push(v); v += step; }
    const exitV = v, X = j => 190 + j * 125, base = 330, sc = 1.5, ne = vals.length;
    panel(S, 'wsP1', 500, 212, 900, 310, `ЗАРЯД РАСТЁТ · battery += ${step}`, { stroke: tint(COL.mint, 0.4), tc: lite(COL.mint, 0.4) });
    panel(S, 'wsP2', 500, 560, 900, 296, 'ЗАРЯД НЕ МЕНЯЕТСЯ · battery остаётся 0', { stroke: tint(COL.coral, 0.4), tc: lite(COL.coral, 0.4) });
    seg(S, 'wsTh', 100, base - 100 * sc, 830, base - 100 * sc, { th: 2, c: tint(COL.coral, 0.6) });
    pill(S, 'wsThL', 892, base - 100 * sc, 100, 26, 'граница 100', COL.coral, { fs: 13, mono: 0 });
    for (let j = 0; j < 6; j++) {
      if (j < ne) {
        const val = vals[j], h = Math.max(30, val * sc);
        S.put('wsB' + j, { x: X(j), y: base - h / 2, w: 84, h, rp: 12, fill: tint(COL.mint, 0.18 + j * 0.05), stroke: tint(COL.mint, 0.9), tc: lite(COL.mint, 0.75), label: String(val), fs: 22, glow: 0.12 });
      } else if (j === ne) {
        const h = Math.min(190, exitV * sc);
        S.put('wsB' + j, { x: X(j), y: base - h / 2, w: 84, h, rp: 12, fill: tint(COL.amber, 0.3), stroke: tint(COL.amber, 1), tc: lite(COL.amber, 0.75), label: String(exitV), fs: 22, glow: 0.8, bold: 1, z: 3 });
      } else {
        S.put('wsB' + j, { x: X(j), y: base - 20, w: 84, h: 40, rp: 12, fill: tint(COL.slate, 0.04), stroke: tint(COL.slate, 0.3), tc: [148, 163, 184, 0.7], label: '✕', fs: 18, a: 0.7 });
      }
    }
    pill(S, 'wsExit', X(ne) - 20, base - Math.min(190, exitV * sc) - 30, 220, 28, `${exitV} < 100 — ложь → ВЫХОД`, COL.amber, { fs: 13, mono: 0, glow: 0.5, z: 4 });
    const wallX = X(ne) + 62;
    seg(S, 'wsWall', wallX, base - 110, wallX, base + 8, { th: 5, c: tint(COL.coral, 0.9), glow: 0.7 });
    pill(S, 'wsStop', (wallX + 920) / 2, base + 30, Math.max(196, 920 - wallX - 10), 22, 'тело больше не выполняется', COL.coral, { fs: 12, mono: 0, fa: 0.06, sa: 0.3 });
    // нижний график: бесконечный «марш» нулей
    for (let j = 0; j < 7; j++) {
      S.put('wsZ' + j, {
        x: 110 + j * 125, y: 690, w: 84, h: 24, rp: 8, fill: tint(COL.coral, 0.22), stroke: tint(COL.coral, 0.85), tc: lite(COL.coral, 0.7), label: '0', fs: 15, z: 2,
        anim: (d, t) => { const span = 875, off = (((j * 125 - t * 38) % span) + span) % span, x = 80 + off; return { x, a: 0.95 * Math.max(0, Math.min(1, (x - 80) / 90, (950 - x) / 90)) }; }
      });
    }
    pill(S, 'wsCnt', 330, 540, 440, 56, 'условие  0 < 100  — всегда True', COL.coral, { fs: 20, rp: 18, glow: 0.3 });
    S.put('wsInf', { x: 800, y: 535, w: 120, h: 80, rp: 24, fill: tint(COL.coral, 0.2), stroke: tint(COL.coral, 0.9), tc: lite(COL.coral, 0.7), label: '∞', fs: 52, glow: 0.7, z: 3, bold: 1, anim: blink(tint(COL.coral, 0.12), tint(COL.coral, 0.4), { period: 1.6, glow: 0.9 }) });
    pill(S, 'wsEnd', 500, 615, 780, 46, 'и так без конца — программа «зависает»', COL.coral, { fs: 19, mono: 0, rp: 16, fa: 0.1 });
    S.cap = 'ЦЕЛЬ ДОСТИГНУТА — ЦИКЛ ОСТАНОВИЛСЯ · ИЛИ НЕТ';
    S.note('wsTh', 'Граница 100. Как только заряд дошёл до неё или перешагнул — условие ложно.', 'b');
    S.note('wsB0', 'Первый проход: заряд ещё ничтожен.', 'b');
    S.note('wsWall', 'Здесь цикл закончился навсегда: тело больше не запускается.', 'r');
    S.note('wsCnt', 'Заряд не растёт, поэтому вопрос «0 < 100?» каждый раз даёт «да».', 't');
    S.note('wsInf', 'Бесконечный цикл: он не завершится сам.', 'l');
  },

  /* ---------- 08 · ВЛОЖЕННЫЕ ЦИКЛЫ: кинозал ---------- */
  nested(S, i) {
    const k = i - 1, done = i === 13;
    const r = done ? 3 : Math.floor(Math.max(0, k) / 4) + 1, c = done ? 4 : Math.max(0, k) % 4 + 1;
    code(S, 'ns', ['for row in range(1, 4):', '    for seat in range(1, 5):', '        print(row, seat)'], 52, 62, 24, {
      lh: 38, dimNon: true, hl: li => done ? false : k < 0 ? li === 0 : (li === 1 || li === 2 || (li === 0 && c === 1)),
      recolor: { '0.1': COL.sky, '2.1': COL.sky, '1.1': COL.violet, '2.3': COL.violet }
    });
    seg(S, 'nsBr1', 32, 44, 32, 156, { th: 4, c: tint(COL.sky, 0.85), glow: 0.3 });
    seg(S, 'nsBr2', 86, 82, 86, 156, { th: 4, c: tint(COL.violet, 0.85), glow: 0.3 });
    pill(S, 'nsTO', 775, 62, 280, 30, 'ВНЕШНИЙ цикл · выбирает ряд', COL.sky, { fs: 14, mono: 0 });
    pill(S, 'nsTI', 775, 102, 280, 30, 'ВНУТРЕННИЙ цикл · обходит места', COL.violet, { fs: 14, mono: 0 });
    for (let q = 0; q < 12; q++) {
      const rr = Math.floor(q / 4) + 1, cc2 = q % 4 + 1, cur = q === k, vis = q < k || done;
      S.put('ns' + q, {
        x: 340 + (cc2 - 1) * 150, y: 310 + (rr - 1) * 100, w: cur ? 140 : 126, h: cur ? 90 : 78, rp: 16, label: `${rr} · ${cc2}`, fs: cur ? 25 : 22,
        fill: cur ? tint(COL.amber, 0.42) : vis ? tint(COL.mint, 0.2) : tint(COL.slate, 0.05), stroke: cur ? tint(COL.amber, 1) : vis ? tint(COL.mint, 0.7) : tint(COL.slate, 0.2),
        tc: cur ? lite(COL.amber, 0.8) : vis ? lite(COL.mint, 0.6) : [148, 163, 184, 0.75], glow: cur ? 1 : 0, z: cur ? 3 : 2
      });
    }
    const hot = !done && k >= 0;
    for (let q = 1; q <= 3; q++) pill(S, 'nsR' + q, 190, 310 + (q - 1) * 100, 104, 40, 'ряд ' + q, COL.sky, { fs: 17, mono: 0, glow: hot && q === r ? 0.9 : 0, fa: hot && q === r ? 0.4 : 0.1, sa: hot && q === r ? 1 : 0.3 });
    for (let q = 1; q <= 4; q++) pill(S, 'nsC' + q, 340 + (q - 1) * 150, 232, 112, 36, 'место ' + q, COL.violet, { fs: 17, mono: 0, glow: hot && q === c ? 0.9 : 0, fa: hot && q === c ? 0.4 : 0.1, sa: hot && q === c ? 1 : 0.3 });
    const msg = done ? 'Все 12 мест проверены: 3 ряда × 4 места'
      : k < 0 ? 'Билетёр идёт по залу: ряд за рядом, а внутри ряда — место за местом'
      : c === 1 ? `Новый ряд ${r}: билетёр встал у места 1 и снова идёт слева направо`
      : `Ряд ${r} ещё не закончен — идём дальше, к месту ${c}`;
    pill(S, 'nsMsg', 565, 606, 810, 56, msg, done ? COL.mint : COL.slate, { fs: 19, mono: 0, rp: 18, fa: 0.08 });
    pill(S, 'nsPr', 250, 686, 220, 56, done ? 'ряды кончились' : k < 0 ? 'row = ?' : `row = ${r}`, COL.sky, { fs: 22, glow: hot && c === 1 ? 0.9 : 0 });
    pill(S, 'nsPc', 500, 686, 220, 56, done ? 'места кончились' : k < 0 ? 'seat = ?' : `seat = ${c}`, COL.violet, { fs: 22, glow: hot ? 0.7 : 0 });
    pill(S, 'nsPo', 770, 686, 250, 56, done ? '12 строк вывода' : k < 0 ? 'вывод: —' : `вывод: ${r} ${c}`, COL.amber, { fs: 22, glow: hot ? 0.5 : 0 });
    S.cap = done ? 'ВСЕ 12 МЕСТ ПРОВЕРЕНЫ' : k < 0 ? 'КИНОЗАЛ: РЯДЫ И МЕСТА' : `МЕСТО ${k + 1} ИЗ 12`;
    if (hot) S.text = c === 1
      ? `<b>Ряд ${r}, место 1.</b> Внешний цикл шагнул к ряду ${r}, а внутренний начал считать места заново — с первого.`
      : `<b>Ряд ${r}, место ${c}.</b> Ряд тот же — сдвинулся только внутренний цикл: seat стал ${c}.`;
    if (done) S.text = '<b>Итог.</b> 3 ряда × 4 места = 12 выполнений тела. Внутренний цикл прошёл полный круг три раза.';
    if (hot) S.ext = c === 1
      ? `<p>Представь, что билетёр заходит в новый ряд. Он не помнит, на каком месте остановился в прошлом ряду, — он всегда начинает с первого. Так и внутренний цикл: каждый раз стартует с начала.</p><p>Поэтому <code>seat</code> снова стал 1, а <code>row</code> увеличился.</p>`
      : `<p>Внешний цикл «ждёт»: пока внутренний не закончит ряд, <code>row</code> не меняется. Меняется только <code>seat</code> — это самая быстрая «стрелка», как минутная на часах.</p><p>Посмотри на подсветку: ряд ${r} горит, а место ${c} сдвинулось на одно вправо.</p>`;
    S.note('ns.0.1', 'row — номер ряда. Меняется редко.', 'r');
    S.note('ns.1.1', 'seat — номер места. Меняется на каждом шаге.', 'r');
    S.note('nsMsg', 'Простыми словами: что делает билетёр прямо сейчас.', 't');
    if (hot) S.note('ns' + k, `Текущая пара: ряд ${r}, место ${c}.`, 'r');
  },

  insight(S) {
    code(S, 'in', ['for row in range(1, 4):', '    for seat in range(1, 5):'], 90, 70, 26, { lh: 40, recolor: { '0.1': COL.sky, '1.1': COL.violet } });
    for (let q = 0; q < 12; q++) {
      const rr = Math.floor(q / 4) + 1, cc = q % 4 + 1;
      S.put('ns' + q, {
        x: 300 + (cc - 1) * 135, y: 250 + (rr - 1) * 92, w: 118, h: 74, rp: 16, label: `${rr} · ${cc}`, fs: 22,
        fill: tint(COL.mint, 0.22), stroke: tint(COL.mint, 0.8), tc: lite(COL.mint, 0.65), glow: 0.35, z: 2
      });
    }
    for (let q = 1; q <= 3; q++) pill(S, 'nsR' + q, 150, 250 + (q - 1) * 92, 104, 40, 'ряд ' + q, COL.sky, { fs: 17, mono: 0, fa: 0.2, sa: 0.7 });
    for (let q = 1; q <= 4; q++) pill(S, 'nsC' + q, 300 + (q - 1) * 135, 175, 112, 36, 'место ' + q, COL.violet, { fs: 17, mono: 0, fa: 0.2, sa: 0.7 });
    pill(S, 'nsPr', 200, 520, 250, 62, '3 ряда', COL.sky, { fs: 26, mono: 0 });
    pill(S, 'nsPc', 500, 520, 290, 62, '× 4 места', COL.violet, { fs: 26, mono: 0 });
    pill(S, 'nsPo', 800, 520, 250, 62, '= 12 раз', COL.amber, { fs: 28, glow: 0.7, bold: 1, mono: 0 });
    pill(S, 'inEq', 500, 640, 800, 84, '3 × 4 = 12 выполнений тела', COL.mint, { fs: 31, mono: 0, rp: 26, glow: 0.45, bold: 1 });
    S.cap = 'ВНУТРЕННИЙ ЦИКЛ ПРОХОДИТ ВСЕ 4 МЕСТА — ТРИЖДЫ';
    S.note('nsPr', 'Сколько раз сработает внешний цикл.', 't');
    S.note('nsPc', 'Сколько шагов внутри каждого ряда.', 't');
    S.note('inEq', 'Всего повторений тела = ряды × места.', 'b');
  },

  /* ---------- 10 · ИТОГ ---------- */
  finale(S) {
    // те же элементы, что и в начале, но без цифр: ↻ — настоящая кнопка «Заново»
    ring(S, 'r', 500, 380, 240, 12, { k: 0.1, spd: 7, glow: 0.5, each: j => (j === 0 ? { label: '↻', w: 72, h: 72, fs: 38, glow: 1, z: 3, bold: 1, act: 'rewind' } : null) });
    ring(S, 'q', 500, 380, 135, 6, { size: 28, k: -0.18, spd: -12, glow: 0.2, shift: 2 });
    pill(S, 'heroFor', 500, 380, 230, 104, 'ТЕОРИЯ\nЗАВЕРШЕНА', COL.violet, { fs: 24, rp: 28, glow: 0.8, bold: 1, z: 3, mono: 1 });
    confetti(S, 'cf', 22, { x0: -60, w: 1100, y0: -20, h: 800, seed: 11 });
    S.cap = 'ТЕ ЖЕ ЭЛЕМЕНТЫ, ЧТО И В НАЧАЛЕ';
    S.note('r0', 'Нажми ↻ — урок вернётся к самому началу.', 'b');
    S.note('heroFor', 'Теория пройдена. Орбиты вращаются в разные стороны — как и в начале.', 't');
  }

};

/* =====================================================================
   СЛОЙ ПОДПИСЕЙ: выноски к элементам сцены (видны в режиме «Подробно»)
   и пояснения к коротким шагам. Сами сцены выше не меняются.
   ===================================================================== */
const EXTRA = {
  naive(S) {
    S.note('nvTag', 'Одно и то же действие, повторённое сто раз подряд.', 'l');
    S.note('nv.4.0', 'И так до самой сотой строки.', 'r');
    S.note('brk', 'Скобка: вот столько одинаковых команд пришлось бы написать.', 'l');
  },
  forhead(S, i) {
    if (i === 1) S.note('fh.0.0', 'for (англ. «для») — слово, которое запускает цикл.', 'b');
    if (i === 2) { S.note('fh.0.1', 'Имя-ярлык: на каждой итерации указывает на новый элемент.', 'b'); S.note('fh.1.1', 'То же имя внутри тела — здесь мы пользуемся текущим элементом.', 'r'); }
    if (i === 3) { S.note('fh.0.2', 'in — «из»: берём элементы из…', 'b'); S.note('fh.0.3', 'names — источник: список, из которого берём по одному.', 'b'); S.note('fhTray', 'Так выглядит источник: три элемента по порядку.', 'l'); }
    if (i === 4) { S.note('fh.0.4', 'Двоеточие: «дальше — тело цикла».', 'b'); S.note('fh.1.0', 'Отступ слева — это знак: команда принадлежит циклу.', 'r'); }
  },
  letters(S, i) {
    if (i >= 1 && i <= 3) S.ext = `<p>Слово «код» — это три символа подряд. Цикл не знает, что это «слово»: он просто берёт символы по одному.</p><p>Сейчас в переменную <code>letter</code> положили «${'код'[i - 1]}». Следующим шагом она получит ${i < 3 ? '«' + 'код'[i] + '»' : 'уже ничего — символы кончатся'}.</p>`;
    if (i === 4) S.ext = '<p>Когда символы кончились, цикл молча заканчивается. Никакой ошибки: просто следующий элемент взять неоткуда.</p>';
  },
  rangeparams(S) {
    S.note('rpC0', 'Начало отсчёта. Если не писать — будет 0.', 't');
    S.note('rpC1', 'Граница, которую НЕ берём. Обязательный параметр.', 't');
    S.note('rpC2', 'На сколько меняется число за раз. Если не писать — 1.', 't');
  },
  trace(S, i) {
    if (i === 0) { S.note('tr.0.0', 'for запускает цикл.', 'r'); S.note('tr.0.3', 'range(1, 6) — источник: числа 1, 2, 3, 4, 5.', 'r'); }
    if (i >= 1 && i <= 5) S.ext = `<p>Прочитай схему сверху вниз. Из источника на этой итерации вышло число <b>${i}</b>. Оно «село» в переменную <code>number</code>, а тело цикла напечатало его.</p><p>Видишь стрелку, которая мигает справа? Это возврат: «дай следующее число». Когда числа кончатся — цикл остановится.</p>`;
    if (i === 6) S.ext = '<p>Источник пуст: после 5 в range(1, 6) выдавать нечего (6 — граница, она не входит). Стрелка возврата больше не мигает — возвращаться некуда.</p>';
  },
  model(S, i) {
    if (i >= 2 && i <= 5) S.ext = `<p>Здесь тот же механизм, что и дальше в уроке: взять элемент → положить в переменную → выполнить тело.</p><p>На этом шаге элемент <b>${['10', '20', '30', '40'][i - 2]}</b> уже вышел из источника, стал значением переменной <code>value</code> и напечатан в «Вывод».</p>`;
    if (i === 6) S.ext = '<p>Больше нечего брать — стрелка возврата погасла. Это и есть момент завершения цикла.</p>';
  },
  while(S, i) {
    S.note('whD', 'Ромб — проверка условия. True: идём в тело. False: выходим из цикла.', 'r');
    S.note('whBat', 'Шкала заряда: каждое тело цикла добавляет 25.', 't');
    S.note('wh.2.1', '+= значит «прибавить к текущему»: battery = battery + 25.', 'r');
    if (i >= 1) S.ext = i === 6
      ? '<p>Заряд дошёл до 100. Вопрос «100 меньше 100?» — нет. Python не заходит в тело, а идёт дальше по программе.</p>'
      : i === 1 ? '<p>Сначала всегда вопрос. Он стоит ПЕРЕД телом: если ответ «нет» с самого начала — тело не выполнится ни разу.</p>'
      : '<p>Порядок строгий: вопрос → тело → снова вопрос. Заряд вырос, поэтому мы чуть ближе к границе 100.</p>';
  },
  control(S, i) {
    S.note('ccCon', 'Консоль: то, что реально напечатал print.', 't');
    S.note('ccRes', 'Итог одной строкой.', 't');
    if (i === 1) S.note('ccTag', 'continue: пропустить остаток этого круга и взять следующее число.', 't');
    if (i === 2) { S.note('ccTag', 'break: остановить цикл полностью.', 't'); S.note('ccBar', 'Всё правее черты уже не будет обработано: 5 и 6 пропущены.', 'r'); }
    if (i === 3) S.note('ccTag', 'else сработал, потому что break ни разу не вызывался.', 't');
  },
  bug(S, i) {
    S.note('bgOut', 'Что реально напечатал цикл.', 'r');
    S.note('bgV', i & 1 ? 'Проверка: теперь вывод совпадает с ожиданием.' : 'Сравни: что ждали и что получили.', 't');
  },
  synth(S, i) {
    S.note('syT' + i, ['Код: точные инструкции для компьютера.', 'Блок-схема: путь выполнения стрелками.', 'Трассировка: что именно происходило на каждом шаге.'][i], 'b');
  },
  practice(S, i) {
    S.note('prSource', 'Источник: числа, которые надо сложить.', 'l');
    S.note('prAccumulator', 'Накопитель: здесь растёт сумма.', 'l');
    if (i === 0) S.note('prNote', 'Сначала подумай сам, потом проверяй.', 't');
  }
};
for (const id of Object.keys(EXTRA)) {
  const base = SCENES[id], fn = EXTRA[id];
  SCENES[id] = (S, i) => { base(S, i); fn(S, i); };
}

/* =====================================================================
   ФОРМАТ СТРАНИЦЫ ДЛЯ КАЖДОЙ СЦЕНЫ
   Не только схема справа: у каждой сцены своя раскладка ВСЕЙ страницы —
   где окно с элементами, где карточка с текстом, какого она размера и
   кегля, куда смотрит свечение, как повёрнута сетка и какой акцент.
   Все эти числа между сценами интерполируются так же, как атомы.
   Координаты — доли окна браузера.
   ===================================================================== */
const ACC = { mint: COL.mint, sky: COL.sky, amber: COL.amber, violet: COL.violet, coral: COL.coral, pink: COL.pink };

/* sx sy sw sh — окно сцены · cx cy cw — центр и ширина карточки · fs — кегль · ba — плотность фона карточки */
const PRESET = {
  HERO: { sx: 0.44, sy: 0.08, sw: 0.56, sh: 0.92, cx: 0.255, cy: 0.54, cw: 0.43, fs: 1.0, ba: 0, fa: 0.0, fr: 40 },
  FIN:  { sx: 0.04, sy: 0.08, sw: 0.54, sh: 0.92, cx: 0.77, cy: 0.54, cw: 0.40, fs: 1.05, ba: 0, fa: 0.0, fr: 40 },
  L:    { sx: 0.42, sy: 0.09, sw: 0.57, sh: 0.89, cx: 0.215, cy: 0.54, cw: 0.36, fs: 1, ba: 0.84, fa: 0.55, fr: 28 },
  R:    { sx: 0.01, sy: 0.09, sw: 0.57, sh: 0.89, cx: 0.785, cy: 0.54, cw: 0.36, fs: 1, ba: 0.84, fa: 0.55, fr: 28 },
  LN:   { sx: 0.33, sy: 0.09, sw: 0.66, sh: 0.89, cx: 0.165, cy: 0.54, cw: 0.27, fs: 0.94, ba: 0.62, fa: 0.3, fr: 12 },
  RN:   { sx: 0.01, sy: 0.09, sw: 0.66, sh: 0.89, cx: 0.835, cy: 0.54, cw: 0.27, fs: 0.94, ba: 0.62, fa: 0.3, fr: 12 },
  RW:   { sx: 0.01, sy: 0.09, sw: 0.55, sh: 0.89, cx: 0.775, cy: 0.54, cw: 0.41, fs: 1, ba: 0.9, fa: 0.55, fr: 28 },
  TOP:  { sx: 0.04, sy: 0.37, sw: 0.92, sh: 0.62, cx: 0.5, cy: 0.215, cw: 0.72, fs: 1.04, ba: 0.0, fa: 0.4, fr: 20 },
  BOT:  { sx: 0.04, sy: 0.09, sw: 0.92, sh: 0.62, cx: 0.5, cy: 0.84, cw: 0.72, fs: 1.04, ba: 0.0, fa: 0.4, fr: 20 }
};

const LAYOUT_OF = {
  hero: () => ['HERO', 'mint'],
  warmup: () => ['L', 'sky'],
  naive: () => ['RN', 'coral'], loopcode: () => ['L', 'mint'], defn: () => ['R', 'amber'],
  model: i => [i === 0 ? 'L' : i === 6 ? 'R' : 'LN', 'sky'],
  forhead: i => [i === 0 ? 'L' : 'TOP', 'violet'],
  letters: i => [i === 0 ? 'R' : 'BOT', 'violet'],
  enumerate: i => [i % 2 ? 'RN' : 'LN', 'pink'],
  zip: i => [i % 2 ? 'RN' : 'LN', 'pink'],
  rangeparams: () => ['TOP', 'amber'], rangeex: () => ['BOT', 'amber'],
  rangelab: () => ['RW', 'amber'], rangeobj: i => [i ? 'LN' : 'L', 'amber'],
  trace: i => [i === 0 ? 'L' : 'RN', 'mint'],
  while: i => [i === 0 ? 'R' : 'LN', 'sky'], whilestate: () => ['RW', 'sky'],
  control: i => [i % 2 ? 'R' : 'L', 'coral'],
  nested: i => [i === 0 ? 'R' : 'LN', 'violet'], insight: () => ['L', 'violet'],
  bug: i => [i % 2 ? 'R' : 'L', i % 2 ? 'mint' : 'coral'],
  practice: i => [i === 0 ? 'R' : i === 1 ? 'L' : 'TOP', i === 2 ? 'mint' : 'sky'],
  synth: i => [['L', 'TOP', 'BOT'][i], 'amber'],
  finale: () => ['FIN', 'mint']
};

/** Полный вектор раскладки страницы для сцены id / шаг i. */
export function layoutFor(id, i, n) {
  const [name, acc] = (LAYOUT_OF[id] || (() => ['L', 'mint']))(i || 0);
  const P = PRESET[name], c = ACC[acc], hero = name === 'HERO' || name === 'FIN';
  const left = P.cx < 0.5;
  return {
    name, ...P,
    rot: hero ? 0 : (((n * 5) % 7) - 3) * 0.18,                       // лёгкий наклон карточки
    gx: (P.sx + P.sw / 2) * 100, gy: (P.sy + P.sh / 2) * 100,         // свечение следует за окном сцены
    ang: (((n * 53) % 11) - 5) * 1.3, gs: 0.85 + ((n * 7) % 5) * 0.12, // сетка поворачивается и меняет масштаб
    mx: left ? P.cx + 0.1 : P.cx - 0.1, my: name === 'TOP' ? 0.62 : name === 'BOT' ? 0.32 : 0.55,
    ms: hero ? 0.8 : name === 'TOP' || name === 'BOT' ? 0.46 : 0.62,
    mr: ((n * 29) % 9 - 4) * 1.4, ma: hero ? 0.05 : 0.065,
    ar: c[0], ag: c[1], ab: c[2]
  };
}

/** Телефон и планшет: окно сцены и карточка делят экран по вертикали; сторона чередуется. */
export function adaptMobile(L) {
  const top = L.cx > 0.5 || L.name === 'TOP';       // у «правых» и верхних раскладок текст сверху
  const o = { ...L, cx: 0.5, cw: 0.94, fs: Math.min(L.fs, 1.02) * 0.92, ba: Math.max(L.ba, 0.7), rot: 0, fa: Math.max(L.fa, 0.3), fr: 18 };
  if (top) { o.sx = 0.02; o.sy = 0.5; o.sw = 0.96; o.sh = 0.48; o.cy = 0.27; }
  else { o.sx = 0.02; o.sy = 0.08; o.sw = 0.96; o.sh = 0.46; o.cy = 0.77; }
  o.mx = 0.5; o.my = top ? 0.3 : 0.7; o.ms = 0.5;
  return o;
}

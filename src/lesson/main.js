/* =====================================================================
   main.js — рантайм урока.
   1. Строит статью из content.js и компилирует сцены для единого пула атомов.
   2. Привязывает таймлайн к прокрутке; стрелки ↑ ↓ ← →, PageUp/Down, Home/End,
      пробел, меню глав. Длительность переходов считается из «нагрузки» сцены.
   3. Режим «Подробно»: другое объяснение в карточке + подписи на схеме.
   4. Интерактив, таймер урока, памятка, «Заново» (плавный перелёт к началу).
   ===================================================================== */
import { Stage, compile, motion, clamp } from './engine.js';
import { SCENES, LAB, WS, layoutFor, adaptMobile } from './scenes.js';
import { CHAPTERS, MEMO_HTML } from './content.js';
import { applyTimings } from './timing.js';

const EXT_DEFAULT = '<p>Смотри на подсвеченные элементы схемы — они показывают, что изменилось на этом шаге. В режиме «Подробно» у каждого блока есть подпись, что он означает.</p>';

export function startLesson(host) {
  const ac = new AbortController();
  const sig = { signal: ac.signal };
  const $ = (s, r = host) => r.querySelector(s);
  const $$ = (s, r = host) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) motion.amount = 0;
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } }
  };

  /* ---------- 1. статья ---------- */
  const article = $('#article');
  const esc = s => s;
  article.innerHTML = CHAPTERS.map(ch => `
    <section class="chapter" id="${ch.id}" data-mark="${ch.mark}" data-title="${ch.title}">
      ${ch.items.map(it => {
        if (it.steps) return `<div class="steps" data-beat="${it.beat}" data-from="${it.from}" data-count="${it.count}"></div>`;
        const cls = ['beat', it.cls || ''].join(' ').trim();
        const hold = it.hold !== undefined ? ` data-hold="${it.hold}"` : '';
        return `<div class="${cls}" data-beat="${it.beat}" data-i="${it.i}"${hold}>
          <div class="card ${it.lab ? 'lab' : ''} ${it.cls === 'hero' ? 'hero-card' : ''} ${it.tag ? 'has-tag' : ''}">
            <div class="card-scroll">
              <div class="cbody">${esc(it.html)}</div>
              <button type="button" class="more" aria-pressed="false"><i class="mdot"></i><span class="m-off">Не понятно? Объясни иначе</span><span class="m-on">↩ Вернуть коротко</span></button>
              <div class="xt"><div class="xt-in"><div class="xt-h">ИНАЧЕ И ПОДРОБНЕЕ</div>${it.ext || EXT_DEFAULT}</div></div>
            </div>
            ${it.tag ? `<div class="itag" aria-hidden="true"><span><i>☝</i>${it.tag}</span></div>` : ''}
          </div>
        </div>`;
      }).join('')}
    </section>`).join('');

  $$('.steps', article).forEach(box => {
    const id = box.dataset.beat, from = Number(box.dataset.from), count = Number(box.dataset.count);
    for (let j = 0; j < count; j++) {
      const el = document.createElement('div');
      el.className = 'beat mini';
      el.dataset.beat = id; el.dataset.i = String(from + j);
      el.innerHTML = `<div class="card mini-card"><div class="card-scroll"><div class="cbody"><p></p></div>
        <button type="button" class="more" aria-pressed="false"><i class="mdot"></i><span class="m-off">Не понятно? Объясни иначе</span><span class="m-on">↩ Вернуть коротко</span></button>
        <div class="xt"><div class="xt-in"><div class="xt-h">ИНАЧЕ И ПОДРОБНЕЕ</div><div class="xt-body"></div></div></div></div></div>`;
      box.appendChild(el);
    }
  });

  /* ---------- 2. сцены ---------- */
  const beats = $$('.beat', article).map((el, n) => ({
    el, n, id: el.dataset.beat, i: Number(el.dataset.i || 0),
    hold: Number(el.dataset.hold || (el.classList.contains('mini') ? 0.04 : 0.16)),
    tall: el.classList.contains('tall'),
    chapter: el.closest('.chapter'), card: $('.card', el), anchor: 0, states: null, lay: null, deskLay: null
  }));
  const build = (b, S) => {
    const fn = SCENES[b.id];
    if (!fn) throw new Error('Нет сцены: ' + b.id);
    fn(S, b.i);
  };
  const fillMini = () => beats.forEach(b => {
    if (!b.el.classList.contains('mini')) return;
    $('.cbody p', b.el).innerHTML = b.text || '';
    $('.xt-body', b.el).innerHTML = b.ext || EXT_DEFAULT;
  });
  compile(beats, build);
  beats.forEach(b => { b.deskLay = layoutFor(b.id, b.i, b.n); b.lay = b.deskLay; });
  applyTimings(beats);
  // «длина» сцены в прокрутке зависит от того, сколько в ней движется — чтобы колесо ощущалось ровно
  beats.forEach(b => { b.el.style.height = (b.vh * (b.tall ? 1.35 : 1)) + 'vh'; });
  fillMini();

  const stage = new Stage($('#stage'));
  const chapters = $$('.chapter');
  const nav = $('#nav');
  chapters.forEach(ch => {
    const a = document.createElement('a');
    a.href = '#' + ch.id; a.textContent = ch.dataset.title; a.dataset.ch = ch.id;
    nav.appendChild(a);
  });

  const estMin = Math.max(5, Math.round(beats.length * 21 / 300) * 5);
  $('#est-min').textContent = estMin; $('#est-min2').textContent = estMin;
  $('#est-steps').textContent = beats.length;

  /* ---------- 3. формат страницы ---------- */
  const rootStyle = document.documentElement.style;
  const bgEl = $('#bg'), g1 = $('#bg .g1'), g2 = $('#bg .g2'), gridEl = $('#bg .grid');
  const markEl = $('#mark'), markText = $('#mark span'), frameEl = $('#frame'), capEl = $('#stagecap');
  const progressBar = $('#progress i'), capText = $('#cap-text'), capChapter = $('#cap-chapter');
  const ctxCh = $('#ctx-ch'), ctxN = $('#ctx-n'), ctxT = $('#ctx-t');
  let mobile = innerWidth < 960, capH = 40;
  const cs = (el, k, v) => { const c = el.__c || (el.__c = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } };

  function applyViewport() {
    mobile = innerWidth < 960;
    const vw = innerWidth;
    beats.forEach(b => {
      b.lay = mobile ? adaptMobile(b.deskLay) : b.deskLay;
      // размеры карточки фиксируются один раз на сцену: во время прокрутки меняется только transform/opacity
      const st = b.card.style, L = b.lay;
      st.width = Math.round(Math.min(L.cw * vw, mobile ? vw - 16 : 720) / 4) * 4 + 'px';
      st.setProperty('--fs', L.fs.toFixed(3));
      st.setProperty('--ba', L.ba.toFixed(3));
      st.setProperty('--n', String(b.n));
      // «бирка» интерактивных карточек отходит в сторону схемы
      b.card.classList.toggle('tag-r', L.cx < 0.5);
    });
    capH = capEl.offsetHeight || 40;
  }

  let lastAc = '', shownMark = null, shownBeat = -1, shownChapter = null;
  const live = new Set();
  const smooth = t => t * t * (3 - 2 * t);
  const MARK_PX = 800;
  const stageEl = $('#stage');
  let lastK = '';

  function paintPage(res) {
    const { seg, lay: L, rect } = res;
    const vw = innerWidth, vh = innerHeight, raw = seg.raw;
    const A = beats[seg.a], B = beats[seg.b];

    const kq = (Math.round(stage.k * 20) / 20).toFixed(2);
    if (kq !== lastK) { stageEl.style.setProperty('--k', kq); lastK = kq; }
    const acc = `${L.ar | 0}, ${L.ag | 0}, ${L.ab | 0}`;
    if (acc !== lastAc) { rootStyle.setProperty('--ac', acc); lastAc = acc; }
    cs(g1, 'transform', `translate3d(${(L.gx / 100 * vw - 450).toFixed(0)}px,${(L.gy / 100 * vh - 320).toFixed(0)}px,0)`);
    cs(g2, 'transform', `translate3d(${((100 - L.gx) / 100 * vw - 320).toFixed(0)}px,${((100 - L.gy) / 100 * vh - 230).toFixed(0)}px,0)`);
    cs(gridEl, 'transform', `rotate(${L.ang.toFixed(1)}deg) scale(${L.gs.toFixed(2)})`);

    cs(frameEl, 'transform', `translate3d(${rect.x.toFixed(0)}px,${rect.y.toFixed(0)}px,0)`);
    cs(frameEl, 'width', rect.w.toFixed(0) + 'px'); cs(frameEl, 'height', rect.h.toFixed(0) + 'px');
    cs(frameEl, 'borderRadius', L.fr.toFixed(0) + 'px'); cs(frameEl, 'opacity', L.fa.toFixed(2));

    const mk = (raw > 0.5 ? B : A).chapter;
    const mt = mk ? mk.dataset.mark : '';
    if (mt !== shownMark) { markText.textContent = mt; shownMark = mt; }
    const flip = A.chapter === B.chapter ? 1 : Math.abs(raw * 2 - 1);
    cs(markEl, 'opacity', (L.ma * 2.4 * flip).toFixed(2));
    cs(markEl, 'transform', `translate3d(${(L.mx * vw).toFixed(0)}px,${(L.my * vh).toFixed(0)}px,0) translate(-50%,-50%) rotate(${L.mr.toFixed(1)}deg) scale(${(L.ms * vh / MARK_PX * (0.9 + 0.1 * flip)).toFixed(3)})`);

    cs(capEl, 'transform', `translate3d(${(rect.x + 20).toFixed(0)}px,${(rect.y + rect.h - capH - 12).toFixed(0)}px,0)`);

    const now = new Set();
    const show = (b, o) => {
      if (!b.card || o < 0.01) return;
      now.add(b);
      const st = b.card;
      cs(st, 'transform', `translate3d(${(L.cx * vw).toFixed(1)}px,${(L.cy * vh).toFixed(1)}px,0) translate(-50%,-50%) rotate(${L.rot.toFixed(2)}deg)`);
      cs(st, 'opacity', o.toFixed(3));
      cs(st, 'visibility', 'visible');
      if (!b.fl) { b.fl = true; st.classList.add('fl'); }
      const on = o > 0.6;
      if (b.on !== on) { b.on = on; st.classList.toggle('on', on); }
    };
    if (A === B) show(A, 1);
    else {
      show(A, 1 - smooth(clamp((raw - 0.08) / 0.42)));
      show(B, smooth(clamp((raw - 0.5) / 0.42)));
    }
    live.forEach(b => { if (!now.has(b)) { cs(b.card, 'visibility', 'hidden'); cs(b.card, 'opacity', '0'); if (b.fl) { b.fl = false; b.card.classList.remove('fl'); } if (b.on) { b.on = false; b.card.classList.remove('on'); } } });
    live.clear(); now.forEach(b => live.add(b));
  }

  /* ---------- 4. подписи-выноски («Подробно») ---------- */
  const notesEl = $('#notes');
  const NPOOL = 8;
  const notePool = [];
  for (let q = 0; q < NPOOL; q++) {
    const n = document.createElement('div');
    n.className = 'note';
    n.innerHTML = '<i class="dot"></i><i class="ln"></i><div class="bub"></div>';
    n.style.visibility = 'hidden';
    notesEl.appendChild(n);
    notePool.push({ el: n, dot: n.children[0], ln: n.children[1], bub: n.children[2], shown: false });
  }
  const noteState = { beat: -1, vw: 0, vh: 0, items: [] };
  let deep = store.get('fb-deep') === '1';
  const OPP = { r: 'l', l: 'r', t: 'b', b: 't' };
  const GAP = 30;

  function hideNotes() { notePool.forEach(p => { if (p.shown) { p.el.style.visibility = 'hidden'; p.shown = false; } }); }

  function rebuildNotes(b, k) {
    const vw = innerWidth, vh = innerHeight;
    noteState.beat = b.n; noteState.vw = vw; noteState.vh = vh; noteState.items = [];
    const cr = b.card ? b.card.getBoundingClientRect() : null;
    const card = cr && cr.width ? { x: cr.left - 12, y: cr.top - 12, w: cr.width + 24, h: cr.height + 24 } : null;
    const placed = [];
    const hit = (a, c) => c && a.x < c.x + c.w && a.x + a.w > c.x && a.y < c.y + c.h && a.y + a.h > c.y;
    const list = (b.notes || []).filter(nn => b.keys.has(nn.key)).slice(0, NPOOL);
    list.forEach((nn, q) => {
      const p = notePool[q];
      const idx = b.keys.get(nn.key), st = stage.getState(b, idx, scrollY, 0);
      const hw = st.w * k / 2, hh = st.h * k / 2;
      const px = stage.ox + st.x * k, py = stage.oy + st.y * k;
      p.bub.textContent = nn.text;
      p.el.style.visibility = 'hidden'; p.shown = false;
      const bw = p.bub.offsetWidth, bh = p.bub.offsetHeight;
      const rectFor = side => {
        let x, y;
        if (side === 'r') { x = px + hw + GAP; y = py - bh / 2; }
        else if (side === 'l') { x = px - hw - GAP - bw; y = py - bh / 2; }
        else if (side === 't') { x = px - bw / 2; y = py - hh - GAP - bh; }
        else { x = px - bw / 2; y = py + hh + GAP; }
        if (side === 't' || side === 'b') x = clamp(x, 8, vw - 8 - bw);
        else y = clamp(y, 66, vh - 8 - bh);
        return { x, y, w: bw, h: bh };
      };
      const ok = r => r.x >= 8 && r.x + r.w <= vw - 8 && r.y >= 66 && r.y + r.h <= vh - 8 && !hit(r, card) && !placed.some(o => hit({ x: r.x - 6, y: r.y - 6, w: r.w + 12, h: r.h + 12 }, o));
      let side = nn.side, rect = rectFor(side);
      if (!ok(rect)) {
        for (const s of [OPP[nn.side], 'b', 't', 'r', 'l']) { const r = rectFor(s); if (ok(r)) { side = s; rect = r; break; } }
      }
      placed.push(rect);
      noteState.items.push({ p, idx, side, offX: rect.x - px, offY: rect.y - py, hw, hh });
      p.el.dataset.s = side;
      p.ln.className = 'ln ' + (side === 'l' || side === 'r' ? 'h' : 'v');
    });
    noteState.count = list.length;
    for (let q = list.length; q < NPOOL; q++) if (notePool[q].shown) { notePool[q].el.style.visibility = 'hidden'; notePool[q].shown = false; }
  }

  function updateNotes(res) {
    if (!deep || morph || mobile && innerWidth < 640) { hideNotes(); return; }
    const b = beats[res.near], next = beats[Math.min(beats.length - 1, res.near + 1)], prev = beats[Math.max(0, res.near - 1)];
    const span = Math.max(200, (res.near < beats.length - 1 ? next.anchor - b.anchor : b.anchor - prev.anchor));
    const dist = Math.abs(cur - b.anchor);
    const strength = clamp(1 - dist / (span * 0.2));
    if (strength < 0.02 || !(b.notes && b.notes.length)) { hideNotes(); return; }
    const k = stage.k;
    if ((noteState.beat !== b.n || noteState.vw !== innerWidth || noteState.vh !== innerHeight) && strength > 0.85 && res.settled) rebuildNotes(b, k);
    if (noteState.beat !== b.n) { hideNotes(); return; }
    noteState.items.forEach((it, q) => {
      const p = it.p;
      const st = stage.getState(b, it.idx, cur, 0);
      const px = stage.ox + st.x * k, py = stage.oy + st.y * k;
      let ex = px, ey = py;
      const s = it.side;
      if (s === 'r') ex = px + it.hw; else if (s === 'l') ex = px - it.hw; else if (s === 't') ey = py - it.hh; else ey = py + it.hh;
      cs(p.dot, 'transform', `translate3d(${(ex - 3).toFixed(1)}px,${(ey - 3).toFixed(1)}px,0)`);
      if (s === 'r') cs(p.ln, 'transform', `translate3d(${ex.toFixed(1)}px,${(ey - 0.75).toFixed(1)}px,0)`);
      else if (s === 'l') cs(p.ln, 'transform', `translate3d(${(ex - GAP).toFixed(1)}px,${(ey - 0.75).toFixed(1)}px,0)`);
      else if (s === 't') cs(p.ln, 'transform', `translate3d(${(ex - 0.75).toFixed(1)}px,${(ey - GAP).toFixed(1)}px,0)`);
      else cs(p.ln, 'transform', `translate3d(${(ex - 0.75).toFixed(1)}px,${ey.toFixed(1)}px,0)`);
      cs(p.bub, 'transform', `translate3d(${(px + it.offX).toFixed(1)}px,${(py + it.offY).toFixed(1)}px,0)`);
      cs(p.el, 'opacity', Math.min(1, strength * 1.3 - q * 0.0).toFixed(3));
      if (!p.shown) { p.el.style.visibility = 'visible'; p.shown = true; }
    });
  }

  /* ---------- 5. таймлайн и отрисовка ---------- */
  function computeAnchors() {
    const sy = scrollY;
    let last = -Infinity;
    beats.forEach(b => {
      let a = b.el.getBoundingClientRect().top + sy;
      if (a <= last) a = last + 1;
      b.anchor = a; last = a;
    });
  }

  let cur = scrollY, target = scrollY, morph = null, tween = null;
  let T0 = performance.now(), lastNow = T0, simT = 0;

  function draw() {
    const ov = morph ? { a: morph.a, b: morph.b, raw: morph.raw, ya: beats[morph.a].anchor + morph.raw * 500, yb: beats[morph.b].anchor - (1 - morph.raw) * 500 } : null;
    const res = stage.render(ov ? ov.ya : cur, beats, simT, ov);
    paintPage(res);
    updateNotes(res);
    const max = document.documentElement.scrollHeight - innerHeight;
    cs(progressBar, 'transform', `scaleX(${(max > 0 ? Math.min(1, cur / max) : 0).toFixed(4)})`);
    const { near } = res;
    if (near !== shownBeat) {
      shownBeat = near;
      const b = beats[near];
      capText.textContent = b.cap || '';
      ctxN.textContent = `${String(near + 1).padStart(2, '0')} / ${beats.length}`;
      if (near > 0) startTimer();
      if (near === beats.length - 1 && !morph) finishTimer();
      if (b.chapter !== shownChapter) {
        shownChapter = b.chapter;
        const t = b.chapter ? b.chapter.dataset.title : '';
        capChapter.textContent = t; ctxCh.textContent = t;
        $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.ch === (b.chapter && b.chapter.id)));
        const on = $('#nav a.on'); if (on && on.scrollIntoView) { try { nav.scrollTo({ left: on.offsetLeft - nav.clientWidth / 2 + on.clientWidth / 2, behavior: 'smooth' }); } catch { /* ignore */ } }
      }
      capH = capEl.offsetHeight || capH;
    }
  }

  const ioQuad = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(64, now - lastNow); lastNow = now;
    simT = (now - T0) / 1000;
    if (morph) {
      const u = clamp((now - morph.t0) / morph.dur);
      morph.raw = ioQuad(u);
      cur = beats[morph.a].anchor + (beats[morph.b].anchor - beats[morph.a].anchor) * morph.raw;
      if (u >= 1) { const to = morph.b; morph = null; cur = target = beats[to].anchor; scrollTo(0, cur); kickNotes(); if (to === beats.length - 1) finishTimer(); }
    } else if (tween) {
      const u = clamp((now - tween.t0) / tween.dur), e = ioQuad(u);
      cur = target = tween.at(e);
      scrollTo(0, cur);
      if (u >= 1) { cur = target = tween.end; scrollTo(0, tween.end); tween = null; goal = -1; }
    } else {
      const d = target - cur;
      if (reduced || Math.abs(d) < 0.2) cur = target; else cur += d * (1 - Math.exp(-dt / 55));
    }
    draw();
  }
  let raf = requestAnimationFrame(frame);
  const kickNotes = () => { noteState.beat = -1; };

  addEventListener('scroll', () => { if (!tween && !morph) target = scrollY; }, { passive: true, ...sig });

  function relayout() { if (ac.signal.aborted) return; applyViewport(); computeAnchors(); target = scrollY; cur = scrollY; kickNotes(); draw(); }
  addEventListener('resize', relayout, sig);
  let ro = null;
  if ('ResizeObserver' in window) { ro = new ResizeObserver(() => { computeAnchors(); }); ro.observe(article); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);

  /* ---------- 6. переходы: стрелки, клавиатура, меню ---------- */
  let goal = -1;

  function stopMotion() { if (tween) { tween = null; goal = -1; target = scrollY; cur = scrollY; } }

  function nearestIndex() {
    let best = 0, bd = Infinity;
    beats.forEach((b, i) => { const d = Math.abs(b.anchor - scrollY); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  const currentIndex = () => (goal >= 0 && tween ? goal : nearestIndex());

  /** Путь по «активным» зонам соседних сцен: паузы-удержания пропускаются, время тратится только на движение. */
  function stepsPath(from, to) {
    const dir = to > from ? 1 : -1, parts = [];
    for (let k = from; k !== to; k += dir) {
      const a = beats[Math.min(k, k + dir)], bb = beats[Math.max(k, k + dir)];
      const h = Math.min(a.hold, bb.hold), d = bb.anchor - a.anchor;
      const p0 = a.anchor + h * d, p1 = bb.anchor - h * d;
      parts.push({ p0: dir > 0 ? p0 : p1, p1: dir > 0 ? p1 : p0, dur: a.dur });
    }
    return parts;
  }

  function startTween(parts, end, total) {
    const sum = parts.reduce((s, p) => s + p.dur, 0);
    tween = {
      t0: performance.now(), dur: total, end,
      at(e) {
        let acc = 0;
        for (let q = 0; q < parts.length; q++) {
          const f = parts[q].dur / sum;
          if (e <= acc + f || q === parts.length - 1) { const u = clamp((e - acc) / f); return parts[q].p0 + (parts[q].p1 - parts[q].p0) * u; }
          acc += f;
        }
        return end;
      }
    };
  }

  function startMorph(to) {
    const from = shownBeat >= 0 ? shownBeat : nearestIndex();
    tween = null; goal = -1;
    morph = { a: from, b: to, raw: 0, t0: performance.now(), dur: 1900 };
    hideNotes();
    scrollTo(0, beats[to].anchor);
  }

  function goTo(i) {
    if (morph) return;
    i = clamp(i, 0, beats.length - 1);
    const c = nearestIndex(), resting = Math.abs(beats[c].anchor - scrollY) < 3 && !tween;
    const n = Math.abs(i - c);
    if (reduced) { scrollTo(0, beats[i].anchor); return; }
    if (resting && n === 0) return;
    if (resting && n <= 4) {
      const parts = stepsPath(c, i);
      const total = Math.min(3800, parts.reduce((s, p) => s + p.dur, 0) * (n > 1 ? 0.8 : 1));
      scrollTo(0, parts[0].p0);                                   // пропуск «удержания» — на экране ничего не меняется
      startTween(parts, beats[i].anchor, total); goal = i; return;
    }
    if (n > 4) { startMorph(i); return; }
    // не на месте (остановились между сценами) — мягкий доезд
    const from = scrollY, to = beats[i].anchor, dist = Math.abs(to - from);
    if (dist < 2) return;
    const total = clamp(700 + dist * 0.45, 900, 2400);
    tween = { t0: performance.now(), dur: total, end: to, at: e => from + (to - from) * e };
    goal = i;
  }

  function stepScene(d) {
    if (morph) return;
    const i = currentIndex();
    let j = i + d;
    if (!tween && Math.abs(beats[i].anchor - scrollY) >= 3) {
      const passed = beats[i].anchor < scrollY;
      j = d > 0 ? (passed ? i + 1 : i) : (passed ? i : i - 1);
    }
    goTo(j);
  }

  let memoOpen = false;
  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape' && memoOpen) { closeMemo(); return; }
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (memoOpen) return;
    let d = 0, abs = -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') d = 1;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') d = -1;
    else if (e.key === ' ' && !(t && /^(BUTTON|A|SUMMARY)$/.test(t.tagName))) d = e.shiftKey ? -1 : 1;
    else if (e.key === 'Home') abs = 0;
    else if (e.key === 'End') abs = beats.length - 1;
    else return;
    e.preventDefault();
    if (e.repeat && (tween || morph)) return;
    if (abs >= 0) goTo(abs); else stepScene(d);
  }, sig);
  ['wheel', 'touchstart', 'mousedown'].forEach(ev => addEventListener(ev, () => { if (!morph) stopMotion(); }, { passive: true, ...sig }));

  nav.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return;
    e.preventDefault();
    const i = beats.findIndex(b => b.chapter && b.chapter.id === a.dataset.ch);
    if (i >= 0) goTo(i);
  }, sig);
  $('.brand').addEventListener('click', e => { e.preventDefault(); goTo(0); }, sig);

  /* «Заново»: плавный перелёт к началу вместо мгновенной перемотки через весь урок */
  function rewind() {
    if (morph) return;
    tm.acc = 0; tm.done = false; tm.started = false; tm.running = false; tm.final = null;
    $('#fin-time').textContent = '—'; $('#fin-note').textContent = '';
    ctxT.textContent = '⏱ 00:00';
    goTo(0);
  }
  $('#stage').addEventListener('click', e => { const a = e.target.closest('[data-act="rewind"]'); if (a) rewind(); }, sig);
  $('#to-top').addEventListener('click', rewind, sig);

  /* ---------- 7. режим «Подробно» ---------- */
  const deepBtn = $('#deep-btn');
  let usedDeep = false, toastTimer = 0;
  const toast = $('#toast');
  function showToast(html, ms = 7000, actionLabel, action) {
    toast.innerHTML = html + (actionLabel ? ` <button type="button">${actionLabel}</button>` : '');
    toast.classList.add('on');
    const btn = $('button', toast);
    if (btn && action) btn.onclick = () => { action(); toast.classList.remove('on'); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('on'), ms);
  }
  function setDeep(on, byUser) {
    deep = on;
    host.classList.toggle('deep', on);
    deepBtn.setAttribute('aria-pressed', String(on));
    $$('.more').forEach(m => m.setAttribute('aria-pressed', String(on)));
    store.set('fb-deep', on ? '1' : '0');
    kickNotes();
    if (on && byUser) {
      usedDeep = true;
      showToast('<b>Режим «Подробно» включён везде.</b> Под текстом — другое объяснение, а у блоков на схеме — подписи.', 5200);
    }
    if (!on) hideNotes();
  }
  deepBtn.addEventListener('click', () => setDeep(!deep, true), sig);
  article.addEventListener('click', e => { const m = e.target.closest('.more'); if (m) setDeep(!deep, true); }, sig);
  setDeep(deep, false);
  // мягкая подсказка, если режим ни разу не включали
  let nudges = 0;
  const nudgeTimer = setInterval(() => {
    if (usedDeep || deep || shownBeat < 2 || nudges >= 2 || document.hidden || memoOpen) return;
    nudges++;
    showToast('Что-то непонятно? Нажми <b>«Объясни иначе»</b> под текстом — покажу другое объяснение и подпишу схему.', 9000, 'Включить', () => setDeep(true, true));
  }, 28000);

  /* ---------- 8. таймер урока ---------- */
  const tm = { acc: 0, since: 0, running: false, started: false, done: false, final: null };
  const fmtClock = ms => { const s = Math.floor(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const fmtHuman = ms => { const s = Math.round(ms / 1000), m = Math.floor(s / 60); return m ? `${m} мин ${String(s % 60).padStart(2, '0')} с` : `${s} с`; };
  function startTimer() { if (tm.started || tm.done) return; tm.started = true; tm.running = !document.hidden; tm.since = performance.now(); }
  function finishTimer() {
    if (tm.done || !tm.started) return;
    sampleTimer(); tm.done = true; tm.running = false; tm.final = tm.acc;
    $('#fin-time').textContent = fmtHuman(tm.final);
    const m = tm.final / 60000;
    $('#fin-note').textContent = m < estMin * 0.6 ? 'Быстро! Если что-то пролетело мимо — вернись и проверь себя вопросами ниже.'
      : m <= estMin * 1.3 ? 'Ровно в ритме урока. Отличный темп для первого знакомства.'
      : 'Ты не торопился — для циклов это хороший знак: они любят вдумчивость.';
  }
  function sampleTimer() { const n = performance.now(); if (tm.running) tm.acc += n - tm.since; tm.since = n; }
  const clockTimer = setInterval(() => { if (tm.started && !tm.done) { sampleTimer(); ctxT.textContent = '⏱ ' + fmtClock(tm.acc); } }, 500);
  document.addEventListener('visibilitychange', () => { sampleTimer(); tm.running = tm.started && !tm.done && !document.hidden; }, sig);

  /* ---------- 9. памятка ---------- */
  const memo = $('#memo');
  $('#memo-body').innerHTML = MEMO_HTML;
  function openMemo() { memoOpen = true; memo.hidden = false; requestAnimationFrame(() => memo.classList.add('on')); $('#memo-close').focus(); }
  function closeMemo() { memoOpen = false; memo.classList.remove('on'); setTimeout(() => { if (!memoOpen) memo.hidden = true; }, 220); }
  $('#memo-btn').addEventListener('click', openMemo, sig);
  $('#open-memo-end').addEventListener('click', openMemo, sig);
  $('#memo-close').addEventListener('click', closeMemo, sig);
  memo.addEventListener('click', e => { if (e.target === memo) closeMemo(); }, sig);
  memo.addEventListener('wheel', e => e.stopPropagation(), { passive: true, ...sig });

  /* ---------- 10. интерактив ---------- */
  const recompileAll = () => { compile(beats, build); fillMini(); kickNotes(); };

  // 10.1 лаборатория range()
  const inputs = { start: $('#range-start'), stop: $('#range-stop'), step: $('#range-step') };
  const num = v => (v.trim() === '' ? NaN : Number(v));
  const fmt = n => (Object.is(n, -0) ? '0' : String(n));
  const plural = (n, a, b, c) => (n === 1 ? a : n < 5 ? b : c);
  function renderLabText() {
    const { start, stop, step } = LAB;
    const msg = $('#range-message'), hint = $('#range-hint');
    msg.classList.remove('bad'); hint.classList.remove('error');
    const bad = html => { msg.classList.add('bad'); msg.innerHTML = html; hint.classList.add('error'); };
    if ([start, stop, step].some(n => !Number.isInteger(n))) {
      bad('<strong>Проверь параметры.</strong><span>Для этого примера введи целые числа во все три поля.</span>');
      hint.textContent = 'Пустое поле не считается нулём. Заполни start, stop и step.'; return;
    }
    if (start < -10 || start > 20 || stop < -10 || stop > 20 || Math.abs(step) > 20) {
      bad('<strong>Слишком большие значения для этой демонстрации.</strong><span>Используй start и stop от −10 до 20, а step от −20 до 20.</span>');
      hint.textContent = 'Ограничение относится только к визуальной лаборатории, не к Python.'; return;
    }
    if (step === 0) {
      bad('<strong>В Python range() не принимает step = 0.</strong><span>Шаг должен изменять значение. Нулевой шаг вызывает ValueError.</span>');
      hint.textContent = 'Измени шаг на положительное или отрицательное целое число.'; return;
    }
    const vals = [];
    if (step > 0) for (let v = start; v < stop; v += step) vals.push(v);
    else for (let v = start; v > stop; v += step) vals.push(v);
    if (vals.length) {
      msg.innerHTML = `<strong>Будет ${vals.length} ${plural(vals.length, 'итерация', 'итерации', 'итераций')}.</strong><span>Значения: ${vals.map(fmt).join(', ')}. Правая граница ${fmt(stop)} не включается.</span>`;
      const last = vals[vals.length - 1];
      hint.textContent = step > 0
        ? `Шаг +${step}: после ${fmt(last)} следующее значение было бы ${fmt(last + step)}, но оно уже не меньше stop.`
        : `Шаг ${step}: после ${fmt(last)} следующее значение было бы ${fmt(last + step)}, но оно уже не больше stop.`;
    } else {
      msg.innerHTML = '<strong>Тело цикла не выполнится ни разу.</strong><span>range() создаёт пустую последовательность: Python сразу переходит к команде после цикла.</span>';
      if (start === stop) hint.textContent = `start и stop равны ${fmt(start)}. Правая граница не включается, поэтому диапазон пуст. Если нужно дважды вывести одно и то же число, используй for _ in range(2): print(${fmt(start)}).`;
      else if (step > 0) hint.textContent = `Шаг положительный (${step}), но start (${start}) уже больше stop (${stop}). Для движения вниз нужен отрицательный шаг, например ${-Math.abs(step)}.`;
      else hint.textContent = `Шаг отрицательный (${step}), но start (${start}) меньше stop (${stop}). Для движения вверх нужен положительный шаг, например ${Math.abs(step)}.`;
    }
  }
  function updateLab() {
    LAB.start = num(inputs.start.value); LAB.stop = num(inputs.stop.value); LAB.step = num(inputs.step.value);
    renderLabText(); recompileAll();
  }
  Object.values(inputs).forEach(i => i.addEventListener('input', updateLab, sig));
  const PRESETS = { ascending: [1, 6, 1], descending: [5, 0, -1], same: [2, 2, 1], empty: [1, 5, -1] };
  $$('[data-range]').forEach(btn => btn.addEventListener('click', () => {
    const p = PRESETS[btn.dataset.range];
    inputs.start.value = p[0]; inputs.stop.value = p[1]; inputs.step.value = p[2];
    updateLab();
  }, sig));
  $('#range-reset').addEventListener('click', () => { inputs.start.value = 1; inputs.stop.value = 6; inputs.step.value = 1; updateLab(); }, sig);
  renderLabText();

  // 10.2 прогноз до трассировки
  const predictionFeedback = $('#prediction-feedback'), predReset = $('#prediction-reset');
  $$('[data-answer]').forEach(btn => btn.addEventListener('click', () => {
    const correct = btn.dataset.answer === 'b';
    $$('.choice').forEach(choice => {
      choice.classList.toggle('selected', choice === btn);
      choice.classList.toggle('correct', choice.dataset.answer === 'b');
      choice.classList.toggle('incorrect', choice === btn && !correct);
      choice.disabled = true;
    });
    predictionFeedback.textContent = correct
      ? 'Верно. range(1, 6) выдаёт 1, 2, 3, 4, 5: граница 6 не включается.'
      : btn.dataset.answer === 'a'
        ? 'Не совсем: 6 — это граница, она не входит в диапазон. Правильный вывод: 1, 2, 3, 4, 5.'
        : 'Не совсем: диапазон начинается с 1, а не с 0 (start указан явно). Правильный вывод: 1, 2, 3, 4, 5.';
    predictionFeedback.classList.toggle('good', correct);
    predictionFeedback.classList.toggle('needs-review', !correct);
    predReset.hidden = false;
  }, sig));
  predReset.addEventListener('click', () => {
    $$('.choice').forEach(c => { c.disabled = false; c.classList.remove('selected', 'correct', 'incorrect'); });
    predictionFeedback.textContent = 'Выбери вариант, чтобы получить объяснение.';
    predictionFeedback.classList.remove('good', 'needs-review'); predReset.hidden = true;
  }, sig);

  // 10.3 заряд батареи: шаг обновления
  const wsInput = $('#ws-step'), wsMsg = $('#ws-msg');
  function renderWs() {
    wsMsg.classList.remove('bad');
    const n = Number(wsInput.value);
    if (!Number.isInteger(n) || n < 20 || n > 50 || wsInput.value.trim() === '') {
      wsMsg.classList.add('bad');
      wsMsg.innerHTML = '<strong>Введи целое число от 20 до 50.</strong><span>Так на графике останется не больше шести проходов.</span>';
      return false;
    }
    const vals = []; let v = 0; while (v < 100) { vals.push(v); v += n; }
    wsMsg.innerHTML = `<strong>${vals.length} ${plural(vals.length, 'проход', 'прохода', 'проходов')} тела.</strong><span>battery: ${vals.join(' → ')} → ${v}. ${v === 100 ? 'Ровно 100: условие стало ложным, цикл вышел.' : `Заряд перешагнул границу (${v} ≥ 100): условие ложно, цикл вышел.`}</span>`;
    return n;
  }
  function updateWs() { const n = renderWs(); if (!n) return; WS.step = n; $('#ws-step-view').textContent = n; recompileAll(); }
  wsInput.addEventListener('input', updateWs, sig);
  $$('[data-ws]').forEach(btn => btn.addEventListener('click', () => { wsInput.value = btn.dataset.ws; updateWs(); }, sig));
  renderWs();

  // 10.4 вложенные циклы и сумма: проверка ответа
  function quiz(input, button, out, answer, hints) {
    const check = () => {
      const raw = input.value.trim();
      out.classList.remove('good', 'needs-review');
      if (raw === '') { out.textContent = 'Введи число и нажми «Проверить».'; return; }
      const v = Number(raw);
      if (v === answer) { out.textContent = hints.ok; out.classList.add('good'); }
      else { out.textContent = (hints.by && hints.by[v]) || hints.other; out.classList.add('needs-review'); }
    };
    button.addEventListener('click', check, sig);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') check(); }, sig);
  }
  quiz($('#nq-answer'), $('#nq-check'), $('#nq-feedback'), 30, {
    ok: 'Верно: 5 × 6 = 30. Внутренний цикл проходит 6 мест — и так 5 раз.',
    by: { 11: 'Это сумма 5 + 6. Но на каждый из 5 рядов приходится полный проход по 6 местам — значит, умножай.' },
    other: 'Пока не так. Подумай: сколько мест в одном ряду? А сколько таких рядов?'
  });
  quiz($('#pr-answer'), $('#pr-check'), $('#pr-feedback'), 30, {
    ok: 'Верно: 2 + 4 + 6 + 8 + 10 = 30. Теперь проверь на схеме, как копилка растёт по шагам.',
    by: { 20: 'Не хватает 10: чтобы число 10 попало в диапазон, правая граница должна быть 11.', 55: 'Это сумма всех чисел от 1 до 10. Нам нужны только чётные: 2, 4, 6, 8, 10.' },
    other: 'Пока не так. Сложи по цепочке: 0 + 2, затем + 4, затем + 6 … и не забудь про 10.'
  });

  /* ---------- старт ---------- */
  relayout();
  window.__lesson = { go: goTo, next: () => stepScene(1), prev: () => stepScene(-1), beats, stage, rewind };

  return function destroy() {
    cancelAnimationFrame(raf);
    clearInterval(clockTimer); clearInterval(nudgeTimer); clearTimeout(toastTimer);
    ac.abort(); if (ro) ro.disconnect();
    delete window.__lesson;
    article.innerHTML = ''; $('#stage').innerHTML = ''; nav.innerHTML = ''; notesEl.innerHTML = '';
  };
}

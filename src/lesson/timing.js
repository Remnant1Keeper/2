/* =====================================================================
   ТАЙМИНГ ПЕРЕХОДОВ
   Раньше длительность зависела только от расстояния прокрутки, поэтому
   «мелкие» шаги пролетали слишком быстро, а крупные — было не рассмотреть.
   Теперь длительность считается от того, СКОЛЬКО и КАК ДАЛЕКО должно
   сдвинуться на экране при переходе между двумя сценами:

     score ∈ [0..1] = 0.45·(самый далёкий путь элемента)
                    + 0.30·(доля сдвинувшихся элементов)
                    + 0.25·(смена раскладки страницы: окно, карточка)

   Из score получаются: время движения элементов (Tm), полная длительность
   перехода по стрелкам/клавишам и «длина» сцены в прокрутке колесом.
   ===================================================================== */
import { N, clamp } from './engine.js';

const vis = s => s && s.a > 0.05;

export function motionScore(A, B) {
  let cnt = 0, mx = 0;
  for (let i = 0; i < N; i++) {
    const sa = A.states[i], sb = B.states[i], va = vis(sa), vb = vis(sb);
    if (!va && !vb) continue;
    let d;
    if (va && vb) d = Math.hypot(sa.x - sb.x, sa.y - sb.y) + 0.5 * (Math.abs(sa.w - sb.w) + Math.abs(sa.h - sb.h));
    else d = 120;                       // элемент появляется или исчезает
    if (d < 4) {
      // элемент не сдвинулся, но мог перекраситься/сменить подпись — это тоже «движение», только лёгкое
      if (va && vb && (sa.label !== sb.label || sa.fill !== sb.fill || Math.abs(sa.glow - sb.glow) > 0.3)) cnt += 0.35;
      continue;
    }
    cnt++; if (d > mx) mx = d;
  }
  const a = A.lay, b = B.lay;
  const lay = Math.abs(a.sx - b.sx) + Math.abs(a.sy - b.sy) + Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy) + Math.abs(a.sw - b.sw) + Math.abs(a.sh - b.sh);
  return clamp(0.45 * clamp(mx / 650) + 0.30 * clamp(cnt / 55) + 0.25 * clamp(lay / 1.4));
}

/** Заполняет у каждой сцены: score, dur (мс для перехода к следующей), vh (высота слота прокрутки). */
export function applyTimings(beats) {
  for (let n = 0; n < beats.length; n++) {
    const A = beats[n], B = beats[n + 1];
    if (!B) { A.score = 0; A.dur = 1200; A.vh = 100; continue; }
    const score = motionScore(A, B);
    const hold = Math.min(A.hold, B.hold), stag = hold < 0.08 ? 0.18 : 0.45;
    const Tm = 850 + 950 * score;                       // сколько мс виден сам полёт каждого элемента
    A.score = score;
    A.dur = Math.round(Math.max(1200, Tm * (1 + stag)));   // нижняя граница — чтобы можно было «позалипать»
    A.vh = Math.round(46 + 56 * score);                 // высота слота колеса мыши
  }
}

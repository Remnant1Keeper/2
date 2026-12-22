import { useEffect, useRef } from "react";
import "./lesson/lesson.css";
import markUrl from "./lesson/mark.svg";
import { startLesson } from "./lesson/main.js";

/**
 * Каркас страницы: все слои фиксированы поверх друг друга.
 * Само содержимое (карточки, атомы-блоки, подписи) строит рантайм урока.
 */
export default function App() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!host.current) return;
    const stop = startLesson(host.current) as () => void;
    return () => stop();
  }, []);

  return (
    <div id="lesson" ref={host}>
      <div id="bg" aria-hidden="true">
        <div className="gw"><i className="grid" /></div>
        <i className="glow g1" />
        <i className="glow g2" />
      </div>
      <div id="mark" aria-hidden="true"><span /></div>
      <div id="frame" aria-hidden="true"><i /><i /><i /><i /></div>
      <div id="progress"><i /></div>

      <header className="topbar">
        <a className="brand" href="#intro" aria-label="В начало">
          <img src={markUrl} alt="" width={26} height={26} />
          <span>FLOWCHART BUILDER<small>PYTHON · ОСНОВЫ АЛГОРИТМОВ</small></span>
        </a>
        <nav id="nav" aria-label="Главы" />
        <div className="ctx" aria-live="polite">
          <span className="live" />
          <span id="ctx-ch">СТАРТ</span>
          <span id="ctx-n">01 / 01</span>
          <span id="ctx-t" title="Время на уроке">⏱ 00:00</span>
        </div>
        <div className="tools">
          <button type="button" id="deep-btn" className="tool" aria-pressed="false" title="Другое, более подробное объяснение и подписи на схеме">
            <i className="sw" /><span className="tl">Подробно</span>
          </button>
          <button type="button" id="memo-btn" className="tool" title="Шпаргалка и карта урока"><span>Памятка</span></button>
        </div>
      </header>

      <div id="stage" aria-hidden="true" />
      <div id="notes" aria-hidden="true" />
      <div id="stagecap"><span id="cap-chapter" /><b id="cap-text" /></div>

      <main id="article" />

      <div id="memo" hidden role="dialog" aria-modal="true" aria-label="Памятка">
        <div className="memo-box">
          <button type="button" id="memo-close" aria-label="Закрыть">✕</button>
          <div id="memo-body" />
        </div>
      </div>
      <div id="toast" role="status" aria-live="polite" />
    </div>
  );
}

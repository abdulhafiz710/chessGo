import { useEffect, useMemo, useState } from "react";
import Piece from "./Piece";
import { STEPS, buildFrames } from "../chess/legal";

const FILES = "abcdefgh";
const pos = (sq) => ({ x: FILES.indexOf(sq[0]), y: 8 - Number(sq[1]) });
const BADGE_TEXT = { blunder: "??", brilliant: "!!", good: "!" };

const Crown = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18h16l1.2-10-5 4.2L12 5.5 7.8 12.2 2.8 8z" fill="#fff" /></svg>;

// Mat paytidagi zarralar (deterministik, shuning uchun serverda ham bir xil chiqadi).
const PARTICLES = Array.from({ length: 44 }, (_, i) => {
  const a = ((i * 137.5) % 360) * (Math.PI / 180);
  const d = 12 + ((i * 53) % 42);
  return { dx: Math.cos(a) * d, dy: Math.sin(a) * d, r: (i * 47) % 360, s: 0.7 + ((i * 29) % 10) / 12, delay: (i % 8) * 22 };
});

/**
 * Landing sahifasidagi animatsiyali taxta: Légal maty (oq mat qiladi).
 * `frame` berilsa animatsiya o'rniga shu kadr ko'rsatiladi (sinov uchun).
 */
export default function LandingBoard({ frame = null }) {
  const frames = useMemo(buildFrames, []);
  const [idx, setIdx] = useState(frame ?? 0);
  const [fade, setFade] = useState(false);
  const [snap, setSnap] = useState(false); // qayta boshlashda donalar sirpanib qaytmasligi uchun

  useEffect(() => {
    if (frame !== null) { setIdx(frame); return undefined; }
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setIdx(frames.length - 1); return undefined; }
    const timers = [];
    const run = () => {
      let t = 1000;
      setSnap(true); setIdx(0);
      timers.push(setTimeout(() => setSnap(false), 80));
      STEPS.forEach((st, i) => { timers.push(setTimeout(() => setIdx(i + 1), t)); t += st.wait; });
      timers.push(setTimeout(() => setFade(true), t - 400));
      timers.push(setTimeout(() => { setFade(false); run(); }, t));
    };
    run();
    return () => timers.forEach(clearTimeout);
  }, [frame, frames.length]);

  const fr = frames[idx];
  const badgeStyle = (sq) => { const { x, y } = pos(sq); return { left: `${(x + 1) * 12.5}%`, top: `${y * 12.5}%` }; };

  return (
    <div className={`lb${fade ? " fade" : ""}${snap ? " snap" : ""}`} role="img" aria-label="Animated chess game that ends in checkmate">
      <div className="lb-squares">
        {Array.from({ length: 64 }, (_, i) => {
          const x = i % 8, y = Math.floor(i / 8);
          const sq = `${FILES[x]}${8 - y}`;
          const cls = ["lb-sq", (x + y) % 2 === 0 ? "light" : "dark"];
          if (fr.last && (fr.last.from === sq || fr.last.to === sq)) cls.push("last");
          if (fr.mate && fr.mate.loser === sq) cls.push("mated");
          return <div key={sq} className={cls.join(" ")} />;
        })}
      </div>

      <div className="lb-pieces">
        {fr.pieces.map((p) => {
          const { x, y } = pos(p.square);
          const cls = ["lb-p"];
          if (p.dead) cls.push("dead");
          if (fr.mate && p.type === "k" && p.square === fr.mate.loser) cls.push("mated");
          return (
            <div key={p.id} className={cls.join(" ")} style={{ transform: `translate(${x * 100}%, ${y * 100}%)`, zIndex: fr.last && p.square === fr.last.to && !p.dead ? 3 : 1 }}>
              <Piece type={p.type} color={p.color} />
            </div>
          );
        })}
      </div>

      {fr.badges.map((b) => <div key={`${idx}-${b.kind}`} className={`lb-badge ${b.kind}`} style={badgeStyle(b.square)}>{BADGE_TEXT[b.kind]}</div>)}

      {fr.mate && (
        <>
          <div className="lb-badge mate" style={badgeStyle(fr.mate.loser)}><Piece type="k" color="b" /></div>
          <div className="lb-badge crown" style={badgeStyle(fr.mate.winner)}><Crown /></div>
          <div className="lb-burst" style={{ left: `${(pos(fr.mate.loser).x + 0.5) * 12.5}%`, top: `${(pos(fr.mate.loser).y + 0.5) * 12.5}%` }}>
            {PARTICLES.map((it, i) => <i key={i} style={{ "--dx": `${it.dx}cqw`, "--dy": `${it.dy}cqw`, "--r": `${it.r}deg`, "--s": it.s, animationDelay: `${it.delay}ms` }} />)}
          </div>
        </>
      )}
    </div>
  );
}

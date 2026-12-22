import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getPuzzleOverview, puzzleMove, skipPuzzle, startPuzzle } from "../../api";
import { sideText, THEME_LABEL, TIER_LABEL } from "../../chess/puzzleInfo";
import PuzzleBoard from "../../components/PuzzleBoard";
import Stopwatch from "../../components/Stopwatch";
import PuzzleNav from "./PuzzleNav";

const total = (p) => (p ? p.accuracy + p.speed + p.streak : 0);

export default function PuzzlesHome({ setUser }) {
  const [ov, setOv] = useState(null);
  const [at, setAt] = useState(null);          // faol urinish: { attemptId, puzzle, tier, index, since }
  const [mistakes, setMistakes] = useState(0);
  const [done, setDone] = useState(null);      // yechilgach: { reward, theme, rating }
  const [toast, setToast] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { getPuzzleOverview().then(setOv).catch((e) => setError(e.message)); }, []);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), 1600); return () => clearTimeout(t); }, [toast]);

  const next = ov ? ov.daily.findIndex((d) => d.status === "todo") : -1;
  const solvedToday = ov ? ov.daily.filter((d) => d.status === "done").length : 0;
  const pointsToday = ov ? ov.daily.reduce((s, d) => s + total(d.points), 0) : 0;

  async function start() {
    setBusy(true); setError("");
    try {
      const r = await startPuzzle("daily3", next);
      setAt({ ...r, index: next, since: Date.now() }); setMistakes(0); setDone(null); setToast(null);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const submit = useCallback((uci) => puzzleMove(at.attemptId, uci), [at]);
  function onResponse(r) {
    if (!r.correct) { setMistakes(r.mistakes); setToast({ id: Date.now(), kind: "bad", text: "Noto'g'ri yurish — qayta urinib ko'ring" }); return; }
    if (!r.done) { setToast({ id: Date.now(), kind: "ok", text: "To'g'ri! Davom eting" }); return; }
    setDone(r); setOv(r.summary); setUser?.(r.user);
  }
  async function skip() {
    setBusy(true);
    try { const r = await skipPuzzle(at.attemptId); setOv(r.summary); setAt(null); setDone(null); setToast({ id: Date.now(), kind: "bad", text: "O'tkazib yuborildi — ball berilmaydi" }); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  function nextPuzzle() { setAt(null); setDone(null); setToast(null); }

  const active = at && !done;
  const idleOverlay = !at && ov && (
    <div className="pz-start">
      <b>{next === -1 ? "Bugungi 3 ta jumboq tugadi 🎉" : `Puzzle ${next + 1} / 3`}</b>
      <span>{next === -1 ? "Ertaga yangi jumboqlar paydo bo'ladi." : "Tayyor bo'lganingizda boshlang — vaqt shu zahoti hisoblanadi."}</span>
    </div>
  );

  return (
    <div className="pz-page">
      <PuzzleNav />
      <div className="pz">
        <div className="pz-board-col">
          <PuzzleBoard key={at ? at.attemptId : "idle"} puzzle={at?.puzzle ?? null} submit={submit} onResponse={onResponse} onError={setError} locked={Boolean(done)} toast={toast} overlay={idleOverlay} />
        </div>

        <aside className="pz-card">
          <header className="pz-card-head"><span className="pz-ic">🧩</span><h1>Puzzles</h1><span className="pz-rating" title="Puzzle reytingi">{ov ? ov.rating : "…"}</span></header>
          <div className="pz-card-body">
            {error && <div className="pz-error" role="alert">{error}</div>}

            {active && (
              <>
                <div className="pz-turn"><i className={`pz-dot-${at.puzzle.turn}`} /><b>{sideText(at.puzzle.turn)}</b></div>
                <p className="pz-hint">Eng yaxshi yurishni toping. Xato qilsangiz taxta qaytadi, lekin xatosiz yechsangiz ko'proq ball olasiz.</p>
                <div className="pz-live">
                  <Stopwatch since={at.since} running />
                  <div className="pz-miss">Xatolar: <b className={mistakes ? "bad" : ""}>{mistakes}</b></div>
                </div>
                <div className="pz-tier">Puzzle {at.index + 1} / 3 · {TIER_LABEL[at.tier]}</div>
                <button type="button" className="pz-link" onClick={skip} disabled={busy}>Jumboqni o'tkazib yuborish (0 ball)</button>
              </>
            )}

            {done && (
              <div className="pz-solved">
                <div className="pz-solved-title">✓ Yechildi!</div>
                <div className="pz-chips">
                  <span className={done.reward.accuracy ? "on" : ""}>Accuracy +{done.reward.accuracy}</span>
                  <span className={done.reward.speed === 10 ? "on" : ""}>Speed +{done.reward.speed}</span>
                  {done.reward.streak > 0 && <span className="on gold">Streak +{done.reward.streak} 🔥</span>}
                </div>
                <div className="pz-total">+{done.reward.total} <small>ball · {done.reward.secs} s · xato: {done.reward.mistakes}</small></div>
                <div className="pz-meta">Mavzu: <b>{THEME_LABEL[done.theme] || done.theme}</b> · Qiyinlik: {done.puzzleRating}</div>
              </div>
            )}

            {!active && (
              <>
                <h3 className="pz-sub">Bugungi jumboqlar <small>{solvedToday}/3</small></h3>
                <div className="pz-rows">
                  {ov?.daily.map((d, i) => (
                    <div key={i} className={`pz-row ${d.status}${i === next && !at ? " cur" : ""}`}>
                      <span className="pz-num">{d.status === "done" ? "✓" : d.status === "skipped" ? "⏭" : i + 1}</span>
                      <div><b>{TIER_LABEL[d.tier]}</b><small>{d.status === "done" ? `${d.secs} s · xato: ${d.mistakes}${d.theme ? ` · ${THEME_LABEL[d.theme]}` : ""}` : d.status === "skipped" ? "O'tkazib yuborilgan" : "Hali yechilmagan"}</small></div>
                      <em>{d.status === "done" ? `+${total(d.points)}` : ""}</em>
                    </div>
                  ))}
                </div>
                {ov && solvedToday + ov.daily.filter((d) => d.status === "skipped").length === 3 && (
                  <div className={`pz-streak${ov.streak.awarded ? " on" : ""}`}>{ov.streak.awarded ? `🔥 Streak bonusi olindi (+${ov.streak.bonus})` : "Streak bonusi olinmadi: uchala jumboq ham xatosiz va 5 s ichida bo'lishi kerak"}</div>
                )}
                {ov && next !== -1 && !at && <p className="pz-hint">Bugun ishlab oling: <b>+{ov.rules.accuracy + ov.rules.speedFast}</b> har jumboq uchun, uchalasi xatosiz va tez bo'lsa yana <b>+{ov.rules.streak}</b>.</p>}
                <details className="pz-rules"><summary>Ball qanday hisoblanadi?</summary>
                  <ul>
                    <li><b>+30 Accuracy</b> — jumboq xatosiz yechilsa.</li>
                    <li><b>+10 Speed</b> — xatosiz va 5 soniya ichida; aks holda <b>+5</b>.</li>
                    <li><b>+30 Streak</b> — kunlik 3 ta jumboqning hammasi xatosiz va 5 soniya ichida.</li>
                  </ul>
                </details>
              </>
            )}

            <div className="pz-actions">
              {!at && next !== -1 && <button type="button" className="pz-btn green" onClick={start} disabled={busy || !ov}>{busy ? "…" : `Start Puzzle ${next + 1}`}</button>}
              {done && next !== -1 && <button type="button" className="pz-btn green" onClick={nextPuzzle}>Keyingi jumboq →</button>}
              {done && next === -1 && <button type="button" className="pz-btn green" onClick={nextPuzzle}>Natijalarni ko'rish</button>}
              {!at && next === -1 && ov && (
                <div className="pz-done-box"><b>Bugun: +{pointsToday} ball</b><Link to="/puzzles/daily" className="pz-btn">Daily Puzzle</Link><Link to="/puzzles/rush" className="pz-btn">Puzzle Rush</Link></div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getPuzzleOverview, puzzleMove, skipPuzzle, startPuzzle } from "../../api";
import { sideText, THEME_LABEL } from "../../chess/puzzleInfo";
import PuzzleBoard from "../../components/PuzzleBoard";
import PuzzleNav from "./PuzzleNav";

export default function DailyPuzzle({ setUser }) {
  const [ov, setOv] = useState(null);
  const [at, setAt] = useState(null);
  const [mistakes, setMistakes] = useState(0);
  const [done, setDone] = useState(null);
  const [toast, setToast] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { getPuzzleOverview().then(setOv).catch((e) => setError(e.message)); }, []);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), 1600); return () => clearTimeout(t); }, [toast]);

  const single = ov?.single;
  const solved = single && single.status !== "todo";

  async function start() {
    setBusy(true); setError("");
    try { const r = await startPuzzle("daily1"); setAt(r); setMistakes(0); setDone(null); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const submit = useCallback((uci) => puzzleMove(at.attemptId, uci), [at]);
  function onResponse(r) {
    if (!r.correct) { setMistakes(r.mistakes); setToast({ id: Date.now(), kind: "bad", text: "Noto'g'ri yurish" }); return; }
    if (!r.done) { setToast({ id: Date.now(), kind: "ok", text: "To'g'ri! Davom eting" }); return; }
    setDone(r); setOv(r.summary); setUser?.(r.user);
  }
  async function skip() {
    setBusy(true);
    try { const r = await skipPuzzle(at.attemptId); setOv(r.summary); setAt(null); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const today = ov?.date;

  return (
    <div className="pz-page">
      <PuzzleNav />
      <div className="pz">
        <div className="pz-board-col">
          <PuzzleBoard key={at ? at.attemptId : "idle"} puzzle={at?.puzzle ?? null} submit={submit} onResponse={onResponse} onError={setError} locked={Boolean(done)} toast={toast}
            overlay={!at && ov && <div className="pz-start"><b>{solved ? "Bugungi Daily Puzzle tugadi ✓" : "Daily Puzzle"}</b><span>{solved ? "Ertaga yangi jumboq paydo bo'ladi." : "Har kuni bitta yangi jumboq. Tezlik muhim emas — faqat aniqlik."}</span></div>} />
        </div>
        <aside className="pz-card">
          <header className="pz-card-head"><span className="pz-ic">📅</span><h1>Daily Puzzle</h1><span className="pz-rating" title="Puzzle reytingi">{ov ? ov.rating : "…"}</span></header>
          <div className="pz-card-body">
            {error && <div className="pz-error" role="alert">{error}</div>}
            {today && <div className="pz-date">{new Date(`${today}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</div>}

            {at && !done && (
              <>
                <div className="pz-turn"><i className={`pz-dot-${at.puzzle.turn}`} /><b>{sideText(at.puzzle.turn)}</b></div>
                <p className="pz-hint">Eng yaxshi yurishni toping. Xatosiz yechsangiz <b>+5</b> ball olasiz (vaqt hisobga olinmaydi).</p>
                <div className="pz-miss">Xatolar: <b className={mistakes ? "bad" : ""}>{mistakes}</b></div>
                <button type="button" className="pz-link" onClick={skip} disabled={busy}>Jumboqni o'tkazib yuborish (0 ball)</button>
              </>
            )}
            {done && (
              <div className="pz-solved">
                <div className="pz-solved-title">✓ Yechildi!</div>
                <div className="pz-total">+{done.reward.total} <small>ball{done.reward.accurate ? " (xatosiz)" : ` · xato: ${done.reward.mistakes} — aniqlik bonusi yo'q`}</small></div>
                <div className="pz-meta">Mavzu: <b>{THEME_LABEL[done.theme] || done.theme}</b></div>
              </div>
            )}
            {!at && !done && single && (
              <div className="pz-single">
                {single.status === "todo" && <p className="pz-hint">Bugungi jumboq sizni kutmoqda. Xatosiz yechsangiz puzzle reytingingizga <b>+5</b> qo'shiladi.</p>}
                {single.status === "done" && <div className="pz-solved"><div className="pz-solved-title">✓ Bugun yechilgan</div><div className="pz-total">+{single.points} <small>ball{single.theme ? ` · ${THEME_LABEL[single.theme]}` : ""}</small></div></div>}
                {single.status === "skipped" && <p className="pz-hint">Bugungi jumboq o'tkazib yuborilgan. Ertaga yangisi paydo bo'ladi.</p>}
              </div>
            )}

            <div className="pz-actions">
              {!at && single?.status === "todo" && <button type="button" className="pz-btn green" onClick={start} disabled={busy}>Solve Daily Puzzle</button>}
              {(done || single?.status === "done") && <><Link to="/puzzles" className="pz-btn">Kunlik 3 ta jumboq</Link><Link to="/puzzles/rush" className="pz-btn">Puzzle Rush</Link></>}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

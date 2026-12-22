import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { finishRush, getPuzzleOverview, getRushLeaderboard, rushMove, startRush } from "../../api";
import { sideText } from "../../chess/puzzleInfo";
import PuzzleBoard from "../../components/PuzzleBoard";
import PuzzleNav from "./PuzzleNav";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clock = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const MODES = [["3", "3 min", "⚡"], ["5", "5 min", "⏱"], ["fixed", "Fixed", "🛠"]]; // Survival o'rniga: vaqtni o'zingiz belgilaysiz

export default function PuzzleRush({ setUser }) {
  const [view, setView] = useState("menu");   // menu | run | over
  const [tab, setTab] = useState("play");     // play | board
  const [mode, setMode] = useState("5");
  const [minutes, setMinutes] = useState(4);
  const [ov, setOv] = useState(null);
  const [lb, setLb] = useState(null);
  const [lbMode, setLbMode] = useState("3");
  const [run, setRun] = useState(null);       // { runId, endsAt, offset, puzzle, score, strikes, n, seconds, mode }
  const [result, setResult] = useState(null);
  const [left, setLeft] = useState(0);
  const [toast, setToast] = useState(null);
  const [lockedBoard, setLockedBoard] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const finishing = useRef(false);
  const viewRef = useRef(view);
  viewRef.current = view;

  useEffect(() => { getPuzzleOverview().then(setOv).catch((e) => setError(e.message)); }, [view]);
  useEffect(() => {
    if (tab !== "board") return;
    setLb(null);
    getRushLeaderboard(lbMode).then(setLb).catch(() => setLb({ top: [], me: null }));
  }, [tab, lbMode]);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), 900); return () => clearTimeout(t); }, [toast]);

  function showResult(r) {
    if (viewRef.current !== "run") return;
    setResult(r); setView("over"); setLockedBoard(false); setUser?.(r.user);
  }
  async function endByTime(runId) {
    for (let i = 0; i < 5; i++) {
      try { showResult(await finishRush(runId)); return; }
      catch (e) { if (!/hali tugamagan/i.test(e.message)) { setError(e.message); setView("menu"); return; } await sleep(600); } // soat farqi bo'lsa qayta uriniladi
    }
  }

  // Teskari sanoq: server vaqtiga moslangan (offset), shuning uchun kompyuter soati noto'g'ri bo'lsa ham to'g'ri ishlaydi.
  useEffect(() => {
    if (view !== "run" || !run) return undefined;
    const id = setInterval(() => {
      const rem = run.endsAt - (Date.now() + run.offset);
      setLeft(Math.max(0, rem));
      if (rem <= 0 && !finishing.current) { finishing.current = true; endByTime(run.runId); }
    }, 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, run?.runId]);

  async function play() {
    setBusy(true); setError("");
    try {
      const r = await startRush(mode, mode === "fixed" ? Number(minutes) : undefined);
      finishing.current = false;
      setRun({ runId: r.runId, endsAt: r.endsAt, offset: r.serverNow - Date.now(), puzzle: r.puzzle, score: 0, strikes: 0, n: 1, seconds: r.seconds, mode });
      setLeft(r.seconds * 1000); setResult(null); setToast(null); setLockedBoard(false); setView("run");
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  const submit = useCallback((uci) => rushMove(run.runId, uci), [run]);
  function onResponse(r) {
    if (r.over) { showResult(r); return; }
    if (r.correct && !r.done) return;
    // Jumboq tugadi (to'g'ri yoki strike): server allaqachon keyingisiga o'tgan, shuning uchun taxta qisqa muddat bloklanadi
    setLockedBoard(true);
    if (r.correct) setToast({ id: Date.now(), kind: "ok", text: "+1" }); else setToast({ id: Date.now(), kind: "bad", text: "Strike!" });
    setRun((x) => ({ ...x, score: r.score, strikes: r.strikes }));
    setTimeout(() => { setRun((x) => (x ? { ...x, puzzle: r.next, n: x.n + 1 } : x)); setLockedBoard(false); }, r.correct ? 350 : 800);
  }

  const stats = ov?.rush[mode];
  const modeName = (m, mins) => (m === "fixed" ? `${mins} min` : `${m} min`);

  return (
    <div className="pz-page">
      <PuzzleNav />
      <div className="pz">
        <div className="pz-board-col">
          <PuzzleBoard key={run && view !== "menu" ? `${run.runId}-${run.n}` : "idle"} puzzle={view === "run" ? run.puzzle : null} submit={submit} onResponse={onResponse} onError={setError}
            locked={lockedBoard} toast={toast}
            overlay={view === "menu" ? <div className="pz-start"><b>Puzzle Rush</b><span>Vaqt ichida iloji boricha ko'p jumboq yeching. 3 ta xatodan keyin o'yin tugaydi.</span></div>
              : view === "over" ? <div className="pz-start"><b>Tugadi!</b><span>Natijangiz o'ngda.</span></div> : null} />
        </div>

        <aside className="pz-card">
          {view === "menu" && (
            <>
              <header className="pz-card-head"><Link to="/puzzles" className="pz-back" aria-label="Orqaga">←</Link><span className="pz-ic">⚡</span><h1>Puzzle Rush</h1></header>
              <div className="pz-card-body">
                {error && <div className="pz-error" role="alert">{error}</div>}
                <div className="pz-stats">
                  <div><small>BEST TODAY</small><b>{stats?.today ?? "--"}</b></div>
                  <div><small>TOP SCORE</small><b>{stats?.best ?? "--"}</b></div>
                </div>
                <div className="pz-tabs2" role="tablist">
                  <button type="button" role="tab" aria-selected={tab === "play"} className={tab === "play" ? "on" : ""} onClick={() => setTab("play")}>Play</button>
                  <button type="button" role="tab" aria-selected={tab === "board"} className={tab === "board" ? "on" : ""} onClick={() => setTab("board")}>Leaderboard</button>
                </div>

                {tab === "play" ? (
                  <>
                    <div className="pz-modes" role="radiogroup">
                      {MODES.map(([id, label, ic]) => (
                        <button type="button" key={id} role="radio" aria-checked={mode === id} className={mode === id ? "on" : ""} onClick={() => setMode(id)}><i>{ic}</i>{label}</button>
                      ))}
                    </div>
                    {mode === "fixed" && (
                      <label className="pz-fixed">Vaqtni o'zingiz belgilang (daqiqa)
                        <span>
                          <button type="button" onClick={() => setMinutes((m) => Math.max(1, Number(m) - 1))} aria-label="Kamaytirish">−</button>
                          <input type="number" min="1" max="60" value={minutes} onChange={(e) => setMinutes(e.target.value)} onBlur={() => setMinutes((m) => Math.min(60, Math.max(1, Math.round(Number(m)) || 1)))} />
                          <button type="button" onClick={() => setMinutes((m) => Math.min(60, Number(m) + 1))} aria-label="Ko'paytirish">+</button>
                        </span>
                      </label>
                    )}
                    <div className="pz-actions"><button type="button" className="pz-btn green big" onClick={play} disabled={busy}>{busy ? "…" : "Play"}</button></div>
                    <ul className="pz-rules-list">
                      <li>Jumboqlar asta-sekin qiyinlashadi.</li>
                      <li>Har bir yechilgan jumboq = <b>+1</b> puzzle reytingi.</li>
                      <li>3 ta xato (strike) — rush tugaydi.</li>
                    </ul>
                  </>
                ) : (
                  <div className="pz-lb">
                    <div className="pz-modes small">
                      {[["3", "3 min"], ["5", "5 min"]].map(([id, l]) => <button type="button" key={id} className={lbMode === id ? "on" : ""} onClick={() => setLbMode(id)}>{l}</button>)}
                    </div>
                    {!lb && <p className="pz-hint">Yuklanmoqda…</p>}
                    {lb && lb.top.length === 0 && <p className="pz-hint">Hali natija yo'q. Birinchi bo'ling!</p>}
                    {lb?.top.map((r) => <div key={r.id} className="pz-lb-row"><span>{r.rank}</span><b>{r.username}</b><em>{r.score}</em></div>)}
                    {lb?.me && lb.me.rank > 10 && <div className="pz-lb-row me"><span>{lb.me.rank}</span><b>Siz</b><em>{lb.me.score}</em></div>}
                    {mode === "fixed" && <p className="pz-hint">Reyting faqat 3 va 5 daqiqalik rejimlar uchun (vaqtlar teng bo'lishi uchun).</p>}
                  </div>
                )}
              </div>
            </>
          )}

          {view === "run" && run && (
            <>
              <header className="pz-card-head"><span className="pz-ic">⚡</span><h1>Puzzle Rush</h1><span className="pz-rating">{modeName(run.mode, run.seconds / 60)}</span></header>
              <div className="pz-card-body">
                {error && <div className="pz-error" role="alert">{error}</div>}
                <div className={`pz-timer${left < 10000 ? " low" : ""}`}>{clock(left)}</div>
                <div className="pz-stats">
                  <div><small>SCORE</small><b>{run.score}</b></div>
                  <div><small>STRIKES</small><b className="pz-x">{[0, 1, 2].map((i) => <i key={i} className={i < run.strikes ? "lost" : ""}>✕</i>)}</b></div>
                </div>
                <div className="pz-turn"><i className={`pz-dot-${run.puzzle.turn}`} /><b>{sideText(run.puzzle.turn)}</b><small>· jumboq #{run.n}</small></div>
                <p className="pz-hint">Tez va aniq yuring. Xato = strike va keyingi jumboqqa o'tasiz.</p>
              </div>
            </>
          )}

          {view === "over" && result && (
            <>
              <header className="pz-card-head"><span className="pz-ic">⚡</span><h1>Rush tugadi</h1></header>
              <div className="pz-card-body">
                <div className="pz-bigscore"><small>{result.reason === "strikes" ? "3 ta xato" : "Vaqt tugadi"}</small><b>{result.score}</b><span>yechilgan jumboq</span></div>
                {result.newBest && <div className="pz-newbest">🏆 Yangi shaxsiy rekord!</div>}
                <div className="pz-stats">
                  <div><small>BEST TODAY</small><b>{result.bestToday}</b></div>
                  <div><small>TOP SCORE</small><b>{result.topScore}</b></div>
                </div>
                <div className="pz-meta">Puzzle reyting: <b>+{result.ratingGain}</b> → <b>{result.rating}</b></div>
                <div className="pz-actions">
                  <button type="button" className="pz-btn green" onClick={play} disabled={busy}>Play again</button>
                  <button type="button" className="pz-btn" onClick={() => { setView("menu"); setTab("play"); }}>Menyu</button>
                </div>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

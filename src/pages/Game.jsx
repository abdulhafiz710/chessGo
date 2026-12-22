import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Chess } from "chess.js";
import { finishGame as apiFinish, startGame as apiStart } from "../api";
import ChessBoard from "../components/ChessBoard";
import { BOTS, botById } from "../chess/bots";
import { findBestMove } from "../chess/engine";
import { coachById, EXPERIENCES } from "../chess/coaches";
import Piece from "../components/Piece";
import { cloneGame, formatClock, materialInfo, opposite, playSound } from "../chess/utils";

const TIME_GROUPS = [
  { label: "Bullet", items: [["1 min", 60, 0], ["1+1", 60, 1], ["2+1", 120, 1]] },
  { label: "Blitz", items: [["3 min", 180, 0], ["3+2", 180, 2], ["5 min", 300, 0]] },
  { label: "Rapid", items: [["10 min", 600, 0], ["10+15", 600, 15], ["20 min", 1200, 0]] }
];
const REASONS = {
  checkmate: "mat", resign: "taslim bo'lish", timeout: "vaqt tugashi", stalemate: "pat",
  repetition: "uch marta takrorlanish", insufficient: "material yetishmaydi", fifty: "50 yurish qoidasi"
};

function endState(g, playerColor) {
  if (g.isCheckmate()) return { result: g.turn() === playerColor ? "loss" : "win", reason: "checkmate" };
  if (g.isDraw()) {
    const reason = g.isStalemate() ? "stalemate" : g.isInsufficientMaterial() ? "insufficient" : g.isThreefoldRepetition() ? "repetition" : "fifty";
    return { result: "draw", reason };
  }
  return null;
}

// Soat alohida komponentda: har 100 ms yangilanishi butun sahifani (va taxtani) qayta chizmaydi.
function Clock({ clockRef, color }) {
  const read = () => { const k = clockRef.current; return k[color] - (k.running === color ? Date.now() - k.since : 0); };
  const [ms, setMs] = useState(read); // birinchi chizishdayoq to'g'ri vaqt
  useEffect(() => {
    const tick = () => setMs(read());
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clockRef, color]);
  const active = clockRef.current.running === color;
  return <div className={`g2-clock${active ? " active" : ""}${ms < 10000 && active ? " low" : ""}`}>{formatClock(ms)}</div>;
}

function PlayerBar({ name, rating, color, captured, lead, thinking, clockRef }) {
  return (
    <div className="g2-player">
      <span className={`g2-avatar ${color}`}>{name[0].toUpperCase()}</span>
      <div className="g2-player-info">
        <b>{name} <small>({rating})</small>{thinking && <em className="g2-think">o'ylamoqda<i>.</i><i>.</i><i>.</i></em>}</b>
        <span className="g2-captured">
          {captured.map((t, i) => <span key={i} className="cb-piece cap"><Piece type={t} color={opposite(color)} /></span>)}
          {lead > 0 && <strong>+{lead}</strong>}
        </span>
      </div>
      <Clock clockRef={clockRef} color={color} />
    </div>
  );
}

export default function Game({ user, setUser }) {
  const [params] = useSearchParams();
  // ?coach=1 — murabbiy rejimi: kuch darajasi onboarding'dagi tajribaga qarab tanlanadi, raqib murabbiy nomida ko'rinadi.
  const coach = params.get("coach") === "1" ? coachById(user.coach) : null;
  const [botId, setBotId] = useState(() => (coach ? (EXPERIENCES.find((e) => e.id === user.experience)?.bot ?? 3) : botById(params.get("bot")).id));
  // ?tc=600-0 (soniya-qo'shimcha) — bosh sahifadagi "Start Game" shu bilan keladi.
  const [tc, setTc] = useState(() => {
    const m = /^(\d{2,5})-(\d{1,3})$/.exec(params.get("tc") || "");
    if (!m) return { label: "10 min", base: 600, increment: 0 };
    const base = Number(m[1]), inc = Number(m[2]);
    return { label: inc ? `${Math.round(base / 60)}+${inc}` : `${Math.round(base / 60)} min`, base, increment: inc };
  });
  const [colorChoice, setColorChoice] = useState("random");
  const [custom, setCustom] = useState({ open: false, minutes: 15, increment: 10 });
  const [phase, setPhase] = useState("setup"); // setup | playing | over
  const [game, setGame] = useState(() => new Chess());
  const [playerColor, setPlayerColor] = useState("w");
  const [lastMove, setLastMove] = useState(null);
  const [flipped, setFlipped] = useState(false);
  const [viewPly, setViewPly] = useState(null);
  const [thinking, setThinking] = useState(false);
  const [outcome, setOutcome] = useState(null);
  const [notice, setNotice] = useState("");
  const [starting, setStarting] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const [sound, setSound] = useState(() => localStorage.getItem("chess_sound") !== "off");

  // Asinxron qaytarmalar (worker, taymer) eng so'nggi qiymatni ko'rishi uchun ref'lar.
  const gameRef = useRef(game);
  const phaseRef = useRef("setup");
  const colorRef = useRef("w");
  const botRef = useRef(botById(botId));
  const tcRef = useRef(tc);
  const soundRef = useRef(sound);
  const clockRef = useRef({ w: 600000, b: 600000, running: null, since: 0 });
  const sessionRef = useRef(null);
  const workerRef = useRef(null);
  const searchRef = useRef({ id: 0, startedAt: 0, minDelay: 0 });
  const botTimerRef = useRef(null);
  const payloadRef = useRef(null);
  const handlers = useRef({});
  const workerFailed = useRef(false);
  const lastReq = useRef(null);
  const movesEndRef = useRef(null);

  const history = useMemo(() => game.history({ verbose: true }), [game]);
  const shownGame = useMemo(() => {
    if (viewPly === null) return game;
    const g = new Chess();
    history.slice(0, viewPly).forEach((m) => g.move(m.san));
    return g;
  }, [game, history, viewPly]);
  const shownLast = viewPly === null ? lastMove : viewPly > 0 ? { from: history[viewPly - 1].from, to: history[viewPly - 1].to } : null;
  const bot = phase === "setup" ? botById(botId) : botRef.current;
  const oppName = coach ? coach.name : bot.name;

  /* ---------- Soat ---------- */
  const remaining = (c, now = Date.now()) => { const k = clockRef.current; return k[c] - (k.running === c ? now - k.since : 0); };
  function afterMove(next, mover) {
    const now = Date.now(), k = clockRef.current;
    if (k.running === mover) { k[mover] -= now - k.since; k[mover] += tcRef.current.increment * 1000; }
    k.running = null;
    // chess.com kabi: soat ikkala tomon birinchi yurishini qilgandan keyin yura boshlaydi.
    if (next.history().length >= 2) { k.running = next.turn(); k.since = now; }
  }

  /* ---------- O'yin tugashi ---------- */
  async function save() {
    setOutcome((o) => ({ ...o, saving: true, error: null }));
    try {
      const data = await apiFinish(sessionRef.current, payloadRef.current);
      setUser(data.user);
      setOutcome((o) => ({ ...o, result: data.aborted ? "aborted" : data.result, reason: data.reason || o.reason, ratingChange: data.ratingChange, rating: data.user.rating, saving: false }));
    } catch (e) {
      // Cheksiz qayta urinish YO'Q: foydalanuvchi o'zi "Qayta saqlash" tugmasini bosadi.
      setOutcome((o) => ({ ...o, saving: false, error: e.message }));
    }
  }
  function endGame({ result, reason, timedOut }) {
    if (phaseRef.current !== "playing") return;
    phaseRef.current = "over";
    clockRef.current.running = null;
    searchRef.current.id++; clearTimeout(botTimerRef.current);
    setThinking(false); setConfirmResign(false); setPhase("over");
    playSound("end", soundRef.current);
    payloadRef.current = { san: gameRef.current.history(), reason, timedOut };
    setOutcome({ result, reason, saving: true });
    save();
  }

  /* ---------- Yurishlarni qo'llash ---------- */
  function applyMove(next, mv, who) {
    gameRef.current = next;
    setGame(next); setLastMove({ from: mv.from, to: mv.to }); setViewPly(null); setConfirmResign(false);
    afterMove(next, mv.color);
    playSound(next.inCheck() ? "check" : mv.captured ? "capture" : "move", soundRef.current);
    const over = endState(next, colorRef.current);
    if (over) return endGame(over);
    if (who === "human") requestBot(next);
  }
  function applyBotMove(m) {
    if (phaseRef.current !== "playing" || !m) return;
    const g = cloneGame(gameRef.current);
    let mv;
    try { mv = g.move({ from: m.from, to: m.to, promotion: m.promotion }); } catch { return; }
    setThinking(false);
    applyMove(g, mv, "bot");
  }

  /* ---------- Bot (alohida oqimda) ---------- */
  function getWorker() {
    if (!workerRef.current) {
      const w = new Worker(new URL("../chess/bot.worker.js", import.meta.url), { type: "module" });
      w.onmessage = (e) => handlers.current.onBot(e.data);
      w.onerror = () => handlers.current.onBotError();
      workerRef.current = w;
    }
    return workerRef.current;
  }
  // Worker ishlamasa (eski brauzer, bloklangan skript) o'yin qotib qolmaydi: dvigatel asosiy oqimda, qisqartirilgan chuqurlik bilan ishlaydi.
  function runFallback(req) {
    setTimeout(() => {
      let move = null;
      try { move = findBestMove(req.fen, { ...req.params, depth: Math.min(req.params.depth, 2), timeMs: Math.min(req.params.timeMs, 600) }); } catch { /* quyida tasodifiy yurish */ }
      if (!move) { const all = new Chess(req.fen).moves({ verbose: true }); move = all[Math.floor(Math.random() * all.length)] || null; }
      handlers.current.onBot({ id: req.id, move });
    }, 0);
  }
  function requestBot(from) {
    const s = searchRef.current;
    const id = ++s.id;
    s.startedAt = Date.now();
    s.minDelay = Math.min(300 + Math.random() * 500, tcRef.current.base * 8); // juda qisqa o'yinlarda bot "uxlamaydi"
    setThinking(true);
    const botColor = opposite(colorRef.current);
    const budget = Math.max(150, Math.min(botRef.current.params.timeMs, remaining(botColor) * 0.04));
    const req = { id, fen: from.fen(), params: { ...botRef.current.params, timeMs: budget } };
    lastReq.current = req;
    if (workerFailed.current) return runFallback(req);
    try { getWorker().postMessage(req); } catch { workerFailed.current = true; runFallback(req); }
  }
  handlers.current.onBot = ({ id, move }) => {
    const s = searchRef.current;
    if (id !== s.id || phaseRef.current !== "playing") return; // eskirgan javob
    lastReq.current = null;
    clearTimeout(botTimerRef.current);
    botTimerRef.current = setTimeout(() => applyBotMove(move), Math.max(0, s.minDelay - (Date.now() - s.startedAt)));
  };
  handlers.current.onBotError = () => {
    workerFailed.current = true; // keyingi barcha yurishlar ham zaxira yo'li bilan hisoblanadi
    workerRef.current?.terminate(); workerRef.current = null;
    if (lastReq.current && phaseRef.current === "playing") runFallback(lastReq.current);
  };

  /* ---------- Boshqaruv ---------- */
  async function startGame() {
    if (starting) return;
    setStarting(true); setNotice("");
    const color = colorChoice === "random" ? (Math.random() < 0.5 ? "w" : "b") : colorChoice;
    try {
      const { gameId } = await apiStart({ botId, color, base: tc.base, increment: tc.increment });
      sessionRef.current = gameId;
    } catch (e) { setNotice(e.message); setStarting(false); return; }

    const g = new Chess();
    gameRef.current = g; colorRef.current = color; botRef.current = botById(botId); tcRef.current = tc;
    clockRef.current = { w: tc.base * 1000, b: tc.base * 1000, running: null, since: 0 };
    phaseRef.current = "playing";
    setGame(g); setPlayerColor(color); setLastMove(null); setViewPly(null); setOutcome(null); setFlipped(false);
    setPhase("playing"); setStarting(false);
    if (color === "b") requestBot(g);
  }
  function resign() {
    if (!confirmResign && history.length >= 2) return setConfirmResign(true);
    endGame({ result: "loss", reason: "resign" });
  }
  function toSetup() {
    phaseRef.current = "setup";
    const g = new Chess(); gameRef.current = g;
    clockRef.current = { w: tc.base * 1000, b: tc.base * 1000, running: null, since: 0 };
    setGame(g); setLastMove(null); setViewPly(null); setOutcome(null); setPhase("setup"); setFlipped(false);
  }
  function rematch() { // chess.com kabi ranglar almashadi
    toSetup();
    setColorChoice(opposite(colorRef.current));
    setTimeout(() => document.getElementById("g2-start")?.click(), 0);
  }
  function jump(n) { setViewPly(n >= history.length ? null : Math.max(0, n)); }
  const cur = viewPly ?? history.length;

  /* ---------- Effektlar ---------- */
  // Sozlash bosqichida soat tanlangan vaqtni ko'rsatadi.
  useEffect(() => {
    if (phase === "setup") clockRef.current = { w: tc.base * 1000, b: tc.base * 1000, running: null, since: 0 };
  }, [tc, phase]);

  useEffect(() => { soundRef.current = sound; localStorage.setItem("chess_sound", sound ? "on" : "off"); }, [sound]);

  // Bayroq tushishi (vaqt tugashi).
  useEffect(() => {
    if (phase !== "playing") return undefined;
    const id = setInterval(() => {
      const run = clockRef.current.running;
      if (run && remaining(run) <= 0) endGame({ result: run === colorRef.current ? "loss" : "win", reason: "timeout", timedOut: run === colorRef.current ? "user" : "bot" });
    }, 150);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // O'yin davomida sahifani yopishdan oldin ogohlantirish.
  useEffect(() => {
    if (phase !== "playing" || history.length < 2) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [phase, history.length]);

  // ← → tugmalari bilan yurishlarni ko'rib chiqish.
  useEffect(() => {
    const onKey = (e) => {
      if (phase === "setup" || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); jump(cur - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); jump(cur + 1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => { movesEndRef.current?.scrollIntoView({ block: "nearest" }); }, [history.length]);
  const autoRef = useRef(false);
  useEffect(() => {
    if (params.get("autostart") === "1" && !autoRef.current) { autoRef.current = true; startGame(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => { clearTimeout(botTimerRef.current); workerRef.current?.terminate(); workerRef.current = null; searchRef.current.id++; }, []);

  /* ---------- Ko'rinish ---------- */
  const base = phase === "setup" ? (colorChoice === "b" ? "b" : "w") : playerColor;
  const bottom = flipped ? opposite(base) : base;
  const top = opposite(bottom);
  const info = useMemo(() => materialInfo(shownGame), [shownGame]);
  const bar = (c) => {
    const mine = c === base;
    return {
      name: mine ? user.username : oppName, rating: mine ? user.rating : bot.rating, color: c,
      captured: info.captured[c], lead: Math.max(0, c === "w" ? info.diff : -info.diff),
      thinking: phase === "playing" && thinking && !mine, clockRef
    };
  };
  const turnText = phase === "setup" ? "Sozlamalarni tanlang va o'yinni boshlang."
    : phase === "over" ? "O'yin tugadi."
    : game.turn() === playerColor ? (game.inCheck() ? "Shoh! Sizning yurishingiz." : "Sizning yurishingiz.") : `${oppName} o'ylamoqda...`;

  const pairs = [];
  for (let i = 0; i < history.length; i += 2) pairs.push([history[i].san, history[i + 1]?.san]);
  const headline = { win: "Siz g'alaba qozondingiz! 🎉", loss: "Siz yutqazdingiz", draw: "Durang", aborted: "O'yin bekor qilindi" }[outcome?.result] || "";

  return (
    <section className="g2">
      <div className="g2-board">
        <PlayerBar {...bar(top)} />
        <div className="g2-board-frame">
          <ChessBoard
            game={shownGame}
            onMove={(next, mv) => mv.color === colorRef.current && applyMove(next, mv, "human")}
            moveColor={phase === "playing" ? playerColor : null}
            orientation={bottom}
            disabled={phase !== "playing" || viewPly !== null || thinking}
            lastMove={shownLast}
          />
        </div>
        <PlayerBar {...bar(bottom)} />
      </div>

      <aside className="g2-side">
        {phase === "setup" ? (
          <div className="g2-panel">
            <h2>{coach ? "Murabbiy bilan o'ynang" : "Botga qarshi o'ynang"}</h2>

            {coach ? (
              <div className="g2-coach"><span className="coach-av" style={{ width: 54, height: 54, fontSize: 18, background: `linear-gradient(145deg, hsl(${coach.hue} 55% 46%), hsl(${(coach.hue + 40) % 360} 55% 28%))` }}>{coach.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span><div><b>{coach.name}</b><small>Coach · plays at ~{bot.rating}</small></div></div>
            ) : <div className="g2-label">Raqib</div>}
            <div className="g2-bots" hidden={Boolean(coach)}>
              {BOTS.map((b) => (
                <button key={b.id} type="button" className={botId === b.id ? "on" : ""} onClick={() => setBotId(b.id)}>
                  <span>{b.emoji}</span><b>{b.name}</b><small>{b.rating}</small>
                </button>
              ))}
            </div>
            {!coach && <p className="g2-hint">{bot.desc}</p>}

            <div className="g2-label">Vaqt</div>
            {TIME_GROUPS.map((grp) => (
              <div className="g2-tc" key={grp.label}>
                <span>{grp.label}</span>
                {grp.items.map(([label, base, inc]) => (
                  <button key={label} type="button" className={tc.label === label ? "on" : ""} onClick={() => setTc({ label, base, increment: inc })}>{label}</button>
                ))}
              </div>
            ))}
            <button type="button" className="g2-link" onClick={() => setCustom((c) => ({ ...c, open: !c.open }))}>⚙ O'zingiz sozlang</button>
            {custom.open && (
              <div className="g2-custom">
                <label>Minut<input type="number" min="1" max="180" value={custom.minutes} onChange={(e) => setCustom({ ...custom, minutes: e.target.value })} /></label>
                <label>Qo'shimcha (s)<input type="number" min="0" max="120" value={custom.increment} onChange={(e) => setCustom({ ...custom, increment: e.target.value })} /></label>
                <button type="button" onClick={() => {
                  const m = Math.min(180, Math.max(1, Number(custom.minutes) || 1)), i = Math.min(120, Math.max(0, Number(custom.increment) || 0));
                  setTc({ label: `${m}+${i}`, base: m * 60, increment: i });
                }}>Qo'llash</button>
              </div>
            )}

            <div className="g2-label">Rang</div>
            <div className="g2-colors">
              {[["w", "♔", "Oq"], ["random", "♔♚", "Tasodifiy"], ["b", "♚", "Qora"]].map(([v, ic, t]) => (
                <button key={v} type="button" className={colorChoice === v ? "on" : ""} onClick={() => setColorChoice(v)}><span>{ic}</span>{t}</button>
              ))}
            </div>

            {notice && <div className="error">{notice}</div>}
            <button id="g2-start" type="button" className="g2-play" onClick={startGame} disabled={starting}>{starting ? "Boshlanmoqda..." : `▶ O'ynash · ${tc.label}`}</button>
          </div>
        ) : (
          <div className="g2-panel">
            <div className={`g2-status${phase === "playing" && game.turn() === playerColor ? " mine" : ""}`}>{turnText}</div>

            {phase === "over" && outcome && (
              <div className={`g2-result ${outcome.result}`}>
                <strong>{headline || "Natija saqlanmoqda..."}</strong>
                <span>{REASONS[outcome.reason] ? `Sabab: ${REASONS[outcome.reason]}` : ""}</span>
                {outcome.saving && <small>Natija saqlanmoqda...</small>}
                {outcome.ratingChange !== undefined && !outcome.saving && outcome.result !== "aborted" && (
                  <div className="g2-rating"><b className={outcome.ratingChange >= 0 ? "up" : "down"}>{outcome.ratingChange >= 0 ? "+" : ""}{outcome.ratingChange}</b><span>Yangi reyting: {outcome.rating}</span></div>
                )}
                {outcome.error && (
                  <div className="error">Natijani saqlab bo'lmadi: {outcome.error}
                    <button type="button" className="g2-retry" onClick={save}>Qayta saqlash</button>
                  </div>
                )}
              </div>
            )}

            <div className="g2-moves">
              {pairs.length === 0 && <p className="g2-empty">Hali yurish yo'q.</p>}
              {pairs.map((p, i) => (
                <div className="g2-row" key={i}>
                  <span className="no">{i + 1}.</span>
                  <button type="button" className={cur === 2 * i + 1 ? "on" : ""} onClick={() => jump(2 * i + 1)}>{p[0]}</button>
                  {p[1] ? <button type="button" className={cur === 2 * i + 2 ? "on" : ""} onClick={() => jump(2 * i + 2)}>{p[1]}</button> : <span />}
                </div>
              ))}
              <div ref={movesEndRef} />
            </div>

            <div className="g2-nav">
              <button type="button" onClick={() => jump(0)} disabled={cur === 0} aria-label="Boshiga">⏮</button>
              <button type="button" onClick={() => jump(cur - 1)} disabled={cur === 0} aria-label="Oldingi">◀</button>
              <button type="button" onClick={() => jump(cur + 1)} disabled={cur >= history.length} aria-label="Keyingi">▶</button>
              <button type="button" onClick={() => jump(history.length)} disabled={cur >= history.length} aria-label="Oxiriga">⏭</button>
            </div>

            <div className="g2-actions">
              <button type="button" onClick={() => setFlipped((f) => !f)}>⇅ Aylantirish</button>
              <button type="button" onClick={() => setSound((s) => !s)}>{sound ? "🔊 Tovush" : "🔇 Tovush"}</button>
              {phase === "playing" && (
                <button type="button" className={confirmResign ? "danger" : ""} onClick={resign}>
                  {history.length < 2 ? "✕ Bekor qilish" : confirmResign ? "Aniq taslim bo'lasizmi?" : "⚑ Taslim bo'lish"}
                </button>
              )}
              {phase === "over" && (
                <>
                  <button type="button" className="primary" onClick={rematch} disabled={outcome?.saving}>↻ Revansh</button>
                  <button type="button" onClick={toSetup} disabled={outcome?.saving}>Yangi o'yin</button>
                </>
              )}
            </div>
          </div>
        )}
      </aside>
    </section>
  );
}

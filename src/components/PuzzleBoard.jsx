import { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { cloneGame } from "../chess/utils";
import ChessBoard from "./ChessBoard";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const parse = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

/**
 * Serverda tekshiriladigan jumboq taxtasi.
 *  puzzle    — { fen, turn } yoki null (hali boshlanmagan)
 *  submit    — (uci) => Promise<javob>: yurishni serverga yuboradi
 *  onResponse— har bir javobdan keyin chaqiriladi ({ correct, done, reply, ... })
 * Noto'g'ri yurishda dona joyiga qaytadi; to'g'ri bo'lsa raqibning javobi avtomatik o'ynaladi.
 */
export default function PuzzleBoard({ puzzle, submit, onResponse, onError, locked = false, overlay = null, toast = null }) {
  const [game, setGame] = useState(() => new Chess(puzzle?.fen));
  const [last, setLast] = useState(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const turn = puzzle ? puzzle.turn : "w";

  async function handleMove(next, mv) {
    if (busy || locked || !puzzle) return;
    const prev = game;
    setBusy(true); setGame(next); setLast({ from: mv.from, to: mv.to });
    let resp;
    try { resp = await submit(mv.from + mv.to + (mv.promotion || "")); }
    catch (e) { if (!alive.current) return; setGame(prev); setLast(null); setBusy(false); onError?.(e.message); return; }
    if (!alive.current) return;
    if (!resp.correct) {
      setFlash("bad"); await sleep(420);
      if (!alive.current) return;
      setGame(prev); setLast(null); setFlash(null); setBusy(false);
      onResponse(resp);
      return;
    }
    setFlash("ok");
    if (resp.reply) {
      await sleep(380);
      if (!alive.current) return;
      const g2 = cloneGame(next);
      const m2 = g2.move(parse(resp.reply));
      setGame(g2); setLast({ from: m2.from, to: m2.to });
    }
    setFlash(null); setBusy(false);
    onResponse(resp);
  }

  return (
    <div className={`pz-board${flash ? ` ${flash}` : ""}`}>
      <ChessBoard game={game} onMove={handleMove} moveColor={puzzle ? turn : null} orientation={turn} disabled={!puzzle || locked || busy} lastMove={last} />
      {overlay && <div className="pz-overlay">{overlay}</div>}
      {toast && <div className={`pz-toast ${toast.kind}`} key={toast.id}>{toast.text}</div>}
    </div>
  );
}

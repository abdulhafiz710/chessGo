import { useEffect, useMemo, useState } from "react";
import { cloneGame } from "../chess/utils";
import Piece from "./Piece";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const PROMO_ORDER = ["q", "r", "b", "n"];

/**
 * Umumiy shaxmat taxtasi (Game va Puzzles uchun).
 *  game        — chess.js obyekti (har yurishda yangi nusxa beriladi)
 *  onMove      — (nextGame, move) => void
 *  moveColor   — faqat shu rang donalarini yurdirish mumkin (null = navbat egasi)
 *  orientation — "w" | "b": pastda qaysi rang turishi
 *  disabled    — o'yin tugagan / ko'rib chiqish rejimi
 *  lastMove    — { from, to } oxirgi yurishni belgilash uchun
 */
export default function ChessBoard({ game, onMove, moveColor = null, orientation = "w", disabled = false, lastMove = null }) {
  const [selected, setSelected] = useState(null);
  const [dragFrom, setDragFrom] = useState(null);
  const [promo, setPromo] = useState(null); // { from, to }

  // Pozitsiya o'zgarganda tanlov va ochiq oyna tozalanadi.
  useEffect(() => { setSelected(null); setPromo(null); setDragFrom(null); }, [game]);

  const legal = useMemo(() => (selected ? game.moves({ square: selected, verbose: true }) : []), [game, selected]);
  const targets = useMemo(() => new Map(legal.map((m) => [m.to, m])), [legal]);
  const checkSquare = useMemo(() => {
    if (!game.inCheck()) return null;
    for (const row of game.board()) for (const p of row) if (p && p.type === "k" && p.color === game.turn()) return p.square;
    return null;
  }, [game]);

  const ranks = orientation === "w" ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const files = orientation === "w" ? FILES : [...FILES].reverse();

  function canSelect(square) {
    if (disabled) return false;
    const piece = game.get(square);
    if (!piece || piece.color !== game.turn()) return false;
    if (moveColor && piece.color !== moveColor) return false;
    return true;
  }

  function commit(from, to, promotion) {
    try {
      const next = cloneGame(game); // tarix saqlanadi (takrorlanish durangi ishlashi uchun)
      const move = next.move({ from, to, promotion });
      if (move) onMove?.(next, move);
    } catch { /* noqonuniy yurish */ }
  }

  function tryMove(from, to) {
    if (!from || disabled) return;
    const moves = game.moves({ square: from, verbose: true }).filter((m) => m.to === to);
    if (!moves.length) return;
    if (moves.some((m) => m.promotion)) { setPromo({ from, to }); return; } // piyoda aylanishi — tanlash oynasi
    commit(from, to);
  }

  function onSquareClick(square) {
    if (disabled) return;
    if (selected && selected !== square && targets.has(square)) return tryMove(selected, square);
    if (selected === square) return setSelected(null);
    setSelected(canSelect(square) ? square : null);
  }

  const promoColor = promo ? game.get(promo.from)?.color : null;

  return (
    <div className="cb" aria-label="Shaxmat taxtasi">
      {ranks.map((rank) => files.map((file) => {
        const square = `${file}${rank}`;
        const fileIdx = FILES.indexOf(file);
        const piece = game.get(square);
        const target = targets.get(square);
        const cls = ["cb-sq", (fileIdx + rank) % 2 === 0 ? "light" : "dark"];
        if (selected === square) cls.push("selected");
        if (lastMove && (lastMove.from === square || lastMove.to === square)) cls.push("last");
        if (checkSquare === square) cls.push("in-check");
        return (
          <div
            key={square}
            className={cls.join(" ")}
            data-square={square}
            onClick={() => onSquareClick(square)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); tryMove(dragFrom || e.dataTransfer.getData("text/plain"), square); setDragFrom(null); }}
          >
            {file === files[0] && <span className="cb-coord cb-rank">{rank}</span>}
            {rank === ranks[7] && <span className="cb-coord cb-file">{file}</span>}
            {target && <span className={target.captured || target.flags.includes("e") ? "cb-ring" : "cb-dot"} />}
            {piece && (
              <span
                className={`cb-piece ${piece.color}${canSelect(square) ? " grab" : ""}`}
                draggable={canSelect(square)}
                onDragStart={(e) => {
                  if (!canSelect(square)) return e.preventDefault();
                  setDragFrom(square); setSelected(square);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", square);
                }}
                onDragEnd={() => setDragFrom(null)}
              ><Piece type={piece.type} color={piece.color} /></span>
            )}
          </div>
        );
      }))}

      {promo && (
        <div className="cb-promo" onClick={() => setPromo(null)}>
          <div className="cb-promo-box" onClick={(e) => e.stopPropagation()}>
            <small>Piyodani qaysi dona qilasiz?</small>
            <div>
              {PROMO_ORDER.map((t) => (
                <button key={t} type="button" className={`cb-piece ${promoColor}`} onClick={() => { const p = promo; setPromo(null); commit(p.from, p.to, t); }}><Piece type={t} color={promoColor} /></button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

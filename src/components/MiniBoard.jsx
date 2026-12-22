import { useMemo } from "react";
import { Chess } from "chess.js";
import Piece from "./Piece";

// Faqat ko'rsatish uchun kichik taxta (bosh sahifa kartalari, jumboq rasmi).
export default function MiniBoard({ fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", className = "" }) {
  const rows = useMemo(() => new Chess(fen).board(), [fen]);
  return (
    <div className={`mini ${className}`} aria-hidden="true">
      {rows.flatMap((row, r) => row.map((p, c) => (
        <div key={`${r}-${c}`} className={`mini-sq ${(r + c) % 2 === 0 ? "light" : "dark"}`}>{p && <Piece type={p.type} color={p.color} />}</div>
      )))}
    </div>
  );
}

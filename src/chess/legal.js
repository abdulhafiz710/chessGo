import { Chess } from "chess.js";

// Légal maty: 1.e4 e5 2.Nf3 d6 3.Nc3 Bg4 4.Bc4 a6?? 5.Nxe5!! Bxd1?? 6.Bxf7+ Ke7 7.Nd5#
export const SETUP = ["e4", "e5", "Nf3", "d6", "Nc3", "Bg4"];
export const STEPS = [
  { san: "Bc4", wait: 1100 },
  { san: "a6", badge: "blunder", wait: 950 },
  { san: "Nxe5", badge: "brilliant", wait: 1150 },
  { san: "Bxd1", badge: "blunder", wait: 1050 },
  { san: "Bxf7+", badge: "good", wait: 1050 },
  { san: "Ke7", wait: 950 },
  { san: "Nd5#", mate: true, wait: 4200 } // mat effektlari shu vaqt davomida ko'rinadi
];

// Har bir kadr — donalar (turg'un id bilan, shuning uchun CSS transition ularni silliq siljitadi), nishonlar va mat holati.
export function buildFrames() {
  const g = new Chess();
  SETUP.forEach((m) => g.move(m));
  let pieces = g.board().flat().filter(Boolean).map((p) => ({ id: `${p.color}${p.type}-${p.square}`, type: p.type, color: p.color, square: p.square }));
  const frames = [{ pieces, badges: [], mate: null, last: null }];
  for (const step of STEPS) {
    const mv = g.move(step.san);
    pieces = pieces.filter((p) => !p.dead).map((p) => ({ ...p }));
    const captured = mv.captured ? pieces.find((p) => p.square === mv.to) : null;
    if (captured) captured.dead = true; // keyingi kadrda olib tashlanadi (avval so'nadi)
    pieces.find((p) => p.square === mv.from && !p.dead).square = mv.to;
    let mate = null;
    if (g.isCheckmate()) {
      const kingOf = (c) => pieces.find((p) => p.type === "k" && p.color === c && !p.dead).square;
      mate = { loser: kingOf(g.turn()), winner: kingOf(g.turn() === "w" ? "b" : "w") };
    }
    frames.push({ pieces, badges: step.badge ? [{ square: mv.to, kind: step.badge }] : [], mate, last: { from: mv.from, to: mv.to } });
  }
  return frames;
}

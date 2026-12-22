import { Chess } from "chess.js";

// Oddiy, lekin haqiqiy dvigatel: material + piece-square jadvallari, negamax + alpha-beta,
// urishlar bo'yicha tartiblash, quiescence qidiruvi va vaqt chegarasi.
const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const MATE = 100000;

// Jadvallar oq nuqtai nazaridan, indeks 0 = a8 ... 63 = h1 (chess.js board() tartibi).
const PST = {
  p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
  kEnd: [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50]
};

// Joriy navbat egasi uchun baho (negamax uchun).
function evaluate(game) {
  const board = game.board();
  let score = 0, material = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i >> 3][i & 7];
    if (p && p.type !== "k" && p.type !== "p") material += VAL[p.type];
  }
  const endgame = material <= 2600; // ikki tomonda ham og'ir donalar kam
  for (let i = 0; i < 64; i++) {
    const p = board[i >> 3][i & 7];
    if (!p) continue;
    // Jadval oq nuqtai nazaridan; qora donalar uchun vertikal aks ettiriladi.
    const idx = p.color === "w" ? i : (7 - (i >> 3)) * 8 + (i & 7);
    const table = p.type === "k" ? (endgame ? PST.kEnd : PST.k) : PST[p.type];
    const v = VAL[p.type] + table[idx];
    score += p.color === "w" ? v : -v;
  }
  return game.turn() === "w" ? score : -score;
}

function orderMoves(moves) {
  for (const m of moves) {
    let s = 0;
    if (m.captured) s += 10 * VAL[m.captured] - VAL[m.piece] / 10 + 1000;
    if (m.promotion) s += VAL[m.promotion] + 800;
    if (m.san.endsWith("+") || m.san.endsWith("#")) s += 60;
    m.order = s;
  }
  moves.sort((a, b) => b.order - a.order);
}

const play = (game, m) => game.move({ from: m.from, to: m.to, promotion: m.promotion });

function quiesce(game, alpha, beta, ctx, qd) {
  if ((++ctx.nodes & 15) === 0 && ctx.deadline && Date.now() > ctx.deadline) ctx.stop = true;
  if (ctx.stop) return 0;
  const stand = evaluate(game);
  if (qd >= 6) return stand;
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;
  const moves = game.moves({ verbose: true }).filter((m) => m.captured || m.promotion);
  orderMoves(moves);
  for (const m of moves) {
    play(game, m);
    const s = -quiesce(game, -beta, -alpha, ctx, qd + 1);
    game.undo();
    if (ctx.stop) return 0;
    if (s >= beta) return beta;
    if (s > alpha) alpha = s;
  }
  return alpha;
}

function negamax(game, depth, alpha, beta, ply, ctx) {
  if ((++ctx.nodes & 15) === 0 && ctx.deadline && Date.now() > ctx.deadline) ctx.stop = true;
  if (ctx.stop) return 0;
  const moves = game.moves({ verbose: true });
  if (moves.length === 0) return game.inCheck() ? -MATE + ply : 0;
  if (depth <= 0) return quiesce(game, alpha, beta, ctx, 0);
  orderMoves(moves);
  let best = -Infinity;
  for (const m of moves) {
    play(game, m);
    const s = -negamax(game, depth - 1, -beta, -alpha, ply + 1, ctx);
    game.undo();
    if (ctx.stop) return 0;
    if (s > best) best = s;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

/**
 * Eng yaxshi (yoki darajaga mos "insoniy") yurishni topadi.
 * params: { depth, noise, randomP, timeMs }
 */
export function findBestMove(fen, params = {}) {
  const { depth = 2, noise = 0, randomP = 0, timeMs = 1500 } = params;
  const game = new Chess(fen);
  const moves = game.moves({ verbose: true });
  if (moves.length === 0) return null;
  const pick = (m) => ({ from: m.from, to: m.to, promotion: m.promotion, san: m.san });
  if (moves.length === 1) return pick(moves[0]);
  if (randomP > 0 && Math.random() < randomP) return pick(moves[Math.floor(Math.random() * moves.length)]);

  orderMoves(moves);
  const ctx = { nodes: 0, stop: false, deadline: timeMs ? Date.now() + timeMs : 0 };
  const exact = noise > 0; // zaif botlarda barcha yurishlar to'liq baholanadi, so'ng shovqin qo'shiladi
  let scored = moves.map((m) => ({ m, s: 0 }));

  // Iterative deepening: vaqt tugasa oxirgi to'liq tugagan chuqurlik natijasi ishlatiladi.
  const TIE = 4; // shuncha ochko ichidagi yurishlar "teng" hisoblanadi
  for (let d = 1; d <= depth; d++) {
    const round = [];
    let bestS = -Infinity;
    for (const item of scored) {
      // Oddiy rejimda oyna eng yaxshi balldan TIE past bo'lganda yopiladi: yomon yurishlar tez rad etiladi,
      // "teng"ga yaqinlari esa aniq baholanadi. (Aks holda chegara qiymati hammasini eng yaxshiga tenglashtirib yuboradi.)
      const lo = exact ? -Infinity : bestS - TIE;
      play(game, item.m);
      const s = -negamax(game, d - 1, -Infinity, exact ? Infinity : -lo, 1, ctx);
      game.undo();
      if (ctx.stop) break;
      round.push({ m: item.m, s });
      if (s > bestS) bestS = s;
    }
    if (ctx.stop) break;
    scored = round.sort((a, b) => b.s - a.s); // keyingi chuqurlikda eng yaxshilari birinchi tekshiriladi
  }

  if (noise > 0) {
    let best = null, bestS = -Infinity;
    for (const it of scored) {
      const s = it.s + (Math.random() * 2 - 1) * noise;
      if (s > bestS) { bestS = s; best = it; }
    }
    return pick(best.m);
  }
  const top = scored[0].s;
  const ties = scored.filter((x) => x.s >= top - 3); // deyarli teng yurishlar orasidan tasodifiy tanlash
  return pick(ties[Math.floor(Math.random() * ties.length)].m);
}

/**
 * Tahlil: berilgan pozitsiyadagi har bir yurish uchun aniq ball (navbat egasi nuqtai nazaridan), eng yaxshisi birinchi.
 * Jumboqlarni generatsiya qilish va tekshirish uchun ishlatiladi (backend/tools/gen_puzzles.mjs).
 */
export function scoreMoves(fen, depth = 2) {
  const game = new Chess(fen);
  const ctx = { nodes: 0, stop: false, deadline: 0 };
  const out = [];
  for (const m of game.moves({ verbose: true })) {
    play(game, m);
    const s = -negamax(game, depth - 1, -Infinity, Infinity, 1, ctx);
    game.undo();
    out.push({ uci: m.from + m.to + (m.promotion || ""), san: m.san, score: s });
  }
  return out.sort((a, b) => b.score - a.score);
}
export const MATE_SCORE = MATE;

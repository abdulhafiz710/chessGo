import { Chess } from "chess.js";

// Yurishlar tarixi saqlanadigan nusxa. new Chess(fen) tarixni yo'qotadi va uch marta takrorlanishni aniqlay olmaydi.
export function cloneGame(game) {
  const copy = new Chess();
  copy.loadPgn(game.pgn());
  return copy;
}

// \uFE0E — telefonlarda piyoda emoji ko'rinishiga o'tib ketmasligi uchun.
export const GLYPH = { k: "♚\uFE0E", q: "♛\uFE0E", r: "♜\uFE0E", b: "♝\uFE0E", n: "♞\uFE0E", p: "♟\uFE0E" };
export const opposite = (c) => (c === "w" ? "b" : "w");

const START = { p: 8, n: 2, b: 2, r: 2, q: 1 };
const POINTS = { p: 1, n: 3, b: 3, r: 5, q: 9 };

// Olingan donalar va material farqi (oq hisobida).
export function materialInfo(game) {
  const left = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
  for (const row of game.board()) for (const p of row) if (p && p.type !== "k") left[p.color][p.type]++;
  const captured = { w: [], b: [] }; // captured.w = oq olgan (qora) donalar
  let diff = 0;
  for (const t of ["q", "r", "b", "n", "p"]) {
    const lostW = Math.max(0, START[t] - left.w[t]);
    const lostB = Math.max(0, START[t] - left.b[t]);
    for (let i = 0; i < lostB; i++) captured.w.push(t);
    for (let i = 0; i < lostW; i++) captured.b.push(t);
    diff += (left.w[t] - left.b[t]) * POINTS[t];
  }
  return { captured, diff };
}

export function formatClock(ms) {
  const total = Math.max(0, ms);
  if (total < 10000) return `0:${(Math.floor(total / 100) / 10).toFixed(1).padStart(4, "0")}`; // 0:07.3
  const s = Math.ceil(total / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
}

/* Tovushlar: tashqi fayllarsiz, WebAudio bilan. */
let ctx;
export function playSound(kind, enabled = true) {
  if (!enabled) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const t = ctx.currentTime;
    const tones = { move: [[420, 0.05]], capture: [[300, 0.06], [200, 0.08]], check: [[620, 0.07], [780, 0.09]], end: [[520, 0.12], [390, 0.16], [260, 0.24]] }[kind] || [[400, 0.05]];
    let at = t;
    for (const [freq, dur] of tones) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = kind === "capture" ? "triangle" : "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.12, at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g).connect(ctx.destination);
      o.start(at); o.stop(at + dur + 0.02);
      at += dur * 0.9;
    }
  } catch { /* tovush ishlamasa o'yin to'xtamaydi */ }
}

export function timeAgo(iso, now = Date.now()) {
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return "just now";
  const unit = (n, w) => `${n} ${w}${n === 1 ? "" : "s"} ago`;
  if (s < 3600) return unit(Math.max(1, Math.round(s / 60)), "minute");
  if (s < 86400) return unit(Math.round(s / 3600), "hour");
  return unit(Math.round(s / 86400), "day");
}

// Ketma-ket o'ynalgan kunlar soni (bugun yoki kecha tugaydigan seriya).
export function streakFromGames(games, now = new Date()) {
  const day = (d) => { const x = new Date(d); return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()); };
  const days = new Set(games.map((g) => day(g.at)));
  let cursor = day(now);
  if (!days.has(cursor)) cursor -= 86400000; // bugun hali o'ynalmagan bo'lsa, kechagidan sanaladi
  let n = 0;
  while (days.has(cursor)) { n++; cursor -= 86400000; }
  return n;
}

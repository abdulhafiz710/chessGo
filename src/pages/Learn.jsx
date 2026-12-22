import { useState } from "react";
import { Link } from "react-router-dom";

const lessons = [
  {
    id: "piece-basics",
    icon: "♟",
    level: "BEGINNER",
    title: "Piece Basics",
    description: "Learn how every chess piece moves and how to keep your pieces safe.",
    topics: ["King, queen, rook, bishop, knight and pawn", "Legal moves", "Piece values"]
  },
  {
    id: "opening-basics",
    icon: "♙",
    level: "BEGINNER",
    title: "Opening Basics",
    description: "Build a strong opening by developing pieces and controlling the center.",
    topics: ["Central squares", "Fast development", "King safety"]
  },
  {
    id: "knight-tactics",
    icon: "♞",
    level: "INTERMEDIATE",
    title: "Knight Tactics",
    description: "Find forks, outposts and powerful knight jumps before your opponent does.",
    topics: ["Forks", "Outposts", "Knight attacks"]
  },
  {
    id: "tactical-patterns",
    icon: "♛",
    level: "INTERMEDIATE",
    title: "Tactical Patterns",
    description: "Train the patterns that turn a small advantage into a winning move.",
    topics: ["Pins", "Skewers", "Discovered attacks"]
  },
  {
    id: "endgame-essentials",
    icon: "♔",
    level: "INTERMEDIATE",
    title: "Endgame Essentials",
    description: "Convert an advantage and finish games confidently with fewer pieces on the board.",
    topics: ["King activity", "Passed pawns", "Basic checkmates"]
  },
  {
    id: "prevent-castling",
    icon: "♜",
    level: "ADVANCED",
    title: "Prevent Castling",
    description: "Understand checks, attacks and rules that make castling rights disappear.",
    topics: ["Castling rules", "Attacked squares", "King safety"]
  }
];

export const learningModules = lessons;

// Dars progressi brauzerda (har bir foydalanuvchi uchun alohida) saqlanadi.
const key = (userId) => `chess_lessons_${userId}`;
export function loadProgress(userId) {
  try { return JSON.parse(localStorage.getItem(key(userId))) || {}; } catch { return {}; }
}
export function saveProgress(userId, data) {
  try { localStorage.setItem(key(userId), JSON.stringify(data)); } catch { /* xotira to'la bo'lsa e'tiborsiz */ }
}
export const isDone = (lesson, progress) => (progress[lesson.id] || []).length >= lesson.topics.length;

export default function Learn({ user }) {
  const [progress] = useState(() => loadProgress(user?.id));
  const done = lessons.filter((l) => isDone(l, progress)).length;
  const next = lessons.find((l) => !isDone(l, progress));
  return (
    <section className="tool-page learn-page">
      <div className="learn-hero-row">
        <div>
          <div className="eyebrow">LEARN</div>
          <h1>Learn chess, step by step.</h1>
          <p className="lead">Boshlang'ichdan kuchli o'yinchigacha — mavzularni ketma-ket o'rganing va amalda mustahkamlang.</p>
        </div>
        <div className="learn-progress-card">
          <span>Your progress</span>
          <strong>{done} / {lessons.length}</strong>
          <div className="progress-track"><i style={{ width: `${(done / lessons.length) * 100}%` }} /></div>
          <small>{next ? <Link to={`/learn/${next.id}`}>Davom eting: {next.title} →</Link> : "Barcha darslar tugallandi! 🎉"}</small>
        </div>
      </div>

      <div className="module-section-heading">
        <div>
          <span>COURSE</span>
          <h2>Chess fundamentals</h2>
        </div>
        <span>{lessons.length} modules</span>
      </div>

      <div className="lesson-grid learning-modules">
        {lessons.map((lesson, index) => (
          <article className="lesson module-card" key={lesson.id}>
            <div className="lesson-top">
              <div className="lesson-icon">{lesson.icon}</div>
              <span>{lesson.level}</span>
            </div>
            <div className="lesson-number">LESSON {String(index + 1).padStart(2, "0")}</div>
            <h2>{lesson.title}</h2>
            <p>{lesson.description}</p>
            <div className="module-topics">
              {lesson.topics.map(topic => <span key={topic}>{topic}</span>)}
            </div>
            {isDone(lesson, progress) && <div className="lesson-done">✓ Tugallangan</div>}
            <Link className="lesson-link" to={`/learn/${lesson.id}`}>{isDone(lesson, progress) ? "Qayta ko'rish" : "Start lesson"} <b>→</b></Link>
          </article>
        ))}
      </div>

      <div className="learning-path-note">
        <span className="learning-path-icon">🎓</span>
        <div>
          <b>Recommended path</b>
          <p>1 → Piece Basics → 2 → Opening Basics → 3 → Knight Tactics → 4 → Tactical Patterns → Endgame</p>
        </div>
      </div>
    </section>
  );
}

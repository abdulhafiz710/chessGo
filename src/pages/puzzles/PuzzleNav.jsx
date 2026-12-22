import { NavLink } from "react-router-dom";

const TABS = [
  ["/puzzles", "Puzzles", "🧩", true],
  ["/puzzles/daily", "Daily Puzzle", "📅", false],
  ["/puzzles/rush", "Puzzle Rush", "⚡", false],
  ["/puzzles/battle", "Puzzle Battle", "⚔️", false],
  ["/puzzles/custom", "Custom Puzzles", "📝", false]
];

// Sidebar'dagi hover menyusi bilan bir xil 5 ta sahifa (telefonda hover yo'q, shuning uchun sahifa tepasida ham ko'rsatiladi).
export default function PuzzleNav() {
  return (
    <nav className="pz-tabs" aria-label="Puzzle sahifalari">
      {TABS.map(([to, label, icon, end]) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? "on" : "")}><i>{icon}</i><span>{label}</span></NavLink>
      ))}
    </nav>
  );
}
export { TABS as PUZZLE_TABS };

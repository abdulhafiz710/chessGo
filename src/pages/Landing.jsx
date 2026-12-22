import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getLeaderboard } from "../api";
import { BOTS } from "../chess/bots";
import { COACHES } from "../chess/coaches";
import { DEMO_FEN } from "../chess/puzzleInfo";
import LandingBoard from "../components/LandingBoard";
import MiniBoard from "../components/MiniBoard";
import Piece from "../components/Piece";
import { CoachAvatar } from "./Onboarding";

function Feature({ title, text, cta, to, art, reverse = false, external = false }) {
  const Btn = external ? "a" : Link;
  const props = external ? { href: to, target: "_blank", rel: "noreferrer" } : { to };
  return (
    <section className={`ld-feat${reverse ? " rev" : ""}`}>
      <div className="ld-feat-art">{art}</div>
      <div className="ld-feat-copy">
        <h2>{title}</h2>
        <p>{text}</p>
        <Btn className="ld-btn" {...props}>{cta}</Btn>
      </div>
    </section>
  );
}

const LessonsArt = () => (
  <div className="art-tiles" aria-hidden="true">
    <span className="tile t1"><Piece type="r" color="w" /></span>
    <span className="tile t2"><Piece type="b" color="w" /></span>
    <span className="tile t3"><Piece type="q" color="w" /></span>
    <span className="tile t4"><Piece type="n" color="w" /></span>
    <span className="art-cap">🎓</span>
  </div>
);

const BotsArt = () => {
  const faces = [
    ...BOTS.map((b) => <span key={b.name} className="face emo">{b.emoji}</span>),
    ...COACHES.slice(0, 4).map((c) => <CoachAvatar key={c.id} coach={c} size={92} />)
  ].slice(0, 9);
  return (
    <div className="art-faces" aria-hidden="true">
      {faces.map((f, i) => <div key={i} className={`cell${i === 4 ? " mid" : ""}`}>{f}{i === 4 && <em>👑</em>}</div>)}
    </div>
  );
};

const PuzzleArt = () => (
  <div className="art-puzzle" aria-hidden="true">
    <div className="chip">Daily puzzles</div>
    <MiniBoard fen={DEMO_FEN} />
  </div>
);

export default function Landing() {
  const [top, setTop] = useState([]);
  useEffect(() => { getLeaderboard().then((d) => setTop(d.users.slice(0, 5))).catch(() => {}); }, []);

  return (
    <div className="ld">
      <section className="ld-hero">
        <div className="ld-board"><LandingBoard /></div>
        <div className="ld-hero-copy">
          <h1>Play Chess Online<br />with chess.go</h1>
          <p>Play bots, solve puzzles and learn from the strongest players in the world.</p>
          <Link to="/register" className="ld-cta">Get Started</Link>
        </div>
      </section>

      <Feature title="Improve Your Game with Lessons" text="Learn with quick, fun lessons designed for players of all levels." cta="Start a Lesson" to="/learn" art={<LessonsArt />} />
      <Feature reverse title="Play Chess Bots" text="Play against unique chess personalities ranging in skill and playstyle." cta="Challenge a Bot" to="/bots" art={<BotsArt />} />
      <Feature title="Level Up With Chess Puzzles" text="Solve 3 new puzzles every day, a Daily Puzzle and race the clock in Puzzle Rush." cta="Solve a Puzzle" to="/puzzles" art={<PuzzleArt />} />
      <Feature reverse title="See How You Rank" text="Climb the chess.go leaderboard and compare your rating with other players."
        cta="View Leaderboard" to="/leaderboard"
        art={(
          <div className="art-board-list" aria-hidden="true">
            {(top.length ? top : [{ id: "a", username: "Be the first!", rating: "—" }]).map((p, i) => (
              <div key={p.id} className="row"><span className="rk">{i + 1}</span><span className="av">{p.username[0].toUpperCase()}</span><b>{p.username}</b><small>{p.rating}</small></div>
            ))}
          </div>
        )} />

      <section className="ld-event">
        <div className="ld-event-copy">
          <h2>FIDE World Chess Championship 2026</h2>
          <p>Javokhir Sindarov vs Gukesh Dommaraju</p>
          <a className="ld-btn" href="https://www.chess.com/events/2026-fide-chess-world-championship" target="_blank" rel="noreferrer">Follow the Event</a>
        </div>
        <div className="ld-event-art" aria-hidden="true"><span>JS</span><i>vs</i><span>GD</span></div>
      </section>

      <section className="ld-coaches">
        <h2>Train Like the Best</h2>
        <p>Choose a coach after you sign up. Their styles are inspired by the world's top 10 players.</p>
        <div className="ld-coach-row">
          {COACHES.map((c) => <div key={c.id}><CoachAvatar coach={c} size={84} /><b>{c.short}</b><small>#{c.rank} · {c.rating}</small></div>)}
        </div>
        <small className="ld-fine">FIDE classical ratings, November 2026. Not affiliated with chess.go.</small>
      </section>

      <section className="ld-final">
        <h2>Learn, Play, and Have Fun!</h2>
        <Link to="/register" className="ld-cta">Get Started</Link>
      </section>
    </div>
  );
}

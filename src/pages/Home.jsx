import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { assetUrl, getLeaderboard, getPuzzleOverview, getUserGames } from "../api";
import { BOTS } from "../chess/bots";
import { coachById } from "../chess/coaches";
import { DEMO_FEN } from "../chess/puzzleInfo";
import { streakFromGames } from "../chess/utils";
import MiniBoard from "../components/MiniBoard";
import Landing from "./Landing";
import { CoachAvatar } from "./Onboarding";
import { isDone, learningModules, loadProgress } from "./Learn";

const TIMES = [["10 min", 600, 0], ["5 min", 300, 0], ["3 min", 180, 0]];
const RESULT = { win: "Win", loss: "Loss", draw: "Draw" };
const REASON = { checkmate: "checkmate", resign: "resignation", timeout: "timeout", stalemate: "stalemate", repetition: "repetition", insufficient: "insufficient material", fifty: "50-move rule" };

function UserHome({ user }) {
  const navigate = useNavigate();
  const [tc, setTc] = useState(0);
  const [games, setGames] = useState([]);
  const [top, setTop] = useState([]);
  const [pz, setPz] = useState(null);

  useEffect(() => { getUserGames(user.id).then((d) => setGames(d.games)).catch(() => {}); }, [user.id, user.games]);
  useEffect(() => { getPuzzleOverview().then(setPz).catch(() => {}); }, []);
  useEffect(() => { getLeaderboard().then((d) => setTop(d.users.slice(0, 5))).catch(() => {}); }, []);

  const solvedToday = pz ? pz.daily.filter((d) => d.status !== "todo").length : 0;
  const progress = loadProgress(user.id);
  const nextLesson = learningModules.find((l) => !isDone(l, progress));
  // Reytingga eng yaqin bot tavsiya etiladi.
  const bot = BOTS.reduce((best, b) => (Math.abs(b.rating - user.rating) < Math.abs(best.rating - user.rating) ? b : best), BOTS[0]);
  const coach = coachById(user.coach);
  const streak = streakFromGames(games);

  const start = () => navigate(`/play?bot=${bot.id}&tc=${TIMES[tc][1]}-${TIMES[tc][2]}&autostart=1`);

  return (
    <div className="hm">
      <div className="hm-head">
        <span className="hm-av">{user.avatar ? <img src={assetUrl(user.avatar)} alt="" /> : user.username[0].toUpperCase()}</span>
        <h1>{user.username}</h1>
        <span className="hm-country">{user.country}</span>
        <div className="hm-streak"><span aria-hidden="true">🔥</span><b>{streak} Day Streak</b></div>
      </div>

      <div className="hm-panel">
        <div className="hm-play">
          <h2>Play</h2>
          <div className="hm-times" role="radiogroup">
            {TIMES.map(([label], i) => <button type="button" role="radio" aria-checked={tc === i} key={label} className={tc === i ? "on" : ""} onClick={() => setTc(i)}>{label}</button>)}
          </div>
          <button type="button" className="hm-start" onClick={start}>Start Game</button>
          <small className="hm-note">Against {bot.name} ({bot.rating}), matched to your rating</small>
          <div className="hm-links">
            <Link to="/bots"><i>🤖</i>Play Bots</Link>
            <Link to="/play?coach=1"><i>🎓</i>Play Coach</Link>
            <Link to="/friends"><i>🤝</i>Play a Friend</Link>
            <Link to="/leaderboard"><i>🏆</i>Leaderboard</Link>
          </div>
        </div>

        <div className="hm-card">
          <MiniBoard fen={DEMO_FEN} />
          <div className="hm-card-info"><span className="ic">🧩</span><div><b>Daily puzzles <small>{solvedToday}/3</small></b><div className="hm-bar"><i style={{ width: `${(solvedToday / 3) * 100}%` }} /></div></div></div>
          <Link to="/puzzles" className="hm-btn">Solve Puzzles</Link>
        </div>

        <div className="hm-card">
          <MiniBoard />
          <div className="hm-card-info"><span className="ic">🎓</span><div><b>{nextLesson ? nextLesson.title : "All lessons done!"}</b></div></div>
          <Link to={nextLesson ? `/learn/${nextLesson.id}` : "/learn"} className="hm-btn">{nextLesson ? "Next Lesson" : "Review Lessons"}</Link>
        </div>

        <div className="hm-card">
          <MiniBoard />
          <div className="hm-card-info"><span className="ic">{bot.emoji}</span><div><b>{bot.name}</b> <small>({bot.rating})</small></div></div>
          <Link to={`/play?bot=${bot.id}`} className="hm-btn">Play Bots</Link>
        </div>
      </div>

      <div className="hm-cols">
        <section className="hm-box">
          <h3>Game History</h3>
          {games.length === 0 ? (
            <div className="hm-empty"><span>♟</span><p>You haven't played any games yet.</p><Link to="/play">Play your first game</Link></div>
          ) : (
            <div className="hm-hist">
              {games.slice(0, 6).map((g) => (
                <div className="hm-hist-row" key={g.id}>
                  <b className={g.result}>{RESULT[g.result]}</b>
                  <span>vs {BOTS.find((b) => b.id === g.botId)?.name || "Bot"} ({g.botRating})</span>
                  <small>{REASON[g.reason] || g.reason}</small>
                  <span className={g.delta >= 0 ? "up" : "down"}>{g.delta >= 0 ? "+" : ""}{g.delta}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="hm-side">
          <section className="hm-box">
            <h3>Your Coach</h3>
            {user.coach ? (
              <div className="hm-coach"><CoachAvatar coach={coach} size={64} /><div><b>{coach.name}</b><small>#{coach.rank} · FIDE {coach.rating}</small></div><Link to="/play?coach=1" className="hm-btn sm">Play</Link></div>
            ) : <p className="hm-muted">No coach chosen yet.</p>}
          </section>
          <section className="hm-box">
            <h3>Top Players</h3>
            {top.map((p, i) => (
              <Link to={`/profile/${p.id}`} className="hm-top" key={p.id}><span>{i + 1}</span><b>{p.username}</b><small>{p.rating}</small></Link>
            ))}
            {top.length === 0 && <p className="hm-muted">No players yet.</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}

export default function Home({ user }) {
  return user ? <UserHome user={user} /> : <Landing />;
}

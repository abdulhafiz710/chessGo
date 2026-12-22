import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { saveOnboarding } from "../api";
import { COACHES, EXPERIENCES, GOALS } from "../chess/coaches";
import { playSound } from "../chess/utils";
import { AuthLayout } from "../components/AuthUI";
import Piece from "../components/Piece";

export function CoachAvatar({ coach, size = 80 }) {
  const initials = coach.name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  return (
    <span className="coach-av" style={{ width: size, height: size, fontSize: size * 0.34, background: `linear-gradient(145deg, hsl(${coach.hue} 55% 46%), hsl(${(coach.hue + 40) % 360} 55% 28%))` }}>
      {initials}
    </span>
  );
}

export default function Onboarding({ user, setUser }) {
  const navigate = useNavigate();
  const [step, setStep] = useState("experience"); // experience | coach | goal
  const [experience, setExperience] = useState(null);
  const [coachId, setCoachId] = useState(COACHES[0].id);
  const [goal, setGoal] = useState(null);
  const [sound, setSound] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!user) return <Navigate to="/login" replace />;
  if (user.onboarded) return <Navigate to="/" replace />;
  const coach = COACHES.find((c) => c.id === coachId);

  async function finish(skipGoal) {
    setBusy(true); setError("");
    try {
      const d = await saveOnboarding({ experience, coach: coachId, goal: skipGoal ? null : goal });
      setUser(d.user);
      navigate("/", { replace: true });
    } catch (e) { setError(e.message); setBusy(false); }
  }

  const back = step === "coach" ? () => setStep("experience") : step === "goal" ? () => setStep("coach") : undefined;

  return (
    <AuthLayout onBack={back} wide={step === "goal"}
      right={step === "coach" ? <button type="button" className="au-back" onClick={() => setSound((s) => !s)} aria-label="Toggle sound">{sound ? "🔊" : "🔇"}</button> : null}>
      {step === "experience" && (
        <div className="au-stack">
          <h1 className="au-title">What Is Your Chess Experience?</h1>
          <div className="ob-list" role="radiogroup">
            {EXPERIENCES.map((o) => (
              <button type="button" key={o.id} role="radio" aria-checked={experience === o.id} className={`ob-opt${experience === o.id ? " on" : ""}`} onClick={() => setExperience(o.id)}>
                <Piece type={o.piece} color="w" className="ob-piece" /><b>{o.text}</b>
              </button>
            ))}
          </div>
          <button type="button" className="au-btn green" disabled={!experience} onClick={() => setStep("coach")}>Continue</button>
        </div>
      )}

      {step === "coach" && (
        <div className="au-stack">
          <h1 className="au-title">Choose Your Coach</h1>
          <div className="coach-hero">
            <CoachAvatar coach={coach} size={96} />
            <div className="coach-bubble"><b>{coach.name}</b><span>Practice with a bot that plays in {coach.short}'s style.</span></div>
          </div>
          <div className="coach-grid" role="radiogroup">
            {COACHES.map((c) => (
              <button type="button" key={c.id} role="radio" aria-checked={coachId === c.id} className={`coach-pick${coachId === c.id ? " on" : ""}`}
                onClick={() => { setCoachId(c.id); playSound("move", sound); }}>
                <CoachAvatar coach={c} size={78} /><span>{c.short}</span><small>#{c.rank} · {c.rating}</small>
              </button>
            ))}
          </div>
          <p className="au-note">Top 10 players by FIDE classical rating (November 2026). Not affiliated with chess.go.</p>
          <button type="button" className="au-btn green" onClick={() => setStep("goal")}>Continue</button>
        </div>
      )}

      {step === "goal" && (
        <div className="au-stack wide">
          <h1 className="au-title">What's your goal?</h1>
          <div className="goal-grid" role="radiogroup">
            {GOALS.map((g) => (
              <button type="button" key={g.id} role="radio" aria-checked={goal === g.id} className={`ob-opt${goal === g.id ? " on" : ""}`} onClick={() => setGoal(g.id)}>
                <span className="goal-ic">{g.icon}</span><b>{g.text}</b>
              </button>
            ))}
          </div>
          {error && <div className="au-error">{error}</div>}
          <button type="button" className="au-btn green narrow" disabled={!goal || busy} onClick={() => finish(false)}>{busy ? <i className="au-spin" /> : "Continue"}</button>
          <button type="button" className="au-skip" disabled={busy} onClick={() => finish(true)}>Skip</button>
        </div>
      )}
    </AuthLayout>
  );
}

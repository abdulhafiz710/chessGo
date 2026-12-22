import { Link } from "react-router-dom";
import { BOTS } from "../chess/bots";

export default function Bots() {
  return (
    <div className="bots-page">
      <div className="bot-banner">
        <div>
          <div className="eyebrow">BOTS</div>
          <h1>Kompyuterga qarshi mashq qiling.</h1>
          <p>Darajani tanlang. Har bir g'alaba va mag'lubiyat reytingingizga ta'sir qiladi.</p>
        </div>
        <span>🤖</span>
      </div>
      <div className="bots-grid">
        {BOTS.map((b) => (
          <Link key={b.id} to={`/play?bot=${b.id}`} className="bot-card">
            <span className="bot-emoji">{b.emoji}</span>
            <div><b>{b.name}</b><small>{b.rating}</small></div>
            <p>{b.desc}</p>
            <em>O'ynash →</em>
          </Link>
        ))}
      </div>
    </div>
  );
}

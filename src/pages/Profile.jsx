import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getUser, getUserGames, toggleFriend, updateProfile } from "../api";
import AvatarPicker from "../components/AvatarPicker";
import { BOTS } from "../chess/bots";

const REASON = { checkmate: "Mat", resign: "Taslim", timeout: "Vaqt", stalemate: "Pat", repetition: "Takror", insufficient: "Material", fifty: "50 yurish" };
const RESULT = { win: "G'alaba", loss: "Mag'lubiyat", draw: "Durang" };

export default function Profile({ currentUser, setUser }) {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [games, setGames] = useState([]);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("overview");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState("");
  const own = currentUser?.id === id;

  useEffect(() => {
    let ignore = false;
    setProfile(null); setError(""); setTab("overview");
    getUser(id).then((d) => { if (!ignore) { setProfile(d.user); setForm(d.user); } }).catch((e) => !ignore && setError(e.message));
    getUserGames(id).then((d) => !ignore && setGames(d.games)).catch(() => {});
    return () => { ignore = true; };
  }, [id, own ? currentUser?.games : 0]);

  if (error) return <div className="loading-page">{error}</div>; // oldin xatoda "yuklanmoqda..." abadiy qolardi
  if (!profile) return <div className="loading-page">Profil yuklanmoqda...</div>;

  async function save(e) {
    e.preventDefault();
    try {
      const d = await updateProfile(form);
      setProfile((p) => ({ ...p, ...d.user })); setUser(d.user); setEditing(false); setMsg("Profil yangilandi");
    } catch (err) { setMsg(err.message); }
  }
  async function friend() {
    try {
      const d = await toggleFriend(id);
      setUser(d.user); setProfile(d.friend); // do'stlar soni darhol yangilanadi
    } catch (err) { setMsg(err.message); }
  }

  const joined = new Date(profile.joinedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const isFriend = (currentUser?.friends || []).includes(profile.id);
  const winRate = profile.games ? Math.round((profile.wins / profile.games) * 100) : 0;

  return (
    <section className="profile-page">
      <div className="profile-hero">
        <AvatarPicker profile={profile} editable={own} onUpdated={(u) => { setUser(u); setProfile((p) => ({ ...p, avatar: u.avatar })); }} />
        <div className="profile-main">
          <div className="profile-name"><h1>{profile.username}</h1></div>
          <h3>{profile.country}</h3>
          <p className="profile-bio">{profile.bio || "Hozircha bio yo'q."}</p>
          <div className="profile-meta"><b>{joined}</b> qo'shilgan · <b>{profile.friendsCount}</b> do'st · <b>{profile.views}</b> ko'rish</div>
        </div>
        <div className="profile-actions">
          {own ? <button type="button" onClick={() => { setForm(profile); setMsg(""); setEditing(true); }} className="edit-profile">Profilni tahrirlash</button>
            : currentUser && <button type="button" onClick={friend} className="edit-profile">{isFriend ? "Do'stlikdan chiqarish" : "+ Do'st qo'shish"}</button>}
        </div>
      </div>

      <div className="profile-tabs">
        <span role="button" tabIndex={0} className={tab === "overview" ? "active" : ""} onClick={() => setTab("overview")}>Umumiy</span>
        <span role="button" tabIndex={0} className={tab === "games" ? "active" : ""} onClick={() => setTab("games")}>O'yinlar</span>
        <Link to="/friends">Do'stlar</Link>
      </div>

      {editing && (
        <div className="edit-card">
          <div className="section-title"><h2>Profilni tahrirlash</h2><button type="button" onClick={() => setEditing(false)}>×</button></div>
          <form onSubmit={save}>
            <label>Username<input value={form.username || ""} onChange={(e) => setForm({ ...form, username: e.target.value })} /></label>
            <label>Davlat<input value={form.country || ""} onChange={(e) => setForm({ ...form, country: e.target.value })} /></label>
            <label>Bio<textarea value={form.bio || ""} onChange={(e) => setForm({ ...form, bio: e.target.value })} maxLength={160} /></label>
            <button className="green-btn" type="submit">Saqlash</button>
            {msg && <p className="success-msg">{msg}</p>}
          </form>
        </div>
      )}

      <div className="profile-content">
        {tab === "overview" ? (
          <>
            <div className="stats-cards">
              <Stat title="Reyting" value={profile.rating} icon="♛" />
              <Stat title="Puzzles" value={profile.puzzleRating} icon="🧩" />
              <Stat title="O'yinlar" value={profile.games} icon="♟" />
              <Stat title="G'alaba foizi" value={`${winRate}%`} icon="🏆" />
              <Stat title="G / M / D" value={`${profile.wins} / ${profile.losses} / ${profile.draws}`} icon="⚖" />
            </div>
          </>
        ) : (
          <div className="profile-games">
            {games.length === 0 && <div className="empty">Hali o'yin yo'q.</div>}
            {games.map((g) => (
              <div className="pg-row" key={g.id}>
                <b className={g.result}>{RESULT[g.result]}</b>
                <span>{BOTS.find((b) => b.id === g.botId)?.name || "Bot"} ({g.botRating}) · {g.color === "w" ? "oq" : "qora"}</span>
                <span>{REASON[g.reason] || g.reason}</span>
                <span>{Math.round(g.base / 60)}+{g.increment}</span>
                <span className={g.delta >= 0 ? "win" : "loss"}>{g.delta >= 0 ? "+" : ""}{g.delta} → {g.ratingAfter}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Stat({ title, value, icon }) {
  return <div className="stat-card"><span className="stat-icon">{icon}</span><small>{title}</small><strong>{value}</strong></div>;
}

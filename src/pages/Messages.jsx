import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getMessages, messageAction } from "../api";
import { coachById } from "../chess/coaches";
import { timeAgo } from "../chess/utils";
import Piece from "../components/Piece";
import { CoachAvatar } from "./Onboarding";

const PREVIEW = { welcome: "Here are some fun ways to start playing chess. Choose what you like." };

function WelcomeBody({ user }) {
  const coach = user.coach ? coachById(user.coach) : null;
  const items = [
    ["Challenge a bot that matches your level.", "Play Bots", "/bots"],
    ["Play a timed game and watch your rating move.", "Play a Game", "/play"],
    ["Play through a guided puzzle experience.", "Solve a Puzzle", "/puzzles"],
    [coach ? `Challenge a bot that plays like ${coach.short}.` : "Challenge your coach to a game.", "Play Coach", "/play?coach=1"],
    ["Take your first steps with short, interactive lessons.", "Start a Lesson", "/learn"]
  ];
  return (
    <div className="ms-body">
      <div className="ms-hero" aria-hidden="true">
        <span className="ms-tile a"><Piece type="p" color="w" /></span>
        <span className="ms-tile b">🧩</span>
        <div className="ms-stage"><Piece type="k" color="w" className="big" /><Piece type="p" color="b" className="mid" /><Piece type="n" color="w" className="mid" /></div>
        <span className="ms-tile c">{coach ? <CoachAvatar coach={coach} size={64} /> : "🎓"}</span>
        <span className="ms-tile d">👥</span>
      </div>
      <p className="ms-lead">Welcome to chess.go, <b>{user.username}</b>! Here are some fun ways to start playing chess.</p>
      {items.map(([text, label, to]) => (
        <div className="ms-item" key={label}><p>{text}</p><Link to={to}>{label}</Link></div>
      ))}
    </div>
  );
}

export default function Messages({ user, setUser }) {
  const { sender } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState(null);
  const [tab, setTab] = useState("inbox");
  const [error, setError] = useState("");

  useEffect(() => { getMessages().then((d) => setMessages(d.messages)).catch((e) => setError(e.message)); }, []);

  const selected = sender && messages ? messages.find((m) => m.sender === sender) : null;

  // Xabar ochilganda o'qilgan deb belgilanadi (sidebar'dagi nishon yangilanadi).
  useEffect(() => {
    if (!selected || selected.read) return;
    messageAction(selected.id, "read").then((d) => { setMessages(d.messages); setUser(d.user); }).catch(() => {});
  }, [selected?.id, selected?.read]); // eslint-disable-line react-hooks/exhaustive-deps

  async function toggleArchive() {
    const d = await messageAction(selected.id, selected.archived ? "unarchive" : "archive");
    setMessages(d.messages); setUser(d.user); navigate("/messages");
  }

  const shown = (messages || []).filter((m) => (tab === "archived" ? m.archived : !m.archived && (tab === "unread" ? !m.read : true)));
  const unread = (messages || []).filter((m) => !m.read && !m.archived).length;

  return (
    <div className="ms">
      <aside className={`ms-list${sender ? " hide-sm" : ""}`}>
        <div className="ms-tabs" role="tablist">
          {[["inbox", "Inbox", "✉"], ["unread", "Unread", "✉"], ["archived", "Archived", "🗄"]].map(([id, label, ic]) => (
            <button type="button" role="tab" aria-selected={tab === id} key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
              <i>{ic}</i><span>{label}{id === "unread" && unread > 0 ? ` (${unread})` : ""}</span>
            </button>
          ))}
        </div>
        <div className="ms-new"><span title="Coming soon">＋ New Message</span></div>
        <div className="ms-rows">
          {error && <p className="ms-empty">{error}</p>}
          {!messages && !error && <p className="ms-empty">Loading…</p>}
          {messages && shown.length === 0 && <p className="ms-empty">{tab === "archived" ? "No archived messages." : tab === "unread" ? "No unread messages." : "Your inbox is empty."}</p>}
          {shown.map((m) => (
            <Link key={m.id} to={`/messages/${m.sender}`} className={`ms-row${sender === m.sender ? " on" : ""}${m.read ? "" : " unread"}`}>
              <span className="ms-av">♟</span>
              <span className="ms-row-main"><b>chess.go</b><small>{PREVIEW[m.kind]}</small></span>
              <span className="ms-row-time">{timeAgo(m.createdAt)}</span>
            </Link>
          ))}
        </div>
      </aside>

      <section className={`ms-view${sender ? "" : " hide-sm"}`}>
        {!selected ? (
          <div className="ms-placeholder"><span>✉</span><p>{messages ? "Select a message to read it." : "Loading…"}</p></div>
        ) : (
          <>
            <header className="ms-head">
              <h2>Conversation with <b>chessgo</b></h2>
              <button type="button" onClick={toggleArchive} title={selected.archived ? "Move to inbox" : "Archive"} aria-label="Archive">🗄</button>
              <button type="button" onClick={() => navigate("/messages")} title="Close" aria-label="Close">✕</button>
            </header>
            <article className="ms-card">
              <div className="ms-from"><span className="ms-av">♟</span><b>chess.go</b><small>{timeAgo(selected.createdAt)}</small></div>
              {selected.kind === "welcome" && <WelcomeBody user={user} />}
            </article>
          </>
        )}
      </section>
    </div>
  );
}

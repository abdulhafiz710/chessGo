import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { assetUrl, getMessages } from "../api";
import { timeAgo } from "../chess/utils";
import { PUZZLE_TABS } from "../pages/puzzles/PuzzleNav";
import Piece from "./Piece";

const MAIN = [
  ["play", "Play", "/play", <Piece key="p" type="p" color="w" className="sb-pawn" />],
  ["puz", "Puzzles", "/puzzles", "🧩"],
  ["learn", "Learn", "/learn", "🎓"]
];
const MORE = [
  ["🤖", "Train (Bots)", "/bots"],
  ["🏆", "Leaderboard", "/leaderboard"],
  ["👥", "Friends", "/friends"]
];

function useOutside(ref, onClose) {
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [ref, onClose]);
}

function MessagesPopup({ onClose }) {
  const [tab, setTab] = useState("messages");
  const [list, setList] = useState(null);
  const navigate = useNavigate();
  useEffect(() => { getMessages().then((d) => setList(d.messages.filter((m) => !m.archived))).catch(() => setList([])); }, []);
  return (
    <div className="sb-pop sb-pop-msg" role="dialog" aria-label="Messages">
      <div className="sb-pop-tabs">
        <button type="button" className={tab === "messages" ? "on" : ""} onClick={() => setTab("messages")}>Messages{list?.some((m) => !m.read) && <i className="sb-count">{list.filter((m) => !m.read).length}</i>}</button>
        <button type="button" className={tab === "chat" ? "on" : ""} onClick={() => setTab("chat")}>Chat</button>
      </div>
      <div className="sb-pop-body">
        {tab === "chat" && <p className="sb-empty">No chats yet. Add a friend to start chatting.</p>}
        {tab === "messages" && list === null && <p className="sb-empty">Loading…</p>}
        {tab === "messages" && list?.length === 0 && <p className="sb-empty">No messages.</p>}
        {tab === "messages" && list?.map((m) => (
          <button type="button" key={m.id} className="sb-msg" onClick={() => { onClose(); navigate("/messages/chessgo"); }}>
            <span className="sb-msg-av">♟</span>
            <span className="sb-msg-main"><b>chess.go</b><small>Here are some fun ways to start playing chess…</small></span>
            <span className="sb-msg-meta"><small>{timeAgo(m.createdAt)}</small>{!m.read && <i className="sb-dot" />}</span>
          </button>
        ))}
      </div>
      <div className="sb-pop-foot"><span title="Coming soon">＋ New Message</span></div>
    </div>
  );
}

function IconButton({ label, icon, badge, open, onToggle, children }) {
  const ref = useRef(null);
  useOutside(ref, () => open && onToggle(false));
  return (
    <div className="sb-icon-wrap" ref={ref}>
      <button type="button" className={`sb-icon${open ? " on" : ""}`} aria-label={label} title={label} onClick={() => onToggle(!open)}>
        {icon}{badge > 0 && <i className="sb-badge">{badge}</i>}
      </button>
      {open && children}
    </div>
  );
}

export default function Sidebar({ user, onLogout }) {
  const { pathname } = useLocation();
  const [more, setMore] = useState(false);
  const [pop, setPop] = useState(null); // 'mail' | 'bell' | 'gear'
  const navigate = useNavigate();
  const close = () => setPop(null);
  useEffect(() => { setPop(null); }, [pathname]);
  const active = (path) => (pathname === path || pathname.startsWith(`${path}/`) ? " active" : "");

  return (
    <aside className="sidebar sb">
      {/* <Link to="/" className="sb-brand" aria-label="chess.go home"><Piece type="p" color="w" className="sb-logo" /><b>chess<span>.go</span></b></Link> */}

<Link to="/" className="sb-brand" aria-label="chess.go home">
  <img
    src="/chess-logo.png"
    alt="chess.go"
    className="sb-logo"
  />
  <b>chess<span>.go</span></b>
</Link>

      <nav className="sb-nav">
        {MAIN.map(([key, label, path, icon]) => key === "puz" ? (
          // Puzzles ustiga kursor olib borilsa (yoki Tab bilan fokus berilsa) 5 ta sahifa menyusi ochiladi
          <div key={key} className="sb-fly-wrap">
            <Link to={path} className={`sb-link${active(path)}`} aria-haspopup="menu" onClick={(e) => e.currentTarget.blur()}><i>{icon}</i><span>{label}</span></Link>
            <div className="sb-fly" role="menu" aria-label="Puzzles">
              {PUZZLE_TABS.map(([to, name, ic]) => <Link key={to} to={to} role="menuitem" className="sb-fly-item" onClick={(e) => e.currentTarget.blur()}><i>{ic}</i><span>{name}</span></Link>)}
            </div>
          </div>
        ) : (
          <Link key={key} to={path} className={`sb-link${active(path)}`}><i>{icon}</i><span>{label}</span></Link>
        ))}
        {user ? (
          <>
            <button type="button" className={`sb-link sb-more${more ? " open" : ""}`} onClick={() => setMore((v) => !v)} aria-expanded={more}><i>{more ? "⌃" : "⌄"}</i><span>{more ? "Less" : "More"}</span></button>
            {more && MORE.map(([icon, label, path]) => <Link key={path} to={path} className={`sb-link sub${active(path)}`}><i>{icon}</i><span>{label}</span></Link>)}
          </>
        ) : (
          <>
            <Link to="/bots" className={`sb-link${active("/bots")}`}><i>🤖</i><span>Train</span></Link>
            <Link to="/leaderboard" className={`sb-link${active("/leaderboard")}`}><i>🏆</i><span>Community</span></Link>
            <button type="button" className={`sb-link sb-more${more ? " open" : ""}`} onClick={() => setMore((v) => !v)} aria-expanded={more}><i>⋯</i><span>Other</span></button>
            {more && <><Link to="/friends" className="sb-link sub"><i>👥</i><span>Friends</span></Link><Link to="/learn" className="sb-link sub"><i>📚</i><span>Lessons</span></Link></>}
          </>
        )}
      </nav>

      <div className="sb-bottom">
        <Link to={user ? "/friends" : "/login"} className="sb-link sb-search"><i>🔍</i><span>Search</span></Link>
        {user ? (
          <>
            <Link to={`/profile/${user.id}`} className="sb-me"><span className="sb-me-av">{user.avatar ? <img src={assetUrl(user.avatar)} alt="" /> : user.username[0].toUpperCase()}</span><b>{user.username}</b></Link>
            <div className="sb-icons">
              <Link to="/friends" className="sb-icon" aria-label="Friends" title="Friends">👥</Link>
              <IconButton label="Messages" icon="✉" badge={user.unreadMessages || 0} open={pop === "mail"} onToggle={(v) => setPop(v ? "mail" : null)}>
                <MessagesPopup onClose={close} />
              </IconButton>
              <IconButton label="Notifications" icon="🔔" open={pop === "bell"} onToggle={(v) => setPop(v ? "bell" : null)}>
                <div className="sb-pop sb-pop-small"><p className="sb-empty">You're all caught up.</p></div>
              </IconButton>
              <IconButton label="Settings" icon="⚙" open={pop === "gear"} onToggle={(v) => setPop(v ? "gear" : null)}>
                <div className="sb-pop sb-pop-small sb-menu">
                  <button type="button" onClick={() => { close(); navigate(`/profile/${user.id}`); }}>Profile & settings</button>
                  <button type="button" onClick={() => { close(); onLogout(); }}>Log out</button>
                </div>
              </IconButton>
            </div>
          </>
        ) : (
          <div className="sb-guest">
            <Link to="/register" className="sb-btn green">Sign Up</Link>
            <Link to="/login" className="sb-btn dark">Log In</Link>
          </div>
        )}
      </div>
    </aside>
  );
}

import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { clearToken, getMe, getToken, setToken } from "./api";
import Sidebar from "./components/Sidebar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Onboarding from "./pages/Onboarding";
import Messages from "./pages/Messages";
import Game from "./pages/Game";
import Leaderboard from "./pages/Leaderboard";
import PuzzlesHome from "./pages/puzzles/PuzzlesHome";
import DailyPuzzle from "./pages/puzzles/DailyPuzzle";
import PuzzleRush from "./pages/puzzles/PuzzleRush";
import ComingSoon from "./pages/puzzles/ComingSoon";
import Learn from "./pages/Learn";
import LessonDetail from "./pages/LessonDetail";
import Bots from "./pages/Bots";
import Friends from "./pages/Friends";
import Profile from "./pages/Profile";

// Komponent App ICHIDA e'lon qilinmasligi shart: aks holda har bir setUser() da yangi komponent turi yaratilib,
// butun sahifa (jumladan davom etayotgan o'yin) qayta o'rnatilardi va holat yo'qolardi.
function Protected({ user, loggedOut, children }) {
  const location = useLocation();
  if (!user && loggedOut) return <Navigate to="/" replace />; // o'zi chiqib ketgan bo'lsa — landing'ga, login'ga emas
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  // Ro'yxatdan o'tib, onboarding'ni tugatmagan foydalanuvchi savollarga qaytariladi.
  if (user.onboarded === false) return <Navigate to="/onboarding" replace />;
  return children;
}

const FULLSCREEN = ["/login", "/register", "/onboarding"];

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loggedOut, setLoggedOut] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) { setLoading(false); return; }
    getMe(token).then((d) => setUser(d.user)).catch(() => clearToken()).finally(() => setLoading(false));
  }, []);

  const logout = useCallback(() => { clearToken(); setLoggedOut(true); setUser(null); navigate("/", { replace: true }); }, [navigate]);

  // Token eskirsa (401) foydalanuvchi avtomatik chiqariladi.
  useEffect(() => {
    window.addEventListener("auth:expired", logout);
    return () => window.removeEventListener("auth:expired", logout);
  }, [logout]);

  // Kirish/ro'yxatdan o'tishdan keyin: yangi hisob -> onboarding, aks holda kelgan sahifaga.
  function handleAuth(data, next) {
    setToken(data.token); setUser(data.user); setLoggedOut(false);
    const from = location.state?.from;
    navigate(data.user.onboarded === false ? "/onboarding" : next || from || "/", { replace: true });
  }

  if (loading) return <div className="loading">chess.go yuklanmoqda...</div>;

  if (FULLSCREEN.includes(location.pathname)) {
    return (
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login onAuth={handleAuth} />} />
        <Route path="/register" element={user ? <Navigate to={user.onboarded === false ? "/onboarding" : "/"} replace /> : <Register onAuth={handleAuth} />} />
        <Route path="/onboarding" element={<Onboarding user={user} setUser={setUser} />} />
      </Routes>
    );
  }

  const guard = (el) => <Protected user={user} loggedOut={loggedOut}>{el}</Protected>;
  return (
    <div className={`app-shell ${location.pathname.startsWith("/puzzles") ? "puzzle-mode" : ""}`}>
      <Sidebar user={user} onLogout={logout} />
      <div className="content-shell">
        <main className="page">
          <Routes>
            <Route path="/" element={user && user.onboarded === false ? <Navigate to="/onboarding" replace /> : <Home user={user} />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/auth" element={<Navigate to="/login" replace />} />
            <Route path="/play" element={guard(<Game user={user} setUser={setUser} />)} />
            <Route path="/bots" element={guard(<Bots />)} />
            <Route path="/puzzles" element={guard(<PuzzlesHome setUser={setUser} />)} />
            <Route path="/puzzles/daily" element={guard(<DailyPuzzle setUser={setUser} />)} />
            <Route path="/puzzles/rush" element={guard(<PuzzleRush setUser={setUser} />)} />
            <Route path="/puzzles/battle" element={guard(<ComingSoon page="battle" />)} />
            <Route path="/puzzles/custom" element={guard(<ComingSoon page="custom" />)} />
            <Route path="/learn" element={guard(<Learn user={user} />)} />
            <Route path="/learn/:lessonId" element={guard(<LessonDetail user={user} />)} />
            <Route path="/friends" element={guard(<Friends user={user} setUser={setUser} />)} />
            <Route path="/messages" element={guard(<Messages user={user} setUser={setUser} />)} />
            <Route path="/messages/:sender" element={guard(<Messages user={user} setUser={setUser} />)} />
            <Route path="/leaderboard" element={<Leaderboard currentUser={user} />} />
            <Route path="/profile/:id" element={<Profile currentUser={user} setUser={setUser} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="footer">© 2026 chess.go <span>Play. Think. Improve.</span></footer>
      </div>
    </div>
  );
}

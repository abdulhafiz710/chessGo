const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const TOKEN_KEY = "chess_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function request(url, { auth = false, token, headers, ...options } = {}) {
  const bearer = token || (auth ? getToken() : null);
  const isGet = !options.method || options.method === "GET";
  let response;
  // Server bir lahzaga qayta ishga tushayotgan bo'lishi mumkin: faqat xavfsiz (GET) so'rovlar 3 marta qayta uriniladi.
  for (let attempt = 0; ; attempt++) {
    try {
      response = await fetch(`${API}${url}`, {
        ...options,
        headers: { "Content-Type": "application/json", ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}), ...(headers || {}) }
      });
      break;
    } catch {
      if (!isGet || attempt >= 3) {
        throw new Error(`Serverga ulanib bo'lmadi (${API}). Backend papkasida "npm run dev" ishlayotganini tekshiring — brauzerda ${API}/health ochilishi kerak.`);
      }
      await sleep(500 * (attempt + 1));
    }
  }

  const isJson = (response.headers.get("content-type") || "").includes("application/json");
  const rawBody = isJson ? "" : await response.text();
  const data = isJson ? await response.json() : { message: rawBody };

  if (!response.ok) {
    // Old backend instances often return Express' HTML "Cannot GET" page.
    // Keep the UI readable and explain how to resolve the stale-server mismatch.
    if (!isJson && /Cannot GET .*\/api\/(puzzles|rush)\//i.test(rawBody)) {
      throw new Error("Jumboqlar API topilmadi. Ehtimol eski backend ishlayapti: backend terminalida Ctrl+C bosing, keyin backend papkasida npm run dev buyrug‘ini qayta ishga tushiring.");
    }
    // Token eskirgan bo'lsa ilova foydalanuvchini tizimdan chiqaradi.
    if (response.status === 401 && bearer) window.dispatchEvent(new Event("auth:expired"));
    throw new Error(data.message || "Xatolik yuz berdi");
  }
  return data;
}

const post = (url, body, auth = true) => request(url, { method: "POST", auth, body: body ? JSON.stringify(body) : undefined });

export const signup = (payload) => post("/auth/signup", payload, false);
export const login = (payload) => post("/auth/login", payload, false);
export const getMe = (token) => request("/auth/me", { token });
export const updateProfile = (payload) => request("/profile", { method: "PUT", auth: true, body: JSON.stringify(payload) });
export const searchUsers = (q) => request(`/users/search?q=${encodeURIComponent(q)}`, { auth: true });
export const getUser = (id) => request(`/users/${id}`, { auth: true });
export const getUserGames = (id) => request(`/users/${id}/games`);
export const toggleFriend = (id) => post(`/users/${id}/friend`);
export const getFriends = () => request("/friends", { auth: true });
export const getLeaderboard = () => request("/leaderboard");

// O'yin sessiyasi: natija serverda yurishlarni qayta o'ynab tekshiriladi.
export const startGame = (payload) => post("/games/start", payload);
export const finishGame = (gameId, payload) => post(`/games/${gameId}/finish`, payload);

// Ro'yxatdan o'tish: tekshiruvlar, takliflar, Google/Apple, onboarding, xabarlar
export const getAuthConfig = () => request("/auth/config");
export const checkUsername = (u) => request(`/auth/check-username?u=${encodeURIComponent(u)}`);
export const checkEmail = (e) => request(`/auth/check-email?e=${encodeURIComponent(e)}`);
export const suggestUsernames = () => request("/auth/suggest-usernames");
export const oauthLogin = (provider, credential) => post("/auth/oauth", { provider, credential }, false);
export const oauthSignup = (provider, credential, username) => post("/auth/oauth/signup", { provider, credential, username }, false);
export const saveOnboarding = (payload) => request("/onboarding", { method: "PUT", auth: true, body: JSON.stringify(payload) });
export const getMessages = () => request("/messages", { auth: true });
export const messageAction = (id, action) => post(`/messages/${id}/${action}`); // read | archive | unarchive

// Profil rasmi: yuklangan rasmlar backend'da saqlanadi ("/uploads/..."), shuning uchun to'liq manzilga aylantiriladi.
const ORIGIN = API.replace(/\/api\/?$/, "");
export const assetUrl = (p) => (!p ? "" : /^https?:\/\//i.test(p) ? p : ORIGIN + p);
export const uploadAvatar = (image) => request("/profile/avatar", { method: "PUT", auth: true, body: JSON.stringify({ image }) });
export const deleteAvatar = () => request("/profile/avatar", { method: "DELETE", auth: true });

// Jumboqlar: barcha tekshiruv va ball hisobi serverda; klient faqat yurishni yuboradi.
export const getPuzzleOverview = () => request("/puzzles/overview", { auth: true });
export const startPuzzle = (kind, index) => post("/puzzles/start", { kind, index });
export const puzzleMove = (attemptId, move) => post(`/puzzles/attempts/${attemptId}/move`, { move });
export const skipPuzzle = (attemptId) => post(`/puzzles/attempts/${attemptId}/skip`);
export const startRush = (mode, minutes) => post("/rush/start", { mode, minutes });
export const rushMove = (runId, move) => post(`/rush/${runId}/move`, { move });
export const finishRush = (runId) => post(`/rush/${runId}/finish`);
export const getRushLeaderboard = (mode) => request(`/rush/leaderboard?mode=${mode}`, { auth: true });

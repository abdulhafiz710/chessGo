import { useState } from "react";
import { Link } from "react-router-dom";
import { login, oauthLogin } from "../api";
import { AuthLayout, OAuthButtons } from "../components/AuthUI";

export default function Login({ onAuth }) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setError("");
    if (!identifier.trim() || !password) return setError("Enter your username or email and password.");
    setBusy(true);
    try { onAuth(await login({ identifier: identifier.trim(), password })); }
    catch (err) { setError(err.message); setBusy(false); }
  }
  async function onCredential(provider, credential) {
    const d = await oauthLogin(provider, credential);
    if (d.exists) onAuth(d);
    else setError(`No chess.go account uses ${d.email} yet. Sign up first.`);
  }

  return (
    <AuthLayout>
      <form className="au-stack" onSubmit={submit} noValidate>
        <h1 className="au-title">Log In</h1>
        <label className="au-field"><span className="au-ic">👤</span>
          <input autoFocus autoComplete="username" placeholder="Username or Email" value={identifier} onChange={(e) => { setIdentifier(e.target.value); setError(""); }} />
        </label>
        <label className="au-field"><span className="au-ic">🔒</span>
          <input type={showPw ? "text" : "password"} autoComplete="current-password" placeholder="Password" value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }} />
          <button type="button" className="au-eye" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"}>{showPw ? "🙈" : "👁"}</button>
        </label>
        {error && <div className="au-error">{error}</div>}
        <button type="submit" className="au-btn green" disabled={busy}>{busy ? <i className="au-spin" /> : "Log In"}</button>
        <div className="au-or"><span>OR</span></div>
        <OAuthButtons onCredential={onCredential} onError={setError} verb="Log in" />
        <p className="au-alt">New to chess.go? <Link to="/register">Sign Up</Link></p>
      </form>
    </AuthLayout>
  );
}

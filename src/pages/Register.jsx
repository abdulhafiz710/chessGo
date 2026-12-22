import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { checkEmail, checkUsername, oauthLogin, oauthSignup, signup, suggestUsernames } from "../api";
import { AuthLayout, OAuthButtons } from "../components/AuthUI";
import Piece from "../components/Piece";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[A-Za-z0-9_.-]{3,20}$/;

export default function Register({ onAuth }) {
  const [step, setStep] = useState("method"); // method | email | username
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [provider, setProvider] = useState("email");
  const [credential, setCredential] = useState(null);
  const [username, setUsername] = useState("");
  const [avail, setAvail] = useState("idle"); // idle | checking | ok | taken | format
  const [names, setNames] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);

  // Username mavjudligi: yozishni to'xtatgandan 400 ms keyin tekshiriladi; eski javoblar e'tiborsiz qoldiriladi.
  useEffect(() => {
    if (step !== "username") return undefined;
    const name = username.trim();
    if (!name) { setAvail("idle"); return undefined; }
    if (!USERNAME_RE.test(name)) { setAvail("format"); return undefined; }
    setAvail("checking");
    const my = ++seq.current;
    const t = setTimeout(() => {
      checkUsername(name).then((d) => { if (my === seq.current) setAvail(d.available ? "ok" : "taken"); }).catch(() => { if (my === seq.current) setAvail("idle"); });
    }, 400);
    return () => clearTimeout(t);
  }, [username, step]);

  useEffect(() => { if (step === "username") suggestUsernames().then((d) => setNames(d.names)).catch(() => {}); }, [step]);

  async function submitEmail(e) {
    e.preventDefault(); setError("");
    if (!EMAIL_RE.test(email.trim())) return setError("Please enter a valid email address.");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    setBusy(true);
    try {
      const d = await checkEmail(email.trim());
      if (!d.available) setError("An account with this email already exists. Try logging in instead.");
      else { setProvider("email"); setStep("username"); }
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  // Google/Apple: hisob bo'lsa darhol kiradi, bo'lmasa username tanlashga o'tadi.
  async function onCredential(prov, cred) {
    setError("");
    const d = await oauthLogin(prov, cred);
    if (d.exists) return onAuth(d);
    setProvider(prov); setCredential(cred); setEmail(d.email); setStep("username");
  }

  async function finish() {
    setBusy(true); setError("");
    try {
      const name = username.trim();
      const d = provider === "email" ? await signup({ username: name, email: email.trim(), password }) : await oauthSignup(provider, credential, name);
      onAuth(d, "/onboarding");
    } catch (err) { setError(err.message); setBusy(false); }
  }

  const back = step === "username" ? () => { setStep(provider === "email" ? "email" : "method"); setError(""); }
    : step === "email" ? () => { setStep("method"); setError(""); } : undefined;
  const msg = { ok: ["good", "Nice! That username is available."], taken: ["bad", "Sorry, that username is taken."], format: ["bad", "Use 3–20 letters, numbers, _ . or -"] }[avail];

  return (
    <AuthLayout onBack={back}>
      {step === "method" && (
        <>
          <h1 className="au-title">Create Your chess.go Account</h1>
          <div className="au-art" aria-hidden="true">
            <div className="au-art-board"><Piece type="n" color="w" /><Piece type="k" color="b" /><Piece type="q" color="w" /></div>
          </div>
          <div className="au-stack">
            <button type="button" className="au-btn green" onClick={() => { setError(""); setStep("email"); }}>Continue with Email</button>
            <div className="au-or"><span>OR</span></div>
            <OAuthButtons onCredential={onCredential} onError={setError} />
            {error && <div className="au-error">{error}</div>}
            <p className="au-alt">Already have an account? <Link to="/login">Log In</Link></p>
          </div>
        </>
      )}

      {step === "email" && (
        <form className="au-stack" onSubmit={submitEmail} noValidate>
          <h1 className="au-title">Enter your email</h1>
          <label className="au-field"><span className="au-ic">✉</span>
            <input type="email" autoFocus autoComplete="email" placeholder="Email" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} />
          </label>
          <label className="au-field"><span className="au-ic">🔒</span>
            <input type={showPw ? "text" : "password"} autoComplete="new-password" placeholder="Password (8+ characters)" value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }} />
            <button type="button" className="au-eye" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"}>{showPw ? "🙈" : "👁"}</button>
          </label>
          {error && <div className="au-error">{error}</div>}
          <button type="submit" className="au-btn green" disabled={busy}>{busy ? <i className="au-spin" /> : "Continue"}</button>
        </form>
      )}

      {step === "username" && (
        <div className="au-stack">
          <div className="au-chip" title={email}><i className="au-check">✓</i><span className="au-chip-ic">{provider === "google" ? "G" : provider === "apple" ? "" : "✉"}</span><span>{email}</span></div>
          <h1 className="au-title sm">Choose a Username</h1>
          <p className="au-sub">You can change this later</p>
          <label className={`au-field${avail === "ok" ? " good" : avail === "taken" || avail === "format" ? " bad" : ""}`}><span className="au-ic">👤</span>
            <input autoFocus autoComplete="username" placeholder="Username" maxLength={20} value={username} onChange={(e) => { setUsername(e.target.value.replace(/\s/g, "")); setError(""); }} />
            {avail === "checking" && <i className="au-spin small" aria-label="Checking" />}
            {avail === "ok" && <span className="au-mark good" aria-label="Available">✓</span>}
            {(avail === "taken" || avail === "format") && <span className="au-mark bad" aria-label="Not available">✕</span>}
          </label>
          <p className={`au-hint ${msg ? msg[0] : ""}`} aria-live="polite">{msg ? msg[1] : "\u00a0"}</p>
          {names.length > 0 && (
            <div className="au-suggest">
              <p>Not sure? Try one of these:</p>
              <div>{names.map((n) => <button type="button" key={n} onClick={() => setUsername(n)}>{n}</button>)}</div>
            </div>
          )}
          {error && <div className="au-error">{error}</div>}
          <p className="au-terms">I accept the site <u>Terms of Service</u> and agree to the <u>Privacy Policy</u>.</p>
          <button type="button" className="au-btn green" disabled={avail !== "ok" || busy} onClick={finish}>{busy ? <i className="au-spin" /> : "Continue"}</button>
        </div>
      )}
    </AuthLayout>
  );
}

import React, { useState } from "react";

const Eye = ({ off }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
       strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="M3 3l18 18" />}
  </svg>
);

function PasswordField({ label, value, onChange, autoComplete, placeholder }) {
  const [show, setShow] = useState(false);
  return (
    <label>
      <span className="mono">{label}</span>
      <div className="pw">
        <input type={show ? "text" : "password"} required minLength={6} value={value}
               autoComplete={autoComplete} placeholder={placeholder}
               onChange={(e) => onChange(e.target.value)} />
        <button type="button" className="eye" onClick={() => setShow((s) => !s)}
                aria-label={show ? "Hide password" : "Show password"} title={show ? "Hide password" : "Show password"}>
          <Eye off={show} />
        </button>
      </div>
    </label>
  );
}

// mode: "signin" | "signup" | "forgot" | "recovery"
export default function AuthPage({ recovery, signIn, signUp, forgotPassword, updatePassword }) {
  const [mode, setMode] = useState(recovery ? "recovery" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { error } | { info }

  const needsConfirm = mode === "signup" || mode === "recovery";
  const mismatch = needsConfirm && confirm.length > 0 && confirm !== password;
  const go = (m) => { setMode(m); setMsg(null); setPassword(""); setConfirm(""); };

  async function submit(e) {
    e.preventDefault();
    setMsg(null);
    if (mode !== "forgot" && password.length < 6) return setMsg({ error: "Password must be at least 6 characters." });
    if (needsConfirm && password !== confirm) return setMsg({ error: "Passwords don't match." });
    setBusy(true);
    let res;
    if (mode === "signin") res = await signIn(email.trim(), password);
    else if (mode === "signup") res = await signUp(email.trim(), password);
    else if (mode === "forgot") res = await forgotPassword(email.trim());
    else res = await updatePassword(password);
    setBusy(false);
    setMsg(res);
    if (res.info && mode === "signup") { setMode("signin"); setConfirm(""); }
  }

  const title = { signin: "Welcome back", signup: "Create your account", forgot: "Reset your password", recovery: "Set a new password" }[mode];
  const cta = { signin: "Sign in", signup: "Create account", forgot: "Send reset link", recovery: "Save new password" }[mode];

  return (
    <main className="auth">
      <div className="auth-brand">
        <div className="kicker mono">SDE-1 · Product companies</div>
        <div className="big60 auth-60">60</div>
        <div className="days">DAYS</div>
        <p className="sub">Track every problem, build your streak,<br /><b>and never lose your progress.</b></p>
      </div>

      <form className="auth-card" onSubmit={submit}>
        <div className="mono auth-at">@dsa-track</div>
        <h2>{title}</h2>

        {mode !== "recovery" && (
          <label>
            <span className="mono">Email</span>
            <input type="email" required autoComplete="email" value={email}
                   onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
        )}
        {mode !== "forgot" && (
          <PasswordField label={mode === "recovery" ? "New password" : "Password"} value={password}
                         onChange={setPassword} placeholder="At least 6 characters"
                         autoComplete={mode === "signin" ? "current-password" : "new-password"} />
        )}
        {needsConfirm && (
          <>
            <PasswordField label="Confirm password" value={confirm} onChange={setConfirm}
                           placeholder="Re-enter your password" autoComplete="new-password" />
            {mismatch && <p className="auth-msg err">Passwords don't match.</p>}
            {confirm && !mismatch && <p className="auth-msg ok">Passwords match ✓</p>}
          </>
        )}

        {msg?.error && <p className="auth-msg err">{msg.error}</p>}
        {msg?.info && <p className="auth-msg ok">{msg.info}</p>}

        <button className="btn" disabled={busy}>{busy ? "Please wait…" : cta + " →"}</button>

        <div className="auth-links">
          {mode === "signin" && <>
            <button type="button" onClick={() => go("signup")}>New here? Create an account</button>
            <button type="button" onClick={() => go("forgot")}>Forgot password?</button>
          </>}
          {mode === "signup" && <button type="button" onClick={() => go("signin")}>Already have an account? Sign in</button>}
          {mode === "forgot" && <button type="button" onClick={() => go("signin")}>← Back to sign in</button>}
        </div>
      </form>
    </main>
  );
}

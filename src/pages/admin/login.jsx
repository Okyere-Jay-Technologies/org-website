/**
 * Admin login page with email/password sign-in, safe redirect validation,
 * and integrated forgot-password recovery flow.
 */
import { useRouter } from "next/router";
import { useState } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Logo from "@/components/ui/Logo";
import { safeNextPath } from "@/lib/safe-helpers";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AdminLogin() {
  const router = useRouter();
  const [mode, setMode] = useState("login"); // login | forgot
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const supabase = getSupabaseBrowserClient();

  if (!supabase) {
    return (
      <main className="ojt-admin-login">
        <div className="ojt-admin-login__card">
          <Logo />
          <h1>CMS not configured</h1>
          <p>
            Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in your
            environment to enable the admin area.
          </p>
        </div>
      </main>
    );
  }

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    const target = safeNextPath(router.query?.next, "/admin");
    window.location.href = target;
  }

  async function handleForgot(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setNotice(data.message || "If an account exists, a reset link has been sent.");
      else setError(data.error || "Could not process password reset request.");
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  }

  return (
    <main className="ojt-admin-login">
      <div className="ojt-admin-login__card">
        <Logo />
        <h1 className="ojt-admin-login__title">{mode === "login" ? "Admin login" : "Reset password"}</h1>
        {mode === "login" ? (
          <form onSubmit={handleLogin} noValidate className="ojt-contact-form">
            {router.query?.reason === "idle" && (
              <p role="status" className="ojt-cms-success">You were signed out after 30 minutes without activity. Please sign in again.</p>
            )}
            <div className="ojt-field">
              <label htmlFor="email" className="ojt-field__label">Email</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required disabled={loading} />
            </div>
            <div className="ojt-field">
              <label htmlFor="password" className="ojt-field__label">Password</label>
              <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required disabled={loading} />
            </div>
            {error && <p className="ojt-form-error" role="alert"><Icon name="alertCircle" size={16} /> {error}</p>}
            <Button type="submit" size="lg" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</Button>
            <button type="button" className="ojt-cms-link" onClick={() => { setMode("forgot"); setError(""); setNotice(""); }}>
              Forgot password?
            </button>
          </form>
        ) : (
          <form onSubmit={handleForgot} noValidate className="ojt-contact-form">
            <div className="ojt-field">
              <label htmlFor="reset-email" className="ojt-field__label">Account email</label>
              <input id="reset-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required disabled={loading} />
            </div>
            {notice && <p role="status" className="ojt-cms-success">{notice}</p>}
            {error && <p className="ojt-form-error" role="alert"><Icon name="alertCircle" size={16} /> {error}</p>}
            <Button type="submit" size="lg" disabled={loading}>{loading ? "Sending…" : "Send reset link"}</Button>
            <button type="button" className="ojt-cms-link" onClick={() => { setMode("login"); setError(""); setNotice(""); }}>
              Back to sign in
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

AdminLogin.layout = "none";

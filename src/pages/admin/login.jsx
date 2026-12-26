/**
 * Admin login page. Email + password via Supabase Auth.
 * Shows a "CMS not configured" message when Supabase env vars are not set.
 */
import { useState } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Logo from "@/components/ui/Logo";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const supabase = getSupabaseBrowserClient();

  if (!supabase) {
    return (
      <main className="ojt-admin-login">
        <div className="ojt-admin-login__card">
          <Logo />
          <h1>CMS not configured</h1>
          <p>Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in your environment to enable the admin area.</p>
        </div>
      </main>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) {
      setError(err.message);
      setLoading(false);
    } else {
      window.location.href = "/admin";
    }
  }

  return (
    <main className="ojt-admin-login">
      <div className="ojt-admin-login__card">
        <Logo />
        <h1 className="ojt-admin-login__title">Admin login</h1>
        <form onSubmit={handleSubmit} noValidate className="ojt-contact-form">
          <div className="ojt-field">
            <label htmlFor="email" className="ojt-field__label">Email</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required disabled={loading} />
          </div>
          <div className="ojt-field">
            <label htmlFor="password" className="ojt-field__label">Password</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required disabled={loading} />
          </div>
          {error && (
            <p className="ojt-form-error" role="alert">
              <Icon name="alertCircle" size={16} /> {error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</Button>
        </form>
      </div>
    </main>
  );
}

AdminLogin.layout = "none";

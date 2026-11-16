"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loginAccount } from "../actions";

export default function LoginPage() {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();

  async function submitLogin(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setMessage("");
    try {
      const result = await loginAccount(form);
      if (result.error) {
        setMessage(result.error);
        setSubmitting(false);
        return;
      }
      router.replace("/admin");
    } catch (error) {
      console.error("Login action failed:", error);
      setMessage("Could not reach the server. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <header className="login-header">
        <Link className="logo" href="/" aria-label="City-Care Medical Clinic home">
          <img src="/Images/Citymedicare.png" alt="City-Care Medical Clinic" />
        </Link>
        <button
          className="login-menu-toggle"
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-controls="login-navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {menuOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
          </svg>
        </button>
        <nav id="login-navigation" className={`login-nav${menuOpen ? " open" : ""}`} aria-label="Main navigation">
          {[["Home", "/#home"], ["About", "/#about"], ["Doctors", "/#doctors"], ["Services", "/#services"], ["Contact us", "/#contact"]].map(([label, href]) => (
            <Link href={href} key={href} onClick={() => setMenuOpen(false)}>{label}</Link>
          ))}
          <Link className="login-nav-current" href="/login" aria-current="page" onClick={() => setMenuOpen(false)}>Login</Link>
        </nav>
      </header>
      <main id="login">
        <div className="lbox">
          <h1>City-Care Medical Clinic</h1>
          <h2>Staff login</h2>
          <p>Sign in to open the clinic dashboard.</p>
          <form onSubmit={submitLogin} aria-busy={submitting}>
            <label htmlFor="username">Username</label>
            <input id="username" name="username" autoComplete="username" autoFocus required />
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required />
            <div className={`err${message ? " failure" : ""}`} role="alert">{message}</div>
            <button className="btn login-submit" type="submit" disabled={submitting}>{submitting ? "Signing in…" : "Sign in"}</button>
          </form>
          <p className="login-access-note">Staff access only.</p>
        </div>
      </main>
      <footer className="login-footer">
        <p>© 2026 City-Care Medical Clinic. All rights reserved.</p>
        <p>Powered by Dheraj Kirshan</p>
      </footer>
      {submitting && (
        <div className="site-loader login-submit-loader" role="status" aria-live="polite" aria-label="Signing in">
          <div className="site-loader-content">
            <span className="site-loader-spinner" aria-hidden="true"><span /></span>
            <span className="site-loader-name">City-Care</span>
            <span className="site-loader-caption">Signing you in securely…</span>
          </div>
        </div>
      )}
    </div>
  );
}

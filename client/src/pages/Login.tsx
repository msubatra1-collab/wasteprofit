import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, ArrowRight, CheckCircle2, LoaderCircle, Recycle, ShieldCheck } from "lucide-react";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";

export default function Login() {
  const auth = useAuth();
  const [, setLocation] = useLocation();
  const [error, setError] = useState("");
  const [demoName, setDemoName] = useState("");
  const [demoEmail, setDemoEmail] = useState("");
  const [demoUser, setDemoUser] = useState<{ name: string; email: string } | null>(null);
  const localDemoAvailable = import.meta.env.DEV;

  useEffect(() => {
    if (!localDemoAvailable) return;
    try {
      const saved = sessionStorage.getItem("wastepro-local-demo-user");
      if (saved) setDemoUser(JSON.parse(saved));
    } catch {
      sessionStorage.removeItem("wastepro-local-demo-user");
    }
  }, [localDemoAvailable]);

  function handleDemoLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = demoName.trim();
    const email = demoEmail.trim().toLowerCase();
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter your name and a valid email address to start the local demo.");
      return;
    }
    const user = { name, email };
    sessionStorage.setItem("wastepro-local-demo-user", JSON.stringify(user));
    setDemoUser(user);
    setError("");
  }

  function handleDemoLogout() {
    sessionStorage.removeItem("wastepro-local-demo-user");
    setDemoUser(null);
  }

  function handleLogin() {
    setError("");
    try {
      startLogin();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign-in could not be started. Please try again.");
    }
  }

  async function handleLogout() {
    setError("");
    try {
      await auth.logout();
    } catch {
      setError("We could not end this session cleanly. Please retry.");
    }
  }

  return (
    <main className="login-page">
      <Link href="/" className="login-back"><ArrowLeft size={15} /> Back to WastePro</Link>
      <section className="login-card" aria-labelledby="login-title">
        <Link href="/" className="login-brand" aria-label="WastePro home"><span className="brand-mark"><Recycle size={21}/><i/></span><span>WASTE<span className="brand-light">PRO</span><small>AI · CIRCULAR VALUE</small></span></Link>
        <div className="login-orbit"><div className="login-orbit-ring"/><div className="login-orbit-core"><Recycle size={32}/></div><span className="login-orbit-dot dot-one"/><span className="login-orbit-dot dot-two"/></div>
        <p className="eyebrow"><span className="pulse-dot"/> YOUR CIRCULAR WORKSPACE</p>
        <h1 id="login-title">Sign in to<br/><em>WastePro AI.</em></h1>
        <p className="login-copy">Continue to your WastePro workspace with secure Manus authentication. Local VS Code development also includes a clearly marked demo session.</p>
        {demoUser ? <>
          <div className="login-status logged-in"><CheckCircle2 size={18}/><span>Local demo signed in as {demoUser.name}</span></div>
          <button className="button button-lime login-submit" onClick={() => setLocation("/")}>Continue to WastePro <ArrowRight size={16}/></button>
          <button className="login-secondary" onClick={handleDemoLogout}>End local demo session</button>
        </> : auth.loading ? <div className="login-status"><LoaderCircle className="login-spinner" size={18}/> Checking your session…</div> : auth.isAuthenticated ? <>
          <div className="login-status logged-in"><CheckCircle2 size={18}/><span>Signed in{auth.user?.name ? ` as ${auth.user.name}` : ""}</span></div>
          <button className="button button-lime login-submit" onClick={() => setLocation("/")}>Continue to WastePro <ArrowRight size={16}/></button>
          <button className="login-secondary" onClick={handleLogout}>Sign out of this account</button>
        </> : <>
          <button className="button button-lime login-submit" onClick={handleLogin}>Continue with Manus <ArrowRight size={16}/></button>
          <div className="login-security"><ShieldCheck size={15}/> Secure sign-in · No password stored here</div>
          {localDemoAvailable && <form className="local-demo-form" onSubmit={handleDemoLogin}>
            <div className="demo-divider"><span>VS CODE DEVELOPMENT ONLY</span></div>
            <label>Your name<input autoComplete="name" required minLength={2} maxLength={80} value={demoName} onChange={event => setDemoName(event.target.value)} placeholder="Alex Morgan" /></label>
            <label>Email address<input autoComplete="email" type="email" required maxLength={254} value={demoEmail} onChange={event => setDemoEmail(event.target.value)} placeholder="alex@example.com" /></label>
            <button className="button button-ghost login-submit" type="submit">Start local demo session <ArrowRight size={16}/></button>
            <p className="demo-warning">Demo only: this session is stored in this browser tab and does not authenticate with the server.</p>
          </form>}
        </>}
        {error && <p className="login-error" role="alert">{error}</p>}
        <p className="login-terms">By continuing, you’ll be redirected to the secure authentication provider, then returned to WastePro AI.</p>
      </section>
      <footer className="login-footer">WASTE TODAY, WEALTH TOMORROW <span>·</span> WASTEPRO AI</footer>
    </main>
  );
}

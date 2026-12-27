import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Field } from '../components/ui.jsx';

const site = () => window.location.origin + window.location.pathname;
const titles = { login: 'Sign in', register: 'Create account', forgot: 'Reset password' };

export default function Login({ mode = 'login' }) {
  const { session } = useAuth();
  const [message, setMessage] = useState({});
  const [busy, setBusy] = useState(false);
  if (session) return <Navigate to="/dashboard" replace />;

  async function submit(e) {
    e.preventDefault();
    if (!supabase) return setMessage({ error: 'Sign-in is not set up yet. See the README.' });
    const { email, password, full_name, role } = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setMessage({});
    const { error } =
      mode === 'register' ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: site(), data: { full_name, role } } })
      : mode === 'forgot' ? await supabase.auth.resetPasswordForEmail(email, { redirectTo: site() + '?reset=1' })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMessage({ error: error.message });
    else if (mode !== 'login') setMessage({ ok: 'Check your email and open the link in this same browser.' });
  }

  return (
    <form key={mode} className="card narrow" onSubmit={submit}>
      <h1>{titles[mode]}</h1>
      {mode === 'register' && <>
        <Field label="Full name" name="full_name" autoComplete="name" />
        <label className="field">I am a
          <select name="role"><option value="student">Student</option><option value="teacher">Teacher</option><option value="parent">Parent</option></select>
        </label>
      </>}
      <Field label="Email" name="email" type="email" autoComplete="email" />
      {mode !== 'forgot' && <Field label="Password" name="password" type="password" minLength={mode === 'register' ? 8 : undefined} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />}
      {message.error && <p className="error" role="alert">{message.error}</p>}
      {message.ok && <p role="status">{message.ok}</p>}
      <Button disabled={busy}>{busy ? 'Please wait…' : titles[mode]}</Button>
      <p>{mode === 'login' ? <><Link to="/register">Create account</Link><br /><Link to="/forgot">Forgot password?</Link></> : <Link to="/login">Back to sign in</Link>}</p>
    </form>
  );
}

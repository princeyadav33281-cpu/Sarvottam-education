import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Field } from '../components/ui.jsx';

export default function UpdatePassword() {
  const { session, loading } = useAuth();
  const [error, setError] = useState('');
  const go = useNavigate();
  if (loading) return <p role="status">Loading…</p>;
  if (!session) return <p>This reset link is invalid or has expired. <Link to="/forgot">Request a new one</Link></p>;

  async function submit(e) {
    e.preventDefault();
    const { password } = Object.fromEntries(new FormData(e.currentTarget));
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return setError(error.message);
    window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    go('/dashboard');
  }

  return (
    <form className="card narrow" onSubmit={submit}>
      <h1>Set a new password</h1>
      <Field label="New password" name="password" type="password" minLength={8} autoComplete="new-password" />
      {error && <p className="error" role="alert">{error}</p>}
      <Button>Save password</Button>
    </form>
  );
}

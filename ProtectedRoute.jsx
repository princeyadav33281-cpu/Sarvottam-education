import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from './ui.jsx';
import { supabase } from '../lib/supabase.js';

// Screen guard only. The database policies are what protect the data.
export default function ProtectedRoute({ roles }) {
  const { session, profile, profileError, loading } = useAuth();
  if (loading) return <p role="status">Loading…</p>;
  if (!session) return <Navigate to="/login" replace />;
  const out = <Button onClick={() => supabase.auth.signOut()}>Sign out</Button>;
  if (!profile) return <><p role="alert">Could not load your profile: {profileError}</p>{out}</>;
  if (!profile.approved) return <><h1>Waiting for approval</h1><p>An admin needs to approve your account. Reload this page after that.</p>{out}</>;
  if (roles && !roles.includes(profile.role)) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(!supabase);
  const [state, setState] = useState({});
  const userId = session?.user.id;

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const reload = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    setState({ id: userId, profile: data, error: error?.message });
  }, [userId]);
  useEffect(() => { reload(); }, [reload]);

  const current = userId && state.id === userId;
  const value = {
    session, reload,
    profile: current ? state.profile : null,
    profileError: current ? state.error : null,
    loading: !ready || Boolean(userId && !current),
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

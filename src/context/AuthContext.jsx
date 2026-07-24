import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [orgChecked, setOrgChecked] = useState(false);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Load the signed-in user's profile + their organization (multi-tenant scope).
  // Exposed as a callback so onboarding can re-run it once a workspace is created.
  const loadWorkspace = useCallback(async () => {
    if (!session?.user) {
      setProfile(null);
      setOrg(null);
      setOrgChecked(false);
      return;
    }
    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle();
    setProfile(prof);

    const { data: mem } = await supabase
      .from('memberships')
      .select('role, org_id, organizations ( id, name, slug )')
      .limit(1)
      .maybeSingle();
    setOrg(mem?.organizations ? { ...mem.organizations, role: mem.role } : null);
    setOrgChecked(true);
  }, [session]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    org,
    loading,
    // A signed-in user who has finished the workspace lookup but belongs to no
    // organization needs to create one (white-label self-serve onboarding).
    needsOnboarding: !!session && orgChecked && !org,
    reloadWorkspace: loadWorkspace,
    signInWithEmail: (email) =>
      supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: window.location.origin },
      }),
    signOut: () => supabase.auth.signOut(),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

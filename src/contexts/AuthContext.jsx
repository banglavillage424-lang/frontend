import React, { createContext, useContext, useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

import { API_BASE } from '../config';

const supabaseUrl = window.__VITE_SUPABASE_URL__ || import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = window.__VITE_SUPABASE_ANON_KEY__ || import.meta.env.VITE_SUPABASE_ANON_KEY;

let supabase;
if (supabaseUrl && supabaseAnonKey) {
  supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { storage: localStorage },
  });
}

export { supabase };

const AuthContext = createContext(null);

const PERSISTENT_TOKEN_KEY = 'support_persistent_token';

// Module-level session cache so api.js can read the current session without
// re-asking supabase.auth.getSession() on every request (which caused lag).
let sessionRef = { value: null };
export const getSessionCache = () => sessionRef.value;

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [persistentToken, setPersistentToken] = useState(() => {
    try {
      return localStorage.getItem(PERSISTENT_TOKEN_KEY);
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let mounted = true;
    let timeoutId;

    const init = async () => {
      try {
        if (!supabase) {
          if (mounted) setLoading(false);
          return;
        }

        const timeoutPromise = new Promise((_, reject) => {
          timeoutId = setTimeout(() => {
            reject(new Error('Session restoration timed out'));
          }, 10000);
        });

        const { data } = await Promise.race([
          supabase.auth.getSession(),
          timeoutPromise,
        ]);

        if (mounted) {
          sessionRef.value = data.session ?? null;
          setSession(data.session);
          setAuthError(null);
        }
      } catch (error) {
        if (mounted) {
          console.error('[Auth] Session restoration failed:', error);
          setAuthError(error.message || 'Failed to restore session');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    init();

    let listener;
    if (supabase) {
      listener = supabase.auth.onAuthStateChange(async (event, session) => {
        if (mounted) {
          sessionRef.value = session ?? null;
          setSession(session);
          setAuthError(null);

          if (event === 'SIGNED_IN' && session?.access_token) {
            if (API_BASE) {
              try {
                const res = await fetch(`${API_BASE}/api/auth/session`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${session.access_token}`,
                  },
                  body: JSON.stringify({ token: session.access_token }),
                });
                if (res.ok) {
                  const data = await res.json();
                  if (data.persistentToken) {
                    setPersistentTokenValue(data.persistentToken);
                  }
                } else {
                  const text = await res.text();
                  console.error('[Auth] Backend session creation failed:', res.status, text);
                  setAuthError(text || `Backend session creation failed (${res.status})`);
                }
              } catch (error) {
                console.error('Auto-create persistent session failed:', error);
                setAuthError(error.message || 'Failed to create persistent session');
              }
            }
          }
          if (event === 'SIGNED_OUT') {
            sessionRef.value = null;
            setPersistentTokenValue(null);
          }
        }
      });
    }

    return () => {
      mounted = false;
      if (timeoutId) clearTimeout(timeoutId);
      if (listener?.subscription) {
        listener.subscription.unsubscribe();
      }
    };
  }, [retryCount]);

  const setPersistentTokenValue = (token) => {
    setPersistentToken(token);
    if (token) {
      try {
        localStorage.setItem(PERSISTENT_TOKEN_KEY, token);
      } catch {
        // Ignore storage errors
      }
    } else {
      try {
        localStorage.removeItem(PERSISTENT_TOKEN_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  };

  const retrySession = () => {
    setAuthError(null);
    setRetryCount((c) => c + 1);
  };

  const clearAuthError = () => {
    setAuthError(null);
  };

  const createPersistentSession = async () => {
    const token = session?.access_token || persistentToken;

    if (!token) {
      throw new Error('No auth token available');
    }

    const res = await fetch(`${API_BASE}/api/auth/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        ...(persistentToken && !session?.access_token ? { 'X-Persistent-Token': persistentToken } : {}),
      },
      body: JSON.stringify({ token }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || 'Failed to create persistent session');
    }

    const data = await res.json();
    if (data.persistentToken) {
      setPersistentTokenValue(data.persistentToken);
    }
    return data;
  };

  const loginWithGoogle = async () => {
    if (!supabase) throw new Error('Supabase not configured');
    
    const isProduction = window.location.hostname === 'frontend.banglavillage424.workers.dev';
    const redirectTo = isProduction
      ? 'https://frontend.banglavillage424.workers.dev/login'
      : `${window.location.origin}/login`;
    
    console.log('[Auth] Initiating Google OAuth with redirectTo:', redirectTo);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) {
      console.error('[Auth] Google OAuth initiation error:', error);
      throw error;
    }
  };

  const logout = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setPersistentTokenValue(null);

    // Also destroy persistent session on backend
    const token = persistentToken;
    if (token) {
      try {
        await fetch(`${API_BASE}/api/auth/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Persistent-Token': token,
          },
        });
      } catch {
        // Ignore logout errors
      }
    }
  };

  const value = {
    session,
    user: session?.user ?? null,
    persistentToken,
    loading,
    authError,
    loginWithGoogle,
    logout,
    createPersistentSession,
    setPersistentToken: setPersistentTokenValue,
    retrySession,
    clearAuthError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

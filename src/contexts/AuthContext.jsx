import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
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

let sessionRef = { value: null };
export const getSessionCache = () => sessionRef.value;
export const setSessionCache = (session) => {
  sessionRef.value = session;
};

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
  const [business, setBusiness] = useState(null);

  const hasAuthResult = useRef(false);

  useEffect(() => {
    let mounted = true;
    let timeoutId;

    const init = async () => {
      try {
        if (!supabase) {
          console.warn('[Auth] Supabase client is not configured');
          if (mounted) setLoading(false);
          return;
        }

        console.log('[Auth] Initializing: restoring session...');
        const timeoutPromise = new Promise((_, reject) => {
          timeoutId = setTimeout(() => {
            reject(new Error('Session restoration timed out'));
          }, 10000);
        });

        const { data } = await Promise.race([
          supabase.auth.getSession(),
          timeoutPromise,
        ]);

        if (mounted && !hasAuthResult.current) {
          console.log('[Auth] INITIAL_SESSION:', data.session ? 'FOUND' : 'NOT FOUND');
          if (data.session) {
            sessionRef.value = data.session;
            setSession(data.session);
          }
          setAuthError(null);
          console.log(
            '[Auth] session/user state after init:',
            data.session
              ? { hasSession: true, email: data.session.user?.email }
              : { hasSession: false, user: null }
          );
        } else if (mounted && hasAuthResult.current) {
          console.log('[Auth] Skipping init session update because onAuthStateChange already provided a result');
        }
      } catch (error) {
        if (mounted && !hasAuthResult.current) {
          console.error('[Auth] Session restoration failed:', error);
          setAuthError(error.message || 'Failed to restore session');
        } else if (mounted) {
          console.error('[Auth] Session restoration failed after listener result:', error);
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
          hasAuthResult.current = true;
          sessionRef.value = session ?? null;
          setSession(session ?? null);
          setAuthError(null);
          console.log(
            '[Auth]',
            event === 'SIGNED_IN' ? '[Auth] LOGIN success'
              : event === 'SIGNED_OUT' ? '[Auth] SIGNED_OUT'
              : event === 'TOKEN_REFRESHED' ? '[Auth] TOKEN_REFRESHED'
              : `[Auth] ${event}`,
            session ? 'FOUND' : 'NOT FOUND'
          );
          console.log(
            '[Auth] session/user state:',
            session
              ? { hasSession: true, email: session.user?.email }
              : { hasSession: false, user: null }
          );

          if (event === 'SIGNED_IN' && session?.access_token) {
            if (API_BASE) {
              try {
                console.log('[Auth] Creating persistent session on backend...');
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
                  console.log('[Auth] Persistent session created');
                } else {
                  const text = await res.text();
                  console.error('[Auth] Backend session creation failed:', res.status, text);
                  setAuthError(text || `Backend session creation failed (${res.status})`);
                }
              } catch (error) {
                console.error('[Auth] Backend session creation error:', error);
                setAuthError(error.message || 'Failed to create persistent session');
              }
            } else {
              console.log('[Auth] API_BASE is empty, skipping backend session creation');
            }
            fetchBusiness(session.access_token);
          }
          if (event === 'TOKEN_REFRESHED' && session?.access_token) {
            console.log('[Auth] Token refreshed, session cache updated');
          }
          if (event === 'SIGNED_OUT') {
            console.log('[Auth] User signed out');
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

  const fetchBusiness = async (accessToken) => {
    if (!API_BASE || !accessToken) return;
    try {
      const res = await fetch(`${API_BASE}/api/business`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setBusiness(data.data || null);
      } else {
        setBusiness(null);
      }
    } catch {
      setBusiness(null);
    }
  };

  const retrySession = () => {
    hasAuthResult.current = false;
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
    setBusiness(null);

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
    business,
    loginWithGoogle,
    logout,
    createPersistentSession,
    setPersistentToken: setPersistentTokenValue,
    retrySession,
    clearAuthError,
    fetchBusiness,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
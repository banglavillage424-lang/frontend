import React, { useEffect, useState } from 'react';
import { useAuth, supabase } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Login = () => {
  const { user, loading, loginWithGoogle, createPersistentSession, authError, clearAuthError, retrySession } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [supabaseMissing, setSupabaseMissing] = useState(!supabase);
  const [showPassword, setShowPassword] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendError, setResendError] = useState(null);

  useEffect(() => {
    console.log('[Login] Auth redirect check:', { user: !!user, loading, authenticated: !!user && !loading });
    if (user && !loading) {
      console.log('[Login] Redirecting to dashboard');
      navigate('/', { replace: true });
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (authError) {
      setError(authError);
    }
  }, [authError]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get('error') || params.get('error_description');
    const errorCode = params.get('error_code');
    if (oauthError || errorCode) {
      let message = oauthError || 'Authentication failed';
      try {
        if (oauthError) message = decodeURIComponent(oauthError);
      } catch {
        // ignore decode errors
      }
      setError(`OAuth error: ${message}${errorCode ? ` (${errorCode})` : ''}`);
    }
  }, []);

  const handleGoogleLogin = async () => {
    setError(null);
    clearAuthError();
    setIsConnecting(true);
    try {
      await loginWithGoogle();
    } catch (e) {
      setError(e.message || 'Google login failed');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setError(null);
    clearAuthError();
    setResendSuccess(false);
    setResendError(null);
    setIsConnecting(true);

    const formData = new FormData(e.target);
    const email = formData.get('email');
    const password = formData.get('password');

    if (!supabase) {
      setError('Supabase not configured');
      setIsConnecting(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (error.message === 'Invalid login credentials' || error.code === 'invalid_credentials') {
          throw new Error('Invalid email or password.');
        }
        if (error.message === 'Email not confirmed' || error.code === 'email_not_confirmed') {
          throw new Error('Please confirm your email address before signing in. Check your inbox for the confirmation email.');
        }
        throw error;
      }

      if (data.session) {
        try {
          await createPersistentSession();
        } catch (sessionError) {
          console.error('Failed to create persistent session:', sessionError);
        }
      }
    } catch (e) {
      setError(e.message || 'Email login failed');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleResendConfirmation = async () => {
    setResendError(null);
    setResendSuccess(false);
    setIsResending(true);

    try {
      const emailInput = document.querySelector('input[name="email"]');
      const emailValue = emailInput?.value?.trim() || '';

      if (!emailValue) {
        setResendError('Please enter your email address above.');
        setIsResending(false);
        return;
      }

      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: emailValue,
      });

      if (error) throw error;

      setResendSuccess(true);
    } catch (e) {
      setResendError(e.message || 'Failed to resend confirmation email. Please try again.');
    } finally {
      setIsResending(false);
    }
  };

  const handleRetry = () => {
    setError(null);
    clearAuthError();
    setResendSuccess(false);
    setResendError(null);
    retrySession();
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Support AI</h1>
          <p className="text-gray-600 mb-8">Sign in to access your dashboard</p>

          {supabaseMissing && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
            </div>
          )}

          {error && !supabaseMissing && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
              {authError && (
                <button
                  onClick={handleRetry}
                  className="ml-3 underline text-red-800 hover:text-red-900"
                >
                  Retry
                </button>
              )}
            </div>
          )}
          {resendSuccess && !supabaseMissing && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
              Confirmation email sent.
            </div>
          )}
          {resendError && !supabaseMissing && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {resendError}
            </div>
          )}
          {(error?.includes('confirm your email') || error?.includes('Email not confirmed')) && !resendSuccess && !supabaseMissing && (
            <div className="mb-4 text-center">
              <button
                type="button"
                onClick={handleResendConfirmation}
                disabled={isResending}
                className="text-sm text-indigo-600 hover:text-indigo-800 underline disabled:opacity-50"
              >
                {isResending ? 'Sending...' : 'Resend confirmation email'}
              </button>
            </div>
          )}

          {!supabaseMissing && (
            <form onSubmit={handleEmailLogin} className="space-y-4 mb-2">
              <div>
                <input
                  type="email"
                  name="email"
                  placeholder="Email address"
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Password"
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <button
                type="submit"
                disabled={loading || isConnecting}
                className="w-full bg-indigo-600 text-white rounded-lg px-4 py-3 font-semibold hover:bg-indigo-700 transition disabled:opacity-50"
              >
                {isConnecting ? 'Signing in...' : 'Sign in with Email'}
              </button>
            </form>
          )}

          {!supabaseMissing && (
            <div className="text-right mb-4">
              <Link to="/forgot-password" className="text-sm text-indigo-600 hover:underline">
                Forgot password?
              </Link>
            </div>
          )}

          {!supabaseMissing && (
            <>
              <div className="relative mb-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">Or continue with</span>
                </div>
              </div>

              <button
                onClick={handleGoogleLogin}
                disabled={loading || isConnecting}
                className="w-full flex items-center justify-center gap-3 bg-white border border-gray-300 rounded-lg px-4 py-3 text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                Continue with Google
              </button>

              <p className="text-sm text-gray-600 mt-4">
                Create an account?{' '}
                <Link to="/signup" className="text-indigo-600 hover:underline">
                  Create account
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;

import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const GmailCallback = () => {
  const [status, setStatus] = useState('Processing...');
  const [error, setError] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { setPersistentToken } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const connected = params.get('connected');
    const _email = params.get('email');
    const persistentToken = params.get('persistentToken');
    const errorParam = params.get('error');

    if (errorParam) {
      setError(errorParam);
      setStatus('Connection failed');
      return;
    }

    if (connected === 'true') {
      setStatus('Authentication successful! Redirecting...');
      if (persistentToken) {
        setPersistentToken(persistentToken);
      }
      setTimeout(() => {
        navigate('/settings', { replace: true });
      }, 1500);
    } else {
      setError('Invalid callback URL. Missing confirmation.');
      setStatus('Connection failed');
    }
  }, [location, navigate, setPersistentToken]);

  return (
    <div className="flex flex-col items-center justify-center h-screen">
      <h2 className="text-2xl font-semibold mb-4">{status}</h2>
      {error && <p className="text-red-500">{error}</p>}
    </div>
  );
};

export default GmailCallback;

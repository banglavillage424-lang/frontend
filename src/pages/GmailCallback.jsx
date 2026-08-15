import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { handleGmailCallback } from '../api/api';

const GmailCallback = () => {
  const [status, setStatus] = useState('Authenticating...');
  const [error, setError] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const processCallback = async () => {
      const params = new URLSearchParams(location.search);
      const code = params.get('code');
      const state = params.get('state');

      if (!code || !state) {
        setError('Invalid callback URL. Missing code or state.');
        return;
      }

      try {
        const result = await handleGmailCallback(code, state);
        if (result.success) {
          setStatus('Authentication successful! Redirecting...');
          setTimeout(() => {
            navigate('/settings');
          }, 1000);
        } else {
          setError(result.error || 'An unknown error occurred during authentication.');
        }
      } catch (e) {
        setError(e.message || 'Failed to handle Gmail callback.');
      }
    };

    processCallback();
  }, [location, navigate]);

  return (
    <div className="flex flex-col items-center justify-center h-screen">
      <h2 className="text-2xl font-semibold mb-4">{status}</h2>
      {error && <p className="text-red-500">{error}</p>}
    </div>
  );
};

export default GmailCallback;

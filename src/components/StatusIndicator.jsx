import React, { useState, useEffect } from 'react';
import { getGmailStatus } from '../api/api';
import { useAuth } from '../contexts/AuthContext';

const StatusIndicator = () => {
  const { session } = useAuth();
  const [status, setStatus] = useState('unknown'); // unknown, connected, disconnected, error
  const [error, setError] = useState(null);

  useEffect(() => {
    // Don't poll the Gmail status while the user is not authenticated.
    if (!session) {
      setStatus('unknown');
      return;
    }

    let cancelled = false;

    const fetchStatus = async () => {
      try {
        const data = await getGmailStatus();
        if (cancelled) return;
        if (data.connected) {
          setStatus('connected');
        } else {
          setStatus('disconnected');
        }
      } catch (error) {
        if (cancelled) return;
        console.error('Failed to fetch Gmail status:', error);
        setError(error);
        setStatus('error');
      }
    };

    fetchStatus();
    const intervalId = setInterval(fetchStatus, 5000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [session]);

  const colorMap = {
    unknown: 'bg-gray-400',
    connected: 'bg-green-500',
    disconnected: 'bg-red-500',
    error: 'bg-yellow-500',
  };

  const titleMap = {
    unknown: 'Checking status...',
    connected: 'Gmail Connected',
    disconnected: 'Gmail Disconnected',
    error: `Status check failed${error ? `: ${error.message}` : ''}`,
  }

  return <div title={titleMap[status]} className={`w-3 h-3 rounded-full ${colorMap[status]}`}></div>;
};

export default StatusIndicator;

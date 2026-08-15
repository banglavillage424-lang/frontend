import React, { useState, useEffect } from 'react';
import { getGmailStatus } from '../api/api';

const StatusIndicator = () => {
  const [status, setStatus] = useState('unknown'); // unknown, connected, disconnected, error

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const data = await getGmailStatus();
        if (data.connected) {
          setStatus('connected');
        } else {
          setStatus('disconnected');
        }
      } catch (error) {
        setStatus('error');
        console.error('Failed to fetch Gmail status:', error);
      }
    };

    fetchStatus();
    const intervalId = setInterval(fetchStatus, 5000);

    return () => clearInterval(intervalId);
  }, []);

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
      error: 'Status check failed'
  }

  return <div title={titleMap[status]} className={`w-3 h-3 rounded-full ${colorMap[status]}`}></div>;
};

export default StatusIndicator;

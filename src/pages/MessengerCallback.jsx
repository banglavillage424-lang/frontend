import React, { useEffect, useState } from 'react';

const MessengerCallback = () => {
  const [status, setStatus] = useState('processing');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const connected = params.get('connected');
    const error = params.get('error');
    const page = params.get('page');
    const persistentToken = params.get('persistentToken');

    if (error) {
      setStatus('error');
      setMessage(error);
    } else if (connected === 'true') {
      setStatus('success');
      setMessage(page ? `Connected as ${page}` : 'Connected successfully');
      if (persistentToken) {
        localStorage.setItem('support_persistent_token', persistentToken);
      }
    } else {
      setStatus('error');
      setMessage('Connection failed');
    }
  }, []);

  return (
    <div className="flex items-center justify-center h-screen bg-gray-50">
      <div className="text-center">
        {status === 'processing' && (
          <>
            <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Processing Facebook connection...</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-xl">✓</span>
            </div>
            <p className="text-green-600 font-medium">Connected!</p>
            <p className="text-gray-600 mt-2">{message}</p>
            <a href="/channels" className="mt-4 inline-block text-indigo-600 hover:underline">Go to Channels</a>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-xl">✕</span>
            </div>
            <p className="text-red-600 font-medium">Connection Failed</p>
            <p className="text-gray-600 mt-2">{message}</p>
            <a href="/channels" className="mt-4 inline-block text-indigo-600 hover:underline">Back to Channels</a>
          </>
        )}
      </div>
    </div>
  );
};

export default MessengerCallback;

import React, { useEffect, useState } from 'react';
import { connectGmail, getGmailStatus, disconnectGmail, syncGmail } from '../api/api';
import { MailIcon, GlobeIcon, SmsIcon } from '../components/Icons';

const Channels = () => {
  const [emailStatus, setEmailStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      setError(null);
      const status = await getGmailStatus();
      setEmailStatus(status);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleConnect = async () => {
    try {
      setConnecting(true);
      setError(null);
      const result = await connectGmail();
      if (result.authUrl) {
        window.location.href = result.authUrl;
      } else {
        setError(result.message || result.error || 'Failed to connect Gmail');
        setConnecting(false);
      }
    } catch (e) {
      setError(e.message);
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      setError(null);
      await disconnectGmail();
      await fetchStatus();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleSync = async () => {
    try {
      setSyncing(true);
      setError(null);
      await syncGmail();
      await fetchStatus();
    } catch (e) {
      setError(e.message);
    } finally {
      setSyncing(false);
    }
  };

  const renderEmailCard = () => {
    if (loading) {
      return (
        <div className="channel-card">
          <div className="channel-header">
            <div className="channel-icon"><MailIcon width={24} height={24} /></div>
            <div>
              <h3 className="channel-title">Email</h3>
              <p className="channel-subtitle">Gmail</p>
            </div>
          </div>
          <p className="channel-description">Connect Gmail to receive and send customer support emails.</p>
          <div className="channel-status">Loading...</div>
        </div>
      );
    }

    const isConnected = emailStatus?.connected;
    const accountIdentifier = emailStatus?.account?.accountIdentifier;

    return (
      <div className="channel-card">
        <div className="channel-header">
          <div className="channel-icon"><MailIcon width={24} height={24} /></div>
          <div>
            <h3 className="channel-title">Email</h3>
            <p className="channel-subtitle">Gmail</p>
          </div>
        </div>
        <p className="channel-description">Connect Gmail to receive and send customer support emails.</p>
        <div className="channel-footer">
          <div className="channel-status">
            {isConnected ? (
              <span className="status-connected">Connected {accountIdentifier ? `as ${accountIdentifier}` : ''}</span>
            ) : (
              <span className="status-disconnected">Not connected</span>
            )}
          </div>
          {error && <p className="channel-error">{error}</p>}
          <div className="channel-actions">
            {connecting ? (
              <button className="btn btn-primary" disabled>Connecting...</button>
            ) : isConnected ? (
              <>
                <button className="btn btn-primary" onClick={handleSync} disabled={syncing}>
                  {syncing ? 'Syncing...' : 'Sync'}
                </button>
                <button className="btn btn-danger" onClick={handleDisconnect}>Disconnect</button>
              </>
            ) : (
              <button className="btn btn-primary" onClick={handleConnect}>Connect Email</button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const futureChannels = [
    { name: 'Messenger', description: 'Connect your messaging channel.', Icon: GlobeIcon },
    { name: 'WhatsApp', description: 'Connect WhatsApp for customer support.', Icon: SmsIcon },
    { name: 'Instagram', description: 'Connect Instagram DMs.', Icon: GlobeIcon },
    { name: 'Website Chat', description: 'Embed chat on your website.', Icon: GlobeIcon },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 className="page-title">Channels</h2>
        <p className="page-subtitle">Connect and manage the communication channels used by your support team.</p>
      </div>

      <div className="channel-grid">
        {renderEmailCard()}
        {futureChannels.map((channel) => (
          <div key={channel.name} className="channel-card">
            <div className="channel-header">
              <div className="channel-icon"><channel.Icon width={24} height={24} /></div>
              <div>
                <h3 className="channel-title">{channel.name}</h3>
              </div>
            </div>
            <p className="channel-description">{channel.description}</p>
            <div className="channel-footer">
              <span className="status-coming-soon">Coming soon</span>
            </div>
          </div>
        ))}
      </div>

      <style>{`
        .channel-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 16px;
        }
        .channel-card {
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 20px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.06);
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .channel-header {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .channel-icon {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          background: #eef2ff;
          color: #4f46e5;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .channel-title {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: #111827;
        }
        .channel-subtitle {
          margin: 0;
          font-size: 13px;
          color: #6b7280;
        }
        .channel-description {
          margin: 0;
          font-size: 14px;
          color: #4b5563;
          line-height: 1.45;
        }
        .channel-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }
        .channel-status {
          font-size: 13px;
          font-weight: 500;
        }
        .status-connected {
          color: #166534;
        }
        .status-disconnected {
          color: #6b7280;
        }
        .status-coming-soon {
          display: inline-block;
          padding: 6px 12px;
          border-radius: 999px;
          background: #f3f4f6;
          color: #6b7280;
          font-size: 12px;
          font-weight: 600;
        }
        .channel-error {
          width: 100%;
          color: #dc2626;
          font-size: 13px;
        }
        .channel-actions {
          display: flex;
          gap: 8px;
        }
        .btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 8px 14px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          border: none;
          cursor: pointer;
        }
        .btn-primary {
          background: #4f46e5;
          color: #fff;
        }
        .btn-primary:hover {
          background: #4338ca;
        }
        .btn-primary:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
        .btn-danger {
          background: #dc2626;
          color: #fff;
        }
        .btn-danger:hover {
          background: #b91c1c;
        }
      `}</style>
    </div>
  );
};

export default Channels;

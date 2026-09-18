import React, { useEffect, useState } from 'react';
import { connectMessenger, getMessengerStatus, disconnectMessenger, connectGmail, getGmailStatus, disconnectGmail } from '../api/api';
import { MailIcon, GlobeIcon, SmsIcon, MessageCircleIcon, PhoneIcon } from '../components/Icons';

const Channels = () => {
  const [messengerStatus, setMessengerStatus] = useState(null);
  const [emailStatus, setEmailStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(null);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      setError(null);
      const [messenger, email] = await Promise.all([
        getMessengerStatus().catch(() => null),
        getGmailStatus().catch(() => null),
      ]);
      setMessengerStatus(messenger);
      setEmailStatus(email);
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
      const result = await connectMessenger();
      if (result.authUrl) {
        window.location.href = result.authUrl;
      } else {
        setError(result.message || result.error || 'Failed to connect Messenger');
        setConnecting(false);
      }
    } catch (e) {
      setError(e.message);
      setConnecting(false);
    }
  };

  const handleConnectEmail = async () => {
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
      await disconnectMessenger();
      await fetchStatus();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleDisconnectEmail = async () => {
    try {
      setError(null);
      await disconnectGmail();
      await fetchStatus();
    } catch (e) {
      setError(e.message);
    }
  };

  const renderMessengerCard = () => {
    if (loading) {
      return (
        <div className="channel-card">
          <div className="channel-header">
            <div className="channel-icon"><MessageCircleIcon width={24} height={24} /></div>
            <div>
              <h3 className="channel-title">Messenger</h3>
              <p className="channel-subtitle">Facebook Messenger</p>
            </div>
          </div>
          <p className="channel-description">Connect Facebook Messenger to receive and send customer messages.</p>
          <div className="channel-status">Loading...</div>
        </div>
      );
    }

    const isConnected = messengerStatus?.connected;
    const accountIdentifier = messengerStatus?.account?.accountIdentifier;

    return (
      <div className="channel-card">
        <div className="channel-header">
          <div className="channel-icon"><MessageCircleIcon width={24} height={24} /></div>
          <div>
            <h3 className="channel-title">Messenger</h3>
            <p className="channel-subtitle">Facebook Messenger</p>
          </div>
        </div>
        <p className="channel-description">Connect Facebook Messenger to receive and send customer messages.</p>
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
              <button className="btn btn-danger" onClick={handleDisconnect}>Disconnect</button>
            ) : (
              <button className="btn btn-primary" onClick={handleConnect}>Connect Messenger</button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderEmailCard = () => {
    if (loading) {
      return (
        <div className="channel-card">
          <div className="channel-header">
            <div className="channel-icon"><MailIcon width={24} height={24} /></div>
            <div>
              <h3 className="channel-title">Gmail</h3>
              <p className="channel-subtitle">Email</p>
            </div>
          </div>
          <p className="channel-description">Connect Gmail to receive and send customer emails.</p>
          <div className="channel-status">Loading...</div>
        </div>
      );
    }

    const isConnected = emailStatus?.connected;
    const accountIdentifier = emailStatus?.account?.accountIdentifier || emailStatus?.account?.email;

    return (
      <div className="channel-card">
        <div className="channel-header">
          <div className="channel-icon"><MailIcon width={24} height={24} /></div>
          <div>
            <h3 className="channel-title">Gmail</h3>
            <p className="channel-subtitle">Email</p>
          </div>
        </div>
        <p className="channel-description">Connect Gmail to receive and send customer emails.</p>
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
              <button className="btn btn-danger" onClick={handleDisconnectEmail}>Disconnect</button>
            ) : (
              <button className="btn btn-primary" onClick={handleConnectEmail}>Connect Gmail</button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const futureChannels = [
    { name: 'Phone Number', description: 'Connect a phone number for customer support.', Icon: PhoneIcon },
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
        {renderMessengerCard()}
        {futureChannels.map((channel) => (
          <div key={channel.name} className="channel-card">
            <div className="channel-header">
              <div className="channel-icon"><channel.Icon width={24} height={24} /></div>
              <div className="min-w-0">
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
    </div>
  );
};

export default Channels;

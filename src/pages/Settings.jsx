import React, { useState, useEffect } from 'react';
import { FiInfo } from 'react-icons/fi';
import { getAgentSettings, updateAgentSettings, getGmailStatus, connectGmail, disconnectGmail, syncGmail } from '../api/api';

const Settings = () => {
  const [settings, setSettings] = useState({
    agentName: '',
    systemPrompt: '',
    tone: 'professional',
    autoReplyEnabled: false,
    humanHandoffEnabled: true,
    knowledgeBaseEnabled: false,
  });
  const [gmailStatus, setGmailStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saveStatus, setSaveStatus] = useState('');
  const [syncing, setSyncing] = useState(false);

  const fetchStatus = async () => {
    try {
      const [settingsData, gmailData] = await Promise.all([
        getAgentSettings(),
        getGmailStatus()
      ]);
      setSettings(settingsData);
      setGmailStatus(gmailData);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSave = async () => {
    setSaveStatus('Saving...');
    setError(null);
    try {
      await updateAgentSettings(settings);
      setSaveStatus('Settings saved successfully!');
    } catch (e) {
      setError(e.message);
      setSaveStatus('Failed to save settings.');
    } finally {
      setTimeout(() => setSaveStatus(''), 3000);
    }
  };

  const handleConnectGmail = async () => {
    try {
      const result = await connectGmail();
      if (result.authUrl) {
        window.location.href = result.authUrl;
      } else {
        setError(result.message || result.error || 'Failed to connect Gmail');
      }
    } catch (e) {
      setError(e.message);
    }
  };

  const handleDisconnectGmail = async () => {
    try {
      await disconnectGmail();
      fetchStatus(); // Refresh status after disconnecting
    } catch (e) {
      setError(e.message);
    }
  };

  const handleSyncGmail = async () => {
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

  if (loading) {
    return <div>Loading settings...</div>;
  }
  if (error) {
    return <div className="text-red-500">Error loading settings: {error}</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-800">Settings</h2>
        <button
          onClick={handleSave}
          className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
          disabled={saveStatus === 'Saving...'}
        >
          Save Settings
        </button>
      </div>
      {saveStatus && <div className={`mt-2 text-sm ${error ? 'text-red-500' : 'text-green-500'}`}>{saveStatus}</div>}

      <div className="mt-8 space-y-8">

        {/* Channel Connections */}
        <div className="p-6 bg-white rounded-lg shadow-md">
          <h3 className="text-xl font-bold text-gray-800">Channel Connections</h3>
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="font-semibold">Gmail</p>
                {gmailStatus?.connected ? (
                  <p className="text-sm text-green-600">Connected as {gmailStatus.account?.accountIdentifier}</p>
                ) : (
                  <p className="text-sm text-gray-500">Not connected</p>
                )}
              </div>
              {gmailStatus?.connected ? (
                <div className="flex gap-2">
                  <button onClick={handleSyncGmail} disabled={syncing} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50">
                    {syncing ? 'Syncing...' : 'Sync'}
                  </button>
                  <button onClick={handleDisconnectGmail} className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700">
                    Disconnect
                  </button>
                </div>
              ) : (
                <button onClick={handleConnectGmail} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                  Connect to Gmail
                </button>
              )}
            </div>
          </div>
        </div>
        
        {/* Agent Settings */}
        <div className="p-6 bg-white rounded-lg shadow-md">
          <h3 className="text-xl font-bold text-gray-800">AI Agent</h3>
          <div className="mt-4 grid grid-cols-1 gap-6">
            <div>
              <label htmlFor="agentName" className="block text-sm font-medium text-gray-700">Agent Name</label>
              <input type="text" id="agentName" name="agentName" value={settings.agentName} onChange={handleChange} className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
            </div>
            <div>
              <label htmlFor="systemPrompt" className="block text-sm font-medium text-gray-700">System Prompt</label>
              <textarea id="systemPrompt" name="systemPrompt" value={settings.systemPrompt} onChange={handleChange} rows="4" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"></textarea>
            </div>
            <div>
              <label htmlFor="tone" className="block text-sm font-medium text-gray-700">Tone</label>
              <select id="tone" name="tone" value={settings.tone} onChange={handleChange} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md">
                <option>Professional</option>
                <option>Friendly</option>
                <option>Formal</option>
              </select>
            </div>
          </div>
        </div>

        {/* Support Settings */}
        <div className="p-6 bg-white rounded-lg shadow-md">
          <h3 className="text-xl font-bold text-gray-800">Support Automation</h3>
           <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-700">Enable Auto-reply</p>
                <label className="switch">
                  <input type="checkbox" name="autoReplyEnabled" checked={settings.autoReplyEnabled} onChange={handleChange} />
                  <span className="slider round"></span>
                </label>
              </div>
               <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-700">Enable Human Handoff</p>
                <label className="switch">
                  <input type="checkbox" name="humanHandoffEnabled" checked={settings.humanHandoffEnabled} onChange={handleChange} />
                  <span className="slider round"></span>
                </label>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-700">Enable Knowledge Base</p>
                <label className="switch">
                  <input type="checkbox" name="knowledgeBaseEnabled" checked={settings.knowledgeBaseEnabled} onChange={handleChange} />
                  <span className="slider round"></span>
                </label>
              </div>
           </div>
        </div>

        {/* Security Section */}
        <div className="p-6 bg-yellow-50 border border-yellow-200 rounded-lg shadow-md">
          <div className="flex items-center">
            <FiInfo className="w-8 h-8 text-yellow-500" />
            <h3 className="ml-3 text-xl font-bold text-yellow-800">Security & Architecture</h3>
          </div>
          <div className="mt-4 text-sm text-yellow-700 space-y-2">
            <p>For your security, this frontend prototype does not handle sensitive data directly.</p>
            <ul className="list-disc list-inside space-y-1">
              <li><strong>API Keys, authentication tokens, and messaging credentials</strong> are managed exclusively by the backend.</li>
              <li>The frontend communicates with a secure API layer, which then interacts with external services.</li>
              <li><strong>No private customer data or secrets</strong> are ever stored or exposed in the frontend code.</li>
            </ul>
            <p className="font-semibold">This ensures a secure separation of concerns, protecting both your business and your customers.</p>
          </div>
        </div>
      </div>
      <style>{`
        .switch { position: relative; display: inline-block; width: 48px; height: 28px; }
        .switch input { opacity: 0; width: 0; height: 0; }
        .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #ccc; transition: .4s; }
        .slider:before { position: absolute; content: ""; height: 20px; width: 20px; left: 4px; bottom: 4px; background-color: white; transition: .4s; }
        input:checked + .slider { background-color: #4f46e5; }
        input:checked + .slider:before { transform: translateX(20px); }
        .slider.round { border-radius: 34px; }
        .slider.round:before { border-radius: 50%; }
      `}</style>
    </div>
  );
};

export default Settings;

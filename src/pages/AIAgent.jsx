import React, { useEffect, useState } from 'react';
import { getAgentSettings, updateAgentSettings } from '../api/api';

const AIAgent = () => {
  const [settings, setSettings] = useState({
    agentName: '',
    systemPrompt: '',
    tone: 'professional',
    autoReplyEnabled: false,
    humanHandoffEnabled: true,
    knowledgeBaseEnabled: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [saveStatus, setSaveStatus] = useState('');

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await getAgentSettings();
        setSettings(data);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveStatus('');
    setError(null);
    try {
      await updateAgentSettings(settings);
      setSaveStatus('Settings saved successfully');
    } catch (e) {
      setError(e.message);
      setSaveStatus('Failed to save settings');
    } finally {
      setSaving(false);
      setTimeout(() => setSaveStatus(''), 3000);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-500">Loading AI Agent settings...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center">
        <h2 className="page-title">AI Agent</h2>
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn btn-primary"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
      {saveStatus && (
        <div className={`mt-3 text-sm ${error ? 'text-red-600' : 'text-green-600'}`}>{saveStatus}</div>
      )}
      {error && <div className="mt-2 text-sm text-red-600">{error}</div>}

      <div className="mt-6 space-y-6">
        <div className="card p-6">
          <h3 className="text-base font-semibold mb-4">Agent Configuration</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Agent Name</label>
              <input
                type="text"
                name="agentName"
                value={settings.agentName}
                onChange={handleChange}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
              <input
                type="text"
                value="llama-3.3-8b-instruct"
                disabled
                className="input bg-gray-50 text-gray-500"
              />
              <p className="mt-1 text-xs text-gray-500">Model is configured on the backend.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">System Prompt</label>
              <textarea
                name="systemPrompt"
                value={settings.systemPrompt}
                onChange={handleChange}
                rows={4}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tone</label>
              <select
                name="tone"
                value={settings.tone}
                onChange={handleChange}
                className="input"
              >
                <option value="professional">Professional</option>
                <option value="friendly">Friendly</option>
                <option value="formal">Formal</option>
              </select>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-base font-semibold mb-4">Automation</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">Auto-reply</p>
                <p className="text-xs text-gray-500">Automatically reply to customer messages</p>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  name="autoReplyEnabled"
                  checked={settings.autoReplyEnabled}
                  onChange={handleChange}
                />
                <span className="slider round"></span>
              </label>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">Human Handoff</p>
                <p className="text-xs text-gray-500">Escalate to a human agent when needed</p>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  name="humanHandoffEnabled"
                  checked={settings.humanHandoffEnabled}
                  onChange={handleChange}
                />
                <span className="slider round"></span>
              </label>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">Knowledge Base</p>
                <p className="text-xs text-gray-500">Use internal knowledge base for answers</p>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  name="knowledgeBaseEnabled"
                  checked={settings.knowledgeBaseEnabled}
                  onChange={handleChange}
                />
                <span className="slider round"></span>
              </label>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-base font-semibold mb-2">Activity</h3>
          <p className="text-sm text-gray-500">AI agent activity and logs are available through the backend API. No additional frontend logging is implemented.</p>
        </div>
      </div>
    </div>
  );
};

export default AIAgent;

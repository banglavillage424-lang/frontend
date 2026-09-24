import React, { useEffect, useState } from 'react';
import { getBotConfig, updateBotConfig } from '../api/api';

const CHANNEL_META = {
  email: { label: 'Email (Gmail)', description: 'Auto-reply and AI replies for incoming emails' },
  messenger: { label: 'Messenger', description: 'Auto-reply and AI replies for Facebook Messenger' },
  whatsapp: { label: 'WhatsApp', description: 'Auto-reply and AI replies for WhatsApp' },
  instagram: { label: 'Instagram', description: 'Auto-reply and AI replies for Instagram DMs' },
  sms: { label: 'SMS', description: 'Auto-reply and AI replies for SMS messages' },
  telegram: { label: 'Telegram', description: 'Auto-reply and AI replies for Telegram' },
  webchat: { label: 'Web Chat', description: 'Auto-reply and AI replies for website chat widget' },
};

const TONE_OPTIONS = [
  { value: 'professional', label: 'Professional' },
  { value: 'friendly', label: 'Friendly' },
  { value: 'formal', label: 'Formal' },
  { value: 'casual', label: 'Casual' },
];

const DEFAULT_CHANNEL_STATE = () => ({
  enabled: false,
  autoReply: false,
  aiReply: true,
  requireHumanApproval: false,
  letAiFullyHandle: false,
  systemPrompt: '',
  tone: 'professional',
});

const BotConfig = () => {
  const [configs, setConfigs] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchConfigs = async () => {
      try {
        const data = await getBotConfig();
        const map = {};
        (Array.isArray(data) ? data : []).forEach((row) => {
          map[row.channel] = {
            enabled: row.enabled,
            autoReply: row.auto_reply,
            aiReply: row.ai_reply,
            requireHumanApproval: row.require_human_approval,
            letAiFullyHandle: row.let_ai_fully_handle || false,
            systemPrompt: row.system_prompt || '',
            tone: row.tone || 'professional',
          };
        });
        setConfigs(map);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchConfigs();
  }, []);

  const handleChange = (channel, field, value) => {
    setConfigs((prev) => ({
      ...prev,
      [channel]: {
        ...(prev[channel] || DEFAULT_CHANNEL_STATE()),
        [field]: value,
      },
    }));
  };

  const handleSaveChannel = async (channel) => {
    setSaving(true);
    setSaveStatus('');
    setError(null);
    try {
      const state = configs[channel] || DEFAULT_CHANNEL_STATE();
      await updateBotConfig({
        channel,
        enabled: state.enabled,
        auto_reply: state.autoReply,
        ai_reply: state.aiReply,
        require_human_approval: state.requireHumanApproval,
        let_ai_fully_handle: state.letAiFullyHandle,
        system_prompt: state.systemPrompt,
        tone: state.tone,
      });
      // Refetch bot config after successful update to ensure local state is consistent
      const updatedConfig = await getBotConfig();
      setConfigs(updatedConfig);
      setSaveStatus(`${CHANNEL_META[channel]?.label || channel} saved successfully`);
    } catch (e) {
      setError(e.message);
      setSaveStatus(`Failed to save ${CHANNEL_META[channel]?.label || channel}`);
    } finally {
      setSaving(false);
      setTimeout(() => setSaveStatus(''), 3000);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-500">Loading bot configuration…</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center">
        <h2 className="page-title">Bot Configuration</h2>
      </div>
      {saveStatus && (
        <div className={`mt-3 text-sm ${error ? "text-red-600" : "text-green-600"}`}>{saveStatus}</div>
      )}
      {error && <div className="mt-2 text-sm text-red-600">{error}</div>}

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {Object.entries(CHANNEL_META).map(([channel, meta]) => {
          const state = configs[channel] || DEFAULT_CHANNEL_STATE();
          return (
            <div key={channel} className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-semibold">{meta.label}</h3>
                  <p className="text-xs text-gray-500">{meta.description}</p>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={state.enabled}
                    onChange={(e) => handleChange(channel, 'enabled', e.target.checked)}
                  />
                  <span className="slider round"></span>
                </label>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">System Prompt</label>
                  <textarea
                    value={state.systemPrompt}
                    onChange={(e) => handleChange(channel, 'systemPrompt', e.target.value)}
                    rows={3}
                    className="input"
                    placeholder="Override the default system prompt for this channel..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tone</label>
                  <select
                    value={state.tone}
                    onChange={(e) => handleChange(channel, 'tone', e.target.value)}
                    className="input"
                  >
                    {TONE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-700">Auto-reply</p>
                      <p className="text-xs text-gray-500">Send replies automatically</p>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={state.autoReply}
                        onChange={(e) => handleChange(channel, 'autoReply', e.target.checked)}
                      />
                      <span className="slider round"></span>
                    </label>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-700">AI Replies</p>
                      <p className="text-xs text-gray-500">Generate AI responses</p>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={state.aiReply}
                        onChange={(e) => handleChange(channel, 'aiReply', e.target.checked)}
                      />
                      <span className="slider round"></span>
                    </label>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-700">Human Approval</p>
                      <p className="text-xs text-gray-500">Require human review</p>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={state.requireHumanApproval}
                        onChange={(e) => handleChange(channel, 'requireHumanApproval', e.target.checked)}
                      />
                      <span className="slider round"></span>
                    </label>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-700">Let AI Fully Handle</p>
                      <p className="text-xs text-gray-500">AI sends replies automatically without approval</p>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={state.letAiFullyHandle}
                        onChange={(e) => handleChange(channel, 'letAiFullyHandle', e.target.checked)}
                      />
                      <span className="slider round"></span>
                    </label>
                  </div>
                </div>
                <div className="pt-2">
                  <button
                    onClick={() => handleSaveChannel(channel)}
                    disabled={saving}
                    className="btn btn-primary"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BotConfig;

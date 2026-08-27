import React, { useEffect, useState } from 'react';
import { getConversations, getBotConfig, getPendingAiReplies } from '../api/api';
import {
  MessageCircleIcon, UsersIcon, CheckCircleIcon, ClockIcon,
  BotIcon,
} from '../components/Icons';

const CHANNEL_META = {
  email: { label: 'Email', Icon: (props) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" /><polyline points="22,6 12,13 2,6" />
    </svg>
  )},
  messenger: { label: 'Messenger', Icon: (props) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.2 0-2.4-.2-3.5-.6L3 21l1.6-5.9a8.5 8.5 0 1 1 16.4-3.6z" />
    </svg>
  )},
  whatsapp: { label: 'WhatsApp', Icon: (props) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.2 0-2.4-.2-3.5-.6L3 21l1.6-5.9a8.5 8.5 0 1 1 16.4-3.6z" />
    </svg>
  )},
  instagram: { label: 'Instagram', Icon: (props) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  )},
  sms: { label: 'SMS', Icon: (props) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /><line x1="8" y1="9" x2="16" y2="9" /><line x1="8" y1="13" x2="13" y2="13" />
    </svg>
  )},
  telegram: { label: 'Telegram', Icon: (props) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.2 0-2.4-.2-3.5-.6L3 21l1.6-5.9a8.5 8.5 0 1 1 16.4-3.6z" />
    </svg>
  )},
  webchat: { label: 'Web Chat', Icon: (props) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.2 0-2.4-.2-3.5-.6L3 21l1.6-5.9a8.5 8.5 0 1 1 16.4-3.6z" />
    </svg>
  )},
};

const BotDashboard = () => {
  const [conversations, setConversations] = useState([]);
  const [botConfigs, setBotConfigs] = useState({});
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [convos, configData, pending] = await Promise.all([
          getConversations(),
          getBotConfig(),
          getPendingAiReplies().catch(() => []),
        ]);

        const list = Array.isArray(convos) ? convos : [];
        setConversations(list);

        const configMap = {};
        (Array.isArray(configData) ? configData : []).forEach((row) => {
          configMap[row.channel] = row;
        });
        setBotConfigs(configMap);

        setPendingApprovals(Array.isArray(pending) ? pending : []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const channelStats = Object.keys(CHANNEL_META).reduce((acc, channel) => {
    const convosForChannel = conversations.filter((c) => {
      const ch = (c.channel || '').toLowerCase();
      return ch === channel;
    });
    const config = botConfigs[channel];
    acc[channel] = {
      total: convosForChannel.length,
      unread: convosForChannel.filter((c) => c.unreadCount > 0).length,
      enabled: config ? config.enabled : true,
      autoReply: config ? config.auto_reply : false,
      aiReply: config ? config.ai_reply : true,
    };
    return acc;
  }, {});

  const totalConversations = conversations.length;
  const totalUnread = conversations.filter((c) => c.unreadCount > 0).length;
  const channelsEnabled = Object.values(channelStats).filter((s) => s.enabled).length;
  const channelsWithAutoReply = Object.values(channelStats).filter((s) => s.autoReply).length;
  const pendingApprovalCount = pendingApprovals.length;

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-500">Loading bot dashboard…</div>;
  }

  return (
    <div>
      <h2 className="page-title">Bot Dashboard</h2>
      {error && <div className="mt-2 text-sm text-red-600">{error}</div>}

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Total Conversations</p>
              <p className="text-2xl font-semibold mt-1">{totalConversations}</p>
            </div>
            <MessageCircleIcon width={28} height={28} className="text-indigo-600" />
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Unread</p>
              <p className="text-2xl font-semibold mt-1">{totalUnread}</p>
            </div>
            <ClockIcon width={28} height={28} className="text-yellow-600" />
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Channels Enabled</p>
              <p className="text-2xl font-semibold mt-1">{channelsEnabled} / {Object.keys(CHANNEL_META).length}</p>
            </div>
            <BotIcon width={28} height={28} className="text-green-600" />
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Auto-reply Active</p>
              <p className="text-2xl font-semibold mt-1">{channelsWithAutoReply}</p>
            </div>
            <CheckCircleIcon width={28} height={28} className="text-blue-600" />
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Pending Approvals</p>
              <p className="text-2xl font-semibold mt-1">{pendingApprovalCount}</p>
            </div>
            <ClockIcon width={28} height={28} className="text-orange-600" />
          </div>
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-base font-semibold mb-4">Channel Status</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Object.entries(CHANNEL_META).map(([channel, meta]) => {
            const stats = channelStats[channel];
            const statusColor = stats.enabled ? 'text-green-600' : 'text-red-600';
            const statusText = stats.enabled ? 'Enabled' : 'Disabled';
            const Icon = meta.Icon;
            return (
              <div key={channel} className="card p-4">
                <div className="flex items-center gap-3 mb-3">
                  <Icon width={20} height={20} className="text-gray-600" />
                  <div>
                    <p className="text-sm font-medium">{meta.label}</p>
                    <p className={`text-xs ${statusColor}`}>{statusText}</p>
                  </div>
                </div>
                <div className="text-xs text-gray-500 space-y-1">
                  <div className="flex justify-between">
                    <span>Conversations</span>
                    <span className="font-medium text-gray-700">{stats.total}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Unread</span>
                    <span className="font-medium text-gray-700">{stats.unread}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Auto-reply</span>
                    <span className={`font-medium ${stats.autoReply ? 'text-green-600' : 'text-gray-400'}`}>
                      {stats.autoReply ? 'On' : 'Off'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>AI Replies</span>
                    <span className={`font-medium ${stats.aiReply ? 'text-green-600' : 'text-gray-400'}`}>
                      {stats.aiReply ? 'On' : 'Off'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BotDashboard;

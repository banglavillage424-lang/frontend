import React, { useEffect, useState } from 'react';
import { getConversations } from '../api/api';
import {
  MessageCircleIcon, ClockIcon, UsersIcon, CheckCircleIcon, ArrowUpRightIcon,
} from '../components/Icons';
import ChannelChip from '../components/ChannelIcons';

const statusBadge = {
  Resolved: 'badge-success',
  Waiting: 'badge-warning',
  Unread: 'badge-danger',
};

const Dashboard = () => {
  const [conversations, setConversations] = useState([]);
  const [stats, setStats] = useState({ total: 0, unread: 0, attention: 0, resolved: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const convos = await getConversations();
        const list = Array.isArray(convos) ? convos : [];
        setConversations(list);
        setStats({
          total: list.length,
          unread: list.filter((c) => c.unreadCount > 0).length,
          attention: list.filter((c) => c.status === 'Waiting').length,
          resolved: list.filter((c) => c.status === 'Resolved').length,
        });
      } catch (e) {
        console.error('[Dashboard] Failed to load conversations:', e);
        setError(e.message);
        setConversations([]);
      } finally {
        setLoading(false);
      }
    };
    fetchConversations();
  }, []);

  const kpis = [
    { label: 'Total Conversations', value: stats.total, Icon: MessageCircleIcon, color: 'var(--primary)', bg: 'var(--primary-soft)', note: '+12% vs last week', up: true },
    { label: 'Unread Messages', value: stats.unread, Icon: ClockIcon, color: 'var(--warning)', bg: 'var(--warning-soft)', note: 'Needs attention', up: true },
    { label: 'Customers Waiting', value: stats.attention, Icon: UsersIcon, color: 'var(--danger)', bg: 'var(--danger-soft)', note: '-3 vs yesterday', up: false },
    { label: 'Resolved', value: stats.resolved, Icon: CheckCircleIcon, color: 'var(--success)', bg: 'var(--success-soft)', note: '+8% this week', up: true },
  ];

  return (
    <div>
      {loading ? (
        <div className="flex items-center justify-center h-64 text-gray-500">
          <div className="text-center">Loading dashboard…</div>
        </div>
      ) : error ? (
        <div className="text-red-500">Failed to load dashboard: {error}</div>
      ) : (
        <>
          <h2 className="page-title">Dashboard</h2>
          <p className="page-subtitle">
            Welcome back, here's a snapshot of your customer conversations.
          </p>

      <div className="kpi-grid" style={{ marginTop: 24 }}>
        {kpis.map((k) => (
          <div key={k.label} className="kpi-card">
            <div className="kpi-icon" style={{ background: k.bg, color: k.color }}>
              <k.Icon width={20} height={20} />
            </div>
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-value">{k.value}</div>
            <div className={`kpi-delta ${k.up ? 'up' : 'down'}`}>
              <ArrowUpRightIcon width={14} height={14} />
              {k.note}
            </div>
          </div>
        ))}
      </div>

      <div className="convo-list" style={{ marginTop: 24 }}>
        <div className="panel-head">
          <h3 className="panel-title">Recent Conversations</h3>
        </div>

        {conversations.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No conversations yet. They’ll appear here when customers reach out.
          </div>
        ) : (
          conversations.map((convo) => (
            <div key={convo.id} className="convo-row">
              <img
                className="convo-avatar"
                src={convo.customer?.avatar}
                alt={convo.customer?.name || 'Customer'}
              />
              <div className="convo-main">
                <div className="convo-name">
                  {convo.customer?.name || 'Unknown customer'}
                  {convo.unreadCount > 0 && <span className="unread-badge">{convo.unreadCount}</span>}
                </div>
                <div className="convo-preview">{convo.lastMessage}</div>
              </div>
              <div className="convo-meta">
                <ChannelChip channel={convo.channel} />
                <span className="convo-time">{convo.time}</span>
                <span className={`badge ${statusBadge[convo.status] || 'badge-neutral'}`}>
                  {convo.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;


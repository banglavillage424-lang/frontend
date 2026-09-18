import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  HomeIcon, BookIcon, UsersIcon, MessageSquareIcon,
  SettingsIcon, SparkIcon, LogoutIcon, GlobeIcon, MessageCircleIcon, BotIcon, CheckCircleIcon, GiftIcon,
} from './Icons';
import { useAuth } from '../contexts/AuthContext';

const navigation = [
  { name: 'Dashboard', to: '/', icon: HomeIcon },
  { name: 'Inbox', to: '/inbox', icon: MessageCircleIcon },
  { name: 'Customers', to: '/customers', icon: UsersIcon },
  { name: 'Knowledge Base', to: '/knowledge-base', icon: BookIcon },
  { name: 'Channels', to: '/channels', icon: GlobeIcon },
  { name: 'Bot Dashboard', to: '/bot-dashboard', icon: BotIcon },
  { name: 'Bot Config', to: '/bot-config', icon: BotIcon },
  { name: 'AI Approval Queue', to: '/ai-approval-queue', icon: CheckCircleIcon },
  { name: 'Settings', to: '/settings', icon: SettingsIcon },
  { name: 'Donate', to: '/donate', icon: GiftIcon },
];

const Sidebar = ({ open, onClose }) => {
  const { user, business, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate('/login');
    }
  };

  return (
    <aside className={`sidebar${open ? ' open' : ''}`}>
      <div className="sidebar-brand">
        <span className="brand-logo"><SparkIcon width={20} height={20} /></span>
        <span className="brand-name">Support <span>AI</span></span>
      </div>

      <nav className="sidebar-nav">
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.to}
            end={item.to === '/'}
            onClick={onClose}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <item.icon width={19} height={19} />
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="profile-card">
          {user?.user_metadata?.avatar_url ? (
            <img
              className="profile-avatar"
              src={user.user_metadata.avatar_url}
              alt={user.user_metadata.full_name || 'User'}
            />
          ) : (
            <img
              className="profile-avatar"
              src="https://i.pravatar.cc/150?u=a042581f4e29026704d"
              alt="User"
            />
          )}
          <div className="profile-meta">
            <div className="profile-name">{user?.user_metadata?.full_name || user?.email || 'User'}</div>
            <div className="profile-role">{business?.name || 'Business'}</div>
          </div>
          <button className="icon-btn" type="button" title="Log out" aria-label="Log out" onClick={handleLogout}>
            <LogoutIcon width={18} height={18} />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;


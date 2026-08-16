import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { MenuIcon, SearchIcon, BellIcon, ChevronDownIcon } from './Icons';
import { useAuth } from '../contexts/AuthContext';
import StatusIndicator from './StatusIndicator';

const titles = {
  '/': 'Dashboard',
  '/inbox': 'Inbox',
  '/customers': 'Customers',
  '/knowledge-base': 'Knowledge Base',
  '/settings': 'Settings',
};

const Topbar = ({ onMenuClick }) => {
  const location = useLocation();
  const title = titles[location.pathname] || 'Dashboard';
  const { user } = useAuth();

  return (
    <header className="topbar">
      <button
        type="button"
        className="icon-btn mobile-menu-btn"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <MenuIcon width={22} height={22} />
      </button>

      <h1 className="page-title">{title}</h1>

      <div className="topbar-search">
        <span className="icon"><SearchIcon width={16} height={16} /></span>
        <input
          className="input"
          type="search"
          placeholder="Search conversations, customers..."
          aria-label="Search"
        />
      </div>

      <div className="flex items-center space-x-4">
        <StatusIndicator />
        <Link to="/settings" className="px-3 py-1.5 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700">
          Connect
        </Link>
        <button type="button" className="icon-btn" aria-label="Notifications">
          <BellIcon width={20} height={20} />
          <span className="bell-dot" />
        </button>
      </div>

      <button type="button" className="topbar-profile" aria-label="Profile">
        {user?.user_metadata?.avatar_url ? (
          <img src={user.user_metadata.avatar_url} alt={user.user_metadata.full_name || 'User'} />
        ) : (
          <img
            src="https://i.pravatar.cc/150?u=a042581f4e29026704d"
            alt="User"
          />
        )}
        <span className="text-sm font-medium ml-2 hidden sm:inline">
          {user?.user_metadata?.full_name || user?.email || 'User'}
        </span>
        <ChevronDownIcon width={14} height={14} />
      </button>
    </header>
  );
};

export default Topbar;

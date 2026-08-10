import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  FiHome, FiInbox, FiUsers, FiMessageSquare, 
  FiBook, FiBarChart2, FiSettings 
} from 'react-icons/fi';

const navigation = [
  { name: 'Dashboard', href: '/', icon: FiHome },
  { name: 'Inbox', href: '/inbox', icon: FiInbox },
  { name: 'Customers', href: '/customers', icon: FiUsers },
  { name: 'Channels', href: '/channels', icon: FiMessageSquare },
  { name: 'Knowledge Base', href: '/knowledge-base', icon: FiBook },
  { name: 'Analytics', href: '/analytics', icon: FiBarChart2 },
  { name: 'Settings', href: '/settings', icon: FiSettings },
];

const Sidebar = () => {
  return (
    <div className="w-64 bg-white shadow-md">
      <div className="p-4">
        <h1 className="text-2xl font-bold text-gray-800">Support AI</h1>
      </div>
      <nav className="mt-5">
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive }) =>
              `flex items-center px-4 py-2 mt-2 text-gray-600 transition-colors duration-200 transform rounded-md hover:bg-gray-200 hover:text-gray-700 ${
                isActive ? 'bg-gray-200 text-gray-700' : ''
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span className="mx-4 font-medium">{item.name}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default Sidebar;

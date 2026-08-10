import React, { useEffect, useState } from 'react';
import { getConversations } from '../api/api';
import { FiUsers, FiMessageCircle, FiCheckCircle, FiClock } from 'react-icons/fi';
import { FaWhatsapp, FaInstagram, FaFacebookMessenger, FaEnvelope, FaGlobe } from 'react-icons/fa';

const channelIcons = {
  WhatsApp: <FaWhatsapp className="w-5 h-5 text-green-500" />,
  Instagram: <FaInstagram className="w-5 h-5 text-pink-500" />,
  'Facebook Messenger': <FaFacebookMessenger className="w-5 h-5 text-blue-600" />,
  Email: <FaEnvelope className="w-5 h-5 text-gray-500" />,
  'Website Chat': <FaGlobe className="w-5 h-5 text-indigo-500" />,
};

const priorityColor = {
  High: 'bg-red-500',
  Medium: 'bg-yellow-500',
  Low: 'bg-green-500',
};

const Dashboard = () => {
  const [conversations, setConversations] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    unread: 0,
    attention: 0,
    resolved: 0,
  });

  useEffect(() => {
    const fetchConversations = async () => {
      const convos = await getConversations();
      setConversations(convos);
      
      const total = convos.length;
      const unread = convos.filter(c => c.unreadCount > 0).length;
      const attention = convos.filter(c => c.status === 'Waiting').length;
      const resolved = convos.filter(c => c.status === 'Resolved').length;

      setStats({ total, unread, attention, resolved });
    };

    fetchConversations();
  }, []);

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800">Dashboard</h2>

      <div className="grid grid-cols-1 gap-6 mt-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="p-6 bg-white rounded-lg shadow-md">
          <div className="flex items-center">
            <FiMessageCircle className="w-8 h-8 text-indigo-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Conversations</p>
              <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
            </div>
          </div>
        </div>
        <div className="p-6 bg-white rounded-lg shadow-md">
          <div className="flex items-center">
            <FiClock className="w-8 h-8 text-yellow-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Unread Messages</p>
              <p className="text-2xl font-bold text-gray-800">{stats.unread}</p>
            </div>
          </div>
        </div>
        <div className="p-6 bg-white rounded-lg shadow-md">
          <div className="flex items-center">
            <FiUsers className="w-8 h-8 text-red-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Customers Waiting</p>
              <p className="text-2xl font-bold text-gray-800">{stats.attention}</p>
            </div>
          </div>
        </div>
        <div className="p-6 bg-white rounded-lg shadow-md">
          <div className="flex items-center">
            <FiCheckCircle className="w-8 h-8 text-green-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Resolved</p>
              <p className="text-2xl font-bold text-gray-800">{stats.resolved}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-xl font-bold text-gray-800">Recent Conversations</h3>
        <div className="mt-4 bg-white rounded-lg shadow-md">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <tbody>
                {conversations.map(convo => (
                  <tr key={convo.id} className="border-b">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 w-10 h-10">
                          <img className="w-10 h-10 rounded-full" src={convo.customer.avatar} alt="" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{convo.customer.name}</div>
                          <div className="text-sm text-gray-500">{convo.lastMessage}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {channelIcons[convo.channel]}
                        <span className="ml-2 text-sm text-gray-500">{convo.channel}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">{convo.time}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {convo.unreadCount > 0 && (
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                          {convo.unreadCount}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`w-3 h-3 rounded-full ${priorityColor[convo.priority]}`}></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

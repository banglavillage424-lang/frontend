import React, { useEffect, useState } from 'react';
import { getConversations } from '../api/api';
import { FiSearch } from 'react-icons/fi';
import { FaWhatsapp, FaInstagram, FaFacebookMessenger, FaEnvelope, FaGlobe } from 'react-icons/fa';

const channelIcons = {
  WhatsApp: <FaWhatsapp className="w-5 h-5 text-green-500" />,
  Instagram: <FaInstagram className="w-5 h-5 text-pink-500" />,
  'Facebook Messenger': <FaFacebookMessenger className="w-5 h-5 text-blue-600" />,
  Email: <FaEnvelope className="w-5 h-5 text-gray-500" />,
  'Website Chat': <FaGlobe className="w-5 h-5 text-indigo-500" />,
};

const ConversationList = ({ onSelectConversation }) => {
  const [conversations, setConversations] = useState([]);
  const [filteredConversations, setFilteredConversations] = useState([]);
  const [filter, setFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchConversations = async () => {
      const convos = await getConversations();
      setConversations(convos);
      setFilteredConversations(convos);
      onSelectConversation(convos[0]);
    };

    fetchConversations();
  }, []);

  useEffect(() => {
    let convos = conversations;

    if (filter !== 'All') {
      convos = convos.filter(c => c.status === filter);
    }

    if (searchTerm) {
      convos = convos.filter(c =>
        c.customer.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredConversations(convos);
  }, [filter, searchTerm, conversations]);

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b">
        <div className="relative">
          <FiSearch className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex justify-around mt-4">
          {['All', 'Unread', 'Waiting', 'Resolved'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 text-sm rounded-full ${
                filter === f
                  ? 'bg-indigo-500 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {filteredConversations.map(convo => (
          <div
            key={convo.id}
            onClick={() => onSelectConversation(convo)}
            className="flex items-center p-4 border-b cursor-pointer hover:bg-gray-50"
          >
            <img src={convo.customer.avatar} alt={convo.customer.name} className="w-12 h-12 rounded-full" />
            <div className="ml-4 flex-1">
              <div className="flex justify-between">
                <span className="font-semibold">{convo.customer.name}</span>
                <span className="text-xs text-gray-500">{convo.time}</span>
              </div>
              <div className="text-sm text-gray-600 truncate">{convo.lastMessage}</div>
              <div className="flex items-center justify-between mt-1">
                <div className="flex items-center">
                  {channelIcons[convo.channel]}
                  <span className="text-xs text-gray-500 ml-1">{convo.channel}</span>
                </div>
                {convo.unreadCount > 0 && (
                  <span className="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">
                    {convo.unreadCount}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ConversationList;

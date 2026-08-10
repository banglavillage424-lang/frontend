import React from 'react';
import { FaWhatsapp, FaInstagram, FaFacebookMessenger, FaEnvelope, FaGlobe } from 'react-icons/fa';

const channels = [
  { name: 'WhatsApp', icon: <FaWhatsapp className="w-12 h-12 text-green-500" />, connected: true },
  { name: 'Instagram', icon: <FaInstagram className="w-12 h-12 text-pink-500" />, connected: false },
  { name: 'Facebook Messenger', icon: <FaFacebookMessenger className="w-12 h-12 text-blue-600" />, connected: true },
  { name: 'Email', icon: <FaEnvelope className="w-12 h-12 text-gray-500" />, connected: true },
  { name: 'Website Chat', icon: <FaGlobe className="w-12 h-12 text-indigo-500" />, connected: false },
];

const Channels = () => {
  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800">Channels</h2>
      <p className="mt-2 text-gray-600">
        Connect your messaging channels to manage all conversations from one place.
      </p>
      <p className="mt-2 text-sm text-gray-500">
        Messaging connections are securely managed by the backend.
      </p>

      <div className="grid grid-cols-1 gap-6 mt-6 sm:grid-cols-2 lg:grid-cols-3">
        {channels.map(channel => (
          <div key={channel.name} className="p-6 bg-white rounded-lg shadow-md flex flex-col items-center text-center">
            {channel.icon}
            <h3 className="mt-4 text-xl font-semibold">{channel.name}</h3>
            <div className={`mt-2 text-sm font-medium ${channel.connected ? 'text-green-500' : 'text-red-500'}`}>
              {channel.connected ? 'Connected' : 'Not Connected'}
            </div>
            <button 
              className={`mt-4 px-4 py-2 rounded-lg text-white font-semibold ${
                channel.connected 
                  ? 'bg-red-500 hover:bg-red-600' 
                  : 'bg-indigo-500 hover:bg-indigo-600'
              }`}
            >
              {channel.connected ? 'Disconnect' : 'Connect'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Channels;

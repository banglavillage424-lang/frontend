import React, { useEffect, useState } from 'react';
import { getMessages } from '../api/api';
import { FiSend, FiPaperclip, FiSmile } from 'react-icons/fi';

const ConversationView = ({ conversation }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    if (conversation) {
      const fetchMessages = async () => {
        const msgs = await getMessages(conversation.id);
        setMessages(msgs);
      };
      fetchMessages();
    }
  }, [conversation]);

  const handleSendMessage = () => {
    if (newMessage.trim() === '') return;
    // This is where you would later call an API to send the message
    console.log('Sending message:', newMessage);
    setNewMessage('');
  };

  if (!conversation) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        Select a conversation to start chatting
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-4 border-b">
        <div>
          <h2 className="text-xl font-bold">{conversation.customer.name}</h2>
          <p className="text-sm text-gray-500">
            via {conversation.channel} - Status: {conversation.status}
          </p>
        </div>
      </div>
      <div className="flex-1 p-4 overflow-y-auto">
        {messages.map(msg => (
          <div
            key={msg.id}
            className={`flex my-2 ${
              msg.sender === 'Support' ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              className={`rounded-lg px-4 py-2 max-w-lg ${
                msg.sender === 'Support'
                  ? 'bg-indigo-500 text-white'
                  : 'bg-gray-200 text-gray-800'
              }`}
            >
              <p>{msg.text}</p>
              {msg.isAttachment && <FiPaperclip className="inline-block" />}
              <div className="text-xs text-right mt-1 opacity-75">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="p-4 border-t">
        <div className="relative">
          <input
            type="text"
            placeholder="Type your message..."
            className="w-full pr-24 py-3 pl-4 rounded-full bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={newMessage}
            onChange={e => setNewMessage(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
          />
          <div className="absolute top-1/2 right-4 -translate-y-1/2 flex items-center">
            <button className="text-gray-500 hover:text-gray-700 p-2"><FiSmile /></button>
            <button className="text-gray-500 hover:text-gray-700 p-2"><FiPaperclip /></button>
            <button
              onClick={handleSendMessage}
              className="bg-indigo-500 text-white rounded-full p-2 ml-2 hover:bg-indigo-600"
            >
              <FiSend />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConversationView;

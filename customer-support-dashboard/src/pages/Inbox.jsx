import React, { useState } from 'react';
import ConversationList from '../components/ConversationList';
import ConversationView from '../components/ConversationView';
import CustomerInfo from '../components/CustomerInfo';

const Inbox = () => {
  const [selectedConversation, setSelectedConversation] = useState(null);

  return (
    <div className="flex h-full">
      <div className="w-1/4 bg-white border-r">
        <ConversationList onSelectConversation={setSelectedConversation} />
      </div>
      <div className="flex-1">
        <ConversationView conversation={selectedConversation} />
      </div>
      <div className="w-1/4 bg-white border-l">
        <CustomerInfo customer={selectedConversation?.customer} />
      </div>
    </div>
  );
};

export default Inbox;

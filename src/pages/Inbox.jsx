import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route, Link, useNavigate, useParams, useLocation, Navigate } from 'react-router-dom';
import { getConversations, getConversation, getMessages, getEmailMeta, sendChannelMessage, getInboxChanges } from '../api/api';
import { Menu, X, Bell, ChevronDown, Mail, Search, ChevronRight, Paperclip, Send, Star, Tag, Users, Archive } from 'lucide-react';

// Main container for the entire Inbox feature
function Inbox() {
  const [isMenuOpen, setMenuOpen] = useState(false);
  
  return (
    <div className="flex h-screen bg-gray-100 font-sans">
      {/* Sidebar for navigation */}
      <Sidebar isMenuOpen={isMenuOpen} setMenuOpen={setMenuOpen} />
      <div className="flex-1 flex flex-col">
        {/* Top header */}
        <Header onMenuClick={() => setMenuOpen(!isMenuOpen)} />
        {/* Main content area with nested routes */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
          <Routes>
            <Route index element={<Navigate to="conversations" replace />} />
            <Route path="conversations" element={<ConversationListPage />} />
            <Route path="conversations/:conversationId" element={<ConversationPage />} />
            <Route path="details/:conversationId" element={<CustomerDetailsPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function Sidebar({ isMenuOpen, setMenuOpen }) {
  const location = useLocation();
  const navItems = [
    { href: 'conversations', icon: Mail, label: 'Conversations' },
  ];

  const NavLink = ({ to, icon: Icon, children }) => {
    const isActive = location.pathname.includes(`/inbox/${to}`);
    return (
      <Link
        to={to.split('/')[0]} // Base path for comparison
        className={`flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors ${
          isActive
            ? 'bg-blue-100 text-blue-600'
            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
        }`}
      >
        <Icon className="mr-3 h-5 w-5" />
        {children}
      </Link>
    );
  };

  return (
    <>
      <div className={`fixed inset-y-0 left-0 z-40 w-64 bg-white shadow-lg transform ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 ease-in-out md:relative md:translate-x-0 md:flex md:flex-col`}>
        <div className="flex items-center justify-between p-4 border-b">
          <span className="text-xl font-bold text-gray-800">Inbox</span>
          <button onClick={() => setMenuOpen(false)} className="md:hidden">
            <X className="h-6 w-6 text-gray-500" />
          </button>
        </div>
        <nav className="flex-1 p-4 space-y-2">
            {navItems.map(item => <NavLink key={item.href} to={item.href} icon={item.icon}>{item.label}</NavLink>)}
        </nav>
      </div>
      {isMenuOpen && <div className="fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden" onClick={() => setMenuOpen(false)}></div>}
    </>
  );
}

function Header({ onMenuClick }) {
    return (
      <header className="flex-shrink-0 bg-white border-b flex items-center justify-between px-4 sm:px-6 h-16">
        <button onClick={onMenuClick} className="md:hidden">
          <Menu className="h-6 w-6 text-gray-500" />
        </button>
        <div className="text-lg font-semibold text-gray-800">Conversations</div>
        <div className="flex items-center space-x-4">
          <Bell className="h-6 w-6 text-gray-500" />
          <div className="flex items-center space-x-2">
            <div className="h-8 w-8 bg-gray-300 rounded-full"></div>
            <span className="hidden sm:inline">User</span>
            <ChevronDown className="h-4 w-4 text-gray-500" />
          </div>
        </div>
      </header>
    );
}

function ConversationListPage() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadConversations = async () => {
      try {
        setLoading(true);
        const data = await getConversations();
        setConversations(data || []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    loadConversations();
  }, []);

  if (loading) return <div>Loading conversations...</div>;
  if (error) return <div className="text-red-500">Error: {error}</div>;

  return (
    <div className="bg-white rounded-lg shadow-md">
        <div className="p-4 border-b">
            <h2 className="text-xl font-semibold">Conversations</h2>
            <div className="mt-4 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input type="text" placeholder="Search conversations..." className="pl-10 pr-4 py-2 border rounded-lg w-full"/>
            </div>
        </div>
        <ul>
            {conversations.map(convo => (
                <li key={convo.id} onClick={() => navigate(`/inbox/conversations/${convo.id}`)} className="flex items-center p-4 border-b hover:bg-gray-50 cursor-pointer">
                    <div className="h-10 w-10 bg-gray-300 rounded-full mr-4 flex-shrink-0"></div>
                    <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate">{convo.customer?.name || 'Unknown Customer'}</p>
                        <p className="text-sm text-gray-500 truncate">{convo.lastMessage}</p>
                    </div>
                    <div className="text-xs text-gray-400 ml-4 text-right">
                        <p>{convo.time}</p>
                        {convo.unreadCount > 0 && <span className="mt-1 inline-block h-2 w-2 bg-blue-500 rounded-full"></span>}
                    </div>
                </li>
            ))}
        </ul>
    </div>
  );
}

function ConversationPage() {
    const { conversationId } = useParams();
    const [messages, setMessages] = useState([]);
    const [conversation, setConversation] = useState(null);
    const [emailMeta, setEmailMeta] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [newMessage, setNewMessage] = useState("");
    const messagesEndRef = useRef(null);
  
    useEffect(() => {
      const fetchConversation = async () => {
        if (!conversationId) return;
        try {
          setLoading(true);
          const [convo, msgs, meta] = await Promise.all([
            getConversation(conversationId),
            getMessages(conversationId),
            getEmailMeta(conversationId)
          ]);
          setConversation(convo);
          setMessages(msgs || []);
          setEmailMeta(meta);
        } catch (e) {
          setError(e.message);
        } finally {
          setLoading(false);
        }
      };
      fetchConversation();
    }, [conversationId]);
  
    useEffect(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async () => {
        if (!newMessage.trim()) return;
        
        const optimisticMessage = {
            id: `temp-${Date.now()}`,
            text: newMessage,
            direction: 'outbound',
            timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, optimisticMessage]);
        setNewMessage("");

        try {
            await sendChannelMessage('email', {
                to: conversation.customer?.email,
                subject: `Re: ${conversation?.lastMessage}`,
                text: newMessage,
                threadId: emailMeta?.gmailThreadId,
            });
            // Optionally, refetch messages to confirm
            const msgs = await getMessages(conversationId);
            setMessages(msgs || []);
        } catch (e) {
            setError("Failed to send message. Please try again.");
            setMessages(messages.filter(m => m.id !== optimisticMessage.id)); // Rollback
        }
    };
  
    if (loading) return <div>Loading conversation...</div>;
    if (error) return <div className="text-red-500">Error: {error}</div>;
    if (!conversation) return <div>Conversation not found.</div>;
  
    return (
      <div className="flex flex-col h-full bg-white rounded-lg shadow-md">
        <div className="p-4 border-b flex items-center justify-between">
          <div>
            <h2 className="font-semibold">{conversation.customer.name}</h2>
            <p className="text-sm text-gray-500">{conversation.customer.email}</p>
          </div>
          <Link to={`/inbox/details/${conversationId}`} className="text-sm text-blue-500">Details</Link>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map(msg => (
            <div key={msg.id} className={`flex ${msg.direction === 'inbound' ? 'justify-start' : 'justify-end'}`}>
              <div className={`max-w-xs lg:max-w-md p-3 rounded-lg ${msg.direction === 'inbound' ? 'bg-gray-200' : 'bg-blue-500 text-white'}`}>
                <p>{msg.text}</p>
                <p className={`text-xs mt-1 ${msg.direction === 'inbound' ? 'text-gray-500' : 'text-blue-100'} text-right`}>
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
        <div className="p-4 border-t flex items-center">
            <button className="mr-2 text-gray-500 hover:text-gray-700">
                <Paperclip className="h-5 w-5" />
            </button>
            <input 
                type="text" 
                placeholder="Type a message..." 
                className="flex-1 px-4 py-2 border rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
            />
            <button onClick={handleSendMessage} className="ml-2 text-blue-500 hover:text-blue-700 disabled:opacity-50" disabled={!newMessage.trim()}>
                <Send className="h-5 w-5" />
            </button>
        </div>
      </div>
    );
}

function CustomerDetailsPage() {
    const { conversationId } = useParams();
    // In a real app, you'd fetch details based on conversationId
    return (
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4">Customer Details</h2>
        <p>Details for conversation ID: {conversationId}</p>
        {/* Mock details */}
        <div className="mt-4 space-y-2">
            <p><strong>Name:</strong> Jane Doe</p>
            <p><strong>Email:</strong> jane.doe@example.com</p>
            <p><strong>Status:</strong> Active</p>
        </div>
      </div>
    );
}

export default Inbox;

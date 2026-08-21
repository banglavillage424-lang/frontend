import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Routes, Route, Link, useNavigate, useParams, Navigate } from 'react-router-dom';
import { getConversations, getConversation, getMessages, getEmailMeta, sendChannelMessage, syncGmail, processAiMessage } from '../api/api';
import { Search, Paperclip, Send, Mail, Loader2, RefreshCw, Check, X, Edit3, Wand2 } from 'lucide-react';

function Inbox() {
  return (
    <Routes>
      <Route index element={<Navigate to="conversations" replace />} />
      <Route path="conversations" element={<ConversationListPage />} />
      <Route path="conversations/:conversationId" element={<ConversationPage />} />
      <Route path="details/:conversationId" element={<CustomerDetailsPage />} />
    </Routes>
  );
}

function ConversationListPage() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const navigate = useNavigate();

  const handleSync = async () => {
    try {
      setSyncing(true);
      await syncGmail();
      const data = await getConversations();
      setConversations(data || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setSyncing(false);
    }
  };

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

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-500">Loading conversations...</div>;
  if (error) return <div className="text-red-500">Error: {error}</div>;

  return (
    <div className="bg-white rounded-lg shadow-md">
      <div className="p-4 border-b">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Conversations</h2>
          <button onClick={handleSync} disabled={syncing} className="text-sm text-blue-500 hover:text-blue-700 disabled:opacity-50">
            {syncing ? 'Syncing...' : 'Sync Email'}
          </button>
        </div>
        <div className="mt-4 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input type="text" placeholder="Search conversations..." className="pl-10 pr-4 py-2 border rounded-lg w-full" />
        </div>
      </div>
      <ul>
        {conversations.map(convo => (
          <li key={convo.id} onClick={() => navigate(`/inbox/conversations/${convo.id}`)} className="flex items-center p-4 border-b hover:bg-gray-50 cursor-pointer">
            <div className="h-10 w-10 bg-gray-300 rounded-full mr-4 flex-shrink-0"></div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center">
                <p className="font-semibold truncate">{convo.customer?.name || 'Unknown Customer'}</p>
                {convo.channel && (
                  <span className="ml-2 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full flex-shrink-0">
                    {convo.channel}
                    {(convo.channel.includes('Email') || convo.channel.includes('Gmail')) && (
                      <Mail className="inline h-3 w-3 ml-1" />
                    )}
                  </span>
                )}
              </div>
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
  const [pendingTempIds, setPendingTempIds] = useState(new Set());
  const [aiDraft, setAiDraft] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [editingDraft, setEditingDraft] = useState(false);
  const [editedDraft, setEditedDraft] = useState("");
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
        setPendingTempIds(new Set());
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

  const refreshMessages = useCallback(async () => {
    try {
      const msgs = await getMessages(conversationId);
      setMessages(msgs || []);
      setPendingTempIds(new Set());
    } catch (e) {
      console.error('Failed to refresh messages:', e);
    }
  }, [conversationId]);

  useEffect(() => {
    const interval = setInterval(refreshMessages, 3000);
    return () => clearInterval(interval);
  }, [conversationId, refreshMessages]);

  const handleGenerateAiReply = async () => {
    if (!conversationId) return;
    
    setAiLoading(true);
    setAiError(null);
    setAiDraft(null);
    
    try {
      const lastMessage = messages.filter(m => m.direction === 'inbound').pop();
      if (!lastMessage) {
        setAiError('No customer message to respond to.');
        setAiLoading(false);
        return;
      }
      
      const result = await processAiMessage(conversationId, lastMessage.id);
      setAiDraft(result);
      setEditingDraft(false);
      setEditedDraft(result.reply || '');
    } catch (e) {
      setAiError(e.message || 'Failed to generate AI reply.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleRegenerateAiReply = async () => {
    if (!conversationId) return;
    
    setAiLoading(true);
    setAiError(null);
    setAiDraft(null);
    
    try {
      const lastMessage = messages.filter(m => m.direction === 'inbound').pop();
      if (!lastMessage) {
        setAiError('No customer message to respond to.');
        setAiLoading(false);
        return;
      }
      
      const result = await processAiMessage(conversationId, lastMessage.id, true);
      setAiDraft(result);
      setEditingDraft(false);
      setEditedDraft(result.reply || '');
    } catch (e) {
      setAiError(e.message || 'Failed to regenerate AI reply.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleApproveAndSend = async () => {
    const textToSend = editingDraft ? editedDraft : (aiDraft?.reply || '');
    if (!textToSend.trim() || !conversation) return;

    const tempId = `temp-${Date.now()}`;
    setPendingTempIds(prev => new Set([...prev, tempId]));
    setAiDraft(null);
    setEditingDraft(false);
    setAiError(null);

    try {
      const result = await sendChannelMessage('email', {
        to: conversation.customer?.email,
        subject: `Re: ${conversation?.lastMessage}`,
        text: textToSend,
        threadId: emailMeta?.gmailThreadId,
      });

      if (!result.success || result.persisted === false) {
        setError(result.message || "Failed to send approved message.");
        setPendingTempIds(prev => {
          const next = new Set(prev);
          next.delete(tempId);
          return next;
        });
        return;
      }

      await refreshMessages();
    } catch (e) {
      setError(e.message || "Failed to send approved message. Please try again.");
      setPendingTempIds(prev => {
        const next = new Set(prev);
        next.delete(tempId);
        return next;
      });
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    const messageText = newMessage;
    const tempId = `temp-${Date.now()}`;
    setPendingTempIds(prev => new Set([...prev, tempId]));

    const optimisticMessage = {
      id: tempId,
      text: messageText,
      direction: 'outbound',
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, optimisticMessage]);
    setNewMessage("");

    try {
      const result = await sendChannelMessage('email', {
        to: conversation.customer?.email,
        subject: `Re: ${conversation?.lastMessage}`,
        text: messageText,
        threadId: emailMeta?.gmailThreadId,
      });

      if (!result.success || result.persisted === false) {
        setError(result.message || "Failed to send message.");
        setMessages(prev => prev.filter(m => m.id !== tempId));
        setPendingTempIds(prev => {
          const next = new Set(prev);
          next.delete(tempId);
          return next;
        });
        return;
      }

      await refreshMessages();
    } catch (e) {
      setError(e.message || "Failed to send message. Please try again.");
      setMessages(prev => prev.filter(m => m.id !== tempId));
      setPendingTempIds(prev => {
        const next = new Set(prev);
        next.delete(tempId);
        return next;
      });
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-500">Loading conversation...</div>;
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
            <div className={`max-w-xs lg:max-w-md p-3 rounded-lg ${msg.direction === 'inbound' ? 'bg-gray-200' : pendingTempIds.has(msg.id) ? 'bg-orange-100' : 'bg-blue-500 text-white'}`}>
              <p>{msg.text}</p>
              {pendingTempIds.has(msg.id) && (
                <span className="text-xs opacity-70">Sending...</span>
              )}
              <p className={`text-xs mt-1 ${msg.direction === 'inbound' ? 'text-gray-500' : 'text-blue-100'} text-right`}>
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
        
        {/* AI Draft Section */}
        {(aiLoading || aiDraft || aiError) && (
          <div className="mt-4 p-4 border rounded-lg bg-indigo-50">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-indigo-800 flex items-center gap-2">
                {aiLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating AI Reply...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4" />
                    AI Suggested Reply
                  </>
                )}
              </h3>
              {aiDraft && !aiLoading && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-indigo-600">{Math.round((aiDraft.confidence || 0) * 100)}% confidence</span>
                  <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">{aiDraft.intent || 'draft'}</span>
                </div>
              )}
            </div>
            
            {aiError && (
              <div className="text-sm text-red-600 mb-2">{aiError}</div>
            )}
            
            {aiDraft && !aiLoading && (
              <>
                {editingDraft ? (
                  <textarea
                    className="w-full p-2 border rounded-md text-sm mb-2"
                    rows={4}
                    value={editedDraft}
                    onChange={e => setEditedDraft(e.target.value)}
                  />
                ) : (
                  <div className="bg-white p-3 rounded-md text-sm mb-2 border">
                    {aiDraft.reply}
                  </div>
                )}
                
                <div className="flex items-center gap-2">
                  {editingDraft ? (
                    <>
                      <button
                        onClick={() => {
                          setEditingDraft(false);
                          setEditedDraft(aiDraft.reply || '');
                        }}
                        className="text-xs px-3 py-1.5 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                      >
                        Cancel Edit
                      </button>
                      <button
                        onClick={handleApproveAndSend}
                        className="text-xs px-3 py-1.5 bg-green-600 text-white rounded hover:bg-green-700"
                      >
                        Approve & Send
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setEditingDraft(true);
                          setEditedDraft(aiDraft.reply || '');
                        }}
                        className="text-xs px-3 py-1.5 bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200 flex items-center gap-1"
                      >
                        <Edit3 className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        onClick={handleRegenerateAiReply}
                        disabled={aiLoading}
                        className="text-xs px-3 py-1.5 bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200 flex items-center gap-1 disabled:opacity-50"
                      >
                        <RefreshCw className={`h-3 w-3 ${aiLoading ? 'animate-spin' : ''}`} />
                        Regenerate
                      </button>
                      <button
                        onClick={handleApproveAndSend}
                        className="text-xs px-3 py-1.5 bg-green-600 text-white rounded hover:bg-green-700 flex items-center gap-1"
                      >
                        <Check className="h-3 w-3" />
                        Approve & Send
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
            
            {!aiDraft && !aiLoading && !aiError && (
              <button
                onClick={handleGenerateAiReply}
                className="text-sm px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 flex items-center gap-2"
              >
                <Wand2 className="h-4 w-4" />
                Generate AI Reply
              </button>
            )}
          </div>
        )}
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

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-xl font-semibold mb-4">Customer Details</h2>
      <p className="text-gray-500">Details for conversation ID: {conversationId}</p>
      <div className="mt-4 space-y-2">
        <p><strong>Name:</strong> Jane Doe</p>
        <p><strong>Email:</strong> jane.doe@example.com</p>
        <p><strong>Status:</strong> Active</p>
      </div>
    </div>
  );
}

export default Inbox;

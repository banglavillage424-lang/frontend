import React, { useState, useEffect, useRef, useCallback, useMemo, useReducer, useLayoutEffect } from 'react';
import { Routes, Route, Link, useNavigate, useParams, Navigate } from 'react-router-dom';
import {
  getConversations,
  getConversation,
  getMessages,
  getCustomer,
  sendMessengerMessage,
  sendChannelMessage,
  sendEmailFast,
  replyToEmail,
  processAiMessage,
  updateConversationAi,
  getAiRepliesForConversation,
  approveAndSendAiReply,
  rejectAiReply,
  getBotConfig,
} from '../api/api';
import { supabase, useAuth } from '../contexts/AuthContext';
import { getFriendlyAiError } from '../utils/aiErrors.js';
import { API_BASE } from '../config';


import { Search, Paperclip, Send, Mail, Loader2, RefreshCw, Check, X, Edit3, Wand2, Sparkles, AlertCircle } from 'lucide-react';


const downloadChatAttachment = async (messageId, attachmentIndex, attachmentName) => {
  const res = await fetch(`${API_BASE}/api/channels/email/attachments/download?messageId=${encodeURIComponent(messageId)}&attachmentIndex=${encodeURIComponent(attachmentIndex)}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Download failed' }));
    throw new Error(err.error || 'Download failed');
  }
  const data = await res.json();
  if (data?.data?.downloadUrl) {
    const fileRes = await fetch(data.data.downloadUrl);
    if (!fileRes.ok) throw new Error('Failed to fetch file');
    const blob = await fileRes.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = attachmentName || 'attachment';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  } else {
    throw new Error('No download URL available');
  }
};
function formatFileSize(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}


function getMessageKey(msg) {
  if (!msg) return null;
  const candidates = [
    msg.external_message_id,
    msg.gmailMessageId,
    msg.externalId,
    msg.id,
    msg.client_message_id,
  ];
  const key = candidates.find(k => k !== undefined && k !== null && k !== '');
  return key !== undefined ? String(key) : null;
}

function safeMsg(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const gmailId = raw.gmail_message_id || raw.gmailMessageId;
  const id = raw.id || raw.externalId || raw.external_message_id || gmailId || raw.client_message_id;
  if (!id) return null;
  const text = typeof raw.text === 'string' ? raw.text : '';
  const direction = raw.direction === 'outbound' ? 'outbound' : 'inbound';
  const timestamp = typeof raw.timestamp === 'string' && !isNaN(Date.parse(raw.timestamp))
    ? raw.timestamp
    : new Date().toISOString();
  return {
    ...raw,
    id,
    text,
    direction,
    timestamp,
    gmailMessageId: gmailId,
  };
}
function normalizeEmailMessageRow(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const gmailMessageId = raw.gmail_message_id || raw.externalId || raw.external_message_id;
  return {
    ...raw,
    gmailMessageId,
    externalId: gmailMessageId || raw.externalId,
    external_message_id: gmailMessageId || raw.external_message_id,
    text: raw.body || raw.text || '',
    body: raw.body || raw.text || '',
    bodyPlain: raw.body || raw.text || '',
    timestamp: raw.received_at || raw.sent_at || raw.created_at || raw.timestamp || new Date().toISOString(),
    snippet: raw.body || raw.text || '',
  };
}

class ChatErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[CHAT_RENDER_ERROR]', {
      conversationId: this.props.conversationId,
      error: error.message,
      stack: error.stack,
      componentStack: info.componentStack,
    });
  }

  render() {
    if (this.state.hasError) {
      const { messages, conversation } = this.props;
      return (
        <div className="flex flex-col h-full bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-3 sm:p-4 border-b">
            <h2 className="font-semibold truncate">Conversation</h2>
          </div>
          <div className="flex-1 min-w-0 overflow-y-auto p-3 sm:p-4 space-y-3 sm:space-y-4">
            {messages.map(msg => {
              const safe = safeMsg(msg);
              if (!safe) return null;
              const timeStr = (() => {
                try {
                  return new Date(safe.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                } catch {
                  return '';
                }
              })();
              return (
                <div key={safe.id} className={`flex min-w-0 ${safe.direction === 'inbound' ? 'justify-start' : 'justify-end'}`}>
                  <div
                    className={`msg-bubble max-w-[85%] sm:max-w-xs md:max-w-md min-w-0 p-2.5 sm:p-3 rounded-2xl ${safe.direction === 'inbound' ? 'bg-gray-200 text-gray-900' : 'bg-blue-500 text-white'}`}
                  >
                                    {safe.attachments && safe.attachments.length > 0 && (
                      <>
                        {safe.attachments.map((att, idx) => (
                          <button
                            key={idx}
                            onClick={() => downloadChatAttachment(safe.id, idx, att.name)}
                            className="flex items-center gap-1 mb-1"
                          >
                            <Paperclip className="h-4 w-4" />
                            <span className="text-xs truncate">{att.name}</span>
                          </button>
                        ))}
                      </>
                    )}
                    {safe.text && (
                      <p className="msg-body">
                        {safe.text}
                      </p>
                    )}
                     <p className={`text-xs mt-1 ${safe.direction === 'inbound' ? 'text-gray-500' : 'text-blue-100'} ${safe.direction === 'inbound' ? 'text-left' : 'text-right'}`}>
                      {timeStr}
                    </p>
                  </div>
                </div>
              );
            })}
            <div className="flex items-center justify-center p-4">
              <div className="text-center">
                <p className="text-red-600 font-medium mb-2">Conversation temporarily unavailable. Retrying...</p>
                <button
                  onClick={() => this.setState({ hasError: false, error: null })}
                  className="text-sm px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                >
                  Retry
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function normalizeChannel(channel) {
  if (!channel) return '';
  const map = {
    messenger: 'Messenger',
    email: 'Email',
    whatsapp: 'WhatsApp',
    instagram: 'Instagram',
    sms: 'SMS',
    webchat: 'Webchat',
    telegram: 'Telegram',
  };
  return map[String(channel).toLowerCase()] || String(channel);
}

function isConfirmedSentAiReply(result) {
  const reply = result?.data || result;
  if (reply?.sent !== undefined && reply?.sent !== null) {
    return reply.sent === true;
  }
  return reply?.status === 'sent';
}

function deduplicateAndSort(messages) {
  const seen = new Set();
  const result = [];
  for (const raw of messages) {
    const msg = safeMsg(raw);
    if (!msg) continue;
    const key = getMessageKey(msg);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(msg);
  }
  return result.sort((a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0));
}

function replaceOptimisticMessages(messages, incoming, confirmedClientIds = new Set()) {
  const incomingByClientId = new Map();
  for (const raw of incoming) {
    const msg = safeMsg(raw);
    if (!msg || !msg.client_message_id) continue;
    incomingByClientId.set(msg.client_message_id, msg);
  }

  if (incomingByClientId.size === 0 && confirmedClientIds.size === 0) {
    return messages;
  }

  return messages.filter(m => {
    const safe = safeMsg(m);
    if (!safe) return true;
    const hasIncomingMatch = safe.client_message_id && incomingByClientId.has(safe.client_message_id);
    const isConfirmed = safe.client_message_id && confirmedClientIds.has(safe.client_message_id) && !safe.externalId && !safe.gmailMessageId;
    return !(hasIncomingMatch || isConfirmed);
  });
}

function mergeMessages(current, incoming, confirmedClientIds = new Set()) {
  const replaced = replaceOptimisticMessages(current, incoming, confirmedClientIds);
  const merged = [...replaced];
  const existingKeys = new Set(merged.map(getMessageKey));
  for (const raw of incoming) {
    const msg = safeMsg(raw);
    if (!msg) continue;
    const key = getMessageKey(msg);
    if (!key) continue;
    if (!existingKeys.has(key)) {
      merged.push(msg);
      existingKeys.add(key);
    } else {
      const existingIndex = merged.findIndex(m => getMessageKey(m) === key);
      if (existingIndex !== -1) {
        const existing = merged[existingIndex];
        const incomingDefined = Object.fromEntries(
          Object.entries(msg).filter(([_, v]) => v !== undefined && v !== null)
        );
        merged[existingIndex] = { ...existing, ...incomingDefined };
      }
    }
  }
  return merged.sort((a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0));
}

const ACTIONS = {
  INIT: 'INIT',
  ADD_MESSAGES: 'ADD_MESSAGES',
  MERGE_MESSAGES: 'MERGE_MESSAGES',
  UPDATE_MESSAGE: 'UPDATE_MESSAGE',
  REMOVE_MESSAGE: 'REMOVE_MESSAGE',
  CLEAR: 'CLEAR',
};

function chatReducer(state, action) {
  switch (action.type) {
    case ACTIONS.INIT: {
      const sorted = deduplicateAndSort(action.payload);
      console.log('[INBOX-5S-DEBUG] reducer INIT', { payloadLength: action.payload.length, resultCount: sorted.length, timestamp: Date.now() });
      return { ...state, messages: sorted, loading: false, error: null, confirmedClientIds: new Set() };
    }
    case ACTIONS.ADD_MESSAGES: {
      const newMessages = action.payload.map(safeMsg).filter(Boolean);
      console.log('[INBOX-5S-DEBUG] reducer ADD_MESSAGES before', { payloadLength: action.payload.length, currentCount: state.messages.length, timestamp: Date.now() });
      const confirmed = state.confirmedClientIds || new Set();
      const base = replaceOptimisticMessages(state.messages, newMessages, confirmed);
      const result = deduplicateAndSort([...base, ...newMessages]);
      console.log('[INBOX-5S-DEBUG] reducer ADD_MESSAGES after', { resultCount: result.length, timestamp: Date.now() });
      console.log('[INBOX-DEBUG]', { source: 'reducer_ADD_MESSAGES', payloadLength: action.payload.length, messageIds: newMessages.map(m => ({ id: m.id, key: getMessageKey(m) })), resultCount: result.length });
      return { ...state, messages: result };
    }
    case ACTIONS.MERGE_MESSAGES: {
      const serverMessages = action.payload.map(safeMsg).filter(Boolean);
      console.log('[INBOX-5S-DEBUG] reducer MERGE_MESSAGES before', { payloadLength: action.payload.length, currentCount: state.messages.length, timestamp: Date.now() });
      const confirmed = state.confirmedClientIds || new Set();
      const base = replaceOptimisticMessages(state.messages, serverMessages, confirmed);
      const merged = mergeMessages(base, serverMessages, confirmed);
      const result = deduplicateAndSort(merged);
      console.log('[INBOX-5S-DEBUG] reducer MERGE_MESSAGES after', { resultCount: result.length, timestamp: Date.now() });
      console.log('[INBOX-DEBUG]', { source: 'reducer_MERGE_MESSAGES', payloadLength: action.payload.length, resultCount: result.length });
      return { ...state, messages: result };
    }
    case ACTIONS.UPDATE_MESSAGE:
      const updatedMessages = state.messages.map(m =>
        (m.client_message_id && action.payload.client_message_id && m.client_message_id === action.payload.client_message_id) ||
        String(m.id) === String(action.payload.id)
          ? action.payload : m
      );
      console.log('[INBOX-5S-DEBUG] reducer UPDATE_MESSAGE before', { payloadId: action.payload.id, currentCount: state.messages.length, timestamp: Date.now() });
      const updateResult = deduplicateAndSort(updatedMessages);
      console.log('[INBOX-5S-DEBUG] reducer UPDATE_MESSAGE after', { resultCount: updateResult.length, timestamp: Date.now() });
      console.log('[INBOX-DEBUG]', { source: 'reducer_UPDATE_MESSAGE', payloadId: action.payload.id, payloadKey: getMessageKey(action.payload), resultCount: updateResult.length });
      return {
        ...state,
        messages: updateResult,
      };
    case ACTIONS.REMOVE_MESSAGE: {
      const filtered = state.messages.filter(m =>
        String(m.id) !== String(action.payload) &&
        !(m.client_message_id && action.payload && m.client_message_id === action.payload && !m.externalId && !m.gmailMessageId)
      );
      const confirmed = new Set(state.confirmedClientIds || []);
      confirmed.add(action.payload);
      return { ...state, messages: filtered, confirmedClientIds: confirmed };
    }
    case ACTIONS.CLEAR:
      return { ...state, messages: [], loading: false, confirmedClientIds: new Set() };
    default:
      return state;
  }
}

function useChatStore(initialMessages = []) {
  const [state, dispatch] = useReducer(chatReducer, {
    messages: initialMessages,
    loading: true,
    error: null,
    confirmedClientIds: new Set(),
  });

  return { state, dispatch, ACTIONS };
}

function normalizeSuggestionId(value) {
  const id = value && typeof value === 'object' ? value.id : value;
  return id === undefined || id === null ? null : String(id);
}

function mergePendingSuggestions(current = [], incoming = [], acceptedIds = new Set(), removedId = null) {
  const removed = normalizeSuggestionId(removedId);
  const accepted = acceptedIds instanceof Set ? acceptedIds : new Set(acceptedIds || []);
  const merged = new Map();

  for (const suggestion of Array.isArray(current) ? current : []) {
    const id = normalizeSuggestionId(suggestion);
    if (!id || (removed && id === removed) || accepted.has(id) || suggestion?.status !== 'pending_approval') {
      continue;
    }
    merged.set(id, suggestion);
  }

  for (const suggestion of Array.isArray(incoming) ? incoming : []) {
    const id = normalizeSuggestionId(suggestion);
    if (!id || accepted.has(id)) continue;
    if (suggestion?.status === 'pending_approval') {
      merged.set(id, suggestion);
    } else {
      merged.delete(id);
    }
  }

  return Array.from(merged.values());
}

function useSyncEngine({ conversationId, dispatch }) {
  const requestIdRef = useRef(0);
  const activeConversationIdRef = useRef(conversationId);

  useEffect(() => {
    activeConversationIdRef.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) return;

    const syncMessages = async () => {
      const requestId = ++requestIdRef.current;
      console.log('[INBOX-5S-DEBUG] sync tick', { conversationId, requestId, timestamp: Date.now() });

      try {
        console.log('[INBOX-5S-DEBUG] getMessages start', { conversationId, requestId, timestamp: Date.now() });
        const response = await getMessages(conversationId);
        console.log('[INBOX-5S-DEBUG] getMessages response', { conversationId, requestId, messageCount: Array.isArray(response) ? response.length : 0, timestamp: Date.now() });

        if (requestId !== requestIdRef.current) {
          console.log('[INBOX-5S-DEBUG] sync stale', { conversationId, requestId, currentRequestId: requestIdRef.current, timestamp: Date.now() });
          return;
        }

        if (conversationId !== activeConversationIdRef.current) {
          console.log('[INBOX-5S-DEBUG] sync skipped: conversation changed', { conversationId, requestId, activeConversationId: activeConversationIdRef.current, timestamp: Date.now() });
          return;
        }

        const incomingIds = (Array.isArray(response) ? response : []).map(m => m.id).filter(Boolean);
        console.log('[INBOX-5S-DEBUG] incoming message IDs', { conversationId, requestId, ids: incomingIds, timestamp: Date.now() });
        console.log('[INBOX-5S-DEBUG] dispatch MERGE_MESSAGES', { conversationId, requestId, payloadLength: Array.isArray(response) ? response.length : 0, timestamp: Date.now() });
        dispatch({ type: 'MERGE_MESSAGES', payload: response });
      } catch (e) {
        console.log('[INBOX-5S-DEBUG] sync failure', { conversationId, requestId, error: e.message, timestamp: Date.now() });
      }
    };

    const interval = setInterval(syncMessages, 5000);
    syncMessages();

    return () => clearInterval(interval);
  }, [conversationId, dispatch]);
}

function ChatShell({
  conversationId,
  chatState,
  conversation,
  aiEnabled,
  savingAi,
  pendingSuggestions,
  processingSuggestionId,
  aiLoading,
  aiDraft,
  aiError,
  editingDraft,
  editedDraft,
  newMessage,
  pendingTempIds,
  messagesEndRef,
  attachments,
  onRemoveAttachment,
  fileInputRef,
  onFileSelect,
  onAiToggle,
  onGenerateAiReply,
  onRegenerateAiReply,
  onAcceptSuggestion,
  onRejectSuggestion,
  onApproveAndSend,
  onRejectDraft,
  onSendMessage,
  onSetNewMessage,
  onSetEditingDraft,
  onSetEditedDraft,
  showBotPanel,
  letAiFullyHandle,
  onSetShowBotPanel,
}) {
  const chatContainerRef = useRef(null);
  const initialScrollDoneRef = useRef(false);
  console.log('[CHAT_SHELL] render', { conversationId, messageCount: chatState.messages.length });


  useLayoutEffect(() => {
    if (!chatContainerRef.current || chatState.messages.length === 0 || initialScrollDoneRef.current) {
      return;
    }
    initialScrollDoneRef.current = true;
    chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
  }, [chatState.messages.length, conversationId]);
  if (!conversation) {
    return (
      <div className="flex flex-col h-full bg-white rounded-lg shadow-md overflow-hidden">
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-gray-500">Conversation not found.</p>
        </div>
      </div>
    );
  }

  const ch = normalizeChannel(conversation?.channel);


  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-md overflow-hidden">
      <div className="p-3 sm:p-4 border-b flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Link
            to="/inbox/conversations"
            className="md:hidden flex-shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-lg text-gray-600 hover:bg-gray-100"
            aria-label="Back to conversations"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </Link>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold truncate">{(() => {
              const customer = Array.isArray(conversation.customer) ? conversation.customer[0] : conversation.customer;
              return customer?.name || 'Messenger Customer';
            })()}</h2>
            <p className="text-sm text-gray-500 truncate">
              {(() => {
                const customer = Array.isArray(conversation.customer) ? conversation.customer[0] : conversation.customer;
                return customer?.external_customer_id || customer?.email || 'Messenger Customer';
              })()}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 flex-wrap justify-end">
          <span className={`text-xs px-2 py-1 rounded-full whitespace-nowrap ${
            ch === 'Gmail' ? 'bg-blue-100 text-blue-700' :
            ch === 'Messenger' ? 'bg-purple-100 text-purple-700' :
            ch === 'WhatsApp' ? 'bg-green-100 text-green-700' :
            ch === 'Instagram' ? 'bg-pink-100 text-pink-700' :
            ch === 'Telegram' ? 'bg-sky-100 text-sky-700' :
            ch === 'SMS' ? 'bg-orange-100 text-orange-700' :
            'bg-gray-100 text-gray-500'
          }`}>
            {ch}
          </span>
          <span className={`hidden sm:inline-flex text-xs px-2 py-1 rounded-full whitespace-nowrap ${aiEnabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
            AI Auto Reply: {aiEnabled ? 'ON' : 'OFF'}
          </span>
          <button
            onClick={onAiToggle}
            disabled={savingAi}
            className={`min-h-[36px] px-3 py-1.5 rounded-full text-xs font-medium transition disabled:opacity-50 whitespace-nowrap ${aiEnabled ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-green-100 text-green-700 hover:bg-green-200'}`}
            aria-label={aiEnabled ? 'Turn AI auto reply off' : 'Turn AI auto reply on'}
          >
            {savingAi ? 'Saving...' : aiEnabled ? 'Turn AI Off' : 'Turn AI On'}
          </button>
          <Link to={`/inbox/details/${conversationId}`} className="text-sm text-blue-500 hover:underline whitespace-nowrap min-h-[36px] inline-flex items-center">Details</Link>
        </div>
      </div>
      <div ref={chatContainerRef} className="flex-1 min-w-0 overflow-y-auto p-3 sm:p-4 space-y-3 sm:space-y-4">
         {console.log('[INBOX-5S-DEBUG] render start', { conversationId, messagesCount: chatState.messages.length, timestamp: Date.now() })}
        {chatState.messages.map(msg => {
          const safe = safeMsg(msg);
          console.log('[INBOX-5S-DEBUG] rendering msg', { conversationId, id: safe.id, key: getMessageKey(safe), text: safe.text?.substring(0,50), direction: safe.direction, timestamp: safe.timestamp, renderTimestamp: Date.now() });
          if (!safe) return null;
          const timeStr = (() => {
            try {
              return new Date(safe.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            } catch {
              return '';
            }
          })();
          return (
            <div key={safe.id} className={`flex min-w-0 ${safe.direction === 'inbound' ? 'justify-start' : 'justify-end'}`}>
              <div
                className={`msg-bubble max-w-[85%] sm:max-w-xs md:max-w-md min-w-0 p-2.5 sm:p-3 rounded-2xl ${safe.direction === 'inbound' ? 'bg-gray-200 text-gray-900' : pendingTempIds.has(safe.id) ? 'bg-orange-100 text-gray-900' : 'bg-blue-500 text-white'}`}
              >
                 {safe.attachments && safe.attachments.length > 0 && (
                   <>
                     {safe.attachments.map((att, idx) => (
                       <button key={idx} onClick={() => downloadChatAttachment(safe.id, idx, att.name)} className="flex items-center gap-1 mb-1">
                         <Paperclip className="h-4 w-4" />
                         <span className="text-xs truncate">{att.name}</span>
                       </button>
                     ))}
                   </>
                 )}
                 {safe.text && (
                   <p className="msg-body">
                     {safe.text}
                   </p>
                 )}
                {pendingTempIds.has(safe.id) && (
                  <span className="text-xs opacity-70">Sending...</span>
                )}
                <p className={`text-xs mt-1 ${safe.direction === 'inbound' ? 'text-gray-500' : 'text-blue-100'} ${safe.direction === 'inbound' ? 'text-left' : 'text-right'}`}>
                  {timeStr}
                </p>
              </div>
            </div>
          );
        })}

        {pendingSuggestions.map(suggestion => (
          <PendingAiSuggestionCard
            key={suggestion.id}
            suggestion={suggestion}
            onAccept={onAcceptSuggestion}
            onReject={onRejectSuggestion}
            processing={processingSuggestionId === suggestion.id}
            letAiFullyHandle={letAiFullyHandle}
          />
        ))}

        <div ref={messagesEndRef} />

        
      </div>
      <div className="border-t">
        {(showBotPanel || pendingSuggestions.length > 0 || aiLoading || aiDraft || aiError) && (
          <div className="p-3 bg-indigo-50 border-b border-indigo-100">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <Wand2 className="h-4 w-4 text-indigo-600 flex-shrink-0" />
                <span className="text-sm font-semibold text-indigo-800 truncate">
                  {aiLoading ? 'Generating AI Reply...' : 'AI Suggested Reply'}
                </span>
                {aiDraft && !aiLoading && (
                  <>
                    <span className="text-xs text-indigo-600 whitespace-nowrap">
                      {Math.round((aiDraft.confidence || 0) * 100)}% confidence
                    </span>
                    <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full whitespace-nowrap">
                      {aiDraft.intent || 'draft'}
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => onSetShowBotPanel(false)}
                className="flex-shrink-0 text-gray-400 hover:text-gray-600 p-1"
                aria-label="Close bot panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {aiError && (
              <div className="mb-2 p-3 rounded-md bg-amber-50 border border-amber-200">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-amber-800">{aiError.title}</p>
                    <p className="text-xs text-amber-700 mt-0.5">{aiError.message}</p>
                  </div>
                </div>
                {aiError.retryable && (
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={handleRetryAiReply}
                      disabled={aiLoading}
                      className="text-xs px-3 py-1.5 min-h-[32px] bg-amber-100 text-amber-800 rounded hover:bg-amber-200 inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3 w-3 ${aiLoading ? 'animate-spin' : ''}`} />
                      Try again
                    </button>
                    <button
                      type="button"
                      onClick={refreshMessages}
                      disabled={aiLoading}
                      className="text-xs px-3 py-1.5 min-h-[32px] bg-white text-amber-800 border border-amber-300 rounded hover:bg-amber-50 inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      Refresh
                    </button>
                  </div>
                )}
              </div>
            )}

            {aiDraft && !aiLoading && (
              <>
                {editingDraft ? (
                  <textarea
                    className="w-full p-2 border rounded-md text-sm mb-2 bg-white"
                    rows={2}
                    value={editedDraft}
                    onChange={e => onSetEditedDraft(e.target.value)}
                    aria-label="Edit AI suggestion"
                  />
                ) : (
                  <div className="bg-white p-2 rounded-md text-sm mb-2 border text-gray-900">
                    {aiDraft.reply}
                  </div>
                )}

                <div className="flex items-center gap-2 flex-wrap">
                  {editingDraft ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onSetEditingDraft(false);
                          onSetEditedDraft(aiDraft.reply || '');
                        }}
                        className="text-xs px-3 py-1.5 min-h-[32px] bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                      >
                        Cancel Edit
                      </button>
                      {!letAiFullyHandle && (
                        <button
                          type="button"
                          onClick={onApproveAndSend}
                          className="text-xs px-3 py-1.5 min-h-[32px] bg-green-600 text-white rounded hover:bg-green-700 inline-flex items-center gap-1"
                        >
                          <Check className="h-3 w-3" />
                          Approve &amp; Send
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      {!letAiFullyHandle && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onSetEditingDraft(true);
                              onSetEditedDraft(aiDraft.reply || '');
                            }}
                            className="text-xs px-3 py-1.5 min-h-[32px] bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200 inline-flex items-center gap-1"
                          >
                            <Edit3 className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={onRegenerateAiReply}
                            disabled={aiLoading}
                            className="text-xs px-3 py-1.5 min-h-[32px] bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200 inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            <RefreshCw className={`h-3 w-3 ${aiLoading ? 'animate-spin' : ''}`} />
                            Regenerate
                          </button>
                        </>
                      )}
                      {!letAiFullyHandle && (
                        <button
                          type="button"
                          onClick={onApproveAndSend}
                          className="text-xs px-3 py-1.5 min-h-[32px] bg-green-600 text-white rounded hover:bg-green-700 inline-flex items-center gap-1"
                        >
                          <Check className="h-3 w-3" />
                          Approve &amp; Send
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onRejectDraft}
                        disabled={processingSuggestionId === aiDraft.aiReplyId}
                        className="text-xs px-3 py-1.5 min-h-[32px] bg-red-100 text-red-700 rounded hover:bg-red-200 inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <X className="h-3 w-3" />
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </>
            )}

            {!aiDraft && !aiLoading && !aiError && pendingSuggestions.length > 0 && (
              <div className="text-sm text-indigo-700">
                You have {pendingSuggestions.length} pending AI suggestion{pendingSuggestions.length > 1 ? 's' : ''}. Review them in the chat or generate a new reply.
              </div>
            )}

            {!aiDraft && !aiLoading && !aiError && pendingSuggestions.length === 0 && (
              <button
                type="button"
                onClick={onGenerateAiReply}
                className="text-sm px-4 py-2 min-h-[36px] bg-indigo-600 text-white rounded hover:bg-indigo-700 inline-flex items-center gap-2"
              >
                <Wand2 className="h-4 w-4" />
                Generate AI Reply
              </button>
            )}
          </div>
        )}
      </div>
      <div className="p-2.5 sm:p-4 border-t bg-white">
        <div className="flex items-end gap-2 min-w-0">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={onFileSelect}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-shrink-0 inline-flex items-center justify-center w-10 h-10 min-w-[44px] min-h-[44px] rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100"
            aria-label="Attach file"
          >
            <Paperclip className="h-5 w-5" />
          </button>
          {attachments.length > 0 || newMessage.trim() ? (
            <div className="flex flex-col gap-1.5 flex-1 min-w-0">
              {attachments.map((att, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-gray-50 rounded-full px-3 py-1.5">
                  <Paperclip className="h-4 w-4 text-gray-500 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-700 truncate max-w-[120px] sm:max-w-xs">{att.name}</p>
                    <p className="text-xs text-gray-500">{formatFileSize(att.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveAttachment(idx)}
                    className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-200"
                    aria-label={"Remove " + att.name}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <input
                type="text"
                placeholder="Type a message..."
                className="w-full px-3 py-2 min-h-[44px] border rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                value={newMessage}
                onChange={e => onSetNewMessage(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), onSendMessage())}
                aria-label="Message"
              />
            </div>
          ) : (
            <input
              type="text"
              placeholder="Type a message..."
              className="flex-1 min-w-0 px-3 sm:px-4 py-2.5 min-h-[44px] border rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              value={newMessage}
              onChange={e => onSetNewMessage(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), onSendMessage())}
              aria-label="Message"
            />
          )}
          <button
            type="button"
            onClick={() => {
              onSetShowBotPanel(true);
              onGenerateAiReply();
            }}
            className="flex-shrink-0 inline-flex items-center justify-center w-10 h-10 min-w-[44px] min-h-[44px] rounded-full text-indigo-500 hover:text-indigo-700 hover:bg-indigo-50"
            aria-label="Ask Bot"
            title="Ask Bot for a suggested reply"
          >
            <Wand2 className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onSendMessage}
            className="flex-shrink-0 inline-flex items-center justify-center w-10 h-10 min-w-[44px] min-h-[44px] rounded-full text-blue-500 hover:text-blue-700 hover:bg-blue-50 disabled:opacity-50 disabled:hover:bg-transparent"
            disabled={!newMessage.trim() && attachments.length === 0}
            aria-label="Send message"
          >
            <Send className="h-5 w-5" />
          </button>
        </div>
      </div>

    </div>
  );
}


function PendingAiSuggestionCard({ suggestion, onAccept, onReject, processing, letAiFullyHandle }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(suggestion.reply_text || suggestion.reply || '');
  useEffect(() => {
    setText(suggestion.reply_text || suggestion.reply || '');
  }, [suggestion.id, suggestion.reply_text, suggestion.reply]);

  const intentLabel = suggestion.intent || 'AI suggestion';
  const confidence = typeof suggestion.confidence === 'number' ? Math.round(suggestion.confidence * 100) : null;

  return (
    <div className="flex justify-end min-w-0">
      <div className="msg-bubble max-w-[90%] sm:max-w-md min-w-0 p-3 rounded-2xl bg-indigo-50 border border-indigo-200 text-gray-900">
        <div className="flex items-center justify-between mb-1 gap-2 flex-wrap">
          <div className="flex items-center gap-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3 w-3" />
            AI SUGGESTION
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {confidence !== null && (
              <span className="text-[10px] text-indigo-600 whitespace-nowrap">{confidence}% confidence</span>
            )}
            <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full whitespace-nowrap">
              {intentLabel}
            </span>
          </div>
        </div>
        {editing ? (
          <textarea
            className="w-full p-2 border rounded-md text-sm mb-2 bg-white max-w-full"
            rows={4}
            value={text}
            onChange={e => setText(e.target.value)}
            aria-label="Edit AI suggestion"
          />
        ) : (
          <p className="msg-body text-sm mb-2">{text}</p>
        )}
        <div className="flex items-center gap-2 flex-wrap">
          {editing ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setText(suggestion.reply_text || suggestion.reply || '');
                }}
                disabled={processing}
                className="text-xs px-3 py-2 min-h-[36px] bg-gray-200 text-gray-700 rounded hover:bg-gray-300 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onAccept(suggestion, text)}
                disabled={processing || !text.trim()}
                className="text-xs px-3 py-2 min-h-[36px] bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 inline-flex items-center gap-1"
              >
                <Check className="h-3 w-3" />
                Edit &amp; Send
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onAccept(suggestion)}
                disabled={processing}
                className="text-xs px-3 py-2 min-h-[36px] bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 inline-flex items-center gap-1"
              >
                <Check className="h-3 w-3" />
                Accept &amp; Send
              </button>
              <button
                type="button"
                onClick={() => setEditing(true)}
                disabled={processing}
                className="text-xs px-3 py-2 min-h-[36px] bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200 disabled:opacity-50 inline-flex items-center gap-1"
              >
                <Edit3 className="h-3 w-3" />
                Edit
              </button>
              {!letAiFullyHandle && (
                <button
                  type="button"
                  onClick={() => onReject(suggestion)}
                  disabled={processing}
                  className="text-xs px-3 py-2 min-h-[36px] bg-red-100 text-red-700 rounded hover:bg-red-200 disabled:opacity-50 inline-flex items-center gap-1"
                >
                  <X className="h-3 w-3" />
                  Reject
                </button>
              )}
            </>
          )}
        </div>
        <p className="text-[10px] mt-1 text-indigo-400 text-right">
          {suggestion.created_at ? new Date(suggestion.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
        </p>
      </div>
    </div>
  );
}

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
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const navigate = useNavigate();
  const mountedRef = useRef(true);

  const [searchTerm, setSearchTerm] = useState('');
  const clearSearch = () => setSearchTerm('');

  const filteredConversations = useMemo(() => {
    if (!searchTerm.trim()) return conversations;
    const term = searchTerm.toLowerCase().trim();
    return conversations.filter(c => {
      const name = (c.customer?.name || '').toLowerCase();
      const email = (c.customer?.email || '').toLowerCase();
      const lastMsg = (c.lastMessage || '').toLowerCase();
      const channel = (c.channel || '').toLowerCase();
      const display = (c.channelDisplay || normalizeChannel(c.channel) || '').toLowerCase();
      return name.includes(term) || email.includes(term) || lastMsg.includes(term) || channel.includes(term) || display.includes(term);
      });
  }, [conversations, searchTerm]);

  const loadConversations = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getConversations();
      if (mountedRef.current) {
        setConversations(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      if (mountedRef.current) {
        setError(e.message);
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const handleRefresh = async () => {
    try {
      setSyncing(true);
      const data = await getConversations();
      if (mountedRef.current) {
        setConversations(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      if (mountedRef.current) {
        setError(e.message);
      }
    } finally {
      if (mountedRef.current) {
        setSyncing(false);
      }
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    loadConversations();

    const interval = setInterval(() => {
      if (mountedRef.current) {
        loadConversations();
      }
    }, 60000);

    return () => {
      mountedRef.current = false;
      clearInterval(interval);
    };
  }, [loadConversations]);

  useEffect(() => {
    if (!supabase || !user?.id) return;

    console.log('[CONVERSATIONS_REALTIME] subscription created', { table: 'conversations', filter: `owner_user_id=eq.${user.id}` });

    function transformRealtimeConversation(payload, existing) {
      const nw = payload.new || {};
      return {
        ...nw,
        id: nw.id,
        customer: existing?.customer || {},
        channel: nw.channel,
        channelDisplay: normalizeChannel(nw.channel),
        lastMessage: nw.last_message,
        time: nw.time,
        unreadCount: nw.unread_count,
        priority: nw.priority,
        status: nw.status,
        aiEnabled: nw.ai_enabled,
        updated_at: nw.updated_at,
      };
    }

    const channel = supabase
      .channel('inbox-conversations')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'conversations',
        filter: `owner_user_id=eq.${user.id}`,
      }, (payload) => {
        console.log('[CONVERSATIONS_REALTIME] event received', {
          table: 'conversations',
          eventType: payload.eventType,
          recordId: payload.new?.id || payload.old?.id,
        });
        if (payload.eventType === 'DELETE') {
          setConversations(prev => {
            const next = prev.filter(c => c.id !== payload.old?.id);
            console.log('[CONVERSATIONS_REALTIME] conversation removed', { conversationId: payload.old?.id });
            return next;
          });
          return;
        }
        setConversations(prev => {
          const existing = prev.find(c => c.id === payload.new.id);
          const transformed = transformRealtimeConversation(payload, existing);
          let next;
          if (payload.eventType === 'INSERT') {
            if (existing) {
              console.log('[CONVERSATIONS_REALTIME] duplicate conversation ignored', { conversationId: payload.new.id });
              return prev;
            }
            next = [transformed, ...prev];
            console.log('[CONVERSATIONS_REALTIME] conversation added', { conversationId: payload.new.id });
          } else if (payload.eventType === 'UPDATE') {
            if (!existing) {
              next = [transformed, ...prev];
            } else {
              next = prev.map(c => c.id === transformed.id ? transformed : c);
            }
            console.log('[CONVERSATIONS_REALTIME] conversation updated', {
              conversationId: payload.new.id,
              unreadCount: transformed.unreadCount,
              status: transformed.status,
            });
          } else {
            next = prev;
          }
          next.sort((a, b) => {
            const ta = a.updated_at ? Date.parse(a.updated_at) : 0;
            const tb = b.updated_at ? Date.parse(b.updated_at) : 0;
            return tb - ta;
          });
          return next;
        });
      })
      .subscribe((status) => {
        console.log('[CONVERSATIONS_REALTIME] subscription status', { table: 'conversations', status });
      });

    return () => {
      console.log('[CONVERSATIONS_REALTIME] unsubscribing', { table: 'conversations' });
      supabase.removeChannel(channel);
    };
  }, [user ? user.id : undefined]);

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-500">Loading conversations...</div>;
  if (error) return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="text-red-600 text-sm" role="alert">Error: {error}</div>
      <button onClick={loadConversations} className="mt-3 px-3 py-2 min-h-[36px] text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700">Retry</button>
    </div>
  );

  if (conversations.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
        <p className="font-medium text-gray-700 mb-1">No conversations yet</p>
        <p className="text-sm">They'll appear here when customers reach out via your connected channels.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <div className="p-3 sm:p-4 border-b">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-semibold">Conversations</h2>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={syncing}
            className="text-sm text-blue-500 hover:text-blue-700 disabled:opacity-50 px-3 py-2 min-h-[36px] rounded hover:bg-blue-50"
            aria-label="Refresh conversations"
          >
            {syncing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
        <div className="mt-3 sm:mt-4 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" aria-hidden="true" />
          <input
            type="search"
            placeholder="Search conversations..."
            aria-label="Search conversations"
            onChange={e => setSearchTerm(e.target.value)}
            value={searchTerm}
            className="pl-10 pr-4 py-2.5 min-h-[44px] border rounded-lg w-full"
          />
          {searchTerm && <button onClick={clearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X className="h-4 w-4" /></button>}
        </div>
      </div>
      <ul>
        {filteredConversations.map(convo => (
          <li
            key={convo.id}
            onClick={() => navigate(`/inbox/conversations/${convo.publicId}`)}
            className="flex items-center p-3 sm:p-4 border-b last:border-b-0 hover:bg-gray-50 active:bg-gray-100 cursor-pointer gap-3 min-w-0"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/inbox/conversations/${convo.publicId}`); } }}
          >
            <div className="h-10 w-10 sm:h-12 sm:w-12 bg-gray-300 rounded-full flex-shrink-0" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <p className="font-semibold truncate min-w-0 flex-1">{convo.customer?.name || 'Unknown Customer'}</p>
                {convo.channel && (
                  <span className="text-[10px] sm:text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full flex-shrink-0 whitespace-nowrap">
                    {normalizeChannel(convo.channel)}
                  </span>
                )}
                {convo.ai_enabled !== undefined && (
                  <span className={`text-[10px] sm:text-xs px-2 py-0.5 rounded-full flex-shrink-0 whitespace-nowrap ${convo.ai_enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    AI {convo.ai_enabled ? 'ON' : 'OFF'}
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 truncate mt-0.5">{convo.lastMessage}</p>
            </div>
            <div className="text-xs text-gray-400 flex-shrink-0 text-right whitespace-nowrap">
              <p>{convo.time}</p>
              {convo.unreadCount > 0 && <span className="mt-1 inline-block h-2 w-2 bg-blue-500 rounded-full" aria-label={`${convo.unreadCount} unread`}></span>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ConversationPage() {
  console.log('[CHAT_LIFECYCLE] ConversationPage mounted');
  const { conversationId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const messagesEndRef = useRef(null);
  const mountedRef = useRef(true);
  const chatShellMountedRef = useRef(false);
  const refreshingRef = useRef(false);
  const pollVersionRef = useRef(0);
  const messagesRef = useRef([]);

  const [conversation, setConversation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newMessage, setNewMessage] = useState("");
  const [pendingTempIds, setPendingTempIds] = useState(new Set());
  const [aiDraft, setAiDraft] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [editingDraft, setEditingDraft] = useState(false);
  const [editedDraft, setEditedDraft] = useState("");
  const [aiEnabled, setAiEnabled] = useState(false);
  const [savingAi, setSavingAi] = useState(false);
  const [pendingSuggestions, setPendingSuggestions] = useState([]);
  const acceptedSuggestionIdsRef = useRef(new Set());
  const [processingSuggestionId, setProcessingSuggestionId] = useState(null);
  const [numericConversationId, setNumericConversationId] = useState(null);

  const [attachments, setAttachments] = useState([]);
  const fileInputRef = useRef(null);

  const fileToBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      dataUrl: reader.result,
    });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    const MAX_SIZE = 25 * 1024 * 1024;
    const allowedTypes = [
      'application/pdf',
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain', 'text/csv',
      'application/zip', 'application/x-zip-compressed',
    ];

    for (const file of files) {
      if (file.size > MAX_SIZE) {
        setError('File "' + file.name + '" exceeds 25MB limit.');
        continue;
      }
      const ext = file.name.split('.').pop()?.toLowerCase();
      const allowedExts = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'doc', 'docx', 'xls', 'xlsx', 'txt', 'csv', 'zip'];
      const typeOk = allowedTypes.includes(file.type) || (ext && allowedExts.includes(ext));
      if (!typeOk) {
        setError('File type not allowed: "' + file.name + '".');
        continue;
      }
      try {
        const att = await fileToBase64(file);
        setAttachments(prev => [...prev, att]);
      } catch {
        setError('Failed to read file "' + file.name + '".');
      }
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveAttachment = (idx) => {
    setAttachments(prev => prev.filter((_, i) => i !== idx));
  };

  const [showBotPanel, setShowBotPanel] = useState(false);
  const [letAiFullyHandle, setLetAiFullyHandle] = useState(false);

  const { state: chatState, dispatch } = useChatStore([]);

  useSyncEngine({ conversationId, dispatch });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      console.log('[CHAT_LIFECYCLE] ConversationPage unmounted', { conversationId });
    };
  }, [conversationId]);

  useEffect(() => {
    console.log('[INBOX-DEBUG]', { source: 'setPendingSuggestions_direct', previousLength: pendingSuggestions.length, newLength: 0 });
    setPendingSuggestions([]);
    setAiDraft(null);
    setAiLoading(false);
    setAiError(null);
    setEditingDraft(false);
    setEditedDraft('');
    setProcessingSuggestionId(null);
  }, [conversationId]);

  const uniqueMessages = useMemo(() => {
    const seen = new Set();
    const valid = [];
    for (const raw of chatState.messages) {
      const msg = safeMsg(raw);
      if (!msg) continue;
      const key = getMessageKey(msg);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      valid.push(msg);
    }
    return valid;
  }, [chatState.messages]);

  useEffect(() => {
    console.log('[CONVERSATION_TRACE]', {
      conversationId,
      messageCount: chatState.messages.length,
      hasConversation: !!conversation,
      loading,
      error,
      uniqueCount: uniqueMessages.length,
    });
  }, [conversationId, chatState.messages.length, !!conversation, loading, error, uniqueMessages.length]);

  useEffect(() => {
    console.log('[CHAT_STATE] messages changed', { conversationId, count: chatState.messages.length, uniqueCount: uniqueMessages.length });
  }, [chatState.messages, conversationId, uniqueMessages.length]);

  useEffect(() => {
    messagesRef.current = chatState.messages;
      console.log('[INBOX-5S-DEBUG] messagesRef updated', { conversationId, count: chatState.messages.length, timestamp: Date.now() });
  }, [chatState.messages]);

  useEffect(() => {
    console.log('[CHAT_STATE] conversation changed', { conversationId, hasConversation: !!conversation, conversationId: conversation?.id });
  }, [conversation, conversationId]);

  useEffect(() => {
    console.log('[CHAT_STATE] loading changed', { conversationId, loading });
  }, [loading, conversationId]);

  useEffect(() => {
    if (error) {
      console.log('[CHAT_STATE] error set', { conversationId, error });
    }
  }, [error, conversationId]);

  useEffect(() => {
    console.log('[CHAT_STORE] dispatch', { conversationId, messageCount: chatState.messages.length, loading: chatState.loading, error: chatState.error });
  }, [chatState.messages.length, chatState.loading, chatState.error, conversationId]);

  useEffect(() => {
    if (conversation?.aiEnabled !== undefined) {
      setAiEnabled(conversation.aiEnabled);
    }
  }, [conversation?.aiEnabled]);

  const sendChannelMessageSafe = async (channel, conversationId, text, attachments) => {
    const normalizedChannel = String(channel || "").trim().toLowerCase();
    if (normalizedChannel === 'email') {
      const customerEmail = conversation?.customer?.email || conversation?.customer?.external_customer_id || '';
      return sendEmailFast({
        conversationId,
        to: customerEmail,
        subject: 'Re: Support Request',
        text,
        clientMessageId: crypto.randomUUID(),
        ...(Array.isArray(attachments) && attachments.length > 0 ? { attachments: attachments.map(a => ({
          name: a.name,
          size: a.size,
          type: a.type,
          dataUrl: a.dataUrl,
        })) } : {}),
      });
    }
    if (normalizedChannel === 'messenger') {
      return sendMessengerMessage({ conversationId, text });
    }
    return sendChannelMessage(normalizedChannel, { conversationId, text });
  };

  const handleAiToggle = async () => {
    if (!conversationId) return;
    const newValue = !aiEnabled;
    setSavingAi(true);
    try {
      await updateConversationAi(conversationId, newValue);
      setAiEnabled(newValue);
      setConversation(prev => prev ? { ...prev, aiEnabled: newValue } : prev);
    } catch (e) {
      setError(e.message || 'Failed to update AI setting');
    } finally {
      setSavingAi(false);
    }
  };

  const loadPendingSuggestions = useCallback(async () => {
    if (!conversationId) return;
    try {
      const data = await getAiRepliesForConversation(conversationId);
      const arr = Array.isArray(data) ? data : [];
      console.log('[INBOX-DEBUG]', { source: 'loadPendingSuggestions', serverCount: arr.length });
      setPendingSuggestions(prev => {
        const merged = mergePendingSuggestions(
          prev,
          arr.filter(r => r.status === 'pending_approval'),
          acceptedSuggestionIdsRef.current
        );
        console.log('[INBOX-DEBUG]', { source: 'loadPendingSuggestions', pendingCountAfterMerge: merged.length });
        return merged;
      });
    } catch (e) {
      console.error('Failed to load AI suggestions:', e);
    }
  }, [conversationId]);

  useEffect(() => {
    const fetchConversation = async () => {
      console.log('[CHAT_FETCH] start', { conversationId, isInitialLoad: !chatShellMountedRef.current });
      if (!conversationId) return;

      try {
        const [convo, msgs] = await Promise.all([
          getConversation(conversationId),
          getMessages(conversationId),
        ]);

        const normalizedConvo = {
          ...convo,
          customer: Array.isArray(convo.customer) ? (convo.customer[0] || {}) : (convo.customer || {}),
        };
        if (mountedRef.current) {
          setConversation(normalizedConvo);
          setNumericConversationId(convo.id);
        }

        const normalized = (Array.isArray(msgs) ? msgs : []).map(safeMsg).filter(Boolean);
        if (mountedRef.current) {
          dispatch({ type: 'INIT', payload: normalized });
        }
        console.log('[CHAT_FETCH] messages set', { conversationId, count: Array.isArray(msgs) ? msgs.length : 0 });
        if (mountedRef.current) {
          chatShellMountedRef.current = true;
        }

        if (mountedRef.current) {
          setPendingTempIds(new Set());
        }
        if (mountedRef.current) {
          await loadPendingSuggestions();
        }
        if (mountedRef.current) {
          setError(null);
        }
      } catch (e) {
        console.log('[CHAT_FETCH] error', { conversationId, error: e.message });
        if (mountedRef.current) {
          setError(e.message);
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    };

    fetchConversation();

    return () => {
      mountedRef.current = false;
    };
  }, [conversationId, dispatch, loadPendingSuggestions]);
  useEffect(() => {
    if (!conversation?.channel || !user?.id) return;
    const loadBotConfig = async () => {
      try {
        const configs = await getBotConfig();
        const channelConfig = Array.isArray(configs) ? configs.find(c => c.channel === conversation.channel) : null;
        if (channelConfig) {
          setLetAiFullyHandle(!!channelConfig.let_ai_fully_handle);
        }
      } catch (e) {
        console.error('Failed to load bot config:', e);
      }
    };
    loadBotConfig();
  }, [conversation?.channel, user?.id]);
  useEffect(() => {
    if (!supabase || !user?.id || !conversationId || !numericConversationId) return;

    console.log('[CHAT_REALTIME] subscription created', { conversationId, table: 'messages' });

    const msgChannel = supabase
      .channel(`messages-${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${numericConversationId}`,
      }, (payload) => {
        console.log('[CHAT_REALTIME] event received', { table: 'messages', eventType: payload.eventType, recordId: payload.new?.id, conversationId });
        const raw = payload.new;
        if (!raw || typeof raw !== 'object') return;
        const newMsg = safeMsg(raw);
        if (!newMsg) return;
        const gmailId = raw.gmail_message_id || raw.gmailMessageId;
        if (gmailId) {
          newMsg.id = gmailId;
        }
        const dedupKey = getMessageKey(newMsg);
        if (!dedupKey) return;
        console.log('[INBOX-DEBUG]', { source: 'messages_realtime', databaseId: payload.new?.id, messageId: newMsg.id, client_message_id: newMsg.client_message_id, external_message_id: newMsg.external_message_id, gmail_message_id: newMsg.gmailMessageId, externalId: newMsg.externalId, conversation_id: conversationId, sender: newMsg.sender, timestamp: newMsg.timestamp, text: newMsg.text, currentGetMessageKey: getMessageKey(newMsg), action: 'dispatch ADD_MESSAGES' });
        const existingKeys = new Set(messagesRef.current.map(m => getMessageKey(m)));
        if (existingKeys.has(dedupKey)) {
          const existingOptimistic = messagesRef.current.some(m => {
            const safe = safeMsg(m);
            return safe && safe.client_message_id && !safe.externalId && !safe.gmailMessageId && getMessageKey(safe) === dedupKey;
          });
          if (!existingOptimistic) {
            console.log('[INBOX-DEBUG]', { source: 'messages_realtime_duplicate', messageId: dedupKey, action: 'skipped' });
            return;
          }
        }
        dispatch({ type: 'ADD_MESSAGES', payload: [newMsg] });
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${numericConversationId}`,
      }, (payload) => {
        console.log('[CHAT_REALTIME] event received', { table: 'messages', eventType: payload.eventType, recordId: payload.new?.id, conversationId });
        const raw = payload.new;
        if (!raw || typeof raw !== 'object') return;
        const updatedMsg = safeMsg(raw);
        if (!updatedMsg) return;
        const normalized = {
          ...updatedMsg,
          externalId: updatedMsg.externalId || updatedMsg.external_message_id || updatedMsg.gmailMessageId,
        };
        const dedupKey = getMessageKey(normalized);
        console.log('[INBOX-DEBUG]', { source: 'messages_realtime_update', databaseId: payload.new?.id, messageId: updatedMsg.id, client_message_id: updatedMsg.client_message_id, external_message_id: updatedMsg.external_message_id, gmail_message_id: updatedMsg.gmailMessageId, externalId: updatedMsg.externalId, conversation_id: conversationId, sender: updatedMsg.sender, timestamp: updatedMsg.timestamp, text: updatedMsg.text, currentGetMessageKey: getMessageKey(normalized), existingMatchingKeys: Array.from(messagesRef.current).map(m => getMessageKey(m)), action: 'dispatch UPDATE_MESSAGE' });
        console.log('[CHAT_REALTIME] UPDATE received', { conversationId, messageId: updatedMsg.id, status: updatedMsg.status });
        dispatch({ type: 'UPDATE_MESSAGE', payload: updatedMsg });
      })
      .subscribe((status) => {
        console.log('[CHAT_REALTIME] subscription status', { conversationId, table: 'messages', status });
      });

    const emailMsgChannel = supabase
      .channel(`email-messages-${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'email_messages',
        filter: `conversation_id=eq.${numericConversationId}`,
      }, (payload) => {
        console.log('[CHAT_REALTIME] event received', { table: 'email_messages', eventType: payload.eventType, recordId: payload.new?.id, conversationId });
        const raw = payload.new;
        if (!raw || typeof raw !== 'object') return;
        const normalizedRow = normalizeEmailMessageRow(raw);
        if (!normalizedRow) {
          console.log('[CHAT_REALTIME] email message normalized to null, skipped', { conversationId, recordId: raw?.id });
          return;
        }
        const newMsg = safeMsg(normalizedRow);
        if (!newMsg) {
          console.log('[CHAT_REALTIME] email message safeMsg returned null, skipped', { conversationId, recordId: raw?.id });
          return;
        }
        const dedupKey = getMessageKey(newMsg);
        if (!dedupKey) {
          console.log('[CHAT_REALTIME] email message missing dedup key, skipped', { conversationId, recordId: raw?.id });
          return;
        }
        console.log('[INBOX-DEBUG]', { source: 'email_messages_realtime', databaseId: raw.id, messageId: newMsg.id, client_message_id: newMsg.client_message_id, external_message_id: normalizedRow.external_message_id, gmail_message_id: normalizedRow.gmail_message_id, externalId: normalizedRow.externalId, conversation_id: conversationId, sender: newMsg.sender, timestamp: newMsg.timestamp, text: newMsg.text, currentGetMessageKey: getMessageKey(newMsg), action: 'dispatch ADD_MESSAGES' });
        // Prevent duplicate realtime email messages
        const existingEmailKeys = new Set(messagesRef.current.map(m => getMessageKey(m)));
        if (existingEmailKeys.has(dedupKey)) {
          const existingOptimistic = messagesRef.current.some(m => {
            const safe = safeMsg(m);
            return safe && safe.client_message_id && !safe.externalId && !safe.gmailMessageId && getMessageKey(safe) === dedupKey;
          });
          if (!existingOptimistic) {
            console.log('[INBOX-DEBUG]', { source: 'email_messages_realtime_duplicate', messageId: dedupKey, action: 'skipped' });
            return;
          }
        }
        const prevCount = messagesRef.current.length;
        dispatch({ type: 'ADD_MESSAGES', payload: [newMsg] });
        console.log('[CHAT_REALTIME] email message added', { conversationId, messageId: dedupKey, prevCount });
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'email_messages',
        filter: `conversation_id=eq.${numericConversationId}`,
      }, (payload) => {
        console.log('[CHAT_REALTIME] event received', { table: 'email_messages', eventType: payload.eventType, recordId: payload.new?.id, conversationId });
        const raw = payload.new;
        if (!raw || typeof raw !== 'object') return;
        const normalizedRow = normalizeEmailMessageRow(raw);
        if (!normalizedRow) {
          console.log('[CHAT_REALTIME] email message normalized to null, skipped', { conversationId, recordId: raw?.id });
          return;
        }
        const updatedMsg = safeMsg(normalizedRow);
        if (!updatedMsg) {
          console.log('[CHAT_REALTIME] email message safeMsg returned null, skipped', { conversationId, recordId: raw?.id });
          return;
        }
        const dedupKey = getMessageKey(updatedMsg);
        if (!dedupKey) {
          console.log('[CHAT_REALTIME] email message missing dedup key, skipped', { conversationId, recordId: raw?.id });
          return;
        }
        dispatch({ type: 'UPDATE_MESSAGE', payload: updatedMsg });
        console.log('[CHAT_REALTIME] email message updated', { conversationId, messageId: dedupKey });
      })
      .subscribe((status) => {
        console.log('[CHAT_REALTIME] subscription status', { conversationId, table: 'email_messages', status });
      });

    const aiChannel = supabase
      .channel(`ai-replies-${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'ai_replies',
        filter: `conversation_id=eq.${numericConversationId}`,
      }, (payload) => {
        console.log('[CHAT_REALTIME] event received', { table: 'ai_replies', eventType: payload.eventType, recordId: payload.new?.id, conversationId });
        if (payload.new && payload.new.status === 'pending_approval') {
          const incomingId = normalizeSuggestionId(payload.new);
          if (!incomingId || acceptedSuggestionIdsRef.current.has(incomingId)) {
            console.log('[INBOX-DEBUG]', { source: 'ai_replies_realtime_insert', id: payload.new.id, status: payload.new.status, created_at: payload.new.created_at, updated_at: payload.new.updated_at, acceptedSuggestionIdsRefSize: acceptedSuggestionIdsRef.current.size, action: 'ignored' });
            return;
          }
          console.log('[INBOX-DEBUG]', { source: 'ai_replies_realtime_insert', id: payload.new.id, status: payload.new.status, created_at: payload.new.created_at, updated_at: payload.new.updated_at, acceptedSuggestionIdsRefSize: acceptedSuggestionIdsRef.current.size, action: 'added to pendingSuggestions' });
          setPendingSuggestions(prev => {
            if (prev.some(s => normalizeSuggestionId(s) === incomingId)) return prev;
            return [payload.new, ...prev];
          });
        }
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'ai_replies',
        filter: `conversation_id=eq.${numericConversationId}`,
      }, (payload) => {
        console.log('[CHAT_REALTIME] event received', { table: 'ai_replies', eventType: payload.eventType, recordId: payload.new?.id, conversationId });
        if (payload.new) {
          const updatedId = normalizeSuggestionId(payload.new);
          const existsInPending = pendingSuggestions.some(s => normalizeSuggestionId(s) === updatedId);
          if (payload.new.status !== 'pending_approval') {
            console.log('[INBOX-DEBUG]', { source: 'ai_replies_realtime_update', id: payload.new.id, status: payload.new.status, created_at: payload.new.created_at, updated_at: payload.new.updated_at, action: 'removed' });
            setPendingSuggestions(prev => prev.filter(s => normalizeSuggestionId(s) !== updatedId));
          } else {
            console.log('[INBOX-DEBUG]', { source: 'ai_replies_realtime_update', id: payload.new.id, status: payload.new.status, created_at: payload.new.created_at, updated_at: payload.new.updated_at, action: existsInPending ? 'updated' : 'added' });
            setPendingSuggestions(prev => {
              const idx = prev.findIndex(s => normalizeSuggestionId(s) === updatedId);
              if (idx === -1) return [payload.new, ...prev];
              const next = prev.slice();
              next[idx] = payload.new;
              return next;
            });
          }
        }
      })
      .on('postgres_changes', {
        event: 'DELETE',
        schema: 'public',
        table: 'ai_replies',
        filter: `conversation_id=eq.${numericConversationId}`,
      }, (payload) => {
        console.log('[CHAT_REALTIME] event received', { table: 'ai_replies', eventType: payload.eventType, recordId: payload.old?.id, conversationId });
        const deletedId = normalizeSuggestionId(payload.old);
        if (!deletedId) return;
        console.log('[INBOX-DEBUG]', { source: 'ai_replies_realtime_delete', id: payload.old.id, status: payload.old.status, created_at: payload.old.created_at, updated_at: payload.old.updated_at, action: 'removed from pendingSuggestions' });
        setPendingSuggestions(prev => prev.filter(s => normalizeSuggestionId(s) !== deletedId));
      })
      .subscribe((status) => {
        console.log('[CHAT_REALTIME] subscription status', { conversationId, table: 'ai_replies', status });
      });

    return () => {
      console.log('[CHAT_REALTIME] unsubscribing', { conversationId, tables: ['messages', 'email_messages', 'ai_replies'] });
      supabase.removeChannel(msgChannel);
      supabase.removeChannel(emailMsgChannel);
      supabase.removeChannel(aiChannel);
    };
  }, [user ? user.id : undefined, conversationId, numericConversationId, dispatch]);

  useEffect(() => {
    if (chatState.messages.length > (messagesEndRef.current?._previousCount || 0)) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    if (messagesEndRef.current) {
      messagesEndRef.current._previousCount = chatState.messages.length;
    }
  }, [chatState.messages.length]);


  useEffect(() => {
    if (pendingSuggestions.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [pendingSuggestions.length]);

  const refreshMessages = useCallback(async () => {
    console.log('[CHAT_REFRESH] start', { conversationId, messageCount: chatState.messages.length, refreshing: refreshingRef.current });
    console.log('[INBOX-DEBUG]', { source: 'refreshMessages_start', conversationId, messageCountBeforeRefresh: chatState.messages.length });
      console.log('[INBOX-5S-DEBUG] refreshMessages start', { conversationId, messageCount: chatState.messages.length, timestamp: Date.now() });
    if (!conversationId || refreshingRef.current || !mountedRef.current) {
      return;
    }
    const version = ++pollVersionRef.current;
    refreshingRef.current = true;
    try {
      const msgs = await getMessages(conversationId);
      console.log('[CHAT_REFRESH] response', { conversationId, serverCount: Array.isArray(msgs) ? msgs.length : 'n/a', isArray: Array.isArray(msgs) });
      console.log('[INBOX-DEBUG]', { source: 'refreshMessages_response', conversationId, serverCount: Array.isArray(msgs) ? msgs.length : 'n/a' });
      console.log('[INBOX-5S-DEBUG] refreshMessages response', { conversationId, serverCount: Array.isArray(msgs) ? msgs.length : 'n/a', timestamp: Date.now() });
      if (!mountedRef.current) return;
      if (version !== pollVersionRef.current) {
        console.log('[CHAT_REFRESH] stale poll response ignored', { conversationId, version });
        return;
      }
      const validServer = (Array.isArray(msgs) ? msgs : []).map(safeMsg).filter(Boolean);
      dispatch({ type: 'MERGE_MESSAGES', payload: validServer });
      console.log('[INBOX-5S-DEBUG] refreshMessages dispatch MERGE_MESSAGES', { conversationId, timestamp: Date.now() });
      const postMergeCount = deduplicateAndSort(mergeMessages(
        replaceOptimisticMessages(chatState.messages, validServer, new Set(chatState.confirmedClientIds || [])),
        validServer,
        new Set(chatState.confirmedClientIds || [])
      )).length;
      console.log('[INBOX-DEBUG]', { source: 'refreshMessages_dispatch', resultCountAfterMerge: postMergeCount });
      console.log('[INBOX-5S-DEBUG] refreshMessages after dispatch', { conversationId, resultCount: postMergeCount, timestamp: Date.now() });
      console.log('[CHAT_REFRESH] state updated', { conversationId });
      setPendingTempIds(new Set());
    } catch (e) {
      console.log('[CHAT_REFRESH] error', { conversationId, error: e.message });
      if (mountedRef.current) {
        console.error('[CHAT_REFRESH] Failed to refresh messages:', e);
      }
    } finally {
      if (mountedRef.current) {
        refreshingRef.current = false;
      }
    }
  }, [conversationId, dispatch, chatState.messages.length]);

  const handleGenerateAiReply = async () => {
    if (!conversationId) return;
    setAiLoading(true);
    setAiError(null);
    setAiDraft(null);
    try {
      const result = await processAiMessage(conversationId, undefined, false);
      setAiDraft(result);
      setEditingDraft(false);
      setEditedDraft(result?.reply || '');
    } catch (e) {
      const friendly = getFriendlyAiError(e.message);
      setAiError(friendly);
      console.error('[AI_GENERATION]', {
        error: e.message,
        friendlyTitle: friendly.title,
        friendlyType: friendly.type,
      });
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
      const result = await processAiMessage(conversationId, undefined, true);
      setAiDraft(result);
      setEditingDraft(false);
      setEditedDraft(result?.reply || '');
    } catch (e) {
      const friendly = getFriendlyAiError(e.message);
      setAiError(friendly);
      console.error('[AI_GENERATION]', {
        error: e.message,
        friendlyTitle: friendly.title,
        friendlyType: friendly.type,
      });
    } finally {
      setAiLoading(false);
    }
  };
  const handleRetryAiReply = async () => {
    if (!conversationId || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      await refreshMessages();
      await new Promise((r) => setTimeout(r, 500));
      const result = await processAiMessage(conversationId, undefined, false);
      setAiDraft(result);
      setEditingDraft(false);
      setEditedDraft(result?.reply || '');
    } catch (e) {
      const friendly = getFriendlyAiError(e.message);
      setAiError(friendly);
      console.error('[AI_GENERATION_RETRY]', {
        error: e.message,
        friendlyTitle: friendly.title,
        friendlyType: friendly.type,
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleAcceptSuggestion = async (suggestion, editedText) => {
    if (!suggestion) return;
    const normalizedId = normalizeSuggestionId(suggestion);
    if (!normalizedId) {
      console.log('[INBOX-DEBUG]', { source: 'handleAcceptSuggestion_rejected', reason: 'no_normalized_id' });
      return;
    }
    console.log('[INBOX-DEBUG]', { source: 'handleAcceptSuggestion_start', normalizedId, text: editedText !== undefined ? editedText : (suggestion.reply_text || suggestion.reply) });
    // Add to accepted set immediately to prevent race-condition re-insertion
    acceptedSuggestionIdsRef.current.add(normalizedId);
    setProcessingSuggestionId(normalizedId);
    try {
      const text = editedText !== undefined ? editedText : (suggestion.reply_text || suggestion.reply);
      const result = await approveAndSendAiReply(normalizedId, text);
      const confirmed = isConfirmedSentAiReply(result);
      console.log('[INBOX-DEBUG]', { source: 'handleAcceptSuggestion_result', confirmed, pendingSuggestionsLengthBeforeRemoval: pendingSuggestions.length });
      if (confirmed) {
        setPendingSuggestions(prev => {
          const merged = mergePendingSuggestions(
            prev,
            [],
            acceptedSuggestionIdsRef.current,
            normalizedId
          );
          console.log('[INBOX-DEBUG]', { source: 'handleAcceptSuggestion_removed', pendingSuggestionsLengthAfterRemoval: merged.length });
          return merged;
        });
      }
      await refreshMessages();
    } catch (e) {
      setError(e.message || 'Failed to send suggestion.');
    } finally {
      setProcessingSuggestionId(null);
    }
  };

  const handleRejectSuggestion = async (suggestion) => {
    if (!suggestion) return;
    setProcessingSuggestionId(suggestion.id);
    try {
      await rejectAiReply(suggestion.id);
      await loadPendingSuggestions();
    } catch (e) {
      setError(e.message || 'Failed to reject suggestion.');
    } finally {
      setProcessingSuggestionId(null);
    }
  };

  const handleRejectDraft = async () => {
    if (!aiDraft) return;
    try {
      if (aiDraft.aiReplyId) {
        await rejectAiReply(aiDraft.aiReplyId);
      }
      setAiDraft(null);
      setAiError(null);
      setEditingDraft(false);
      await loadPendingSuggestions();
    } catch (e) {
      setError(e.message || 'Failed to reject draft.');
    }
  };

  const handleApproveAndSend = async () => {
    const textToSend = editingDraft ? editedDraft : (aiDraft?.reply || '');
    if (!textToSend.trim() || !conversation) return;
    try {
      if (aiDraft?.aiReplyId) {
        const aiReplyId = aiDraft.aiReplyId;
        const normalizedAiReplyId = normalizeSuggestionId(aiReplyId);
        console.log('[INBOX-DEBUG]', { source: 'handleApproveAndSend_start', aiDraftAiReplyId: aiReplyId, normalizedId: normalizedAiReplyId, text: textToSend });
        const result = await approveAndSendAiReply(normalizedAiReplyId, textToSend);
        const confirmed = isConfirmedSentAiReply(result);
        console.log('[INBOX-DEBUG]', { source: 'handleApproveAndSend_result', confirmed, pendingSuggestionsLengthBeforeRemoval: pendingSuggestions.length });
        if (confirmed) {
          acceptedSuggestionIdsRef.current.add(normalizedAiReplyId);
          setPendingSuggestions(prev => {
            const merged = mergePendingSuggestions(
              prev,
              [],
              acceptedSuggestionIdsRef.current,
              normalizedAiReplyId
            );
            console.log('[INBOX-DEBUG]', { source: 'handleApproveAndSend_removed', pendingSuggestionsLengthAfterRemoval: merged.length });
            return merged;
          });
          setAiDraft(null);
          setEditingDraft(false);
          setAiError(null);
        }
        await refreshMessages();
      } else {
        const channel = conversation?.channel || 'messenger';
        await sendChannelMessageSafe(channel, conversation.id, textToSend, attachments);
        setAiDraft(null);
        setEditingDraft(false);
        setAiError(null);
        await refreshMessages();
        await loadPendingSuggestions();
      }
    } catch (e) {
      setError(e.message || 'Failed to send approved message.');
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() && attachments.length === 0) return;

    const messageText = newMessage;
    const channel = conversation?.channel || 'messenger';
    const outgoingAttachments = attachments;
    const outgoingText = newMessage;

    if (channel === 'email') {
      const conversationId = conversation.id;
      const clientMessageId = crypto.randomUUID();
      const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      const customerEmail = conversation?.customer?.email || conversation?.customer?.external_customer_id || '';

      // CLEAR STATE IMMEDIATELY after snapshotting
      setAttachments([]);
      setNewMessage("");

      console.log('[OUTGOING_UI_SEND_CLICK]', {
        conversationId, clientMessageId, textLength: outgoingText.length,
      });
      console.log('[OUTGOING_UI_VALIDATION]', {
        conversationId, clientMessageId, hasConversation: !!conversation,
        hasConversationId: !!conversationId, hasCustomerEmail: !!customerEmail,
        textLength: outgoingText.length,
      });
      const optimisticMessage = {
        id: tempId,
        text: outgoingText,
        direction: 'outbound',
        timestamp: new Date().toISOString(),
        client_message_id: clientMessageId,
        status: 'pending',
        attachments: outgoingAttachments.map(a => ({
          name: a.name, size: a.size, type: a.type,
        })),
      };
      console.log('[INBOX-DEBUG]', { source: 'optimistic_insert', tempId, client_message_id: clientMessageId, text: outgoingText, timestamp: optimisticMessage.timestamp });
      setPendingTempIds(prev => new Set([...prev, tempId]));
      dispatch({ type: 'ADD_MESSAGES', payload: [optimisticMessage] });

      try {
        console.log('[OUTGOING_UI_REQUEST_START]', {
          conversationId, clientMessageId, recipient: customerEmail,
          textLength: outgoingText.length,
        });
        console.log('[ATTACHMENT_TRACE] frontend_send', {
          conversationId, clientMessageId, recipient: customerEmail,
          attachmentCount: outgoingAttachments.length,
          attachments: outgoingAttachments.map(a => ({
            name: a.name, size: a.size, type: a.type,
            hasDataUrl: !!a.dataUrl, dataUrlLength: a.dataUrl ? a.dataUrl.length : 0,
          })),
        });
        const result = await sendEmailFast({
          conversationId, to: customerEmail, subject: 'Re: Support Request',
          text: outgoingText, clientMessageId,
          attachments: outgoingAttachments.map(a => ({
            name: a.name, size: a.size, type: a.type, dataUrl: a.dataUrl,
          })),
        });

        console.log('[OUTGOING_UI_RESPONSE]', {
          conversationId, clientMessageId, success: result.success,
          status: result.data?.status, messageId: result.data?.id,
        });

        if (!result.success) {
          setError(result.message || "Failed to send message.");
          dispatch({ type: 'REMOVE_MESSAGE', payload: clientMessageId });
          setPendingTempIds(prev => { const next = new Set(prev); next.delete(tempId); return next; });
          return;
        }
      } catch (e) {
        setError(e.message || "Failed to send message. Please try again.");
        dispatch({ type: 'REMOVE_MESSAGE', payload: clientMessageId });
        setPendingTempIds(prev => { const next = new Set(prev); next.delete(tempId); return next; });
        return;
      }

      console.log('[INBOX-DEBUG]', { source: 'send_success_remove_optimistic', tempId, client_message_id: clientMessageId });
      dispatch({ type: 'REMOVE_MESSAGE', payload: clientMessageId });
      setPendingTempIds(prev => { const next = new Set(prev); next.delete(tempId); return next; });
      await refreshMessages();
      return;
    }

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const clientMessageId = crypto.randomUUID();
    setPendingTempIds(prev => new Set([...prev, tempId]));

    const optimisticMessage = {
      id: tempId,
      text: outgoingText,
      direction: 'outbound',
      timestamp: new Date().toISOString(),
      client_message_id: clientMessageId
    };
    console.log('[INBOX-DEBUG]', { source: 'optimistic_insert', tempId, client_message_id: clientMessageId, text: outgoingText, timestamp: optimisticMessage.timestamp });
    dispatch({ type: 'ADD_MESSAGES', payload: [optimisticMessage] });
    setAttachments([]);
    setNewMessage("");

    try {
      const result = await sendChannelMessageSafe(channel, conversation.id, outgoingText, outgoingAttachments);

      if (!result.success) {
        setError(result.message || "Failed to send message.");
        dispatch({ type: 'REMOVE_MESSAGE', payload: clientMessageId });
        setPendingTempIds(prev => {
          const next = new Set(prev);
          next.delete(tempId);
          return next;
        });
        return;
      }

      console.log('[CHAT_SEND] success', { conversationId, tempId });
      console.log('[INBOX-DEBUG]', { source: 'send_success_remove_optimistic', tempId, client_message_id: clientMessageId });
      dispatch({ type: 'REMOVE_MESSAGE', payload: clientMessageId });
      setPendingTempIds(prev => {
        const next = new Set(prev);
        next.delete(tempId);
        return next;
      });
      await refreshMessages();
    } catch (e) {
      console.log('[CHAT_SEND] error', { conversationId, error: e.message });
      setError(e.message || "Failed to send message. Please try again.");
      dispatch({ type: 'REMOVE_MESSAGE', payload: clientMessageId });
      setPendingTempIds(prev => {
        const next = new Set(prev);
        next.delete(tempId);
        return next;
      });
    }
  };

  if (loading && !chatShellMountedRef.current) {
    return <div className="flex items-center justify-center h-64 text-gray-500">Loading conversation...</div>;
  }

  if (error && !chatShellMountedRef.current) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="text-red-600 text-sm" role="alert">Error: {error}</div>
        <button onClick={() => { setError(null); setLoading(true); }} className="mt-3 px-3 py-2 min-h-[36px] text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700">Retry</button>
      </div>
    );
  }

  try {
    return (
      <ChatErrorBoundary conversationId={conversationId} messages={chatState.messages} conversation={conversation}>
        <ChatShell
          conversationId={conversationId}
          chatState={chatState}
          conversation={conversation}
          aiEnabled={aiEnabled}
          savingAi={savingAi}
          pendingSuggestions={pendingSuggestions}
          processingSuggestionId={processingSuggestionId}
          aiLoading={aiLoading}
          aiDraft={aiDraft}
          aiError={aiError}
          editingDraft={editingDraft}
          editedDraft={editedDraft}
          newMessage={newMessage}
          pendingTempIds={pendingTempIds}
          messagesEndRef={messagesEndRef}
          attachments={attachments}
          onRemoveAttachment={handleRemoveAttachment}
          fileInputRef={fileInputRef}
          onFileSelect={handleFileSelect}
          onAiToggle={handleAiToggle}
          onGenerateAiReply={handleGenerateAiReply}
          onRegenerateAiReply={handleRegenerateAiReply}
          onAcceptSuggestion={handleAcceptSuggestion}
          onRejectSuggestion={handleRejectSuggestion}
          onRejectDraft={handleRejectDraft}
          onApproveAndSend={handleApproveAndSend}
          onSendMessage={handleSendMessage}
          onSetNewMessage={setNewMessage}
          onSetEditingDraft={setEditingDraft}
          onSetEditedDraft={setEditedDraft}
          showBotPanel={showBotPanel}
          onSetShowBotPanel={setShowBotPanel}
          letAiFullyHandle={letAiFullyHandle}
        />
      </ChatErrorBoundary>
    );
  } catch (e) {
    console.error('[CHAT_RENDER] render error', { conversationId, error: e.message, stack: e.stack });
    return (
      <div className="flex flex-col h-full bg-white rounded-lg shadow-md overflow-hidden">
        <div className="p-3 sm:p-4 border-b">
          <h2 className="font-semibold truncate">Conversation</h2>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center">
            <p className="text-red-600 font-medium mb-2">Render error</p>
            <p className="text-sm text-gray-500 mb-4">{e.message}</p>
            <pre className="text-xs text-left bg-gray-100 p-2 rounded overflow-auto max-h-40">{e.stack}</pre>
          </div>
        </div>
      </div>
    );
  }
}

function CustomerDetailsPage() {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadCustomer = async () => {
      if (!conversationId) return;
      try {
        setLoading(true);
        const convo = await getConversation(conversationId);
        if (convo?.customer?.id) {
          const data = await getCustomer(convo.customer.id);
          setCustomer(data || convo.customer);
        } else {
          setCustomer(convo?.customer || null);
        }
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    loadCustomer();
  }, [conversationId]);

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-500">Loading customer details...</div>;
  if (error) return <div className="text-red-500">Error: {error}</div>;

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-xl font-semibold mb-4">Customer Details</h2>
      {customer ? (
        <div className="mt-4 space-y-2">
          <p><strong>Name:</strong> {customer.name || 'Messenger Customer'}</p>
          <p><strong>Email:</strong> {customer.email || 'N/A'}</p>
          <p><strong>Phone:</strong> {customer.phone || 'N/A'}</p>
          <p><strong>Company:</strong> {customer.company || 'N/A'}</p>
          <p><strong>Location:</strong> {customer.location || 'N/A'}</p>
          <p><strong>Status:</strong> {customer.online ? 'Online' : 'Offline'}</p>
          <p><strong>Customer Since:</strong> {customer.customerSince || 'N/A'}</p>
        </div>
      ) : (
        <p className="text-gray-500">No customer information available.</p>
      )}
    </div>
  );
}

export default Inbox;









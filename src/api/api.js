import { API_BASE } from '../config';
import { supabase } from '../contexts/AuthContext';

async function getPersistentToken() {
  try {
    const token = localStorage.getItem('support_persistent_token');
    return token;
  } catch {
    return null;
  }
}

async function authFetch(path, options = {}) {
  if (!supabase) {
    throw new Error('Supabase client is not configured');
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }

  const persistentToken = await getPersistentToken();
  if (persistentToken) {
    headers['X-Persistent-Token'] = persistentToken;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const result = await res.json();

  if (res.status === 401) {
    await supabase.auth.signOut();
    window.location.href = '/login';
    throw new Error(result.error || 'Unauthorized');
  }

  if (!res.ok || result.success === false) {
    throw new Error(result.error || result.message || 'Request failed');
  }

  return result.data !== undefined ? result.data : result;
}

export const getConversations = async () => {
  return authFetch('/api/conversations');
};

export const getConversation = async (id) => {
  return authFetch(`/api/conversations/${id}`);
};

export const getCustomers = async () => {
  return authFetch('/api/customers');
};

export const getCustomer = async (id) => {
  return authFetch(`/api/customers/${id}`);
};

export const getMessages = async (conversationId) => {
  return authFetch(`/api/messages?conversationId=${conversationId}`);
};

export const getEmailMeta = async (conversationId) => {
  return authFetch(`/api/email-meta?conversationId=${conversationId}`);
}

export const sendChannelMessage = async (channel, body) => {
  return authFetch(`/api/channels/${channel}/send`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
};

export const getInboxChanges = async (since) => {
  const url = since ? `/api/inbox/changes?since=${encodeURIComponent(since)}` : '/api/inbox/changes';
  return authFetch(url);
};

export const getAgentSettings = async () => {
  return authFetch('/api/agent');
};

export const updateAgentSettings = async (settings) => {
  return authFetch('/api/agent', {
    method: 'PATCH',
    body: JSON.stringify(settings),
  });
};

export const connectGmail = async () => {
  return authFetch('/api/channels/email/connect', { method: 'POST' });
};

export const getGmailStatus = async () => {
  return authFetch('/api/channels/email/status');
};

export const disconnectGmail = async () => {
  return authFetch('/api/channels/email/disconnect', { method: 'POST' });
};

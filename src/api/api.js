import { API_BASE } from '../config';
import { supabase, getSessionCache, setSessionCache } from '../contexts/AuthContext';

const REQUEST_TIMEOUT_MS = 30000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

let refreshPromise = null;

async function getPersistentToken() {
  try {
    const token = localStorage.getItem('support_persistent_token');
    return token;
  } catch {
    return null;
  }
}

async function withTimeout(promise, timeoutMs) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error('Request timed out'));
    }, timeoutMs);
  });
  try {
    const result = await Promise.race([promise, timeoutPromise]);
    clearTimeout(timeoutId);
    return result;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

async function authFetch(path, options = {}, retryCount = 0) {
  if (!supabase) {
    throw new Error('Supabase client is not configured');
  }
  const session = getSessionCache();
  const persistentToken = await getPersistentToken();

  console.log('[Auth] authFetch debug:', JSON.stringify({
    path,
    tokenPresent: !!session?.access_token,
    tokenLength: session?.access_token?.length || 0,
    tokenPrefix: session?.access_token ? session?.access_token.substring(0, 8) : null,
    persistentTokenPresent: !!persistentToken,
  }));

  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(options.headers || {}),
  };
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }

  if (persistentToken) {
    headers['X-Persistent-Token'] = persistentToken;
  }

  let res;
  try {
    res = await withTimeout(
      fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
      }),
      REQUEST_TIMEOUT_MS
    );
  } catch (error) {
    if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
      throw new Error('Network error: Unable to reach the server. Please check your connection.');
    }
    throw error;
  }

  const contentType = res.headers.get('content-type') || '';
  const result = contentType.includes('application/json') ? await res.json() : {};

  if (res.status === 401 && retryCount === 0) {
    console.log(`[Auth] 401 on ${path}, attempting refresh...`);
    const isRefreshOwner = !refreshPromise;
    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          const { data: refreshData } = await supabase.auth.refreshSession();
          if (refreshData.session) {
            setSessionCache(refreshData.session);
            console.log('[Auth] refresh succeeded');
            return refreshData.session;
          }
          console.log('[Auth] refresh returned no session');
          return null;
        } catch (err) {
          console.error('[Auth] refresh failed:', err);
          return null;
        } finally {
          refreshPromise = null;
        }
      })();
    }

    try {
      const refreshed = await refreshPromise;
      if (refreshed) {
        return authFetch(path, options, retryCount + 1);
      }
    } catch {
      // Ignore refresh errors and fall through to sign out
    }

    console.log('[Auth] refresh failed, throwing 401 without sign-out');
    throw new Error(result.error || 'Session expired. Please sign in again.');
  }

  if (res.status === 502 || res.status === 503) {
    const message = result.error || `Upstream service unavailable (${res.status})`;
    if (retryCount < MAX_RETRIES) {
      await new Promise((r) => setTimeout(r, RETRY_DELAY_MS * (retryCount + 1)));
      return authFetch(path, options, retryCount + 1);
    }
    throw new Error(message);
  }

  if (!res.ok || result.success === false) {
    const serverMsg = result.error || result.message;
    const detail = [serverMsg, result.requestId && `(ref: ${result.requestId})`]
      .filter(Boolean)
      .join(' ');

    if (res.status === 401) {
      throw new Error('Your login session has expired. Please sign in again.');
    }
    if (res.status === 403) {
      throw new Error('You are not authorized to connect this email account.');
    }
    if (res.status === 400) {
      throw new Error(detail || 'Invalid request. Please check the provided information and try again.');
    }
    if (res.status === 503 && result.error === 'EMAIL_OAUTH_NOT_CONFIGURED') {
      throw new Error('Gmail connection is not available: the server is missing OAuth configuration. Please contact support.');
    }
    throw new Error(detail || `Request failed with status ${res.status}`);
  }

  return result.data !== undefined ? result.data : result;
}

export const getConversations = async () => {
  return authFetch('/api/conversations');
};

export const getConversation = async (id) => {
  return authFetch(`/api/conversations/${id}`);
};

export const updateConversationAi = async (id, aiEnabled) => {
  return authFetch(`/api/conversations/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ ai_enabled: aiEnabled }),
  });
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

export const getBotConfig = async () => {
  return authFetch('/api/bot-config');
};

export const updateBotConfig = async (config) => {
  return authFetch('/api/bot-config', {
    method: 'PATCH',
    body: JSON.stringify(config),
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

export const syncGmail = async () => {
  return authFetch('/api/channels/email/sync', { method: 'POST' });
};

export const getEmailMessages = async (opts = {}) => {
  const limit = opts.limit ?? 20;
  const params = new URLSearchParams({ limit: String(limit) });
  if (opts.source) {
    params.set('source', opts.source);
  }
  return authFetch(`/api/channels/email/messages?${params.toString()}`);
};

export const getEmailMessage = async (externalId) => {
  return authFetch(`/api/channels/email/messages/${encodeURIComponent(externalId)}`);
};

export const replyToEmail = async ({ messageId, externalId, text, subject, customPrompt }) => {
  return authFetch('/api/channels/email/reply', {
    method: 'POST',
    body: JSON.stringify({ messageId, externalId, text, subject, customPrompt }),
  });
};

export const processAiMessage = async (conversationId, messageId, regenerate = false) => {
  return authFetch('/api/ai/process', {
    method: 'POST',
    body: JSON.stringify({ conversationId, messageId, regenerate }),
  });
};

export const getAiDocuments = async () => {
  return authFetch('/api/ai/documents');
};

export const uploadAiDocument = async (file, description = '') => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('description', description);
  return authFetch('/api/ai/documents', {
    method: 'POST',
    body: formData,
  });
};

export const deleteAiDocument = async (documentId) => {
  return authFetch(`/api/ai/documents/${documentId}`, {
    method: 'DELETE',
  });
};

export const uploadDocument = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return authFetch('/api/files/documents', {
    method: 'POST',
    body: formData,
  });
};

export const getDocuments = async () => {
  return authFetch('/api/files/documents');
};

export const getDocument = async (documentId) => {
  return authFetch(`/api/files/documents/${documentId}`);
};

export const downloadDocument = async (documentId, fileName) => {
  const session = getSessionCache();
  const persistentToken = await getPersistentToken();

  const headers = {
    'Content-Type': 'application/json',
  };

  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }
  if (persistentToken) {
    headers['X-Persistent-Token'] = persistentToken;
  }

  const res = await fetch(`${API_BASE}/api/files/documents/${documentId}`, {
    method: 'GET',
    headers,
  });

  if (!res.ok) {
    throw new Error(`Download failed with status ${res.status}`);
  }

  const data = await res.json();
  if (!data?.data?.downloadUrl) {
    throw new Error('Download URL not available');
  }

  const fileRes = await fetch(data.data.downloadUrl);
  if (!fileRes.ok) {
    throw new Error(`File download failed with status ${fileRes.status}`);
  }

  const blob = await fileRes.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName || data.data.file_name || 'document';
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
};

export const getDocumentContent = async (documentId) => {
  const session = getSessionCache();
  const persistentToken = await getPersistentToken();

  const headers = {
    'Content-Type': 'application/json',
  };

  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }
  if (persistentToken) {
    headers['X-Persistent-Token'] = persistentToken;
  }

  const res = await fetch(`${API_BASE}/api/files/documents/${documentId}`, {
    method: 'GET',
    headers,
  });

  if (!res.ok) {
    throw new Error(`Failed to get document with status ${res.status}`);
  }

  const data = await res.json();
  if (!data?.data?.downloadUrl) {
    throw new Error('Download URL not available');
  }

  const fileRes = await fetch(data.data.downloadUrl);
  if (!fileRes.ok) {
    throw new Error(`File download failed with status ${fileRes.status}`);
  }

  return await fileRes.text();
};

export const deleteDocument = async (documentId) => {
  return authFetch(`/api/files/documents/${documentId}`, {
    method: 'DELETE',
  });
};

export const getAiConfig = async () => {
  return authFetch('/api/ai/config');
};

export const updateAiConfig = async (config) => {
  return authFetch('/api/ai/config', {
    method: 'PATCH',
    body: JSON.stringify(config),
  });
};

export const getMessengerStatus = async () => {
  return authFetch('/api/channels/messenger/status');
};

export const connectMessenger = async () => {
  return authFetch('/api/channels/messenger/connect', { method: 'POST' });
};

export const disconnectMessenger = async () => {
  return authFetch('/api/channels/messenger/disconnect', { method: 'POST' });
};

export const sendMessengerMessage = async (body) => {
  return authFetch('/api/channels/messenger/send', {
    method: 'POST',
    body: JSON.stringify(body),
  });
};
export const getMessengerMessages = async (opts = {}) => {
  const limit = opts.limit ?? 20;
  const params = new URLSearchParams({ limit: String(limit) });
  return authFetch(`/api/channels/messenger/messages?${params.toString()}`);
};

export const getPendingAiReplies = async () => {
  return authFetch('/api/ai-replies?status=pending_approval');
};

export const getFailedAiReplies = async () => {
  return authFetch('/api/ai-replies?status=failed');
};

export const approveAiReply = async (id) => {
  return authFetch(`/api/ai-replies/${id}/approve`, { method: 'POST' });
};

export const approveAndSendAiReply = async (id) => {
  return authFetch(`/api/ai-replies/${id}/approve-and-send`, { method: 'POST' });
};

export const rejectAiReply = async (id) => {
  return authFetch(`/api/ai-replies/${id}/reject`, { method: 'POST' });
};

export const retryAiReplySend = async (id) => {
  return authFetch(`/api/ai-replies/${id}/retry-send`, { method: 'POST' });

};

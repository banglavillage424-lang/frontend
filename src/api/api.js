import { API_BASE } from '../config';
import { supabase, getSessionCache, setSessionCache } from '../contexts/AuthContext';

const REQUEST_TIMEOUT_MS = 30000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

function describeBytes(buffer) {
  const bytes = new Uint8Array(buffer);
  const first = Array.from(bytes.slice(0, 16))
    .map(b => String.fromCharCode(b))
    .join("");
  const last = Array.from(bytes.slice(Math.max(0, bytes.length - 16)))
    .map(b => String.fromCharCode(b))
    .join("");
  return {
    length: bytes.length,
    firstBytes: first,
    lastBytes: last,
  };
}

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

function encodePathSegment(segment) {
  if (segment === undefined || segment === null) {
    return '';
  }
  return encodeURIComponent(String(segment));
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
  const startTime = Date.now();
  try {
    res = await withTimeout(
      fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
      }),
      REQUEST_TIMEOUT_MS
    );
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error('[Document Save] fetch failed', {
      path,
      method: options.method || 'GET',
      url: `${API_BASE}${path}`,
      errorName: error.name,
      errorMessage: error.message,
      errorStack: error.stack,
      elapsed,
    });
    if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
      throw new Error('Network error: Unable to reach the server. Please check your connection.');
    }
    throw error;
  }

  const contentType = res.headers.get('content-type') || '';
  let result;
  try {
    result = contentType.includes('application/json') ? await res.json() : {};
  } catch (error) {
    console.error('[Document Save] JSON parse error', {
      path,
      method: options.method || 'GET',
      errorName: error.name,
      errorMessage: error.message,
      errorStack: error.stack,
      elapsed: Date.now() - startTime,
    });
    result = {};
  }

  console.log('[Document Save] Response received', {
    path,
    method: options.method || 'GET',
    status: res.status,
    statusText: res.statusText,
    contentType,
    elapsed: Date.now() - startTime,
  });

  if (res.status === 401 && retryCount === 0) {
    console.log(`[Auth] 401 on ${path}, attempting refresh...`);
    const _isRefreshOwner = !refreshPromise;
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
  return authFetch(`/api/conversations/${encodePathSegment(id)}`);
};

export const updateConversationAi = async (id, aiEnabled) => {
  return authFetch(`/api/conversations/${encodePathSegment(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ ai_enabled: aiEnabled }),
  });
};

export const getCustomers = async () => {
  return authFetch('/api/customers');
};

export const getCustomer = async (id) => {
  return authFetch(`/api/customers/${encodePathSegment(id)}`);
};

export const getMessages = async (conversationId) => {
  return authFetch(`/api/messages?conversationId=${encodeURIComponent(conversationId)}`);
};

export const getEmailMeta = async (conversationId) => {
  return authFetch(`/api/email-meta?conversationId=${encodeURIComponent(conversationId)}`);
}

export const sendChannelMessage = async (channel, body) => {
  return authFetch(`/api/channels/${encodePathSegment(channel)}/send`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
};

export const sendEmailFast = async ({ conversationId, to, subject, text, clientMessageId, attachments }) => {
  return authFetch('/api/channels/email/send-fast', {
    method: 'POST',
    body: JSON.stringify({ conversationId, to, subject, text, clientMessageId, attachments }),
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
  return authFetch(`/api/channels/email/messages/${encodePathSegment(externalId)}`);
};

export const replyToEmail = async ({ messageId, externalId, text, subject, customPrompt }) => {
  return authFetch('/api/channels/email/reply', {
    method: 'POST',
    body: JSON.stringify({ messageId, externalId, text, subject, customPrompt }),
  });
};

export const processAiMessage = async (conversationId, messageId, regenerate = false) => {
  const body = { conversationId, regenerate };
  if (messageId !== undefined && messageId !== null) {
    body.messageId = messageId;
  }
  const result = await authFetch('/api/ai/process', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  // The AI worker returns { success, data: { result: { reply, intent, ... } } }.
  // authFetch already unwraps `data`, so `result` is { result: { reply, ... } }.
  // Surface the inner result so the UI can use `result.reply` directly.
  if (result && typeof result === 'object' && result.result) {
    return result.result;
  }
  return result;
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
  return authFetch(`/api/ai/documents/${encodePathSegment(documentId)}`, {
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
  return authFetch(`/api/files/documents/${encodePathSegment(documentId)}`);
};

export const getDocumentContentStream = async (documentId) => {
  if (!supabase) {
    throw new Error('Supabase client is not configured');
  }

  let session = null;
  try {
    const { data } = await supabase.auth.getSession();
    session = data.session;
  } catch (e) {
    console.error('[API] getSession failed:', e);
  }

  if (!session?.access_token) {
    try {
      const { data } = await supabase.auth.refreshSession();
      if (data.session) {
        session = data.session;
      }
    } catch (e) {
      console.error('[API] refreshSession failed:', e);
    }
  }

  console.log('[API] document content auth', {
    hasSession: Boolean(session),
    hasAccessToken: Boolean(session?.access_token),
  });

  if (!session?.access_token) {
    throw new Error('No authenticated Supabase access token');
  }

  const token = session.access_token;

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const res = await fetch(`${API_BASE}/api/ai/documents/${encodePathSegment(documentId)}/content`, {
    method: 'GET',
    headers,
  });

  if (!res.ok) {
    const _errorText = await res.text();
    console.error('[API] document content failed', {
      status: res.status,
      statusText: res.statusText,
    });
    throw new Error(
      res.status === 401
        ? 'Your authentication session has expired. Please sign in again.'
        : `Document content request failed: ${res.status}`
    );
  }

  const arrayBuffer = await res.arrayBuffer();
  const desc = describeBytes(arrayBuffer);
  console.log('[API] document binary', {
    length: desc.length,
    firstBytes: desc.firstBytes,
    lastBytes: desc.lastBytes,
  });

  if (desc.length === 0) {
    throw new Error('Document content is empty');
  }

  return arrayBuffer;
};

export const downloadDocument = async (documentId, fileName, mimeType) => {
  console.log('[API] Download request:', { documentId, fileName, mimeType });

  const arrayBuffer = await getDocumentContentStream(documentId);

  if (!(arrayBuffer instanceof ArrayBuffer)) {
    throw new Error('Document content did not return an ArrayBuffer');
  }

  const blob = new Blob([arrayBuffer], {
    type: mimeType || 'application/octet-stream',
  });

  const blobUrl = window.URL.createObjectURL(blob);

  try {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName || 'document';
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.URL.revokeObjectURL(blobUrl);
  }
};

export const updateDocumentContent = async (documentId, content) => {
  const startTime = Date.now();
  const url = `${API_BASE}/api/ai/documents/${encodePathSegment(documentId)}/content`;
  console.log('[Document Save] Starting save', {
    documentId,
    method: 'PUT',
    url,
    contentType: 'application/json',
    contentLength: typeof content === 'string' ? content.length : undefined,
    hasAuthHeader: true,
    hasPersistentToken: Boolean(persistentToken),
  });

  try {
    const result = await authFetch(`/api/ai/documents/${encodePathSegment(documentId)}/content`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    });

    const elapsed = Date.now() - startTime;
    console.log('[Document Save] Save completed', {
      documentId,
      elapsed,
      result,
    });

    return result;
  } catch (e) {
    const elapsed = Date.now() - startTime;
    console.error('[Document Save] Save failed', {
      documentId,
      elapsed,
      error: e.message,
    });
    throw e;
  }
};

export const deleteDocument = async (documentId) => {
  return authFetch(`/api/files/documents/${encodePathSegment(documentId)}`, {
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

export const getPendingAiReplies = async (opts = {}) => {
  const params = new URLSearchParams();
  if (opts.conversationId) {
    params.set('conversation_id', String(opts.conversationId));
  }
  const qs = params.toString();
  return authFetch(`/api/ai-replies${qs ? `?${qs}` : ''}`);
};

export const getAiRepliesForConversation = async (conversationId) => {
  return authFetch(`/api/ai-replies?conversation_id=${encodeURIComponent(conversationId)}`);
};

export const getFailedAiReplies = async () => {
  return authFetch('/api/ai-replies?status=failed');
};

export const approveAiReply = async (id) => {
  return authFetch(`/api/ai-replies/${encodePathSegment(id)}/approve`, { method: 'POST' });
};

export const approveAndSendAiReply = async (id, editedReply) => {
  const body = editedReply !== undefined ? { editedReply } : {};
  return authFetch(`/api/ai-replies/${encodePathSegment(id)}/approve-and-send`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
};

export const rejectAiReply = async (id) => {
  return authFetch(`/api/ai-replies/${encodePathSegment(id)}/reject`, { method: 'POST' });
};

export const retryAiReplySend = async (id) => {
  return authFetch(`/api/ai-replies/${encodePathSegment(id)}/retry-send`, { method: 'POST' });

};

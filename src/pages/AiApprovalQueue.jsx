import React, { useEffect, useState } from 'react';
import { getPendingAiReplies, approveAndSendAiReply, rejectAiReply, retryAiReplySend, getFailedAiReplies } from '../api/api';
import { CheckCircleIcon, XCircleIcon, ClockIcon, RefreshIcon, PencilIcon } from '../components/Icons';

const AiApprovalQueue = () => {
  const [pending, setPending] = useState([]);
  const [failed, setFailed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionId, setActionId] = useState(null);
  const [tab, setTab] = useState('pending');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [pendingData, failedData] = await Promise.all([
        getPendingAiReplies(),
        getFailedAiReplies(),
      ]);
      setPending(Array.isArray(pendingData) ? pendingData : []);
      setFailed(Array.isArray(failedData) ? failedData : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApprove = async (id) => {
    try {
      setActionId(id);
      const result = await approveAndSendAiReply(id);
      const sent = result && result.data && result.data.sent;
      if (!sent && result && result.sendError) {
        setError(`Approved but send failed: ${result.sendError}`);
      }
      await fetchData();
    } catch (e) {
      setError(e.message);
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (id) => {
    try {
      setActionId(id);
      await rejectAiReply(id);
      await fetchData();
    } catch (e) {
      setError(e.message);
    } finally {
      setActionId(null);
    }
  };

  const handleRetry = async (id) => {
    try {
      setActionId(id);
      const result = await retryAiReplySend(id);
      const sent = result && result.data && result.data.sent;
      if (!sent && result && result.sendError) {
        setError(`Retry failed: ${result.sendError}`);
      }
      await fetchData();
    } catch (e) {
      setError(e.message);
    } finally {
      setActionId(null);
    }
  };

  const handleEdit = (id, currentText) => {
    setEditingId(id);
    setEditText(currentText || '');
  };

  const handleEditSend = async (id) => {
    try {
      setActionId(id);
      const result = await approveAndSendAiReply(id, editText);
      const sent = result && result.data && result.data.sent;
      if (!sent && result && result.sendError) {
        setError(`Send failed: ${result.sendError}`);
      }
      setEditingId(null);
      setEditText('');
      await fetchData();
    } catch (e) {
      setError(e.message);
    } finally {
      setActionId(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const renderItem = (item, isFailed) => {
    const isEditing = editingId === item.id && !isFailed;

    return (
      <div key={item.id} className="card p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-2">
              {isFailed ? (
                <RefreshIcon width={16} height={16} className="text-red-600" />
              ) : (
                <ClockIcon width={16} height={16} className="text-yellow-600" />
              )}
              <span className={`text-xs font-medium ${isFailed ? 'text-red-600' : 'text-gray-500'}`}>
                {isFailed ? 'Send failed' : 'Pending approval'}
              </span>
            </div>
            <p className="text-sm font-medium text-gray-900 mb-1">Reply to conversation #{item.conversation_id}</p>
            {isEditing ? (
              <textarea
                className="w-full border border-gray-300 rounded-md p-2 text-sm text-gray-700"
                rows={6}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
              />
            ) : (
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{item.reply_text}</p>
            )}
            {item.reason && (
              <p className="text-xs text-gray-500 mt-2">Reason: {item.reason}</p>
            )}
            {isFailed && item.sendError && (
              <p className="text-xs text-red-500 mt-2">Error: {item.sendError}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isFailed ? (
              <button
                className="btn btn-primary"
                disabled={actionId === item.id}
                onClick={() => handleRetry(item.id)}
              >
                <RefreshIcon width={16} height={16} />
                Retry Send
              </button>
            ) : isEditing ? (
              <>
                <button
                  className="btn btn-primary"
                  disabled={actionId === item.id || !editText.trim()}
                  onClick={() => handleEditSend(item.id)}
                >
                  <CheckCircleIcon width={16} height={16} />
                  Send
                </button>
                <button
                  className="btn"
                  disabled={actionId === item.id}
                  onClick={handleCancelEdit}
                  style={{ background: '#e5e7eb', color: '#374151' }}
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button
                  className="btn btn-primary"
                  disabled={actionId === item.id}
                  onClick={() => handleApprove(item.id)}
                >
                  <CheckCircleIcon width={16} height={16} />
                  Accept &amp; Send
                </button>
                <button
                  className="btn"
                  disabled={actionId === item.id}
                  onClick={() => handleEdit(item.id, item.reply_text)}
                  style={{ background: '#e5e7eb', color: '#374151' }}
                >
                  <PencilIcon width={16} height={16} />
                  Edit
                </button>
                <button
                  className="btn btn-danger"
                  disabled={actionId === item.id}
                  onClick={() => handleReject(item.id)}
                >
                  <XCircleIcon width={16} height={16} />
                  Reject
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 className="page-title">AI Approval Queue</h2>
        <p className="page-subtitle">Review AI-generated replies before they are sent.</p>
      </div>

      {error && <div className="mt-2 text-sm text-red-600">{error}</div>}

      <div className="mt-4 flex items-center gap-2">
        <button
          className={`px-3 py-1.5 rounded-md text-sm font-medium ${tab === 'pending' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'}`}
          onClick={() => setTab('pending')}
        >
          Pending ({pending.length})
        </button>
        <button
          className={`px-3 py-1.5 rounded-md text-sm font-medium ${tab === 'failed' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700'}`}
          onClick={() => setTab('failed')}
        >
          Failed ({failed.length})
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64 text-gray-500">Loading…</div>
      ) : tab === 'pending' && pending.length === 0 ? (
        <div className="card p-6 text-sm text-gray-500">No pending approvals.</div>
      ) : tab === 'failed' && failed.length === 0 ? (
        <div className="card p-6 text-sm text-gray-500">No failed sends.</div>
      ) : (
        <div className="mt-4 space-y-4">
          {(tab === 'pending' ? pending : failed).map((item) => renderItem(item, tab === 'failed'))}
        </div>
      )}

      <style>{`
        .btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          border: none;
          cursor: pointer;
        }
        .btn-primary {
          background: #4f46e5;
          color: #fff;
        }
        .btn-primary:hover:not(:disabled) {
          background: #4338ca;
        }
        .btn-primary:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
        .btn-danger {
          background: #dc2626;
          color: #fff;
        }
        .btn-danger:hover:not(:disabled) {
          background: #b91c1c;
        }
        .btn-danger:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};

export default AiApprovalQueue;

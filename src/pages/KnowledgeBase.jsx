import React, { useState, useEffect } from 'react';
import { FiFileText, FiTrash2, FiUpload, FiLoader, FiDownload } from 'react-icons/fi';
import { uploadDocument, getDocuments, deleteDocument, downloadDocument, getDocument } from '../api/api';

const KnowledgeBase = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(null);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const res = await getDocuments();
      setDocuments(res || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      await uploadDocument(file);
      setUploadSuccess(`Document "${file.name}" uploaded successfully.`);
      await loadDocuments();
      e.target.value = '';
    } catch (e) {
      setUploadError(e.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (documentId) => {
    if (!confirm('Are you sure you want to delete this document?')) return;

    try {
      await deleteDocument(documentId);
      await loadDocuments();
    } catch (e) {
      setError(e.message || 'Failed to delete document.');
    }
  };

  const handleDownloadDocument = async (documentId, fileName) => {
    try {
      await downloadDocument(documentId, fileName);
    } catch (e) {
      setError(e.message || 'Failed to download document.');
    }
  };

  const handleOpenDocument = async (doc) => {
    const previewableTypes = [
      'application/pdf',
      'text/plain',
      'text/csv',
      'text/markdown',
      'application/json',
      'image/png',
      'image/jpeg',
      'image/gif',
      'image/webp',
      'image/svg+xml',
    ];

    const isPreviewable = previewableTypes.includes(doc.file_type);

    if (!isPreviewable) {
      handleDownloadDocument(doc.id, doc.file_name);
      return;
    }

    try {
      const documentData = await getDocument(doc.id);
      if (documentData?.downloadUrl) {
        window.open(documentData.downloadUrl, '_blank');
      } else {
        setError('Unable to open document. Please try downloading instead.');
      }
    } catch (e) {
      setError(e.message || 'Failed to open document.');
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'Unknown';
    const kb = bytes / 1024;
    const mb = kb / 1024;
    if (mb >= 1) return `${mb.toFixed(1)} MB`;
    return `${kb.toFixed(1)} KB`;
  };

  const getFileExtension = (mimeType) => {
    const extensions = {
      'application/pdf': 'PDF',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
      'text/plain': 'TXT',
    };
    return extensions[mimeType] || mimeType;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'ready': return 'bg-green-100 text-green-700';
      case 'processing': return 'bg-yellow-100 text-yellow-700';
      case 'failed': return 'bg-red-100 text-red-700';
      case 'uploaded': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-800">Knowledge Base</h2>
        <label className="flex items-center px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 cursor-pointer disabled:opacity-50">
          {uploading ? (
            <>
              <FiLoader className="w-5 h-5 mr-2 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <FiUpload className="w-5 h-5 mr-2" />
              Upload Document
            </>
          )}
          <input
            type="file"
            accept=".pdf,.docx,.txt"
            onChange={handleUpload}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>
      <p className="mt-2 text-gray-600">
        Upload PDF, DOCX, or TXT documents to build your knowledge base.
      </p>

      {uploadError && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {uploadError}
        </div>
      )}

      {uploadSuccess && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
          {uploadSuccess}
        </div>
      )}

      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="mt-6 bg-white rounded-lg shadow-md overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading documents...</div>
        ) : documents.length === 0 ? (
          <div className="p-8 text-center">
            <FiFileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No documents available. Upload documents to build your knowledge base.</p>
          </div>
        ) : (
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Size</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Uploaded</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {documents.map((doc) => (
                <tr key={doc.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <FiFileText className="h-5 w-5 text-gray-400 mr-3" />
                      <div>
                        <button
                          onClick={() => handleOpenDocument(doc)}
                          className="text-sm font-medium text-indigo-600 hover:text-indigo-800 hover:underline text-left"
                          title="Open document"
                        >
                          {doc.file_name}
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{getFileExtension(doc.file_type)}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{formatFileSize(doc.file_size)}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(doc.status)}`}>
                      {doc.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {new Date(doc.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleDownloadDocument(doc.id, doc.file_name)}
                      className="text-indigo-600 hover:text-indigo-800 p-1 mr-2"
                      title="Download document"
                    >
                      <FiDownload className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="text-red-600 hover:text-red-800 p-1"
                      title="Delete document"
                    >
                      <FiTrash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default KnowledgeBase;

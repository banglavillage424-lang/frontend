import React, { useState, useEffect } from 'react';
import { FiFileText, FiTrash2, FiUpload, FiLoader, FiDownload } from 'react-icons/fi';
import { uploadAiDocument, getAiDocuments, deleteAiDocument, downloadDocument, updateDocumentContent } from '../api/api';
import DocumentViewer from '../components/DocumentViewer';

const KnowledgeBase = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [viewingDoc, setViewingDoc] = useState(null);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const res = await getAiDocuments();
      const mappedDocs = (res || []).map(doc => ({
        ...doc,
        file_name: doc.original_filename || doc.name || doc.file_name,
        file_type: doc.mime_type || doc.file_type,
        updated_at: doc.updated_at || doc.created_at,
      }));
      setDocuments(mappedDocs);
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
      await uploadAiDocument(file, '');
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
      await deleteAiDocument(documentId);
      await loadDocuments();
    } catch (e) {
      setError(e.message || 'Failed to delete document.');
    }
  };

  const handleDownload = async (documentId, fileName) => {
    try {
      await downloadDocument(documentId, fileName);
    } catch (e) {
      setError(e.message || 'Failed to download document.');
    }
  };

  const handleSave = async (documentId, content) => {
    try {
      await updateDocumentContent(documentId, content);
      await loadDocuments();
    } catch (e) {
      throw e;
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
      'application/msword': 'DOC',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
      'text/plain': 'TXT',
      'application/rtf': 'RTF',
      'application/vnd.oasis.opendocument.text': 'ODT',
      'application/vnd.apple.pages': 'PAGES',
      'text/markdown': 'MD',
      'text/csv': 'CSV',
      'text/tab-separated-values': 'TSV',
      'application/json': 'JSON',
      'application/xml': 'XML',
      'application/x-yaml': 'YAML',
      'application/toml': 'TOML',
      'application/sql': 'SQL',
      'application/javascript': 'JS',
      'application/typescript': 'TS',
      'text/css': 'CSS',
      'text/html': 'HTML',
      'application/vnd.ms-excel': 'XLS',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
      'application/vnd.oasis.opendocument.spreadsheet': 'ODS',
      'application/vnd.ms-powerpoint': 'PPT',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPTX',
      'application/vnd.oasis.opendocument.presentation': 'ODP',
      'image/png': 'PNG',
      'image/jpeg': 'JPG',
      'image/gif': 'GIF',
      'image/webp': 'WebP',
      'image/svg+xml': 'SVG',
      'image/bmp': 'BMP',
      'image/tiff': 'TIFF',
      'image/x-icon': 'ICO',
      'audio/mpeg': 'MP3',
      'audio/wav': 'WAV',
      'audio/ogg': 'OGG',
      'audio/mp4': 'M4A',
      'audio/flac': 'FLAC',
      'audio/aac': 'AAC',
      'video/mp4': 'MP4',
      'video/webm': 'WEBM',
      'video/quicktime': 'MOV',
      'video/x-matroska': 'MKV',
      'video/x-msvideo': 'AVI',
      'application/zip': 'ZIP',
      'application/x-tar': 'TAR',
      'application/gzip': 'GZ',
    };
    return extensions[mimeType] || 'FILE';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'ready':
        return 'bg-green-100 text-green-700';
      case 'processing':
        return 'bg-yellow-100 text-yellow-700';
      case 'failed':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-blue-100 text-blue-700';
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Knowledge Base</h1>
        <p className="text-gray-500 mt-1">Upload, view, and edit your documents. Supported: TXT, MD, CSV, TSV, JSON, HTML, XML, RTF, PDF, DOCX, XLSX, PPTX, ODT</p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      {uploadError && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
          {uploadError}
        </div>
      )}

      {uploadSuccess && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg">
          {uploadSuccess}
        </div>
      )}

      <div className="mb-6">
        <label className="flex items-center justify-center gap-2 px-4 py-3 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 cursor-pointer transition-colors w-fit">
          <FiUpload className="h-5 w-5" />
          <span className="font-medium">Upload Document</span>
          <input
            type="file"
            onChange={handleUpload}
            className="hidden"
            accept=".txt,.md,.markdown,.csv,.tsv,.json,.html,.htm,.xml,.rtf,.pdf,.docx,.xlsx,.pptx,.odt"
            disabled={uploading}
          />
        </label>
        {uploading && (
          <div className="mt-2 flex items-center text-gray-500">
            <FiLoader className="h-4 w-4 animate-spin mr-2" />
            Uploading...
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          {documents.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <FiFileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No documents yet. Upload your first document above.</p>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Size</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Updated</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <FiFileText className="h-5 w-5 text-gray-400 mr-3" />
                        <button
                          onClick={() => setViewingDoc(doc)}
                          className="text-sm font-medium text-indigo-600 hover:text-indigo-800 hover:underline text-left"
                          title="Open document"
                        >
                          {doc.file_name}
                        </button>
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
                      {new Date(doc.updated_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleDownload(doc.id, doc.file_name)}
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

      {viewingDoc && (
        <DocumentViewer
          doc={viewingDoc}
          onClose={() => setViewingDoc(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
};

export default KnowledgeBase;

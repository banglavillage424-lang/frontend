import React, { useState, useEffect, useRef } from 'react';
import { FiX, FiDownload, FiSave, FiEye, FiEdit3, FiChevronLeft, FiChevronRight, FiZoomIn, FiZoomOut } from 'react-icons/fi';
import { Document, Page, pdfjs } from 'react-pdf';
import mammoth from 'mammoth';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

const DocumentViewer = ({ doc, onClose, onSave }) => {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mode, setMode] = useState('view');
  const [editContent, setEditContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.2);
  const [pdfData, setPdfData] = useState(null);
  const [validationError, setValidationError] = useState(null);
  const blobUrlRef = useRef(null);

  useEffect(() => {
    loadContent();
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, [doc.id]);

  const loadContent = async () => {
    setLoading(true);
    setError(null);
    setValidationError(null);
    setSaveError(null);

    try {
      const response = await fetchDocumentContent(doc.id);
      setContent(response);
    } catch (e) {
      setError(e.message || 'Failed to load document');
    } finally {
      setLoading(false);
    }
  };

  const fetchDocumentContent = async (documentId) => {
    const session = getSessionCache();
    const persistentToken = await getPersistentToken();

    const headers = {};
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }
    if (persistentToken) {
      headers['X-Persistent-Token'] = persistentToken;
    }

    const res = await fetch(`/api/files/documents/${documentId}/content`, {
      method: 'GET',
      headers,
    });

    if (!res.ok) {
      throw new Error(`Failed to load document: ${res.status}`);
    }

    return await res.blob();
  };

  const getSessionCache = () => {
    try {
      const cached = sessionStorage.getItem('supabase_session');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  };

  const getPersistentToken = async () => {
    try {
      return localStorage.getItem('support_persistent_token');
    } catch {
      return null;
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    setValidationError(null);

    if (doc.file_type === 'application/json') {
      try {
        JSON.parse(editContent);
      } catch (e) {
        setValidationError(`Invalid JSON: ${e.message}`);
        setSaving(false);
        return;
      }
    }

    try {
      await onSave(doc.id, editContent);
      setMode('view');
      await loadContent();
    } catch (e) {
      setSaveError(e.message || 'Failed to save document');
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async () => {
    try {
      const blob = content;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.file_name || 'document';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (e) {
      setError('Download failed: ' + e.message);
    }
  };

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
    setPageNumber(1);
  };

  const onDocumentLoadError = (error) => {
    setError('Failed to render PDF: ' + error.message);
  };

  const goToPrevPage = () => setPageNumber(prev => Math.max(prev - 1, 1));
  const goToNextPage = () => setPageNumber(prev => Math.min(prev + 1, numPages));
  const zoomIn = () => setScale(prev => Math.min(prev + 0.2, 3));
  const zoomOut = () => setScale(prev => Math.max(prev - 0.2, 0.4));

  const canEdit = () => {
    const editableTypes = [
      'text/plain',
      'text/csv',
      'text/markdown',
      'application/json',
    ];
    return editableTypes.includes(doc.file_type);
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
          <span className="ml-3 text-gray-500">Loading document...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="text-center py-16">
          <p className="text-red-500 mb-4">{error}</p>
          <button
            onClick={handleDownload}
            className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600"
          >
            <FiDownload className="inline mr-2" />
            Download File
          </button>
        </div>
      );
    }

    if (!content) return null;

    const imageTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml'];
    const textTypes = ['text/plain', 'text/csv', 'text/markdown', 'application/json'];

    if (mode === 'edit' && canEdit()) {
      return (
        <div className="h-full flex flex-col">
          {validationError && (
            <div className="mb-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {validationError}
            </div>
          )}
          {saveError && (
            <div className="mb-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {saveError}
            </div>
          )}
          <textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            className="flex-1 w-full p-4 border border-gray-300 rounded-lg font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
            style={{ minHeight: '60vh' }}
            placeholder="Enter document content..."
          />
        </div>
      );
    }

    if (doc.file_type === 'application/pdf') {
      return (
        <div className="flex flex-col items-center">
          {pdfData ? (
            <>
              <Document
                file={{ data: pdfData }}
                onLoadSuccess={onDocumentLoadSuccess}
                onLoadError={onDocumentLoadError}
                className="max-w-full"
              >
                <Page
                  pageNumber={pageNumber}
                  className="max-w-full"
                  renderTextLayer={true}
                  renderAnnotationLayer={false}
                  scale={scale}
                />
              </Document>
              <div className="flex items-center justify-center gap-4 mt-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <button
                    onClick={goToPrevPage}
                    disabled={pageNumber <= 1}
                    className="px-3 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                  >
                    <FiChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="text-sm text-gray-600">
                    Page {pageNumber} of {numPages || '...'}
                  </span>
                  <button
                    onClick={goToNextPage}
                    disabled={pageNumber >= numPages}
                    className="px-3 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                  >
                    <FiChevronRight className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={zoomOut}
                    className="px-3 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 flex items-center"
                  >
                    <FiZoomOut className="h-4 w-4" />
                  </button>
                  <span className="text-sm text-gray-600">{Math.round(scale * 100)}%</span>
                  <button
                    onClick={zoomIn}
                    className="px-3 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 flex items-center"
                  >
                    <FiZoomIn className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
              <span className="ml-3 text-gray-500">Loading PDF...</span>
            </div>
          )}
        </div>
      );
    }

    if (imageTypes.includes(doc.file_type)) {
      if (blobUrlRef.current) {
        return (
          <div className="flex items-center justify-center">
            <img
              src={blobUrlRef.current}
              alt={doc.file_name}
              className="max-w-full max-h-full object-contain"
            />
          </div>
        );
      }
    }

    if (textTypes.includes(doc.file_type)) {
      if (typeof content === 'string') {
        if (doc.file_type === 'application/json') {
          try {
            const formatted = JSON.stringify(JSON.parse(content), null, 2);
            return (
              <pre className="whitespace-pre-wrap text-sm text-gray-700 font-mono bg-gray-50 p-4 rounded overflow-auto">
                {formatted}
              </pre>
            );
          } catch {
            return (
              <pre className="whitespace-pre-wrap text-sm text-gray-700 font-mono bg-gray-50 p-4 rounded overflow-auto">
                {content}
              </pre>
            );
          }
        }
        return (
          <pre className="whitespace-pre-wrap text-sm text-gray-700 font-mono bg-gray-50 p-4 rounded overflow-auto">
            {content}
          </pre>
        );
      }
    }

    if (doc.file_type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      if (content && typeof content === 'string') {
        return (
          <div
            className="prose max-w-none p-4 overflow-auto"
            dangerouslySetInnerHTML={{ __html: content }}
          />
        );
      }
    }

    return (
      <div className="text-center py-16">
        <p className="text-gray-500 mb-4">Preview not available for this file type.</p>
        <button
          onClick={handleDownload}
          className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600"
        >
          <FiDownload className="inline mr-2" />
          Download File
        </button>
      </div>
    );
  };

  useEffect(() => {
    if (!content || loading || error) return;

    const processContent = async () => {
      const imageTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml'];
      const textTypes = ['text/plain', 'text/csv', 'text/markdown', 'application/json'];

      try {
        if (doc.file_type === 'application/pdf') {
          const arrayBuffer = await content.arrayBuffer();
          const bytes = new Uint8Array(arrayBuffer);
          const signature = new TextDecoder().decode(bytes.slice(0, 5));
          if (signature.startsWith('%PDF-')) {
            setPdfData(arrayBuffer);
          } else {
            setError('Invalid PDF: file does not start with %PDF-');
          }
        } else if (imageTypes.includes(doc.file_type)) {
          if (blobUrlRef.current) {
            URL.revokeObjectURL(blobUrlRef.current);
          }
          blobUrlRef.current = URL.createObjectURL(content);
          setContent(content);
        } else if (textTypes.includes(doc.file_type)) {
          const text = await content.text();
          setContent(text);
          setEditContent(text);
        } else if (doc.file_type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
          const arrayBuffer = await content.arrayBuffer();
          const result = await mammoth.convertToHtml({ arrayBuffer });
          setContent(result.value);
        }
      } catch (e) {
        setError('Failed to process document: ' + e.message);
      }
    };

    processContent();
  }, [content, loading, error, doc.file_type]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[95vh] flex flex-col">
        <div className="flex justify-between items-center p-4 border-b">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-semibold text-gray-800 truncate">{doc.file_name}</h3>
            {canEdit() && (
              <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setMode('view')}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                    mode === 'view' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  <FiEye className="inline mr-1" size={14} />
                  View
                </button>
                <button
                  onClick={() => setMode('edit')}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                    mode === 'edit' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  <FiEdit3 className="inline mr-1" size={14} />
                  Edit
                </button>
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 p-1"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-4">
          {renderContent()}
        </div>

        <div className="p-4 border-t flex justify-between items-center">
          <div className="text-sm text-gray-500">
            {doc.file_size && `${(doc.file_size / 1024).toFixed(1)} KB`}
            {doc.updated_at && ` • Updated ${new Date(doc.updated_at).toLocaleDateString()}`}
          </div>
          <div className="flex items-center gap-2">
            {mode === 'edit' && canEdit() && (
              <>
                <button
                  onClick={() => setMode('view')}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 flex items-center"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center disabled:opacity-50"
                  disabled={saving}
                >
                  <FiSave className="h-4 w-4 mr-2" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </>
            )}
            <button
              onClick={handleDownload}
              className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 flex items-center"
            >
              <FiDownload className="h-4 w-4 mr-2" />
              Download
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentViewer;

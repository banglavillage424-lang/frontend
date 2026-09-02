import React, { useState, useEffect, useRef } from 'react';
import { FiX, FiDownload, FiSave, FiEye, FiEdit3, FiChevronLeft, FiChevronRight, FiZoomIn, FiZoomOut } from 'react-icons/fi';
import { Document, Page, pdfjs } from 'react-pdf';
import mammoth from 'mammoth';
import { useAuth } from '../contexts/AuthContext';
import { getDocumentContentStream, downloadDocument } from '../api/api';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

const DocumentViewer = ({ doc, onClose, onSave }) => {
  const { session, loading: authLoading } = useAuth();
  const [documentBytes, setDocumentBytes] = useState(null);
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
  const [docxHtml, setDocxHtml] = useState(null);
  const blobUrlRef = useRef(null);

  useEffect(() => {
    if (!authLoading && session?.access_token) {
      loadContent();
    }
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, [doc.id, authLoading, session?.access_token]);

  const loadContent = async () => {
    setLoading(true);
    setError(null);
    setValidationError(null);
    setSaveError(null);
    setPdfData(null);
    setDocxHtml(null);
    setDocumentBytes(null);

    try {
      console.log('[DocumentViewer] Auth state', {
        hasSession: Boolean(session),
        hasAccessToken: Boolean(session?.access_token),
        authLoading,
        docId: doc?.id,
        docFileType: doc?.file_type,
      });

      const arrayBuffer = await getDocumentContentStream(doc.id);
      console.log('[DocumentViewer] getDocumentContentStream result', {
        constructor: arrayBuffer?.constructor?.name,
        byteLength: arrayBuffer?.byteLength,
        isArrayBuffer: arrayBuffer instanceof ArrayBuffer,
      });
      setDocumentBytes(arrayBuffer);
    } catch (e) {
      console.error('[DocumentViewer] loadContent error', {
        message: e.message,
        stack: e.stack,
      });
      setError(e.message || 'Failed to load document');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    setValidationError(null);

    console.log('[DocumentViewer] Save clicked', {
      docId: doc?.id,
      fileType: doc?.file_type,
      editContentLength: typeof editContent === 'string' ? editContent.length : null,
      editContentPreview: typeof editContent === 'string' ? editContent.slice(0, 200) : null,
    });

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
      const result = await onSave(doc.id, editContent);
      console.log('[DocumentViewer] Save succeeded', {
        docId: doc?.id,
        result,
      });
      setMode('view');
      await loadContent();
    } catch (e) {
      console.error('[DocumentViewer] Save failed', {
        docId: doc?.id,
        error: e.message,
        stack: e.stack,
      });
      setSaveError(e.message || 'Failed to save document');
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async () => {
    try {
      await downloadDocument(doc.id, doc.file_name, doc.file_type);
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
      'text/html',
      'text/css',
      'application/javascript',
      'application/typescript',
      'application/x-yaml',
      'application/toml',
      'application/sql',
      'application/rtf',
      'text/tab-separated-values',
    ];
    return editableTypes.includes(doc.file_type);
  };

  const isImage = () => {
    return ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml', 'image/bmp', 'image/tiff', 'image/x-icon'].includes(doc.file_type);
  };

  const isAudio = () => {
    return doc.file_type?.startsWith('audio/');
  };

  const isVideo = () => {
    return doc.file_type?.startsWith('video/');
  };

  const isArchive = () => {
    return ['application/zip', 'application/x-tar', 'application/gzip'].includes(doc.file_type);
  };

  const isCode = () => {
    return ['application/javascript', 'application/typescript', 'text/css', 'text/html', 'application/xml', 'application/x-yaml', 'application/toml', 'application/sql', 'application/rtf'].includes(doc.file_type);
  };

  const textTypes = [
    'text/plain',
    'text/csv',
    'text/markdown',
    'application/json',
    'text/html',
    'text/css',
    'application/javascript',
    'application/typescript',
    'application/xml',
    'application/x-yaml',
    'application/toml',
    'application/sql',
    'application/rtf',
    'text/tab-separated-values',
  ];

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

    console.log('[DocumentViewer] renderContent', {
      documentBytesConstructor: documentBytes?.constructor?.name,
      documentBytesLength: documentBytes?.byteLength ?? documentBytes?.length,
      docFileType: doc?.file_type,
      mode,
      editContentLength: typeof editContent === 'string' ? editContent.length : null,
      pdfDataPresent: Boolean(pdfData),
      docxHtmlPresent: Boolean(docxHtml),
    });

    if (!documentBytes) return null;

    const imageTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml', 'image/bmp', 'image/tiff', 'image/x-icon'];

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

    if (isImage() && documentBytes) {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
      blobUrlRef.current = URL.createObjectURL(new Blob([documentBytes], { type: doc.file_type }));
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

    if (isAudio() && documentBytes) {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
      blobUrlRef.current = URL.createObjectURL(new Blob([documentBytes], { type: doc.file_type }));
      return (
        <div className="flex items-center justify-center py-8">
          <audio controls src={blobUrlRef.current} className="w-full max-w-2xl">
            Your browser does not support the audio element.
          </audio>
        </div>
      );
    }

    if (isVideo() && documentBytes) {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
      blobUrlRef.current = URL.createObjectURL(new Blob([documentBytes], { type: doc.file_type }));
      return (
        <div className="flex items-center justify-center py-8">
          <video controls src={blobUrlRef.current} className="w-full max-w-4xl">
            Your browser does not support the video element.
          </video>
        </div>
      );
    }

    if (isArchive()) {
      return (
        <div className="text-center py-16">
          <p className="text-gray-500 mb-2">Archive file</p>
          <p className="text-sm text-gray-400 mb-4">{doc.file_name} • {doc.file_type}</p>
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

    if (textTypes.includes(doc.file_type) && documentBytes) {
      const text = new TextDecoder('utf-8', { fatal: false }).decode(documentBytes);
      console.log('[DocumentViewer] text decode', {
        length: text.length,
        preview: text.slice(0, 120),
      });
      if (doc.file_type === 'application/json') {
        try {
          const parsed = JSON.parse(text);
          const formatted = JSON.stringify(parsed, null, 2);
          return (
            <pre className="whitespace-pre-wrap text-sm text-gray-700 font-mono bg-gray-50 p-4 rounded overflow-auto">
              {formatted}
            </pre>
          );
        } catch {
          return (
            <pre className="whitespace-pre-wrap text-sm text-gray-700 font-mono bg-gray-50 p-4 rounded overflow-auto">
              {text}
            </pre>
          );
        }
      }

      if (doc.file_type === 'text/csv' || doc.file_type === 'text/tab-separated-values') {
        const rows = text.split(/\r?\n/).filter(row => row.trim());
        if (rows.length > 0) {
          const headers = rows[0].split(doc.file_type === 'text/tab-separated-values' ? '\t' : ',').map(h => h.trim().replace(/^["']|["']$/g, ''));
          return (
            <div className="overflow-auto">
              <table className="min-w-full border border-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {headers.map((h, i) => (
                      <th key={i} className="px-3 py-2 border-b border-r border-gray-200 text-left font-medium text-gray-600">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(1).map((row, ri) => {
                    const cells = row.split(doc.file_type === 'text/tab-separated-values' ? '\t' : ',').map(c => c.trim().replace(/^["']|["']$/g, ''));
                    return (
                      <tr key={ri} className={ri % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        {cells.map((cell, ci) => (
                          <td key={ci} className="px-3 py-2 border-b border-r border-gray-200">{cell}</td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        }
      }

      return (
        <pre className="whitespace-pre-wrap text-sm text-gray-700 font-mono bg-gray-50 p-4 rounded overflow-auto">
          {text}
        </pre>
      );
    }

    if (doc.file_type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' && documentBytes) {
      if (docxHtml) {
        return (
          <div
            className="prose max-w-none p-4 overflow-auto"
            dangerouslySetInnerHTML={{ __html: docxHtml }}
          />
        );
      }
      return (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
          <span className="ml-3 text-gray-500">Loading DOCX...</span>
        </div>
      );
    }

    return (
      <div className="text-center py-16">
        <p className="text-gray-500 mb-2">Preview not available for this file type.</p>
        <p className="text-sm text-gray-400 mb-4">
          File: {doc.file_name} • Type: {doc.file_type} • Size: {doc.file_size ? `${(doc.file_size / 1024).toFixed(1)} KB` : 'Unknown'}
        </p>
        <p className="text-sm text-gray-400 mb-4">This file is stored safely and can still be downloaded.</p>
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
    if (!documentBytes || loading || error) return;

    const processContent = async () => {
      try {
        console.log('[DocumentViewer] processing input', {
          contentType: doc.file_type,
          contentTypeCheck: typeof documentBytes,
          contentConstructor: documentBytes?.constructor?.name,
          length: documentBytes?.byteLength,
        });

        if (doc.file_type === 'application/pdf') {
          if (!(documentBytes instanceof ArrayBuffer)) {
            setError('Invalid PDF: expected binary data');
            return;
          }
          const bytes = new Uint8Array(documentBytes);
          const firstBytes = Array.from(bytes.slice(0, 16))
            .map(b => String.fromCharCode(b))
            .join("");
          const lastBytes = Array.from(bytes.slice(Math.max(0, bytes.length - 16)))
            .map(b => String.fromCharCode(b))
            .join("");
          console.log('[DocumentViewer] PDF bytes', {
            length: documentBytes.byteLength,
            firstBytes,
            lastBytes,
          });
          const signature = new TextDecoder().decode(bytes.slice(0, 5));
          if (signature.startsWith('%PDF-')) {
            setPdfData(new Uint8Array(documentBytes));
          } else {
            setError('Invalid PDF: file does not start with %PDF-');
          }
        } else if (isImage() || isAudio() || isVideo() || isArchive()) {
          renderContent();
        } else if (textTypes.includes(doc.file_type)) {
          const text = new TextDecoder('utf-8', { fatal: false }).decode(documentBytes);
          setEditContent(text);
          renderContent();
        } else if (doc.file_type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
          try {
            const result = await mammoth.convertToHtml({ arrayBuffer: documentBytes });
            setDocxHtml(result.value);
            renderContent();
          } catch (e) {
            setError('Failed to parse DOCX: ' + e.message);
          }
        } else {
          renderContent();
        }
      } catch (e) {
        console.error('[DocumentViewer] processing error', {
          message: e.message,
          stack: e.stack,
          name: e.name,
          contentType: doc.file_type,
          contentTypeCheck: typeof documentBytes,
          contentConstructor: documentBytes?.constructor?.name,
        });
        setError('Failed to process document: ' + e.message);
      }
    };

    processContent();
  }, [documentBytes, loading, error, doc.file_type]);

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

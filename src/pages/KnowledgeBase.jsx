import React from 'react';
import { FiFileText, FiPlus } from 'react-icons/fi';

const KnowledgeBase = () => {
  return (
    <div>
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-800">Knowledge Base</h2>
        <button className="flex items-center px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600">
          <FiPlus className="w-5 h-5 mr-2" />
          Upload Document
        </button>
      </div>
      <p className="mt-2 text-gray-600">
        Manage your internal documents, FAQs, and policies.
      </p>

      <div className="mt-6 bg-white rounded-lg shadow-md p-8 text-center">
        <FiFileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500">No documents available. Connect the backend knowledge base API to manage documents.</p>
      </div>
    </div>
  );
};

export default KnowledgeBase;

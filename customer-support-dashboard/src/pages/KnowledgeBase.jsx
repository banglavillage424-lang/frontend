import React from 'react';
import { FiFileText, FiPlus } from 'react-icons/fi';

const documents = [
  { name: 'Onboarding New Customers', type: 'Policy', date: '2026-07-20', status: 'Published' },
  { name: 'Refund and Return Policy', type: 'Policy', date: '2026-07-15', status: 'Published' },
  { name: 'Troubleshooting Guide for Product X', type: 'FAQ', date: '2026-08-01', status: 'Draft' },
  { name: 'Billing and Invoicing FAQ', type: 'FAQ', date: '2026-06-30', status: 'Published' },
];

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

      <div className="mt-6 bg-white rounded-lg shadow-md">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Document Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date Added</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {documents.map((doc, index) => (
                <tr key={index}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <FiFileText className="w-5 h-5 text-gray-400 mr-3" />
                      <span className="text-sm font-medium text-gray-900">{doc.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">{doc.type}</td>
                  <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">{doc.date}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${doc.status === 'Published' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      {doc.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default KnowledgeBase;

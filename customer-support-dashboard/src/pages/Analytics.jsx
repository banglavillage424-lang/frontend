import React from 'react';
import { FiTrendingUp, FiCheck, FiX, FiClock, FiSmile } from 'react-icons/fi';

const analyticsData = [
  { title: 'Conversations', value: '1,250', icon: <FiTrendingUp className="w-8 h-8 text-blue-500" /> },
  { title: 'Resolved', value: '980', icon: <FiCheck className="w-8 h-8 text-green-500" /> },
  { title: 'Unresolved', value: '270', icon: <FiX className="w-8 h-8 text-red-500" /> },
  { title: 'Avg Response Time', value: '2.5m', icon: <FiClock className="w-8 h-8 text-yellow-500" /> },
  { title: 'Customer Satisfaction', value: '95%', icon: <FiSmile className="w-8 h-8 text-indigo-500" /> },
];

const Analytics = () => {
  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800">Analytics</h2>
      <p className="mt-2 text-gray-600">
        Here's a quick overview of your support performance.
      </p>

      <div className="grid grid-cols-1 gap-6 mt-6 sm:grid-cols-2 lg:grid-cols-3">
        {analyticsData.map(item => (
          <div key={item.title} className="p-6 bg-white rounded-lg shadow-md">
            <div className="flex items-center">
              {item.icon}
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">{item.title}</p>
                <p className="text-2xl font-bold text-gray-800">{item.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {/* A simple bar chart representation using divs */}
      <div className="mt-8 p-6 bg-white rounded-lg shadow-md">
        <h3 className="text-xl font-bold text-gray-800">Conversations per Channel</h3>
        <div className="mt-4 space-y-4">
          <div className="flex items-center">
            <span className="w-28 text-sm text-gray-600">Website Chat</span>
            <div className="w-full bg-gray-200 rounded-full h-4">
              <div className="bg-indigo-500 h-4 rounded-full" style={{ width: '75%' }}></div>
            </div>
          </div>
          <div className="flex items-center">
            <span className="w-28 text-sm text-gray-600">Email</span>
            <div className="w-full bg-gray-200 rounded-full h-4">
              <div className="bg-blue-500 h-4 rounded-full" style={{ width: '60%' }}></div>
            </div>
          </div>
          <div className="flex items-center">
            <span className="w-28 text-sm text-gray-600">WhatsApp</span>
            <div className="w-full bg-gray-200 rounded-full h-4">
              <div className="bg-green-500 h-4 rounded-full" style={{ width: '45%' }}></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;

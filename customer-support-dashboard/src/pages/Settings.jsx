import React, { useState } from 'react';
import { FiInfo } from 'react-icons/fi';

const Settings = () => {
  const [theme, setTheme] = useState('Light');

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800">Settings</h2>

      <div className="mt-8 space-y-8">
        {/* General Settings */}
        <div className="p-6 bg-white rounded-lg shadow-md">
          <h3 className="text-xl font-bold text-gray-800">General</h3>
          <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="businessName" className="block text-sm font-medium text-gray-700">Business Name</label>
              <input type="text" id="businessName" defaultValue="Support AI Inc." className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
            </div>
            <div>
              <label htmlFor="supportEmail" className="block text-sm font-medium text-gray-700">Support Email</label>
              <input type="email" id="supportEmail" defaultValue="support@supportai.com" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
            </div>
            <div>
              <label htmlFor="timezone" className="block text-sm font-medium text-gray-700">Time Zone</label>
              <select id="timezone" className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md">
                <option>(UTC-05:00) Eastern Time (US & Canada)</option>
                <option>(UTC+01:00) Central European Time</option>
              </select>
            </div>
          </div>
        </div>

        {/* Appearance Settings */}
        <div className="p-6 bg-white rounded-lg shadow-md">
          <h3 className="text-xl font-bold text-gray-800">Appearance</h3>
          <div className="mt-4">
            <p className="text-sm font-medium text-gray-700">Theme</p>
            <div className="flex items-center space-x-4 mt-2">
              <button onClick={() => setTheme('Light')} className={`px-4 py-2 rounded-lg ${theme === 'Light' ? 'bg-indigo-500 text-white' : 'bg-gray-200'}`}>Light Mode</button>
              <button onClick={() => setTheme('Dark')} className={`px-4 py-2 rounded-lg ${theme === 'Dark' ? 'bg-indigo-500 text-white' : 'bg-gray-200'}`}>Dark Mode</button>
            </div>
          </div>
        </div>

        {/* Support Settings */}
        <div className="p-6 bg-white rounded-lg shadow-md">
          <h3 className="text-xl font-bold text-gray-800">Support</h3>
           <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-700">Enable Auto-reply</p>
                <label className="switch">
                  <input type="checkbox" defaultChecked />
                  <span className="slider round"></span>
                </label>
              </div>
               <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-700">Enable Human Handoff</p>
                <label className="switch">
                  <input type="checkbox" defaultChecked />
                  <span className="slider round"></span>
                </label>
              </div>
           </div>
        </div>

        {/* Security Section */}
        <div className="p-6 bg-yellow-50 border border-yellow-200 rounded-lg shadow-md">
          <div className="flex items-center">
            <FiInfo className="w-8 h-8 text-yellow-500" />
            <h3 className="ml-3 text-xl font-bold text-yellow-800">Security & Architecture</h3>
          </div>
          <div className="mt-4 text-sm text-yellow-700 space-y-2">
            <p>For your security, this frontend prototype does not handle sensitive data directly.</p>
            <ul className="list-disc list-inside space-y-1">
              <li><strong>API Keys, authentication tokens, and messaging credentials</strong> are managed exclusively by the backend.</li>
              <li>The frontend communicates with a secure API layer, which then interacts with external services.</li>
              <li><strong>No private customer data or secrets</strong> are ever stored or exposed in the frontend code.</li>
            </ul>
            <p className="font-semibold">This ensures a secure separation of concerns, protecting both your business and your customers.</p>
          </div>
        </div>
      </div>
      <style jsx>{`
        .switch { position: relative; display: inline-block; width: 48px; height: 28px; }
        .switch input { opacity: 0; width: 0; height: 0; }
        .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #ccc; transition: .4s; }
        .slider:before { position: absolute; content: ""; height: 20px; width: 20px; left: 4px; bottom: 4px; background-color: white; transition: .4s; }
        input:checked + .slider { background-color: #4f46e5; }
        input:checked + .slider:before { transform: translateX(20px); }
        .slider.round { border-radius: 34px; }
        .slider.round:before { border-radius: 50%; }
      `}</style>
    </div>
  );
};

export default Settings;

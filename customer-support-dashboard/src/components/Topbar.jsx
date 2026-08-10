import React from 'react';
import { FiSearch, FiBell, FiChevronDown } from 'react-icons/fi';

const Topbar = () => {
  return (
    <header className="flex items-center justify-between p-4 bg-white border-b">
      <div className="flex items-center">
        <div className="relative text-gray-600">
          <span className="absolute inset-y-0 left-0 flex items-center pl-2">
            <FiSearch className="w-5 h-5" />
          </span>
          <input
            type="search"
            name="search"
            className="w-full py-2 pl-10 pr-4 text-sm text-gray-700 bg-gray-100 rounded-md focus:outline-none focus:bg-white focus:text-gray-900"
            placeholder="Search..."
            autoComplete="off"
          />
        </div>
      </div>
      <div className="flex items-center">
        <button className="p-2 text-gray-500 rounded-full hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:bg-gray-100 focus:text-gray-600">
          <FiBell className="w-6 h-6" />
        </button>
        <div className="relative">
          <button className="flex items-center ml-4 focus:outline-none">
            <img
              className="w-8 h-8 rounded-full object-cover"
              src="https://i.pravatar.cc/150?u=a042581f4e29026704d"
              alt="User avatar"
            />
            <span className="hidden md:inline-flex ml-2 text-sm font-medium">Alex</span>
            <FiChevronDown className="hidden md:inline-flex ml-1 w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Topbar;

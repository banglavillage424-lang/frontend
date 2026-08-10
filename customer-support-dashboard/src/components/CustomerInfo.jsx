import React from 'react';

const CustomerInfo = ({ customer }) => {
  if (!customer) {
    return (
      <div className="p-4 text-gray-500">
        Select a conversation to see customer details.
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex flex-col items-center">
        <img src={customer.avatar} alt={customer.name} className="w-24 h-24 rounded-full" />
        <h3 className="mt-4 text-xl font-semibold">{customer.name}</h3>
        <p className="text-sm text-gray-500">{customer.company}</p>
      </div>

      <div className="mt-6">
        <h4 className="font-semibold text-gray-800">Contact Information</h4>
        <div className="mt-2 text-sm text-gray-600">
          <p><strong>Email:</strong> {customer.email}</p>
          <p><strong>Phone:</strong> {customer.phone}</p>
          <p><strong>Location:</strong> {customer.location}</p>
        </div>
      </div>

      <div className="mt-6">
        <h4 className="font-semibold text-gray-800">Customer Details</h4>
        <div className="mt-2 text-sm text-gray-600">
          <p><strong>Customer Since:</strong> {customer.customerSince}</p>
          <p><strong>Conversations:</strong> {customer.conversations}</p>
          <p><strong>Last Interaction:</strong> {customer.lastInteraction}</p>
        </div>
      </div>

      {customer.importantDetails && (
        <div className="mt-6">
          <h4 className="font-semibold text-gray-800">Important Details</h4>
          <p className="mt-2 text-sm text-gray-600 bg-yellow-100 p-3 rounded-lg">{customer.importantDetails}</p>
        </div>
      )}

      <div className="mt-6">
        <h4 className="font-semibold text-gray-800">Recent Activity</h4>
        <ul className="mt-2 text-sm text-gray-600 list-disc list-inside">
          {customer.recentActivity.map((activity, index) => (
            <li key={index}>{activity}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default CustomerInfo;

# AI Customer Support Dashboard - Frontend Prototype

This document provides a summary of the frontend prototype, including its structure, how to run it, and how to connect it to a backend in the future.

## Files Created

Here is a list of the major files and folders created for this project:

```
customer-support-dashboard/
├── public/
├── src/
│   ├── api/
│   │   └── api.js              # Simulated API layer for fetching data
│   ├── assets/                 # Static assets (e.g., images, logos)
│   ├── components/
│   │   ├── ConversationList.jsx # Left column of the inbox
│   │   ├── ConversationView.jsx # Center column of the inbox
│   │   ├── CustomerInfo.jsx     # Right column of the inbox
│   │   ├── Sidebar.jsx          # Main navigation sidebar
│   │   └── Topbar.jsx           # Top header bar
│   ├── data/
│   │   ├── conversations.js     # Mock conversation data
│   │   ├── customers.js         # Mock customer data
│   │   └── messages.js          # Mock message data
│   ├── layouts/
│   │   └── DashboardLayout.jsx  # Main application layout with sidebar and topbar
│   ├── pages/
│   │   ├── Analytics.jsx
│   │   ├── Channels.jsx
│   │   ├── Customers.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Inbox.jsx
│   │   |   ├── customer Messages.jsx       # messages
|   │   |   ├── customer list               # recent customers list
|   │   |   ├── customer profile            #    customer personal details   # customer details
│   │   ├── KnowledgeBase.jsx
│   │   └── Settings.jsx
│   ├── App.jsx                 # Main component with routing
│   ├── index.css               # Global styles (with Tailwind CSS)
│   └── main.jsx                # Application entry point
├── tailwind.config.js          # Tailwind CSS configuration
├── postcss.config.js           # PostCSS configuration
└── package.json                # Project dependencies and scripts
```

## Folder Structure

- **`src/api`**: This directory contains a simulated API client. Currently, it fetches mock data from the `src/data` directory. This is the **primary location for backend integration**.
- **`src/assets`**: For static files like images, logos, and fonts.
- **`src/components`**: Contains reusable React components that are used across different pages (e.g., `Sidebar`, `Topbar`).
- **`src/data`**: Holds the mock data used throughout the application. This will be replaced by backend API calls.
- **`src/layouts`**: Contains layout components that define the structure of pages, like the main dashboard layout.
- **`src/pages`**: Each file in this directory represents a page in the application (e.g., Dashboard, Inbox).

## How to Run the Frontend

To run the frontend application, follow these steps:

1.  **Navigate to the project directory**:
    ```bash
    cd customer-support-dashboard
    ```

2.  **Install dependencies** (if you haven't already):
    ```bash
    npm install
    ```

3.  **Start the development server**:
    ```bash
    npm run dev
    ```

This will start the application, and you can view it in your browser at `http://localhost:5173` (the port may vary).

## Backend API Integration

The frontend has been structured to make backend integration straightforward. All data fetching is centralized in the **`src/api/api.js`** file.

To connect to a real backend:

1.  **Modify the functions in `src/api/api.js`**.
2.  Replace the mock data imports and `delay` function with actual `fetch` or `axios` calls to your backend API endpoints.

For example, the `getConversations` function could be changed from:

```javascript
// Before (mock data)
import { conversations } from '../data/conversations';
export const getConversations = async () => {
  await delay(500);
  return conversations;
};
```

to:

```javascript
// After (real backend API)
export const getConversations = async () => {
  const response = await fetch('https://your-backend-api.com/conversations');
  if (!response.ok) {
    throw new Error('Failed to fetch conversations');
  }
  const data = await response.json();
  return data;
};
```

By making these changes only in the `src/api` directory, the rest of the frontend components will work without modification, as they are decoupled from the data source.

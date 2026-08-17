import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import { AuthProvider, useAuth } from './contexts/AuthContext';

import Dashboard from './pages/Dashboard';
import Inbox from './pages/Inbox';
import Customers from './pages/Customers';
import KnowledgeBase from './pages/KnowledgeBase';
import Channels from './pages/Channels';
import AIAgent from './pages/AIAgent';
import Settings from './pages/Settings';
import Login from './pages/Login';
import GmailCallback from './pages/GmailCallback';

const ProtectedRoute = ({ children }) => {
  const { session, persistentToken, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;
  if (!session && !persistentToken) return <Navigate to="/login" replace />;
  return children;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<DashboardLayout />}>
        <Route index element={
          <ProtectedRoute><Dashboard /></ProtectedRoute>
        } />
        <Route path="inbox/*" element={
          <ProtectedRoute><Inbox /></ProtectedRoute>
        } />
        <Route path="customers" element={
          <ProtectedRoute><Customers /></ProtectedRoute>
        } />
        <Route path="knowledge-base" element={
          <ProtectedRoute><KnowledgeBase /></ProtectedRoute>
        } />
        <Route path="channels" element={
          <ProtectedRoute><Channels /></ProtectedRoute>
        } />
        <Route path="ai" element={
          <ProtectedRoute><AIAgent /></ProtectedRoute>
        } />
        <Route path="settings" element={
          <ProtectedRoute><Settings /></ProtectedRoute>
        } />
        <Route path="settings/callback/gmail" element={
          <ProtectedRoute><GmailCallback /></ProtectedRoute>
        } />
      </Route>
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;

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
import Donate from './pages/Donate';
import Login from './pages/Login';
import GmailCallback from './pages/GmailCallback';
import MessengerCallback from './pages/MessengerCallback';
import BotConfig from './pages/BotConfig';
import BotDashboard from './pages/BotDashboard';
import AiApprovalQueue from './pages/AiApprovalQueue';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Landing from './pages/Landing';

const ProtectedRoute = ({ children }) => {
  const { session, persistentToken, loading } = useAuth();

  if (loading) {
    console.log('[Route] Auth loading...');
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Signing you in…</p>
        </div>
      </div>
    );
  }

  if (!session && !persistentToken) {
    console.log('[Route] No session or persistent token, redirecting to /login');
    return <Navigate to="/login" replace />;
  }
  console.log('[Route] Access granted:', { hasSession: !!session, hasPersistentToken: !!persistentToken });
  return children;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/" element={<Landing />} />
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
        <Route path="bot-config" element={
          <ProtectedRoute><BotConfig /></ProtectedRoute>
        } />
        <Route path="bot-dashboard" element={
          <ProtectedRoute><BotDashboard /></ProtectedRoute>
        } />
        <Route path="ai-approval-queue" element={
          <ProtectedRoute><AiApprovalQueue /></ProtectedRoute>
        } />
        <Route path="settings" element={
          <ProtectedRoute><Settings /></ProtectedRoute>
        } />
        <Route path="donate" element={<ProtectedRoute><Donate /></ProtectedRoute>} />
        <Route path="settings/callback/gmail" element={<GmailCallback />} />
        <Route path="settings/callback/messenger" element={<MessengerCallback />} />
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

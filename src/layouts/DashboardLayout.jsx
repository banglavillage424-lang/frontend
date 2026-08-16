import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

const DashboardLayout = () => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="app-shell">
      <Sidebar open={open} onClose={close} />
      <div
        className={`sidebar-overlay${open ? ' open' : ''}`}
        onClick={close}
        aria-hidden="true"
      />

      <div className="main-wrap">
        <Topbar onMenuClick={() => setOpen(true)} />
        <main className="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;


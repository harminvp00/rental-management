import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '../components/navigation/Sidebar';
import { Navbar } from '../components/navigation/Navbar';

export function EnterpriseLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-primary-50 flex text-primary-900">
      
      {/* 1. Left Fixed Sidebar */}
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {/* Main Right View Container */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        
        {/* 2. Top Control Header */}
        <Navbar onMenuToggle={() => setIsSidebarOpen(true)} />

        {/* 3. Content Workspace Area */}
        <main className="flex-1 p-4 lg:p-6 bg-primary-50">
          <Outlet />
        </main>
      </div>

    </div>
  );
}

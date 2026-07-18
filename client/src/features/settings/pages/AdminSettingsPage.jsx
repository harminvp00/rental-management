import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Settings, Save, Bell, Shield, Mail } from 'lucide-react';
import toast from 'react-hot-toast';

export function AdminSettingsPage() {
  const handleSave = (e) => {
    e.preventDefault();
    toast.success('System Configuration & Notification Rules Saved!');
  };

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <Settings size={20} /> System Settings & Notification Center
          </h1>
          <p className="text-xs text-neutral-500">Configure global grace periods, late fee penalty rules, and automated email alerts</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="card p-6 border-neutral-200 space-y-6 max-w-2xl">
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-neutral-900 border-b border-neutral-200 pb-2 flex items-center gap-2">
            <Bell size={16} /> Rental Hold & Grace Period Rules
          </h2>
          <Input label="Temporary Hold Reservation Duration (Minutes)" defaultValue="15" type="number" required />
          <Input label="Return Grace Period (Hours)" defaultValue="2" type="number" required />
          <Input label="Default Hourly Late Penalty Rate (₹)" defaultValue="100" type="number" required />
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-bold text-neutral-900 border-b border-neutral-200 pb-2 flex items-center gap-2">
            <Mail size={16} /> Automated Email Notification Triggers
          </h2>
          <label className="flex items-center gap-2 text-xs font-medium text-neutral-700 cursor-pointer">
            <input type="checkbox" defaultChecked className="rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900" />
            Send automated SMS & Email reminder 24 hours before pickup due time
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-neutral-700 cursor-pointer">
            <input type="checkbox" defaultChecked className="rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900" />
            Send automated overdue penalty alert email when return is delayed past grace period
          </label>
        </div>

        <div className="pt-2 border-t border-neutral-200 flex justify-end">
          <Button type="submit" variant="primary" icon={Save}>
            Save System Settings
          </Button>
        </div>
      </form>
    </div>
  );
}

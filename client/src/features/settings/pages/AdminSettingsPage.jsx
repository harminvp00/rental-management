import React, { useState, useEffect } from 'react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Settings, Save, RefreshCw } from 'lucide-react';
import { axiosClient } from '../../../services/api/axiosClient';
import toast from 'react-hot-toast';

export function AdminSettingsPage() {
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const response = await axiosClient.get('/settings');
      if (response.success) {
        setSettings(response.data);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to load system settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleUpdate = async (key, value) => {
    try {
      const response = await axiosClient.put('/settings', { key, value });
      if (response.success) {
        toast.success(`Setting '${key}' updated successfully!`);
        fetchSettings();
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to update system setting');
    }
  };

  const handleSaveAll = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    try {
      setLoading(true);
      for (const s of settings) {
        const val = formData.get(s.key);
        if (val !== null && val !== s.value) {
          await axiosClient.put('/settings', { key: s.key, value: val });
        }
      }
      toast.success('All system settings updated successfully!');
      fetchSettings();
    } catch (err) {
      console.error(err);
      toast.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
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
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchSettings} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      <form onSubmit={handleSaveAll} className="card p-6 bg-white border border-neutral-200 rounded-xl space-y-6 max-w-2xl shadow-xs">
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-neutral-900 border-b border-neutral-200 pb-2">
            Rental Operations Rules
          </h2>
          {loading ? (
            <div className="text-xs text-neutral-500">Loading configurations...</div>
          ) : settings.length === 0 ? (
            <div className="space-y-3">
              <Input label="Temporary Hold Reservation Duration (Minutes)" defaultValue="15" type="number" required />
              <Input label="Return Grace Period (Hours)" defaultValue="2" type="number" required />
              <Input label="Default Hourly Late Penalty Rate (₹)" defaultValue="150" type="number" required />
            </div>
          ) : (
            settings.map((s) => (
              <div key={s.id} className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-100 pb-4">
                <div className="flex-1">
                  <span className="text-xs font-bold text-neutral-800 block uppercase tracking-wider">{s.key.replace(/_/g, ' ')}</span>
                  <span className="text-[10px] text-neutral-500 block leading-tight mt-0.5">{s.description || 'System constant value.'}</span>
                </div>
                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    name={s.key}
                    defaultValue={s.value || ''}
                    onBlur={(e) => handleUpdate(s.key, e.target.value)}
                    className="w-32 px-3 py-1 text-xs border border-neutral-200 rounded-lg text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>
            ))
          )}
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

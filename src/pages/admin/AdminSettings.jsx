import React, { useState, useEffect } from 'react';
import { FiSave } from 'react-icons/fi';
import { api } from '../../api/client';

const AdminSettings = () => {
  const [settings, setSettings] = useState({});
  const [logs, setLogs] = useState([]);
  const [saved, setSaved] = useState(false);

  const load = async () => {
    const [sRes, lRes] = await Promise.all([
      api.get('/api/content/settings'),
      api.get('/api/content/audit-logs').catch(() => ({ logs: [] })),
    ]);
    setSettings(sRes.settings || {});
    setLogs(lRes.logs || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    await api.put('/api/content/settings', settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div>
      <h4 className="fw-bold mb-1">System Settings &amp; Audit Logs</h4>
      <p className="text-muted small mb-4">Configure TIRAZ platform parameters and inspect recent security/operational audit logs.</p>

      <div className="row g-4">
        <div className="col-lg-5">
          <form onSubmit={handleSave} className="bg-white p-4 rounded border shadow-sm">
            <h6 className="fw-bold mb-3">Platform Configuration</h6>
            {saved && <div className="alert alert-success py-2 small">Settings saved to database.</div>}
            {Object.entries(settings).map(([key, value]) => (
              <div className="mb-3" key={key}>
                <label className="form-label small fw-bold text-uppercase">{key.replace(/_/g, ' ')}</label>
                <input
                  className="form-control form-control-sm"
                  value={value}
                  onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
                />
              </div>
            ))}
            <button type="submit" className="btn text-white btn-sm px-4 d-inline-flex align-items-center gap-1" style={{ backgroundColor: 'var(--color-primary)' }}>
              <FiSave size={14} /> Save Settings
            </button>
          </form>
        </div>

        <div className="col-lg-7">
          <div className="bg-white p-4 rounded border shadow-sm">
            <h6 className="fw-bold mb-3">Recent Audit Trail ({logs.length})</h6>
            <div className="table-responsive" style={{ maxHeight: '460px', overflowY: 'auto' }}>
              <table className="table table-sm mb-0">
                <thead className="table-light">
                  <tr><th>Time</th><th>Action</th><th>Entity</th><th>User</th></tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="small text-muted">{new Date(l.createdAt).toLocaleString()}</td>
                      <td className="font-monospace small fw-semibold">{l.action}</td>
                      <td className="small">{l.entityType} {l.entityId ? `#${l.entityId}` : ''}</td>
                      <td className="small text-muted">{l.user?.email || 'System'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;

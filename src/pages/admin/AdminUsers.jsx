import React, { useState, useEffect } from 'react';
import { FiUserPlus } from 'react-icons/fi';
import { api } from '../../api/client';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '', roleCode: 'INVENTORY_MANAGER' });

  const load = async () => {
    try {
      const [uRes, rRes] = await Promise.all([api.get('/api/users'), api.get('/api/users/roles')]);
      setUsers(uRes.users || []);
      setRoles(rRes.roles || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/users', form);
      setShowCreate(false);
      setForm({ fullName: '', email: '', password: '', phone: '', roleCode: 'INVENTORY_MANAGER' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleActive = async (u) => {
    try {
      await api.patch(`/api/users/${u.id}`, { isActive: !u.isActive });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const changeRole = async (u, roleCode) => {
    try {
      await api.patch(`/api/users/${u.id}`, { roleCode });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1">User &amp; Role Management (RBAC)</h4>
          <p className="text-muted small mb-0">Assign factory roles and enforce server-side permissions.</p>
        </div>
        <button className="btn btn-sm text-white d-inline-flex align-items-center gap-1" style={{ backgroundColor: 'var(--color-primary)' }} onClick={() => setShowCreate(true)}>
          <FiUserPlus /> Create User
        </button>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="bg-white rounded border shadow-sm mb-4">
        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last Login</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="fw-semibold small">{u.fullName}</td>
                  <td className="small">{u.email}</td>
                  <td>
                    <select className="form-select form-select-sm" style={{ width: 'auto' }} value={u.role?.code} onChange={(e) => changeRole(u, e.target.value)}>
                      {roles.map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}
                    </select>
                  </td>
                  <td>
                    <span className={`badge ${u.isActive ? 'bg-success' : 'bg-secondary'}`}>
                      {u.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="small text-muted">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}</td>
                  <td className="text-end">
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => toggleActive(u)}>
                      {u.isActive ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="bg-white p-4 rounded shadow" style={{ width: '100%', maxWidth: '460px' }}>
            <h5 className="fw-bold mb-3">Create Staff / User Account</h5>
            <form onSubmit={handleCreate}>
              <div className="mb-3">
                <label className="form-label small fw-bold">Full Name *</label>
                <input className="form-control" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-bold">Email *</label>
                <input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-bold">Initial Password (min 8 chars) *</label>
                <input type="password" className="form-control" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-bold">Assigned Role *</label>
                <select className="form-select" value={form.roleCode} onChange={(e) => setForm({ ...form, roleCode: e.target.value })}>
                  {roles.map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}
                </select>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn text-white" style={{ backgroundColor: 'var(--color-primary)' }}>Create Account</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;

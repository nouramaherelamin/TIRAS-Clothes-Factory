import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../api/client';

const AdminCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchCustomers = useCallback(async (query = '') => {
    const res = await api.get(`/api/users/customers${query ? `?search=${encodeURIComponent(query)}` : ''}`);
    return res.customers || [];
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      setCustomers(await fetchCustomers(search));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchCustomers('')
      .then((list) => {
        if (active) setCustomers(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchCustomers]);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1">Customers Directory</h4>
          <p className="text-muted small mb-0">Registered direct-to-customer and B2B accounts.</p>
        </div>
        <form className="d-flex gap-2" onSubmit={(e) => { e.preventDefault(); load(); }}>
          <input className="form-control form-control-sm" placeholder="Search name, email..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className="btn btn-sm btn-dark">Search</button>
        </form>
      </div>

      <div className="bg-white rounded border shadow-sm">
        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Name</th>
                <th>Email &amp; Phone</th>
                <th>Company</th>
                <th className="text-end">Orders</th>
                <th className="text-end">Mfg. Requests</th>
                <th className="text-end">Total Spend</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center py-4 text-muted">Loading customers...</td></tr>
              ) : customers.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-4 text-muted">No customers registered yet.</td></tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id}>
                    <td className="fw-semibold small">{c.fullName}</td>
                    <td className="small">
                      <div>{c.email}</div>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>{c.phone || '—'}</div>
                    </td>
                    <td className="small">{c.customerProfile?.company || '—'}</td>
                    <td className="text-end small">{c._count?.orders ?? 0}</td>
                    <td className="text-end small">{c._count?.manufacturingRequests ?? 0}</td>
                    <td className="text-end fw-bold small">${Number(c.totalSpent || 0).toFixed(2)}</td>
                    <td className="small text-muted">{new Date(c.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminCustomers;

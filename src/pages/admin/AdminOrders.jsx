import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../api/client';

const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'QUALITY_CHECK',
  'READY_FOR_DELIVERY',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
];

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [updateForm, setUpdateForm] = useState({ status: 'CONFIRMED', paymentStatus: 'UNPAID', note: '', internalNotes: '' });
  const [error, setError] = useState('');

  const fetchOrders = useCallback(async (status, query) => {
    const qs = new URLSearchParams();
    if (status !== 'ALL') qs.set('status', status);
    if (query) qs.set('search', query);
    const res = await api.get(`/api/orders?${qs}`);
    return res.orders || [];
  }, []);

  const load = async () => {
    try {
      setOrders(await fetchOrders(statusFilter, search));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    let active = true;
    fetchOrders(statusFilter, '')
      .then((list) => {
        if (active) setOrders(list);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [fetchOrders, statusFilter]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.patch(`/api/orders/${selected.id}/status`, updateForm);
      setSelected(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Order Management</h4>
          <p className="text-muted small mb-0">Stock is reserved at checkout, deducted at Shipped/Delivered, and released on Cancellation.</p>
        </div>
        <form className="d-flex gap-2" onSubmit={(e) => { e.preventDefault(); load(); }}>
          <input className="form-control form-control-sm" placeholder="Search order #, customer..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="form-select form-select-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
          <button type="submit" className="btn btn-sm btn-dark">Filter</button>
        </form>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="bg-white rounded border shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover table-sm align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Order #</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Items</th>
                <th className="text-end">Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th className="text-end">Manage</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-4 text-muted">No orders match your filter.</td></tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id}>
                    <td className="font-monospace small fw-bold">{o.orderNumber}</td>
                    <td className="small text-muted">{new Date(o.createdAt).toLocaleDateString()}</td>
                    <td className="small">
                      <div className="fw-semibold">{o.shippingName}</div>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>{o.shippingEmail}</div>
                    </td>
                    <td className="small">{o.items.reduce((s, i) => s + i.quantity, 0)} units ({o.items.length} SKUs)</td>
                    <td className="text-end fw-bold small">${Number(o.totalAmount).toFixed(2)}</td>
                    <td><span className="badge bg-light text-dark border">{o.paymentStatus}</span></td>
                    <td><span className="badge bg-dark">{o.status.replace(/_/g, ' ')}</span></td>
                    <td className="text-end">
                      <button
                        className="btn btn-sm btn-outline-dark"
                        onClick={() => {
                          setSelected(o);
                          setUpdateForm({
                            status: o.status,
                            paymentStatus: o.paymentStatus,
                            note: '',
                            internalNotes: o.internalNotes || '',
                          });
                        }}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="bg-white p-4 rounded shadow" style={{ width: '100%', maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto' }}>
            <h5 className="fw-bold mb-1">Order {selected.orderNumber}</h5>
            <p className="small text-muted mb-3">
              {selected.shippingName} &bull; {selected.shippingPhone} &bull; {selected.shippingAddress}
            </p>

            <table className="table table-sm mb-3">
              <thead className="table-light">
                <tr><th>Item</th><th>SKU</th><th>Qty</th><th className="text-end">Total</th></tr>
              </thead>
              <tbody>
                {selected.items.map((it) => (
                  <tr key={it.id}>
                    <td className="small">{it.productName} ({it.size}/{it.color})</td>
                    <td className="font-monospace small">{it.variantSku}</td>
                    <td className="small">{it.quantity}</td>
                    <td className="text-end small fw-semibold">${Number(it.totalPrice).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <form onSubmit={handleUpdate}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-bold">Order Status</label>
                  <select className="form-select" value={updateForm.status} onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value })}>
                    {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-bold">Payment Status</label>
                  <select className="form-select" value={updateForm.paymentStatus} onChange={(e) => setUpdateForm({ ...updateForm, paymentStatus: e.target.value })}>
                    {['UNPAID', 'PARTIAL', 'PAID', 'REFUNDED'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label small fw-bold">Status Change Note</label>
                  <input className="form-control" placeholder="Visible in order status history..." value={updateForm.note} onChange={(e) => setUpdateForm({ ...updateForm, note: e.target.value })} />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-bold">Internal Factory Notes</label>
                  <textarea rows={2} className="form-control" value={updateForm.internalNotes} onChange={(e) => setUpdateForm({ ...updateForm, internalNotes: e.target.value })} />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setSelected(null)}>Close</button>
                <button type="submit" className="btn text-white" style={{ backgroundColor: 'var(--color-primary)' }}>Save Order Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;

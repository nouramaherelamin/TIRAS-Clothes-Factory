import React, { useState, useEffect } from 'react';
import { FiPlus } from 'react-icons/fi';
import { api } from '../../api/client';

const DELIVERY_STATUSES = [
  'PENDING',
  'PREPARING',
  'DISPATCHED',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'FAILED',
  'RETURNED',
];

const AdminDeliveries = () => {
  const [deliveries, setDeliveries] = useState([]);
  const [orders, setOrders] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    orderId: '',
    recipientName: '',
    recipientPhone: '',
    shippingAddress: '',
    deliveryMethod: 'Factory Fleet',
    carrier: '',
    trackingNumber: '',
    estimatedDeliveryDate: '',
    notes: '',
  });

  const load = async () => {
    try {
      const [dRes, oRes] = await Promise.all([
        api.get('/api/deliveries'),
        api.get('/api/orders').catch(() => ({ orders: [] })),
      ]);
      setDeliveries(dRes.deliveries || []);
      setOrders(oRes.orders || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSelectOrder = (orderId) => {
    const o = orders.find((x) => x.id === Number(orderId));
    setForm((prev) => ({
      ...prev,
      orderId,
      recipientName: o?.shippingName || prev.recipientName,
      recipientPhone: o?.shippingPhone || prev.recipientPhone,
      shippingAddress: o?.shippingAddress || prev.shippingAddress,
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/deliveries', {
        ...form,
        orderId: form.orderId ? Number(form.orderId) : null,
      });
      setShowCreate(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateStatus = async (d, status) => {
    let failureReason;
    if (status === 'FAILED') {
      failureReason = window.prompt('Enter failure reason:') || 'Delivery attempt failed';
    }
    try {
      await api.patch(`/api/deliveries/${d.id}`, { status, failureReason });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1">Delivery Management</h4>
          <p className="text-muted small mb-0">Dispatch schedules, manual tracking numbers, and delivery confirmation (no simulated live carrier telemetry).</p>
        </div>
        <button className="btn btn-sm text-white d-inline-flex align-items-center gap-1" style={{ backgroundColor: 'var(--color-primary)' }} onClick={() => setShowCreate(true)}>
          <FiPlus /> Create Delivery
        </button>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="bg-white rounded border shadow-sm">
        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Delivery #</th>
                <th>Linked Order</th>
                <th>Recipient</th>
                <th>Method / Carrier</th>
                <th>Tracking #</th>
                <th>Est. Delivery</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-4 text-muted">No deliveries created yet.</td></tr>
              ) : (
                deliveries.map((d) => (
                  <tr key={d.id}>
                    <td className="font-monospace small fw-bold">{d.deliveryNumber}</td>
                    <td className="font-monospace small">{d.order?.orderNumber || d.productionOrder?.productionNumber || '—'}</td>
                    <td className="small">
                      <div className="fw-semibold">{d.recipientName}</div>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>{d.shippingAddress}</div>
                    </td>
                    <td className="small">{d.deliveryMethod}{d.carrier ? ` (${d.carrier})` : ''}</td>
                    <td className="font-monospace small">{d.trackingNumber || 'Manual'}</td>
                    <td className="small">{d.estimatedDeliveryDate ? new Date(d.estimatedDeliveryDate).toLocaleDateString() : '—'}</td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        style={{ width: 'auto' }}
                        value={d.status}
                        onChange={(e) => updateStatus(d, e.target.value)}
                      >
                        {DELIVERY_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="bg-white p-4 rounded shadow" style={{ width: '100%', maxWidth: '500px' }}>
            <h5 className="fw-bold mb-3">Schedule Delivery</h5>
            <form onSubmit={handleCreate}>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label small fw-bold">Link Customer Order</label>
                  <select className="form-select" value={form.orderId} onChange={(e) => handleSelectOrder(e.target.value)}>
                    <option value="">Standalone / Manual Delivery</option>
                    {orders.map((o) => <option key={o.id} value={o.id}>{o.orderNumber} — {o.shippingName}</option>)}
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Recipient Name *</label>
                  <input className="form-control" value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} required />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Recipient Phone *</label>
                  <input className="form-control" value={form.recipientPhone} onChange={(e) => setForm({ ...form, recipientPhone: e.target.value })} required />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-bold">Shipping Address *</label>
                  <input className="form-control" value={form.shippingAddress} onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })} required />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Delivery Method</label>
                  <input className="form-control" value={form.deliveryMethod} onChange={(e) => setForm({ ...form, deliveryMethod: e.target.value })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Carrier / Courier</label>
                  <input className="form-control" placeholder="Optional" value={form.carrier} onChange={(e) => setForm({ ...form, carrier: e.target.value })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Tracking Number</label>
                  <input className="form-control" placeholder="Manual reference" value={form.trackingNumber} onChange={(e) => setForm({ ...form, trackingNumber: e.target.value })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Estimated Delivery</label>
                  <input type="date" className="form-control" value={form.estimatedDeliveryDate} onChange={(e) => setForm({ ...form, estimatedDeliveryDate: e.target.value })} />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn text-white" style={{ backgroundColor: 'var(--color-primary)' }}>Create Delivery</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDeliveries;

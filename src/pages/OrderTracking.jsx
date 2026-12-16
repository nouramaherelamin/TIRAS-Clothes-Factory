import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { FiSearch, FiCheckCircle, FiTruck } from 'react-icons/fi';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { api } from '../api/client';

const STEPS = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'QUALITY_CHECK',
  'READY_FOR_DELIVERY',
  'SHIPPED',
  'DELIVERED',
];

const OrderTracking = () => {
  const { orderNumber: paramCode } = useParams();
  const navigate = useNavigate();
  const { isLoggedIn, loading: authLoading } = useCustomerAuth();

  const [query, setQuery] = useState(paramCode || '');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchOrder = async (code) => {
    if (!code.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/api/orders/track/${encodeURIComponent(code.trim())}`);
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err.message || 'Order not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoggedIn && paramCode) {
      setQuery(paramCode);
      fetchOrder(paramCode);
    }
  }, [isLoggedIn, paramCode]);

  if (authLoading) return <main style={{ paddingTop: '120px' }} className="text-center py-5">Loading...</main>;
  if (!isLoggedIn) return <Navigate to="/login" replace />;

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/track-order/${encodeURIComponent(query.trim())}`);
    fetchOrder(query);
  };

  const currentStepIdx = order ? STEPS.indexOf(order.status) : -1;

  return (
    <main style={{ paddingTop: '80px', minHeight: '100vh', backgroundColor: '#FAF9F6' }}>
      <section style={{ backgroundColor: '#1A0303', padding: '3rem 0' }}>
        <div className="container">
          <span style={{ color: 'var(--color-accent1)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Live Factory Tracking
          </span>
          <h1 className="font-sans fw-bold text-white mb-0 mt-1">ORDER TRACKING</h1>
        </div>
      </section>

      <section className="py-5">
        <div className="container" style={{ maxWidth: '880px' }}>
          <form onSubmit={handleSearch} className="bg-white p-4 rounded border shadow-sm mb-4 d-flex gap-2">
            <input
              type="text"
              className="form-control"
              placeholder="Enter Order Number (e.g., Z7-ORD-2026-XXXXXX)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" disabled={loading} className="btn text-white px-4 d-inline-flex align-items-center gap-2" style={{ backgroundColor: 'var(--color-primary)' }}>
              <FiSearch /> {loading ? 'Checking...' : 'Track'}
            </button>
          </form>

          {error && <div className="alert alert-danger">{error}</div>}

          {order && (
            <div className="bg-white p-4 rounded border shadow-sm">
              <div className="d-flex flex-wrap justify-content-between align-items-center pb-3 mb-4 border-bottom">
                <div>
                  <h4 className="font-monospace fw-bold mb-1" style={{ color: 'var(--color-primary)' }}>
                    {order.orderNumber}
                  </h4>
                  <div className="small text-muted">
                    Recipient: {order.shippingName} &bull; {order.shippingAddress}
                  </div>
                </div>
                <span className="badge bg-dark px-3 py-2">{order.status.replace(/_/g, ' ')}</span>
              </div>

              {/* Stepper */}
              {!['CANCELLED', 'RETURNED'].includes(order.status) && (
                <div className="row g-2 mb-4">
                  {STEPS.map((step, idx) => {
                    const done = idx <= currentStepIdx;
                    return (
                      <div className="col" key={step}>
                        <div
                          className="p-2 text-center rounded"
                          style={{
                            backgroundColor: done ? 'rgba(82,12,11,0.1)' : '#f5f5f5',
                            borderTop: `3px solid ${done ? 'var(--color-primary)' : '#ddd'}`,
                            fontSize: '0.68rem',
                            fontWeight: done ? 700 : 500,
                            color: done ? 'var(--color-primary)' : '#888',
                          }}
                        >
                          <FiCheckCircle size={14} className="d-block mx-auto mb-1" />
                          {step.replace(/_/g, ' ')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Deliveries */}
              {order.deliveries?.length > 0 && (
                <div className="p-3 rounded mb-4" style={{ backgroundColor: '#FAF9F6', border: '1px solid rgba(0,0,0,0.08)' }}>
                  <h6 className="font-sans fw-bold d-flex align-items-center gap-2 mb-2">
                    <FiTruck color="var(--color-primary)" /> Delivery Information
                  </h6>
                  {order.deliveries.map((d) => (
                    <div key={d.id} className="small">
                      <strong>{d.deliveryNumber}</strong> — Status: <strong>{d.status.replace(/_/g, ' ')}</strong>
                      {d.carrier && <> &bull; Carrier: {d.carrier}</>}
                      {d.trackingNumber && <> &bull; Tracking: <code>{d.trackingNumber}</code></>}
                      {d.estimatedDeliveryDate && <> &bull; Est. Delivery: {new Date(d.estimatedDeliveryDate).toLocaleDateString()}</>}
                    </div>
                  ))}
                </div>
              )}

              {/* Status History */}
              <h6 className="font-sans fw-bold text-uppercase small mb-3">Status Timeline</h6>
              <ul className="list-group list-group-flush">
                {(order.statusHistory || []).map((h) => (
                  <li key={h.id} className="list-group-item px-0 d-flex justify-content-between align-items-start">
                    <div>
                      <strong className="small">{h.toStatus.replace(/_/g, ' ')}</strong>
                      {h.note && <div className="small text-muted">{h.note}</div>}
                    </div>
                    <span className="small text-muted">{new Date(h.createdAt).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default OrderTracking;

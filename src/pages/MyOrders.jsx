import React, { useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { FiPackage, FiTruck, FiXCircle } from 'react-icons/fi';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { api } from '../api/client';

const STATUS_BADGE = {
  PENDING: 'bg-warning text-dark',
  CONFIRMED: 'bg-info text-dark',
  PROCESSING: 'bg-primary',
  QUALITY_CHECK: 'bg-secondary',
  READY_FOR_DELIVERY: 'bg-info text-dark',
  SHIPPED: 'bg-primary',
  DELIVERED: 'bg-success',
  CANCELLED: 'bg-danger',
  RETURNED: 'bg-dark',
};

const MyOrders = () => {
  const { isLoggedIn, loading: authLoading } = useCustomerAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/orders/my');
      setOrders(res.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoggedIn) loadOrders();
  }, [isLoggedIn]);

  const handleCancel = async (orderId) => {
    if (!window.confirm('Cancel this order and release reserved stock?')) return;
    try {
      await api.post(`/api/orders/${orderId}/cancel`, { reason: 'Cancelled by customer' });
      loadOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  if (authLoading) return <main style={{ paddingTop: '120px' }} className="text-center py-5">Loading...</main>;
  if (!isLoggedIn) return <Navigate to="/login" replace />;

  return (
    <main style={{ paddingTop: '80px', minHeight: '100vh', backgroundColor: '#FAF9F6' }}>
      <section style={{ backgroundColor: '#1A0303', padding: '3rem 0' }}>
        <div className="container">
          <span style={{ color: 'var(--color-accent1)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Order History
          </span>
          <h1 className="font-sans fw-bold text-white mb-0 mt-1">MY ORDERS</h1>
        </div>
      </section>

      <section className="py-5">
        <div className="container">
          {error && <div className="alert alert-danger">{error}</div>}
          {loading ? (
            <div className="text-center py-5 text-muted">Loading your orders...</div>
          ) : orders.length === 0 ? (
            <div className="bg-white p-5 rounded border text-center">
              <FiPackage size={44} color="#bbb" className="mb-3" />
              <h5 className="font-sans fw-bold">No Orders Yet</h5>
              <p className="text-muted">Place your first direct-from-factory order from our warehouse catalog.</p>
              <Link to="/shop" className="btn text-white px-4 py-2" style={{ backgroundColor: 'var(--color-primary)' }}>
                Shop Now
              </Link>
            </div>
          ) : (
            <div className="d-flex flex-column gap-4">
              {orders.map((order) => (
                <div key={order.id} className="bg-white rounded border shadow-sm p-4">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 mb-3 border-bottom">
                    <div>
                      <span className="font-monospace fw-bold me-2" style={{ color: 'var(--color-primary)' }}>
                        {order.orderNumber}
                      </span>
                      <span className={`badge ${STATUS_BADGE[order.status] || 'bg-secondary'}`}>
                        {order.status.replace(/_/g, ' ')}
                      </span>
                      <div className="small text-muted mt-1">
                        Placed {new Date(order.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <span className="fw-bold fs-5 me-2">${Number(order.totalAmount).toFixed(2)}</span>
                      <Link
                        to={`/track-order/${order.orderNumber}`}
                        className="btn btn-sm btn-outline-dark d-inline-flex align-items-center gap-1"
                      >
                        <FiTruck size={13} /> Track
                      </Link>
                      {['PENDING', 'CONFIRMED'].includes(order.status) && (
                        <button
                          onClick={() => handleCancel(order.id)}
                          className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                        >
                          <FiXCircle size={13} /> Cancel
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="table-responsive">
                    <table className="table table-sm mb-0 align-middle">
                      <thead className="table-light">
                        <tr>
                          <th>Product</th>
                          <th>SKU</th>
                          <th>Variant</th>
                          <th className="text-end">Qty</th>
                          <th className="text-end">Unit Price</th>
                          <th className="text-end">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.items.map((item) => (
                          <tr key={item.id}>
                            <td className="fw-semibold">{item.productName}</td>
                            <td className="font-monospace small">{item.variantSku}</td>
                            <td>{item.size} / {item.color}</td>
                            <td className="text-end">{item.quantity}</td>
                            <td className="text-end">${Number(item.unitPrice).toFixed(2)}</td>
                            <td className="text-end fw-semibold">${Number(item.totalPrice).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default MyOrders;

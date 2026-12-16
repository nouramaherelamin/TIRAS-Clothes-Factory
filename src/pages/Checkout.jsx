import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiArrowRight, FiCheckCircle, FiLock } from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { api } from '../api/client';
import { resolveMediaUrl } from '../utils/productImages';

const Checkout = () => {
  const { items, clearCart, subtotal, shippingCost, totalAmount } = useCart();
  const { customer, isLoggedIn } = useCustomerAuth();
  const location = useLocation();

  const [form, setForm] = useState({
    shippingName: '',
    shippingEmail: '',
    shippingPhone: '',
    shippingAddress: '',
    shippingCity: '',
    shippingCountry: '',
    paymentMethod: 'CASH_ON_DELIVERY',
    customerNotes: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);

  useEffect(() => {
    if (customer) {
      setForm((prev) => ({
        ...prev,
        shippingName: prev.shippingName || customer.fullName || '',
        shippingEmail: prev.shippingEmail || customer.email || '',
        shippingPhone: prev.shippingPhone || customer.phone || '',
        shippingAddress: prev.shippingAddress || customer.customerProfile?.shippingAddress || '',
        shippingCity: prev.shippingCity || customer.customerProfile?.city || '',
        shippingCountry: prev.shippingCountry || customer.customerProfile?.country || '',
      }));
    }
  }, [customer]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.shippingName.trim() || !form.shippingEmail.trim() || !form.shippingPhone.trim() || !form.shippingAddress.trim()) {
      setError('Please complete all required shipping fields.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const payload = {
        ...form,
        items: items.map((i) => ({ variantId: i.variantId, quantity: i.qty })),
      };
      const res = await api.post('/api/orders', payload);
      // Only confirm after backend persists order & reserves warehouse inventory
      setCreatedOrder(res.order);
      clearCart();
    } catch (err) {
      setError(err.message || 'Unable to place order. Please review stock availability and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <main style={{ paddingTop: '80px', minHeight: '85vh', backgroundColor: '#FAF9F6' }}>
        <section style={{ padding: '6rem 0', textAlign: 'center' }}>
          <div className="container">
            <div className="bg-white p-5 rounded shadow-sm border mx-auto" style={{ maxWidth: '580px', borderTop: '4px solid var(--color-primary)' }}>
              <FiCheckCircle size={48} color="#166534" className="mb-3" />
              <h1 className="font-sans fw-bold mb-2">Order Confirmed!</h1>
              <p className="text-muted mb-3">
                Your order has been recorded in TIRAZ and warehouse inventory has been reserved.
              </p>
              <div className="p-3 rounded mb-4" style={{ backgroundColor: '#FAF9F6', border: '1px solid rgba(0,0,0,0.08)' }}>
                <div className="small text-muted text-uppercase">Order Number</div>
                <div className="fs-4 fw-bold font-monospace" style={{ color: 'var(--color-primary)' }}>
                  {createdOrder.orderNumber}
                </div>
                <div className="small text-muted mt-1">
                  Total: <strong>${Number(createdOrder.totalAmount).toFixed(2)}</strong> &bull; Status: <strong>{createdOrder.status}</strong>
                </div>
              </div>
              <div className="d-flex justify-content-center gap-3 flex-wrap">
                <Link
                  to={`/track-order/${createdOrder.orderNumber}`}
                  className="btn text-white font-sans fw-bold text-uppercase px-4 py-2"
                  style={{ backgroundColor: 'var(--color-primary)', fontSize: '0.82rem' }}
                >
                  Track Order <FiArrowRight className="ms-1" />
                </Link>
                <Link to="/orders" className="btn btn-outline-dark font-sans fw-bold text-uppercase px-4 py-2" style={{ fontSize: '0.82rem' }}>
                  View My Orders
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main style={{ paddingTop: '80px', minHeight: '80vh', backgroundColor: '#FAF9F6' }}>
        <section className="py-5 text-center">
          <div className="container py-5">
            <h1 className="font-sans fw-bold mb-3">Your Cart is Empty</h1>
            <Link to="/shop" className="btn text-white px-4 py-2" style={{ backgroundColor: 'var(--color-primary)' }}>
              Browse Shop <FiArrowRight className="ms-1" />
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main style={{ paddingTop: '80px', minHeight: '100vh', backgroundColor: '#FAF9F6' }}>
      <section style={{ backgroundColor: '#1A0303', padding: '3.5rem 0 2.5rem' }}>
        <div className="container">
          <span style={{ color: 'var(--color-accent1)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Secure Factory Checkout
          </span>
          <h1 className="font-sans fw-bold text-white mb-0 mt-1" style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)' }}>
            COMPLETE YOUR <span className="editorial-italic" style={{ color: 'var(--color-accent1)' }}>Order</span>
          </h1>
        </div>
      </section>

      <section className="py-5">
        <div className="container">
          {!isLoggedIn ? (
            <div className="bg-white p-5 rounded shadow-sm border text-center mx-auto" style={{ maxWidth: '520px' }}>
              <FiLock size={36} color="var(--color-primary)" className="mb-3" />
              <h3 className="font-sans fw-bold mb-2">Sign In to Complete Checkout</h3>
              <p className="text-muted mb-4">
                Please sign in or register a customer account so your order, inventory reservation, and delivery tracking are securely linked to your profile.
              </p>
              <div className="d-flex justify-content-center gap-3">
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="btn text-white px-4 py-2 font-sans fw-bold text-uppercase"
                  style={{ backgroundColor: 'var(--color-primary)', fontSize: '0.82rem' }}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  state={{ from: location }}
                  className="btn btn-outline-dark px-4 py-2 font-sans fw-bold text-uppercase"
                  style={{ fontSize: '0.82rem' }}
                >
                  Create Account
                </Link>
              </div>
            </div>
          ) : (
            <div className="row gy-4 align-items-start">
              <div className="col-lg-7">
                <div className="bg-white p-4 rounded shadow-sm border" style={{ borderTop: '4px solid var(--color-primary)' }}>
                  <h5 className="font-sans fw-bold text-uppercase mb-4" style={{ fontSize: '0.9rem', letterSpacing: '0.08em' }}>
                    Shipping &amp; Payment Details
                  </h5>

                  {error && <div className="alert alert-danger">{error}</div>}

                  <form onSubmit={handleSubmit}>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label small fw-bold text-uppercase">Full Name *</label>
                        <input className="form-control" name="shippingName" value={form.shippingName} onChange={handleChange} required />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-bold text-uppercase">Email *</label>
                        <input type="email" className="form-control" name="shippingEmail" value={form.shippingEmail} onChange={handleChange} required />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-bold text-uppercase">Phone *</label>
                        <input className="form-control" name="shippingPhone" value={form.shippingPhone} onChange={handleChange} required />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-bold text-uppercase">Payment Method</label>
                        <select className="form-select" name="paymentMethod" value={form.paymentMethod} onChange={handleChange}>
                          <option value="CASH_ON_DELIVERY">Cash on Delivery</option>
                          <option value="BANK_TRANSFER">Factory Bank Transfer</option>
                          <option value="INVOICE">B2B Net Invoice</option>
                        </select>
                      </div>
                      <div className="col-12">
                        <label className="form-label small fw-bold text-uppercase">Shipping Address *</label>
                        <input className="form-control" name="shippingAddress" value={form.shippingAddress} onChange={handleChange} placeholder="Street, Building, Apartment" required />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-bold text-uppercase">City</label>
                        <input className="form-control" name="shippingCity" value={form.shippingCity} onChange={handleChange} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-bold text-uppercase">Country</label>
                        <input className="form-control" name="shippingCountry" value={form.shippingCountry} onChange={handleChange} />
                      </div>
                      <div className="col-12">
                        <label className="form-label small fw-bold text-uppercase">Order Notes</label>
                        <textarea className="form-control" rows={3} name="customerNotes" value={form.customerNotes} onChange={handleChange} placeholder="Delivery instructions or packaging notes..." />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn w-100 text-white font-sans fw-bold text-uppercase py-3 mt-4 d-flex align-items-center justify-content-center gap-2"
                      style={{ backgroundColor: 'var(--color-primary)', fontSize: '0.85rem', letterSpacing: '0.08em' }}
                    >
                      {submitting ? 'Reserving Stock & Placing Order...' : (<>Confirm Order — ${totalAmount.toFixed(2)} <FiArrowRight /></>)}
                    </button>
                  </form>
                </div>
              </div>

              <div className="col-lg-5">
                <div style={{ backgroundColor: '#1A0303', color: '#fff', padding: '2rem', borderRadius: '8px' }}>
                  <h5 className="font-sans fw-bold text-uppercase mb-3" style={{ fontSize: '0.9rem', letterSpacing: '0.08em' }}>
                    Order Summary
                  </h5>
                  {items.map((item) => (
                    <div key={item.variantId} className="d-flex gap-3 py-2 border-bottom border-secondary align-items-center">
                      <img src={resolveMediaUrl(item.imageUrl)} alt={item.name} style={{ width: '50px', height: '58px', objectFit: 'cover', borderRadius: '4px' }} />
                      <div style={{ flex: 1 }}>
                        <div className="fw-semibold small">{item.name}</div>
                        <div className="text-white-50" style={{ fontSize: '0.75rem' }}>
                          {item.size} / {item.color} &times; {item.qty}
                        </div>
                      </div>
                      <div className="fw-bold small">${(item.unitPrice * item.qty).toFixed(2)}</div>
                    </div>
                  ))}
                  <div className="pt-3 small">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-white-50">Subtotal</span>
                      <span>${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-white-50">Shipping</span>
                      <span>{shippingCost === 0 ? 'FREE' : `$${shippingCost.toFixed(2)}`}</span>
                    </div>
                    <div className="d-flex justify-content-between border-top border-secondary pt-2 fs-5 fw-bold">
                      <span>Total</span>
                      <span style={{ color: 'var(--color-accent1)' }}>${totalAmount.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default Checkout;

import React, { useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { FiUser, FiPackage, FiSliders, FiTruck, FiSave, FiLock } from 'react-icons/fi';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { api } from '../api/client';

const CustomerProfile = () => {
  const { customer, loading, isLoggedIn, updateProfile } = useCustomerAuth();
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    company: '',
    shippingAddress: '',
    city: '',
    country: '',
    postalCode: '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [msg, setMsg] = useState(null);
  const [pwMsg, setPwMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (customer) {
      setForm({
        fullName: customer.fullName || '',
        phone: customer.phone || '',
        company: customer.customerProfile?.company || '',
        shippingAddress: customer.customerProfile?.shippingAddress || '',
        city: customer.customerProfile?.city || '',
        country: customer.customerProfile?.country || '',
        postalCode: customer.customerProfile?.postalCode || '',
      });
    }
  }, [customer]);

  if (loading) return <main style={{ paddingTop: '120px' }} className="text-center py-5">Loading account...</main>;
  if (!isLoggedIn) return <Navigate to="/login" replace />;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await updateProfile(form);
    setSaving(false);
    setMsg(res.success ? { type: 'success', text: 'Profile updated successfully.' } : { type: 'danger', text: res.error });
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwMsg(null);
    if (pwForm.newPassword.length < 8) {
      setPwMsg({ type: 'danger', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMsg({ type: 'danger', text: 'Passwords do not match.' });
      return;
    }
    try {
      await api.patch('/api/auth/password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwMsg({ type: 'success', text: 'Password changed successfully.' });
    } catch (err) {
      setPwMsg({ type: 'danger', text: err.message });
    }
  };

  return (
    <main style={{ paddingTop: '80px', minHeight: '100vh', backgroundColor: '#FAF9F6' }}>
      <section style={{ backgroundColor: '#1A0303', padding: '3rem 0' }}>
        <div className="container">
          <span style={{ color: 'var(--color-accent1)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Customer Portal
          </span>
          <h1 className="font-sans fw-bold text-white mb-1 mt-1" style={{ fontSize: 'clamp(1.9rem, 4vw, 2.8rem)' }}>
            Welcome, {customer.fullName}
          </h1>
          <p className="text-white-50 mb-0 small">{customer.email}</p>
        </div>
      </section>

      <section className="py-5">
        <div className="container">
          {/* Quick Links */}
          <div className="row g-3 mb-4">
            {[
              { to: '/orders', icon: FiPackage, title: 'My Orders', desc: 'View purchase history & cancel pending orders' },
              { to: '/track-order', icon: FiTruck, title: 'Track Order', desc: 'Live order & factory dispatch status' },
              { to: '/custom-manufacturing', icon: FiSliders, title: 'Custom Manufacturing', desc: 'Submit briefs, review quotes & production' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div className="col-md-4" key={item.to}>
                  <Link to={item.to} className="text-decoration-none d-block bg-white p-4 rounded border shadow-sm h-100 card-hover-lift">
                    <Icon size={22} color="var(--color-primary)" className="mb-2" />
                    <h6 className="font-sans fw-bold text-dark mb-1">{item.title}</h6>
                    <p className="text-muted small mb-0">{item.desc}</p>
                  </Link>
                </div>
              );
            })}
          </div>

          <div className="row g-4">
            <div className="col-lg-7">
              <div className="bg-white p-4 rounded border shadow-sm">
                <h5 className="font-sans fw-bold mb-3 d-flex align-items-center gap-2">
                  <FiUser color="var(--color-primary)" /> Account &amp; Shipping Information
                </h5>
                {msg && <div className={`alert alert-${msg.type} py-2`}>{msg.text}</div>}
                <form onSubmit={handleSave}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-bold">Full Name</label>
                      <input className="form-control" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold">Phone</label>
                      <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold">Company / Brand</label>
                      <input className="form-control" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold">Postal Code</label>
                      <input className="form-control" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-bold">Default Shipping Address</label>
                      <input className="form-control" value={form.shippingAddress} onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold">City</label>
                      <input className="form-control" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold">Country</label>
                      <input className="form-control" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
                    </div>
                  </div>
                  <button type="submit" disabled={saving} className="btn text-white mt-4 px-4 py-2 d-inline-flex align-items-center gap-2" style={{ backgroundColor: 'var(--color-primary)' }}>
                    <FiSave size={15} /> {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </form>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="bg-white p-4 rounded border shadow-sm">
                <h5 className="font-sans fw-bold mb-3 d-flex align-items-center gap-2">
                  <FiLock color="var(--color-primary)" /> Change Password
                </h5>
                {pwMsg && <div className={`alert alert-${pwMsg.type} py-2`}>{pwMsg.text}</div>}
                <form onSubmit={handlePasswordChange}>
                  <div className="mb-3">
                    <label className="form-label small fw-bold">Current Password</label>
                    <input type="password" className="form-control" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold">New Password (min 8 chars)</label>
                    <input type="password" className="form-control" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold">Confirm New Password</label>
                    <input type="password" className="form-control" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required />
                  </div>
                  <button type="submit" className="btn btn-dark px-4 py-2">Update Password</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default CustomerProfile;

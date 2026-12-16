import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FiUser, FiShield, FiRefreshCw, FiArrowRight, FiBox, FiSliders, FiInfo } from 'react-icons/fi';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCustomerAuth } from '../context/CustomerAuthContext';

const DemoAccess = () => {
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const { refreshCustomer } = useCustomerAuth();
  const [loading, setLoading] = useState('');
  const [message, setMessage] = useState(null);

  const enterDemo = async (persona) => {
    setLoading(persona);
    setMessage(null);
    try {
      await api.post('/api/demo/login', { persona });
      await Promise.all([refreshSession(), refreshCustomer()]);
      navigate(persona === 'staff' ? '/admin' : '/account');
    } catch (err) {
      setMessage({ type: 'danger', text: err.message || 'Demo login unavailable.' });
    } finally {
      setLoading('');
    }
  };

  const resetDemo = async () => {
    setLoading('reset');
    setMessage(null);
    try {
      const res = await api.post('/api/demo/reset');
      setMessage({ type: 'success', text: res.message });
    } catch (err) {
      setMessage({ type: 'danger', text: err.message });
    } finally {
      setLoading('');
    }
  };

  return (
    <main style={{ paddingTop: '80px', minHeight: '100vh', backgroundColor: 'var(--z7-bg)' }}>
      <section style={{ backgroundColor: 'var(--z7-dark)', padding: '4rem 0 3.5rem', color: '#fff' }}>
        <div className="container">
          <span className="badge text-uppercase mb-2 px-3 py-2" style={{ backgroundColor: 'var(--z7-primary)', letterSpacing: '0.1em' }}>
            Portfolio Interactive Demo
          </span>
          <h1 className="font-sans fw-bold mb-2" style={{ fontSize: 'clamp(2rem, 4.5vw, 3.4rem)' }}>
            Explore TIRAZ
          </h1>
          <p className="text-white-50 mb-0" style={{ maxWidth: '680px', fontSize: '1.02rem' }}>
            TIRAZ is an integrated <strong>Factory Inventory Management &amp; Direct-to-Customer Sales Platform</strong> combining ready-to-ship warehouse stock with bespoke OEM garment manufacturing.
          </p>
        </div>
      </section>

      <section className="py-5">
        <div className="container">
          <div className="alert alert-light border d-flex align-items-start gap-2 mb-4" role="note">
            <FiInfo size={18} color="var(--z7-primary)" className="mt-1 flex-shrink-0" />
            <div className="small text-muted">
              <strong>Isolated Demonstration Environment:</strong> Sessions below are issued server-side using isolated demo accounts. No Super Admin credentials or production secrets are exposed, and demo resets never affect factory catalog or real user data.
            </div>
          </div>

          {message && <div className={`alert alert-${message.type} py-2`}>{message.text}</div>}

          <div className="row g-4 mb-5">
            <div className="col-lg-6">
              <div className="bg-white p-4 rounded border shadow-sm h-100 d-flex flex-column" style={{ borderTop: '4px solid var(--z7-primary)' }}>
                <div className="d-flex align-items-center gap-2 mb-2">
                  <FiUser size={20} color="var(--z7-primary)" />
                  <h5 className="fw-bold mb-0">Demo Customer Experience</h5>
                </div>
                <p className="text-muted small mb-3">
                  Explore the direct-to-customer storefront, select live warehouse variants, test stock-reserved checkout, track orders, and submit custom manufacturing briefs.
                </p>
                <ul className="small text-muted mb-4">
                  <li>Role: <code>CUSTOMER</code> (strictly isolated to demo customer orders)</li>
                  <li>Pre-loaded with a sample custom manufacturing brief</li>
                  <li>Full access to Shop, Cart, Checkout, My Orders &amp; Tracking</li>
                </ul>
                <button
                  type="button"
                  disabled={!!loading}
                  onClick={() => enterDemo('customer')}
                  className="btn text-white fw-bold text-uppercase mt-auto py-2 d-inline-flex align-items-center justify-content-center gap-2"
                  style={{ backgroundColor: 'var(--z7-primary)', fontSize: '0.82rem', letterSpacing: '0.07em' }}
                >
                  {loading === 'customer' ? 'Starting Demo Session...' : (<>Enter as Demo Customer <FiArrowRight /></>)}
                </button>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="bg-white p-4 rounded border shadow-sm h-100 d-flex flex-column" style={{ borderTop: '4px solid var(--z7-dark)' }}>
                <div className="d-flex align-items-center gap-2 mb-2">
                  <FiShield size={20} color="var(--z7-dark)" />
                  <h5 className="fw-bold mb-0">Demo Factory Staff (Limited RBAC)</h5>
                </div>
                <p className="text-muted small mb-3">
                  Inspect the Factory Control Center with live PostgreSQL metrics, variant inventory, stock movements, low-stock alerts, and CSV analytics reports.
                </p>
                <ul className="small text-muted mb-4">
                  <li>Role: <code>INVENTORY_MANAGER</code> (non-Super Admin, least-privilege RBAC)</li>
                  <li>Users &amp; Roles, System Settings, and Audit Logs remain server-blocked (403)</li>
                  <li>Clearly badged as Demonstration Mode in the Control Center</li>
                </ul>
                <button
                  type="button"
                  disabled={!!loading}
                  onClick={() => enterDemo('staff')}
                  className="btn btn-dark fw-bold text-uppercase mt-auto py-2 d-inline-flex align-items-center justify-content-center gap-2"
                  style={{ fontSize: '0.82rem', letterSpacing: '0.07em' }}
                >
                  {loading === 'staff' ? 'Starting Staff Demo...' : (<>Enter Factory Control Center <FiArrowRight /></>)}
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded border d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div className="d-flex gap-4 flex-wrap">
              <Link to="/shop" className="text-decoration-none text-dark small fw-bold d-inline-flex align-items-center gap-1">
                <FiBox color="var(--z7-primary)" /> Browse Public Warehouse Stock
              </Link>
              <Link to="/custom-manufacturing" className="text-decoration-none text-dark small fw-bold d-inline-flex align-items-center gap-1">
                <FiSliders color="var(--z7-primary)" /> Custom Manufacturing Overview
              </Link>
            </div>
            <button
              type="button"
              disabled={!!loading}
              onClick={resetDemo}
              className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
            >
              <FiRefreshCw size={13} /> {loading === 'reset' ? 'Resetting...' : 'Reset Demo Data'}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};

export default DemoAccess;

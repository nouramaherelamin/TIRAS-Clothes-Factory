import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  FiLock,
  FiMail,
  FiEye,
  FiEyeOff,
  FiShield,
  FiBox,
  FiShoppingBag,
  FiCpu,
  FiBarChart2,
  FiArrowRight,
  FiCheckSquare,
  FiDatabase,
} from 'react-icons/fi';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { AuthSplitLayout, InteractiveDemoCard } from '../../components/Auth/AuthSplitLayout';

const STAFF_FEATURES = [
  {
    icon: FiBox,
    title: 'Inventory & Variant Management',
    description: 'Control SKU stock movements, reserved units, minimum thresholds, and product variants.',
  },
  {
    icon: FiShoppingBag,
    title: 'Order Processing',
    description: 'Manage client orders from confirmation and stock reservation through fulfillment.',
  },
  {
    icon: FiCpu,
    title: 'Production & Quality Control',
    description: 'Track active manufacturing runs across floor stages and enforce QC inspection gates.',
  },
  {
    icon: FiBarChart2,
    title: 'Deliveries & Live Reports',
    description: 'Coordinate shipment dispatches and export real-time factory analytics and stock reports.',
  },
];

const STAFF_CAPABILITIES = [
  { icon: FiShield, label: '7-Role RBAC Matrix' },
  { icon: FiCheckSquare, label: 'QC-Gated Workflow' },
  { icon: FiDatabase, label: 'ACID Stock Locking' },
];

const AdminLogin = () => {
  const { login, refreshSession } = useAuth();
  const { refreshCustomer } = useCustomerAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/admin';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    document.title = 'Factory Control Center | TIRAZ';
    return () => {
      document.title = 'TIRAZ | Factory Inventory & Direct Sales Platform';
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password) {
      setError('Please enter your staff email and password.');
      return;
    }
    setLoading(true);
    setError('');
    const result = await login(form.email.trim(), form.password);
    setLoading(false);
    if (result.success) {
      navigate(from, { replace: true });
    } else {
      setError(result.error || 'Authentication failed. Please check your credentials.');
    }
  };

  const handleStaffDemo = async () => {
    setDemoLoading(true);
    setError('');
    try {
      await api.post('/api/demo/login', { persona: 'staff' });
      await Promise.all([refreshSession(), refreshCustomer()]);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Staff demo session is currently unavailable.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      variant="staff"
      portalBadge="Factory Staff Portal"
      headlineMain="Precision Behind"
      headlineAccent="Every Production."
      description="Manage factory operations, inventory, production workflows, and customer orders through one integrated platform."
      features={STAFF_FEATURES}
      capabilities={STAFF_CAPABILITIES}
      switchPortalTo="/login"
      switchPortalLabel="Client Storefront Login"
    >
      <div className="tiraz-auth-eyebrow-row">
        <span className="tiraz-auth-form-eyebrow">
          <FiShield size={13} /> TIRAZ Factory Control Center
        </span>
        <span className="tiraz-auth-eyebrow-line" aria-hidden="true" />
      </div>

      <h2 className="tiraz-auth-form-title">Staff Sign In</h2>
      <p className="tiraz-auth-form-subtitle">
        Authorized TIRAZ personnel only. Role-based permissions are enforced server-side.
      </p>

      {error && (
        <div className="tiraz-auth-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-3">
          <label htmlFor="staff-email" className="tiraz-auth-label">
            Staff Email
          </label>
          <div className="tiraz-auth-input-wrap">
            <FiMail size={16} className="tiraz-auth-input-icon" aria-hidden="true" />
            <input
              id="staff-email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="staff@tiraz.com"
              autoComplete="email"
              className="tiraz-auth-input"
              required
            />
          </div>
        </div>

        <div className="mb-4">
          <label htmlFor="staff-password" className="tiraz-auth-label">
            Password
          </label>
          <div className="tiraz-auth-input-wrap">
            <FiLock size={16} className="tiraz-auth-input-icon" aria-hidden="true" />
            <input
              id="staff-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter staff password"
              autoComplete="current-password"
              className="tiraz-auth-input"
              required
            />
            <button
              type="button"
              className="tiraz-auth-eye-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || demoLoading}
          className="tiraz-auth-submit-btn staff-btn"
        >
          {loading ? (
            <>
              <span className="tiraz-auth-spinner" aria-hidden="true" />
              Authenticating...
            </>
          ) : (
            <>
              Sign In to Control Center <FiArrowRight size={15} />
            </>
          )}
        </button>
      </form>

      <InteractiveDemoCard
        persona="staff"
        title="Staff Demo Account"
        badgeText="Limited Read-Only Demo"
        description="Inspect live factory metrics, variant inventory, products, low-stock alerts, and reports in read-only mode. Mutations and Super Admin administration remain server-blocked."
        buttonLabel="Try Staff Demo"
        onEnterDemo={handleStaffDemo}
        loading={demoLoading}
      />
    </AuthSplitLayout>
  );
};

export default AdminLogin;

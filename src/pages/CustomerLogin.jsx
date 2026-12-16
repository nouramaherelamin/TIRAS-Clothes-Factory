import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiArrowRight,
  FiShoppingBag,
  FiSliders,
  FiBox,
  FiUser,
  FiAward,
  FiLayers,
  FiBriefcase,
  FiUsers,
} from 'react-icons/fi';
import { api } from '../api/client';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { useAuth } from '../context/AuthContext';
import { AuthSplitLayout, InteractiveDemoCard } from '../components/Auth/AuthSplitLayout';

const CUSTOMER_FEATURES = [
  {
    icon: FiShoppingBag,
    title: 'Ready-to-Wear Collections',
    description: 'Explore our finished apparel lines with flexible sizing and availability.',
  },
  {
    icon: FiSliders,
    title: 'Custom Manufacturing',
    description: 'Bring your designs to life with private-label and OEM/ODM production.',
  },
  {
    icon: FiBox,
    title: 'Order & Production Tracking',
    description: 'Place orders, monitor production progress, and track deliveries in real time.',
  },
  {
    icon: FiUsers,
    title: 'Client Partnership',
    description: "A long-term manufacturing partner committed to your brand's growth.",
  },
];

const CUSTOMER_CAPABILITIES = [
  { icon: FiAward, label: 'Premium Craftsmanship' },
  { icon: FiLayers, label: 'OEM / ODM Production' },
  { icon: FiBriefcase, label: 'Direct Factory Partnership' },
];

const CustomerLogin = () => {
  const { login, refreshCustomer } = useCustomerAuth();
  const { refreshSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/account';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    document.title = 'Client Sign In | TIRAZ';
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
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    setError('');
    const result = await login({ email: form.email.trim(), password: form.password });
    setLoading(false);
    if (result.success) {
      navigate(from, { replace: true });
    } else {
      setError(result.error || 'Login failed. Please check your credentials and try again.');
    }
  };

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    setError('');
    try {
      await api.post('/api/demo/login', { persona: 'customer' });
      await Promise.all([refreshCustomer(), refreshSession()]);
      navigate('/account', { replace: true });
    } catch (err) {
      setError(err.message || 'Demo session is currently unavailable.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      variant="customer"
      headlineMain="Crafted with Precision."
      headlineAccent="Made for Your Brand."
      description="Your trusted manufacturing partner for ready-to-wear garments, custom production, and OEM/ODM solutions, from design to delivery."
      features={CUSTOMER_FEATURES}
      capabilities={CUSTOMER_CAPABILITIES}
      switchPortalTo="/admin/login"
      switchPortalLabel="Factory Staff Login"
    >
      <div className="tiraz-auth-eyebrow-row">
        <span className="tiraz-auth-form-eyebrow">
          <FiUser size={13} /> TIRAZ Client Portal
        </span>
        <span className="tiraz-auth-eyebrow-line" aria-hidden="true" />
      </div>

      <h2 className="tiraz-auth-form-title">Welcome back</h2>
      <p className="tiraz-auth-form-subtitle">
        Access your TIRAZ client account, orders, and production details.
      </p>

      {error && (
        <div className="tiraz-auth-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-3">
          <label htmlFor="customer-email" className="tiraz-auth-label">
            Email Address
          </label>
          <div className="tiraz-auth-input-wrap">
            <FiMail size={16} className="tiraz-auth-input-icon" aria-hidden="true" />
            <input
              id="customer-email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="buyer@brand.com"
              autoComplete="email"
              className="tiraz-auth-input"
              required
            />
          </div>
        </div>

        <div className="mb-4">
          <label htmlFor="customer-password" className="tiraz-auth-label">
            Password
          </label>
          <div className="tiraz-auth-input-wrap">
            <FiLock size={16} className="tiraz-auth-input-icon" aria-hidden="true" />
            <input
              id="customer-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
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
          className="tiraz-auth-submit-btn"
        >
          {loading ? (
            <>
              <span className="tiraz-auth-spinner" aria-hidden="true" />
              Signing In...
            </>
          ) : (
            <>
              Sign In to Your Account <FiArrowRight size={15} />
            </>
          )}
        </button>
      </form>

      <div className="tiraz-auth-secondary-row">
        New to TIRAZ?{' '}
        <Link to="/register" className="tiraz-auth-inline-link">
          Create a Client Account
        </Link>
      </div>

      <InteractiveDemoCard
        persona="customer"
        title="Customer Demo Account"
        badgeText="Isolated Demo"
        description="Explore a live customer experience: browse collections, place sample orders, track production, and view a real client workflow using an isolated demo account."
        buttonLabel="Try Customer Demo"
        onEnterDemo={handleDemoLogin}
        loading={demoLoading}
      />
    </AuthSplitLayout>
  );
};

export default CustomerLogin;

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiUser,
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiArrowRight,
  FiShoppingBag,
  FiSliders,
  FiTruck,
  FiShield,
  FiAward,
  FiLayers,
  FiBriefcase,
} from 'react-icons/fi';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { AuthSplitLayout } from '../components/Auth/AuthSplitLayout';

const ONBOARDING_FEATURES = [
  {
    icon: FiShoppingBag,
    title: 'Direct Warehouse Access',
    description: 'Order finished TIRAZ collections directly with real-time sizing and stock visibility.',
  },
  {
    icon: FiSliders,
    title: 'Custom OEM / ODM Briefs',
    description: 'Submit reference designs, receive tailored quotations, and approve production runs.',
  },
  {
    icon: FiTruck,
    title: 'Real-Time Order Tracking',
    description: 'Follow every stage from stock reservation and quality inspection through delivery.',
  },
  {
    icon: FiShield,
    title: 'Private Client Workspace',
    description: 'Your orders, quotations, and account details remain securely isolated and encrypted.',
  },
];

const ONBOARDING_CAPABILITIES = [
  { icon: FiAward, label: 'Premium Craftsmanship' },
  { icon: FiLayers, label: 'Flexible MOQ Runs' },
  { icon: FiBriefcase, label: 'Dedicated Account Portal' },
];

const CustomerRegister = () => {
  const { register } = useCustomerAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = 'Client Registration | TIRAZ';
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
    if (!form.fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!form.email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');
    const result = await register({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      password: form.password,
    });
    setLoading(false);
    if (result.success) {
      navigate('/account', { replace: true });
    } else {
      setError(result.error || 'Registration failed. Please try again.');
    }
  };

  return (
    <AuthSplitLayout
      variant="customer"
      portalBadge="Client Onboarding"
      headlineMain="Start Your Partnership"
      headlineAccent="with TIRAZ."
      description="Create your TIRAZ client account to purchase ready-to-wear factory collections, track deliveries in real time, and submit custom garment manufacturing briefs."
      features={ONBOARDING_FEATURES}
      capabilities={ONBOARDING_CAPABILITIES}
      switchPortalTo="/login"
      switchPortalLabel="Sign In to Client Portal"
    >
      <div className="tiraz-auth-eyebrow-row">
        <span className="tiraz-auth-form-eyebrow">
          <FiUser size={13} /> TIRAZ Client Registration
        </span>
        <span className="tiraz-auth-eyebrow-line" aria-hidden="true" />
      </div>

      <h2 className="tiraz-auth-form-title">Create your account</h2>
      <p className="tiraz-auth-form-subtitle">
        Join TIRAZ to order finished apparel or launch custom manufacturing runs.
      </p>

      {error && (
        <div className="tiraz-auth-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-3">
          <label htmlFor="reg-fullname" className="tiraz-auth-label">
            Full Name
          </label>
          <div className="tiraz-auth-input-wrap">
            <FiUser size={16} className="tiraz-auth-input-icon" aria-hidden="true" />
            <input
              id="reg-fullname"
              type="text"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="e.g. Sarah Ahmed"
              autoComplete="name"
              className="tiraz-auth-input"
              required
            />
          </div>
        </div>

        <div className="mb-3">
          <label htmlFor="reg-email" className="tiraz-auth-label">
            Email Address
          </label>
          <div className="tiraz-auth-input-wrap">
            <FiMail size={16} className="tiraz-auth-input-icon" aria-hidden="true" />
            <input
              id="reg-email"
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

        <div className="mb-3">
          <label htmlFor="reg-password" className="tiraz-auth-label">
            Password
          </label>
          <div className="tiraz-auth-input-wrap">
            <FiLock size={16} className="tiraz-auth-input-icon" aria-hidden="true" />
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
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

        <div className="mb-4">
          <label htmlFor="reg-confirm" className="tiraz-auth-label">
            Confirm Password
          </label>
          <div className="tiraz-auth-input-wrap">
            <FiLock size={16} className="tiraz-auth-input-icon" aria-hidden="true" />
            <input
              id="reg-confirm"
              type={showConfirm ? 'text' : 'password'}
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              className="tiraz-auth-input"
              required
            />
            <button
              type="button"
              className="tiraz-auth-eye-btn"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
            >
              {showConfirm ? <FiEyeOff size={16} /> : <FiEye size={16} />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className="tiraz-auth-submit-btn">
          {loading ? (
            <>
              <span className="tiraz-auth-spinner" aria-hidden="true" />
              Creating Account...
            </>
          ) : (
            <>
              Create Account <FiArrowRight size={15} />
            </>
          )}
        </button>
      </form>

      <div className="tiraz-auth-secondary-row">
        Already have a TIRAZ account?{' '}
        <Link to="/login" className="tiraz-auth-inline-link">
          Sign In to Client Portal
        </Link>
      </div>

      <div className="tiraz-auth-secondary-row mt-2">
        Want to preview the platform first?{' '}
        <Link to="/demo" className="tiraz-auth-inline-link">
          Explore Interactive Demo
        </Link>
      </div>
    </AuthSplitLayout>
  );
};

export default CustomerRegister;

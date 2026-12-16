import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiArrowRight, FiPlay } from 'react-icons/fi';
import { api } from '../../api/client';
import logo from '../../assets/images/Logo.png';
import textileBackdrop from '../../assets/images/P1.jpg';
import '../../styles/auth.css';

/**
 * Shared TIRAZ luxury split-screen layout for Customer Login, Registration, and Staff Login.
 * Left panel: Deep burgundy-chocolate atelier backdrop with official TIRAZ logo, serif headline,
 *             frosted glass feature cards with gold accents, capability strip, and navigation links.
 * Right panel: Warm ivory silk surface hosting the gold-bordered authentication card & Demo Card.
 */
export const AuthSplitLayout = ({
  variant = 'customer',
  portalBadge,
  headlineMain,
  headlineAccent,
  description,
  features = [],
  capabilities = [],
  switchPortalTo,
  switchPortalLabel,
  children,
}) => {
  return (
    <div className="tiraz-auth-shell">
      <aside
        className={`tiraz-auth-brand-panel ${variant === 'staff' ? 'staff-variant' : ''}`}
        aria-label="TIRAZ Brand Overview"
      >
        {/* Subtle atelier tailoring backdrop photo */}
        <div
          className="tiraz-auth-backdrop-photo"
          style={{ backgroundImage: `url(${textileBackdrop})` }}
          aria-hidden="true"
        />

        {/* Subtle crimson & gold stitched pattern curves */}
        <svg
          className="tiraz-auth-brand-pattern"
          viewBox="0 0 680 860"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M 430 -20 C 370 110 310 185 245 270"
            stroke="#C8A26A"
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <path
            d="M 490 -10 C 425 125 360 215 285 310"
            stroke="#DFC08E"
            strokeOpacity="0.3"
            strokeWidth="0.9"
            strokeDasharray="3 7"
          />
          <path
            d="M -20 795 C 150 740 285 835 470 765 C 560 732 630 745 700 715"
            stroke="#A4242C"
            strokeOpacity="0.6"
            strokeWidth="1.4"
          />
          <path
            d="M -20 822 C 180 768 330 855 510 785 C 595 752 650 770 700 745"
            stroke="#C8A26A"
            strokeOpacity="0.35"
            strokeWidth="1"
            strokeDasharray="5 6"
          />
        </svg>

        <div className="tiraz-auth-brand-inner">
          <div className="tiraz-auth-logo-wrap">
            <div className="tiraz-auth-logo-row">
              <Link to="/" aria-label="TIRAZ Home">
                <img src={logo} alt="TIRAZ" className="tiraz-auth-logo" />
              </Link>
              {portalBadge && <span className="tiraz-auth-portal-pill">{portalBadge}</span>}
            </div>
            <div className="tiraz-auth-gold-rule" aria-hidden="true" />
          </div>

          <div>
            <h1 className="tiraz-auth-headline">
              {headlineMain}
              {headlineAccent && (
                <span className="tiraz-auth-headline-accent">{headlineAccent}</span>
              )}
            </h1>
            <p className="tiraz-auth-lead">{description}</p>
          </div>

          {features.length > 0 && (
            <ul className="tiraz-auth-features">
              {features.map((feat) => {
                const Icon = feat.icon;
                return (
                  <li key={feat.title} className="tiraz-auth-feature-item">
                    <span className="tiraz-auth-feature-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <div>
                      <div className="tiraz-auth-feature-title">{feat.title}</div>
                      <p className="tiraz-auth-feature-desc">{feat.description}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {capabilities.length > 0 && (
            <div className="tiraz-auth-capability-strip" aria-label="TIRAZ Factory Capabilities">
              {capabilities.map((cap) => {
                const CapIcon = cap.icon;
                return (
                  <div key={cap.label} className="tiraz-auth-capability-item">
                    {CapIcon && <CapIcon size={16} className="tiraz-auth-capability-icon" aria-hidden="true" />}
                    <span>{cap.label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="tiraz-auth-brand-footer">
          <Link to="/" className="tiraz-auth-back-link">
            <FiArrowLeft size={15} /> Back to TIRAZ Storefront
          </Link>
          {switchPortalTo && switchPortalLabel && (
            <Link to={switchPortalTo} className="tiraz-auth-switch-link">
              {switchPortalLabel} <FiArrowRight size={14} />
            </Link>
          )}
        </div>
      </aside>

      <main className="tiraz-auth-form-panel">
        <div className="tiraz-auth-card">{children}</div>
      </main>
    </div>
  );
};

/**
 * Interactive Portfolio Demo Card rendered beneath Customer Login & Staff Login forms.
 * Checks GET /api/demo/status so it automatically hides when Demo Mode is disabled in production.
 * Uses server-side POST /api/demo/login without ever exposing hardcoded credentials.
 */
export const InteractiveDemoCard = ({
  persona,
  title,
  badgeText,
  description,
  buttonLabel,
  onEnterDemo,
  loading,
}) => {
  const [demoEnabled, setDemoEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/api/demo/status')
      .then((res) => {
        if (active) setDemoEnabled(Boolean(res?.enabled));
      })
      .catch(() => {
        if (active) setDemoEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!demoEnabled) return null;

  const isStaff = persona === 'staff';

  return (
    <>
      <div className="tiraz-demo-divider">Portfolio Demo</div>
      <section
        className={`tiraz-demo-card ${isStaff ? 'staff-demo' : ''}`}
        aria-label={title}
      >
        <div className="tiraz-demo-card-head">
          <span className="tiraz-demo-card-title">{title}</span>
          <span className={`tiraz-demo-badge ${isStaff ? 'staff-badge' : ''}`}>
            {badgeText}
          </span>
        </div>
        <p className="tiraz-demo-desc">{description}</p>
        <div className="tiraz-demo-actions">
          <button
            type="button"
            disabled={loading}
            onClick={() => onEnterDemo(persona)}
            className={`tiraz-demo-primary-btn ${isStaff ? 'staff-demo-btn' : ''}`}
          >
            {loading ? (
              <>
                <span className="tiraz-auth-spinner dark-spinner" aria-hidden="true" />
                Starting Session...
              </>
            ) : (
              <>
                <FiPlay size={13} />
                {buttonLabel}
              </>
            )}
          </button>
          <Link to="/demo" className="tiraz-demo-hub-link">
            Demo Hub
          </Link>
        </div>
      </section>
    </>
  );
};

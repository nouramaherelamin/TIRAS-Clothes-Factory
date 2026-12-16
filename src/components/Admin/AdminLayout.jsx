import React, { useState, useEffect } from 'react';
import { Link, useLocation, Outlet, useNavigate } from 'react-router-dom';
import {
  FiGrid,
  FiBox,
  FiPackage,
  FiShoppingBag,
  FiSliders,
  FiCpu,
  FiCheckSquare,
  FiTruck,
  FiUsers,
  FiAlertTriangle,
  FiBarChart2,
  FiMessageSquare,
  FiFileText,
  FiShield,
  FiSettings,
  FiMenu,
  FiX,
  FiLogOut,
  FiExternalLink,
  FiBell,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import logo from '../../assets/images/Logo.png';

const NAV_GROUPS = [
  {
    title: 'Business Overview',
    items: [
      { label: 'Dashboard', path: '/admin', icon: FiGrid, exact: true, perm: 'dashboard:read' },
      { label: 'Reports & Analytics', path: '/admin/reports', icon: FiBarChart2, perm: 'reports:read' },
      { label: 'Low Stock & Alerts', path: '/admin/alerts', icon: FiAlertTriangle, perm: 'notifications:read' },
    ],
  },
  {
    title: 'Sales & Customers',
    items: [
      { label: 'Orders', path: '/admin/orders', icon: FiShoppingBag, perm: 'orders:read' },
      { label: 'Customers', path: '/admin/customers', icon: FiUsers, perm: 'customers:read' },
      { label: 'Messages', path: '/admin/messages', icon: FiMessageSquare, perm: 'messages:read' },
    ],
  },
  {
    title: 'Inventory & Products',
    items: [
      { label: 'Inventory', path: '/admin/inventory', icon: FiBox, perm: 'inventory:read' },
      { label: 'Products', path: '/admin/products', icon: FiPackage, perm: 'products:read' },
    ],
  },
  {
    title: 'Factory Operations',
    items: [
      { label: 'Mfg. Requests', path: '/admin/manufacturing', icon: FiSliders, perm: 'manufacturing:read' },
      { label: 'Production', path: '/admin/production', icon: FiCpu, perm: 'production:read' },
      { label: 'Quality Control', path: '/admin/quality', icon: FiCheckSquare, perm: 'quality:read' },
      { label: 'Deliveries', path: '/admin/deliveries', icon: FiTruck, perm: 'deliveries:read' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Users & Roles', path: '/admin/users', icon: FiShield, role: 'SUPER_ADMIN' },
      { label: 'Website Content', path: '/admin/content', icon: FiFileText, role: 'SUPER_ADMIN' },
      { label: 'Settings & Audit', path: '/admin/settings', icon: FiSettings, role: 'SUPER_ADMIN' },
    ],
  },
];

const AdminSidebar = ({ user, unreadAlerts, isActive, isAllowed, onClose, onLogout }) => (
  <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
    <div style={{ padding: '1.25rem 1.25rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div className="d-flex align-items-center gap-2">
        <img src={logo} alt="TIRAZ" style={{ height: '28px', filter: 'brightness(0) invert(1)' }} />
        <span className="text-white-50" style={{ fontSize: '0.68rem', letterSpacing: '0.12em', textTransform: 'uppercase' }}>OPS</span>
      </div>
      <button className="d-lg-none btn btn-sm text-white-50 p-0" onClick={onClose} aria-label="Close sidebar">
        <FiX size={20} />
      </button>
    </div>

    {user && (
      <div style={{ padding: '0.85rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ color: '#fff', fontSize: '0.85rem', fontWeight: 600 }}>{user.fullName}</div>
        <div style={{ color: 'var(--color-accent1)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          {user.roleName || user.role}
        </div>
      </div>
    )}

    <nav aria-label="Admin navigation" style={{ flex: 1, padding: '0.5rem 0.65rem', overflowY: 'auto' }}>
      {NAV_GROUPS.map((group) => {
        const visible = group.items.filter(isAllowed);
        if (visible.length === 0) return null;
        return (
          <div key={group.title} className="mb-3">
            <div style={{ padding: '0.35rem 0.75rem', fontSize: '0.64rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'rgba(255,255,255,0.35)' }}>
              {group.title}
            </div>
            {visible.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className="admin-nav-item"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.55rem 0.85rem',
                    borderRadius: '4px',
                    marginBottom: '2px',
                    backgroundColor: active ? 'var(--color-primary)' : 'transparent',
                    color: active ? '#fff' : 'rgba(255,255,255,0.68)',
                    textDecoration: 'none',
                    fontSize: '0.84rem',
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  <Icon size={15} />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {item.path === '/admin/alerts' && unreadAlerts > 0 && (
                    <span className="badge bg-danger rounded-pill" style={{ fontSize: '0.65rem' }}>
                      {unreadAlerts}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>

    <div style={{ padding: '0.65rem', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
      <Link to="/" target="_blank" rel="noopener noreferrer" className="admin-footer-link d-flex align-items-center gap-2 text-decoration-none px-3 py-2 small" style={{ color: 'rgba(255,255,255,0.55)' }}>
        <FiExternalLink size={14} /> View Public Store
      </Link>
      <button onClick={onLogout} className="admin-footer-link d-flex align-items-center gap-2 border-0 bg-transparent px-3 py-2 small w-100 text-start" style={{ color: 'rgba(255,255,255,0.55)', cursor: 'pointer' }}>
        <FiLogOut size={14} /> Sign Out
      </button>
    </div>
  </div>
);

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, can } = useAuth();

  useEffect(() => {
    api
      .get('/api/notifications?unresolved=true')
      .then((res) => setUnreadAlerts(res.unreadCount || 0))
      .catch(() => {});
  }, [location.pathname]);

  const isActive = (item) => {
    if (item.exact) return location.pathname === item.path;
    return location.pathname.startsWith(item.path);
  };

  const isAllowed = (item) => {
    if (user?.role === 'SUPER_ADMIN') return true;
    if (item.role && user?.role !== item.role) return false;
    if (item.perm && !can(item.perm)) return false;
    return true;
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const allItems = NAV_GROUPS.flatMap((g) => g.items);
  const currentLabel = allItems.find((i) => isActive(i))?.label || 'Factory Control Center';

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', backgroundColor: '#f5f4f1', fontFamily: 'var(--font-sans)' }}>
      <aside className="d-none d-lg-flex flex-column" style={{ width: '250px', flexShrink: 0, backgroundColor: '#1A0303', height: '100vh' }}>
        <AdminSidebar
          user={user}
          unreadAlerts={unreadAlerts}
          isActive={isActive}
          isAllowed={isAllowed}
          onClose={() => setSidebarOpen(false)}
          onLogout={handleLogout}
        />
      </aside>

      {sidebarOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex' }}>
          <div style={{ width: '260px', backgroundColor: '#1A0303', height: '100%' }}>
            <AdminSidebar
              user={user}
              unreadAlerts={unreadAlerts}
              isActive={isActive}
              isAllowed={isAllowed}
              onClose={() => setSidebarOpen(false)}
              onLogout={handleLogout}
            />
          </div>
          <div style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <header style={{ backgroundColor: '#fff', borderBottom: '1px solid rgba(0,0,0,0.08)', padding: '0 1.5rem', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div className="d-flex align-items-center gap-3">
            <button className="d-lg-none btn btn-sm p-1" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <FiMenu size={20} />
            </button>
            <h6 className="mb-0 fw-bold text-dark">{currentLabel}</h6>
            {user?.email === 'demo.staff@z7factory.com' && (
              <span className="badge bg-warning text-dark" style={{ fontSize: '0.68rem' }}>
                DEMO MODE (LIMITED)
              </span>
            )}
          </div>
          <div className="d-flex align-items-center gap-3">
            <Link to="/admin/alerts" className="position-relative text-dark" aria-label="Alerts">
              <FiBell size={18} />
              {unreadAlerts > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.6rem' }}>
                  {unreadAlerts}
                </span>
              )}
            </Link>
            <span className="d-none d-md-inline small text-muted">{user?.email}</span>
            <button onClick={handleLogout} className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1">
              <FiLogOut size={13} /> <span className="d-none d-sm-inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="admin-main-content" style={{ flex: 1, overflowY: 'auto', padding: '1.75rem' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;

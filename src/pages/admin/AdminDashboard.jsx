import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FiPackage,
  FiBox,
  FiShoppingBag,
  FiDollarSign,
  FiAlertTriangle,
  FiSliders,
  FiCpu,
  FiCheckSquare,
  FiTruck,
  FiArrowRight,
} from 'react-icons/fi';
import { api } from '../../api/client';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams();
    if (dateFrom) qs.set('dateFrom', dateFrom);
    if (dateTo) qs.set('dateTo', dateTo);
    api
      .get(`/api/reports/dashboard${qs.toString() ? `?${qs}` : ''}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dateFrom, dateTo]);

  if (loading && !data) {
    return <div className="py-5 text-center text-muted">Loading live factory metrics...</div>;
  }

  const m = data?.metrics || {};
  const kpiCards = [
    { label: 'Total Products', value: m.totalProducts ?? 0, icon: FiPackage, color: '#520C0B', to: '/admin/products' },
    { label: 'Total Inventory Units', value: m.totalInventoryUnits ?? 0, icon: FiBox, color: '#1A0303', to: '/admin/inventory' },
    { label: 'Available Stock', value: m.availableStock ?? 0, icon: FiBox, color: '#166534', to: '/admin/inventory' },
    { label: 'Reserved Stock', value: m.reservedStock ?? 0, icon: FiBox, color: '#9a5a4d', to: '/admin/inventory' },
    { label: 'Low Stock SKUs', value: m.lowStockProducts ?? 0, icon: FiAlertTriangle, color: '#b45309', to: '/admin/alerts' },
    { label: 'Out-of-Stock SKUs', value: m.outOfStockProducts ?? 0, icon: FiAlertTriangle, color: '#b91c1c', to: '/admin/alerts' },
    { label: 'Total Orders', value: m.totalOrders ?? 0, icon: FiShoppingBag, color: '#1d4ed8', to: '/admin/orders' },
    { label: 'Pending Orders', value: m.pendingOrders ?? 0, icon: FiShoppingBag, color: '#d97706', to: '/admin/orders' },
    { label: 'Completed Orders', value: m.completedOrders ?? 0, icon: FiShoppingBag, color: '#15803d', to: '/admin/orders' },
    { label: 'Total Sales', value: `$${Number(m.totalSales || 0).toLocaleString()}`, icon: FiDollarSign, color: '#520C0B', to: '/admin/reports' },
    { label: 'Mfg. Requests', value: m.manufacturingRequests ?? 0, icon: FiSliders, color: '#7c2d12', to: '/admin/manufacturing' },
    { label: 'Active Production', value: m.activeProductionOrders ?? 0, icon: FiCpu, color: '#4338ca', to: '/admin/production' },
    { label: 'QC Failure Rate', value: `${m.qualityFailureRate ?? 0}%`, icon: FiCheckSquare, color: m.qualityFailureRate > 10 ? '#b91c1c' : '#166534', to: '/admin/quality' },
    { label: 'On-Time Delivery', value: `${m.deliveryPerformance ?? 100}%`, icon: FiTruck, color: '#0f766e', to: '/admin/deliveries' },
  ];

  const maxCatStock = Math.max(
    1,
    ...(data?.categoryInventory || []).map((c) => c.currentStock)
  );

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1">TIRAZ Factory Control Center</h3>
          <p className="text-muted small mb-0">Live inventory, sales, custom manufacturing, production, QC, and delivery metrics derived from PostgreSQL.</p>
        </div>
        <div className="d-flex gap-2 align-items-center">
          <input type="date" className="form-control form-control-sm" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} aria-label="Date from" />
          <span className="text-muted small">to</span>
          <input type="date" className="form-control form-control-sm" value={dateTo} onChange={(e) => setDateTo(e.target.value)} aria-label="Date to" />
          {(dateFrom || dateTo) && (
            <button className="btn btn-sm btn-outline-secondary" onClick={() => { setDateFrom(''); setDateTo(''); }}>Clear</button>
          )}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="row g-3 mb-4">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div className="col-xl-3 col-lg-4 col-md-6" key={c.label}>
              <Link to={c.to} className="text-decoration-none d-block bg-white p-3 rounded border shadow-sm admin-stat-card h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="small text-muted fw-semibold text-uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                    {c.label}
                  </span>
                  <Icon size={16} color={c.color} />
                </div>
                <div className="fs-4 fw-bold" style={{ color: c.color }}>{c.value}</div>
              </Link>
            </div>
          );
        })}
      </div>

      {/* Charts & Recent Orders */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="bg-white p-4 rounded border shadow-sm h-100">
            <h6 className="fw-bold text-uppercase small mb-3">Warehouse Stock by Category</h6>
            {(data?.categoryInventory || []).length === 0 ? (
              <p className="text-muted small">No inventory records yet.</p>
            ) : (
              <div className="d-flex flex-column gap-3">
                {data.categoryInventory.map((c) => (
                  <div key={c.category}>
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-semibold">{c.category}</span>
                      <span className="text-muted">
                        {c.availableStock} avail / {c.currentStock} total ({c.reservedStock} res)
                      </span>
                    </div>
                    <div style={{ height: '10px', backgroundColor: '#eee', borderRadius: '4px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${Math.round((c.currentStock / maxCatStock) * 100)}%`,
                          height: '100%',
                          backgroundColor: 'var(--color-primary)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="bg-white p-4 rounded border shadow-sm h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold text-uppercase small mb-0">Recent Customer Orders</h6>
              <Link to="/admin/orders" className="small text-decoration-none fw-semibold" style={{ color: 'var(--color-primary)' }}>
                View All <FiArrowRight size={12} />
              </Link>
            </div>
            {(data?.recentOrders || []).length === 0 ? (
              <p className="text-muted small mb-0">No orders placed in the selected period.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Status</th>
                      <th className="text-end">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="font-monospace small">{o.orderNumber}</td>
                        <td className="small">{o.shippingName}</td>
                        <td><span className="badge bg-secondary">{o.status}</span></td>
                        <td className="text-end fw-semibold small">${Number(o.totalAmount).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

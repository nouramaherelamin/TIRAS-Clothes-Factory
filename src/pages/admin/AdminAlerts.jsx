import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiCheck, FiAlertTriangle } from 'react-icons/fi';
import { api } from '../../api/client';

const AdminAlerts = () => {
  const [lowStock, setLowStock] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const load = async () => {
    const [invRes, notifRes] = await Promise.all([
      api.get('/api/inventory').catch(() => ({ items: [] })),
      api.get('/api/notifications').catch(() => ({ notifications: [] })),
    ]);
    setLowStock(
      (invRes.items || []).filter((i) =>
        ['LOW_STOCK', 'OUT_OF_STOCK', 'OVERSTOCK'].includes(i.stockStatus)
      )
    );
    setNotifications(notifRes.notifications || []);
  };

  useEffect(() => {
    load();
  }, []);

  const resolveNotif = async (id) => {
    await api.patch(`/api/notifications/${id}/resolve`);
    load();
  };

  const markAllRead = async () => {
    await api.post('/api/notifications/read-all');
    load();
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1">Low Stock Alerts &amp; System Notifications</h4>
          <p className="text-muted small mb-0">Event-driven deduplicated factory alerts and inventory threshold warnings.</p>
        </div>
        <button className="btn btn-sm btn-outline-dark" onClick={markAllRead}>Mark All Read</button>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="bg-white p-4 rounded border shadow-sm">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0 d-flex align-items-center gap-2">
                <FiAlertTriangle color="#b45309" /> Stock Threshold Exceptions ({lowStock.length})
              </h6>
              <Link to="/admin/inventory" className="small text-decoration-none">Manage Stock →</Link>
            </div>
            {lowStock.length === 0 ? (
              <p className="text-muted small mb-0">All SKUs are within healthy warehouse thresholds.</p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {lowStock.map((item) => (
                  <div key={item.id} className="p-2 rounded border d-flex justify-content-between align-items-center">
                    <div>
                      <div className="fw-semibold small">{item.productName} ({item.size}/{item.color})</div>
                      <div className="text-muted font-monospace" style={{ fontSize: '0.72rem' }}>
                        {item.sku} &bull; Avail: {item.availableStock} (Min: {item.minStockLevel}, Max: {item.maxStockLevel})
                      </div>
                    </div>
                    <span className={`badge ${item.stockStatus === 'OUT_OF_STOCK' ? 'bg-danger' : item.stockStatus === 'LOW_STOCK' ? 'bg-warning text-dark' : 'bg-info text-dark'}`}>
                      {item.stockStatus.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="bg-white p-4 rounded border shadow-sm">
            <h6 className="fw-bold mb-3">Event Notifications ({notifications.length})</h6>
            {notifications.length === 0 ? (
              <p className="text-muted small mb-0">No notifications recorded yet.</p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {notifications.map((n) => (
                  <div key={n.id} className="p-3 rounded border" style={{ backgroundColor: n.isResolved ? '#fafafa' : '#fff', opacity: n.isResolved ? 0.65 : 1 }}>
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div>
                        <span className={`badge me-2 ${n.severity === 'CRITICAL' ? 'bg-danger' : n.severity === 'WARNING' ? 'bg-warning text-dark' : 'bg-secondary'}`}>
                          {n.severity}
                        </span>
                        <strong className="small">{n.title}</strong>
                        <p className="small text-muted mb-1 mt-1">{n.message}</p>
                        <span className="text-muted" style={{ fontSize: '0.7rem' }}>{new Date(n.createdAt).toLocaleString()}</span>
                      </div>
                      {!n.isResolved && (
                        <button className="btn btn-sm btn-outline-success" onClick={() => resolveNotif(n.id)} title="Resolve">
                          <FiCheck size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAlerts;

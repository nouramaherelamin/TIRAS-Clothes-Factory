import React, { useState, useEffect, useCallback } from 'react';
import { FiArrowDownLeft, FiArrowUpRight, FiEdit2, FiClock, FiSearch } from 'react-icons/fi';
import { api } from '../../api/client';

const STATUS_COLORS = {
  IN_STOCK: 'bg-success',
  LOW_STOCK: 'bg-warning text-dark',
  OUT_OF_STOCK: 'bg-danger',
  OVERSTOCK: 'bg-info text-dark',
};

const AdminInventory = () => {
  const [tab, setTab] = useState('stock');
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({});
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [moveModal, setMoveModal] = useState(null);
  const [moveForm, setMoveForm] = useState({ type: 'STOCK_IN', quantity: 10, reason: '' });

  const [editModal, setEditModal] = useState(null);
  const [editForm, setEditForm] = useState({});

  const fetchInventory = useCallback(async (query, status) => {
    const qs = new URLSearchParams();
    if (query) qs.set('search', query);
    if (status !== 'ALL') qs.set('stockStatus', status);
    const [invRes, txRes] = await Promise.all([
      api.get(`/api/inventory?${qs}`),
      api.get('/api/inventory/transactions?limit=150'),
    ]);
    return {
      items: invRes.items || [],
      summary: invRes.summary || {},
      transactions: txRes.transactions || [],
    };
  }, []);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchInventory(search, stockFilter);
      setItems(data.items);
      setSummary(data.summary);
      setTransactions(data.transactions);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchInventory('', stockFilter)
      .then((data) => {
        if (!active) return;
        setItems(data.items);
        setSummary(data.summary);
        setTransactions(data.transactions);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchInventory, stockFilter]);

  const submitMovement = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/api/inventory/${moveModal.id}/movements`, moveForm);
      setMoveModal(null);
      setMoveForm({ type: 'STOCK_IN', quantity: 10, reason: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const submitMetaUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/api/inventory/${editModal.id}`, editForm);
      setEditModal(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Inventory Management System</h4>
          <p className="text-muted small mb-0">Available Stock = Current Stock − Reserved Stock. All movements are auditable and transactional.</p>
        </div>
        <div className="btn-group">
          <button className={`btn btn-sm ${tab === 'stock' ? 'btn-dark' : 'btn-outline-dark'}`} onClick={() => setTab('stock')}>
            Warehouse Stock ({items.length})
          </button>
          <button className={`btn btn-sm ${tab === 'history' ? 'btn-dark' : 'btn-outline-dark'}`} onClick={() => setTab('history')}>
            <FiClock className="me-1" /> Transaction Ledger ({transactions.length})
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Total SKUs', value: summary.totalSkus ?? 0 },
          { label: 'Current Units', value: summary.totalCurrentStock ?? 0 },
          { label: 'Reserved Units', value: summary.totalReservedStock ?? 0 },
          { label: 'Available Units', value: summary.totalAvailableStock ?? 0 },
          { label: 'Low / Out', value: `${summary.lowStockCount ?? 0} / ${summary.outOfStockCount ?? 0}` },
          { label: 'Overstock SKUs', value: summary.overstockCount ?? 0 },
        ].map((s) => (
          <div className="col-6 col-md-4 col-xl-2" key={s.label}>
            <div className="bg-white p-3 rounded border shadow-sm">
              <div className="small text-muted text-uppercase" style={{ fontSize: '0.68rem' }}>{s.label}</div>
              <div className="fs-5 fw-bold">{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      {tab === 'stock' ? (
        <div className="bg-white rounded border shadow-sm">
          <div className="p-3 border-bottom d-flex flex-wrap gap-2 justify-content-between align-items-center">
            <form
              className="d-flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                load();
              }}
            >
              <input
                className="form-control form-control-sm"
                placeholder="Search SKU, product, color, location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ minWidth: '240px' }}
              />
              <button type="submit" className="btn btn-sm btn-dark d-inline-flex align-items-center gap-1">
                <FiSearch size={13} /> Search
              </button>
            </form>
            <div className="d-flex gap-1 flex-wrap">
              {['ALL', 'IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK', 'OVERSTOCK'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStockFilter(st)}
                  className={`btn btn-sm ${stockFilter === st ? 'btn-dark' : 'btn-outline-secondary'}`}
                  style={{ fontSize: '0.72rem' }}
                >
                  {st.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover table-sm align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>SKU</th>
                  <th>Product &amp; Variant</th>
                  <th>Location</th>
                  <th className="text-end">Cost / Price</th>
                  <th className="text-end">Current</th>
                  <th className="text-end">Reserved</th>
                  <th className="text-end">Available</th>
                  <th>Min/Max</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={10} className="text-center py-4 text-muted">Loading inventory...</td></tr>
                ) : items.length === 0 ? (
                  <tr><td colSpan={10} className="text-center py-4 text-muted">No inventory records found.</td></tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id}>
                      <td className="font-monospace small fw-semibold">{item.sku}</td>
                      <td>
                        <div className="fw-semibold small">{item.productName}</div>
                        <div className="text-muted" style={{ fontSize: '0.74rem' }}>
                          {item.categoryName} &bull; {item.size} / {item.color}
                        </div>
                      </td>
                      <td className="small">{item.locationCode}</td>
                      <td className="text-end small">
                        ${item.costPrice.toFixed(2)} / <strong>${item.sellingPrice.toFixed(2)}</strong>
                      </td>
                      <td className="text-end fw-semibold">{item.currentStock}</td>
                      <td className="text-end text-muted">{item.reservedStock}</td>
                      <td className="text-end fw-bold">{item.availableStock}</td>
                      <td className="small text-muted">{item.minStockLevel} / {item.maxStockLevel}</td>
                      <td>
                        <span className={`badge ${STATUS_COLORS[item.stockStatus] || 'bg-secondary'}`} style={{ fontSize: '0.68rem' }}>
                          {item.stockStatus.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="text-end">
                        <div className="btn-group btn-group-sm">
                          <button
                            className="btn btn-outline-success"
                            title="Stock In / Out / Adjust"
                            onClick={() => {
                              setMoveModal(item);
                              setMoveForm({ type: 'STOCK_IN', quantity: 10, reason: '' });
                            }}
                          >
                            <FiArrowDownLeft size={13} /> Move
                          </button>
                          <button
                            className="btn btn-outline-secondary"
                            title="Edit thresholds & pricing"
                            onClick={() => {
                              setEditModal(item);
                              setEditForm({
                                locationCode: item.locationCode,
                                minStockLevel: item.minStockLevel,
                                maxStockLevel: item.maxStockLevel,
                                costPrice: item.costPrice,
                                sellingPrice: item.sellingPrice,
                              });
                            }}
                          >
                            <FiEdit2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded border shadow-sm">
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Date</th>
                  <th>SKU</th>
                  <th>Type</th>
                  <th className="text-end">Delta</th>
                  <th className="text-end">Stock (Prev → New)</th>
                  <th className="text-end">Reserved</th>
                  <th>Reason / Ref</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="small text-muted">{new Date(tx.createdAt).toLocaleString()}</td>
                    <td className="font-monospace small">{tx.variant?.sku}</td>
                    <td><span className="badge bg-secondary" style={{ fontSize: '0.68rem' }}>{tx.type}</span></td>
                    <td className={`text-end fw-bold ${tx.quantityDelta >= 0 ? 'text-success' : 'text-danger'}`}>
                      {tx.quantityDelta > 0 ? `+${tx.quantityDelta}` : tx.quantityDelta}
                    </td>
                    <td className="text-end small">{tx.previousStock} → <strong>{tx.newStock}</strong></td>
                    <td className="text-end small">{tx.previousReserved} → {tx.newReserved}</td>
                    <td className="small">{tx.reason} {tx.referenceId ? `(${tx.referenceId})` : ''}</td>
                    <td className="small text-muted">{tx.performedBy?.fullName || 'System'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock Movement Modal */}
      {moveModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="bg-white p-4 rounded shadow" style={{ width: '100%', maxWidth: '460px' }}>
            <h5 className="fw-bold mb-1">Record Stock Movement</h5>
            <p className="small text-muted mb-3">
              {moveModal.productName} — <code>{moveModal.sku}</code> (Available: {moveModal.availableStock})
            </p>
            <form onSubmit={submitMovement}>
              <div className="mb-3">
                <label className="form-label small fw-bold">Operation Type</label>
                <select className="form-select" value={moveForm.type} onChange={(e) => setMoveForm({ ...moveForm, type: e.target.value })}>
                  <option value="STOCK_IN">Stock In (+)</option>
                  <option value="STOCK_OUT">Stock Out (−)</option>
                  <option value="ADJUSTMENT">Manual Adjustment (+ or −)</option>
                </select>
              </div>
              <div className="mb-3">
                <label className="form-label small fw-bold">Quantity</label>
                <input
                  type="number"
                  className="form-control"
                  value={moveForm.quantity}
                  onChange={(e) => setMoveForm({ ...moveForm, quantity: Number(e.target.value) })}
                  required
                />
                <div className="form-text">For Adjustment, use negative numbers to deduct. Cannot go below reserved stock ({moveModal.reservedStock}).</div>
              </div>
              <div className="mb-3">
                <label className="form-label small fw-bold">Audit Reason *</label>
                <input
                  className="form-control"
                  placeholder="e.g., Finished production batch received, Cycle count audit..."
                  value={moveForm.reason}
                  onChange={(e) => setMoveForm({ ...moveForm, reason: e.target.value })}
                  required
                />
              </div>
              <div className="d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setMoveModal(null)}>Cancel</button>
                <button type="submit" className="btn text-white" style={{ backgroundColor: 'var(--color-primary)' }}>
                  <FiArrowUpRight className="me-1" /> Commit Movement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Meta Modal */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="bg-white p-4 rounded shadow" style={{ width: '100%', maxWidth: '460px' }}>
            <h5 className="fw-bold mb-3">Edit Inventory Settings — {editModal.sku}</h5>
            <form onSubmit={submitMetaUpdate}>
              <div className="row g-3">
                <div className="col-6">
                  <label className="form-label small fw-bold">Location Code</label>
                  <input className="form-control" value={editForm.locationCode} onChange={(e) => setEditForm({ ...editForm, locationCode: e.target.value })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Min Stock Level</label>
                  <input type="number" min="0" className="form-control" value={editForm.minStockLevel} onChange={(e) => setEditForm({ ...editForm, minStockLevel: Number(e.target.value) })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Max Stock (Overstock)</label>
                  <input type="number" min="1" className="form-control" value={editForm.maxStockLevel} onChange={(e) => setEditForm({ ...editForm, maxStockLevel: Number(e.target.value) })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Cost Price ($)</label>
                  <input type="number" step="0.01" className="form-control" value={editForm.costPrice} onChange={(e) => setEditForm({ ...editForm, costPrice: Number(e.target.value) })} />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-bold">Selling Price ($)</label>
                  <input type="number" step="0.01" className="form-control" value={editForm.sellingPrice} onChange={(e) => setEditForm({ ...editForm, sellingPrice: Number(e.target.value) })} />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setEditModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-dark">Save Settings</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminInventory;

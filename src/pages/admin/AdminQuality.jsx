import React, { useState, useEffect } from 'react';
import { FiPlus } from 'react-icons/fi';
import { api } from '../../api/client';

const AdminQuality = () => {
  const [inspections, setInspections] = useState([]);
  const [productionOrders, setProductionOrders] = useState([]);
  const [orders, setOrders] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    productionOrderId: '',
    orderId: '',
    batchCode: '',
    productName: '',
    inspectedQuantity: 50,
    passedQuantity: 50,
    defectQuantity: 0,
    defectType: '',
    outcome: 'PASSED',
    notes: '',
  });

  const load = async () => {
    try {
      const [qRes, pRes, oRes] = await Promise.all([
        api.get('/api/quality'),
        api.get('/api/production').catch(() => ({ productionOrders: [] })),
        api.get('/api/orders').catch(() => ({ orders: [] })),
      ]);
      setInspections(qRes.inspections || []);
      setProductionOrders(pRes.productionOrders || []);
      setOrders(oRes.orders || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/quality', {
        ...form,
        productionOrderId: form.productionOrderId ? Number(form.productionOrderId) : null,
        orderId: form.orderId ? Number(form.orderId) : null,
      });
      setShowModal(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateRework = async (id, reworkStatus) => {
    await api.patch(`/api/quality/${id}`, { reworkStatus });
    load();
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1">Quality Control &amp; Inspections</h4>
          <p className="text-muted small mb-0">Inspect production batches and customer orders. Only PASSED batches proceed to fulfillment.</p>
        </div>
        <button className="btn btn-sm text-white d-inline-flex align-items-center gap-1" style={{ backgroundColor: 'var(--color-primary)' }} onClick={() => setShowModal(true)}>
          <FiPlus /> Record Inspection
        </button>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="bg-white rounded border shadow-sm">
        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>QC #</th>
                <th>Date</th>
                <th>Batch / Ref</th>
                <th>Product</th>
                <th className="text-end">Inspected / Passed / Defects</th>
                <th>Defect Type</th>
                <th>Outcome</th>
                <th>Rework</th>
              </tr>
            </thead>
            <tbody>
              {inspections.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-4 text-muted">No quality inspections recorded yet.</td></tr>
              ) : (
                inspections.map((q) => (
                  <tr key={q.id}>
                    <td className="font-monospace small fw-bold">{q.inspectionNumber}</td>
                    <td className="small text-muted">{new Date(q.inspectionDate).toLocaleDateString()}</td>
                    <td className="small">
                      <strong>{q.batchCode}</strong>
                      {q.productionOrder && <div className="text-muted" style={{ fontSize: '0.72rem' }}>{q.productionOrder.productionNumber}</div>}
                      {q.order && <div className="text-muted" style={{ fontSize: '0.72rem' }}>{q.order.orderNumber}</div>}
                    </td>
                    <td className="small">{q.productName}</td>
                    <td className="text-end small">
                      {q.inspectedQuantity} / <span className="text-success fw-bold">{q.passedQuantity}</span> / <span className="text-danger fw-bold">{q.defectQuantity}</span>
                    </td>
                    <td className="small text-muted">{q.defectType || '—'}</td>
                    <td>
                      <span className={`badge ${q.outcome === 'PASSED' ? 'bg-success' : q.outcome === 'FAILED' ? 'bg-danger' : 'bg-warning text-dark'}`}>
                        {q.outcome.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td>
                      {q.outcome === 'REQUIRES_REWORK' ? (
                        <select className="form-select form-select-sm" value={q.reworkStatus} onChange={(e) => updateRework(q.id, e.target.value)}>
                          {['PENDING', 'IN_PROGRESS', 'COMPLETED'].map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      ) : (
                        <span className="small text-muted">{q.reworkStatus}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="bg-white p-4 rounded shadow" style={{ width: '100%', maxWidth: '520px' }}>
            <h5 className="fw-bold mb-3">Record Quality Inspection</h5>
            <form onSubmit={handleCreate}>
              <div className="row g-3">
                <div className="col-6">
                  <label className="form-label small fw-bold">Link Production Order</label>
                  <select className="form-select" value={form.productionOrderId} onChange={(e) => setForm({ ...form, productionOrderId: e.target.value })}>
                    <option value="">None</option>
                    {productionOrders.map((p) => <option key={p.id} value={p.id}>{p.productionNumber} ({p.productName})</option>)}
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Link Sales Order</label>
                  <select className="form-select" value={form.orderId} onChange={(e) => setForm({ ...form, orderId: e.target.value })}>
                    <option value="">None</option>
                    {orders.map((o) => <option key={o.id} value={o.id}>{o.orderNumber}</option>)}
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Batch Code *</label>
                  <input className="form-control" placeholder="BATCH-2026-01" value={form.batchCode} onChange={(e) => setForm({ ...form, batchCode: e.target.value })} required />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Product Name *</label>
                  <input className="form-control" value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} required />
                </div>
                <div className="col-4">
                  <label className="form-label small fw-bold">Inspected *</label>
                  <input type="number" min="1" className="form-control" value={form.inspectedQuantity} onChange={(e) => setForm({ ...form, inspectedQuantity: Number(e.target.value) })} required />
                </div>
                <div className="col-4">
                  <label className="form-label small fw-bold">Passed *</label>
                  <input type="number" min="0" className="form-control" value={form.passedQuantity} onChange={(e) => setForm({ ...form, passedQuantity: Number(e.target.value) })} required />
                </div>
                <div className="col-4">
                  <label className="form-label small fw-bold">Defects</label>
                  <input type="number" min="0" className="form-control" value={form.defectQuantity} onChange={(e) => setForm({ ...form, defectQuantity: Number(e.target.value) })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Outcome *</label>
                  <select className="form-select" value={form.outcome} onChange={(e) => setForm({ ...form, outcome: e.target.value })}>
                    <option value="PASSED">PASSED</option>
                    <option value="REQUIRES_REWORK">REQUIRES REWORK</option>
                    <option value="FAILED">FAILED</option>
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Defect Type</label>
                  <input className="form-control" placeholder="e.g., Seam alignment, Color shade" value={form.defectType} onChange={(e) => setForm({ ...form, defectType: e.target.value })} />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-bold">Inspection Notes</label>
                  <textarea rows={2} className="form-control" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn text-white" style={{ backgroundColor: 'var(--color-primary)' }}>Save Inspection</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminQuality;

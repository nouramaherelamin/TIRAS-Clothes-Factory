import React, { useState, useEffect } from 'react';
import { FiPlus, FiAlertTriangle } from 'react-icons/fi';
import { api } from '../../api/client';

const STAGES = [
  'PLANNING',
  'MATERIAL_PREPARATION',
  'CUTTING',
  'SEWING',
  'FINISHING',
  'QUALITY_INSPECTION',
  'COMPLETED',
];

const AdminProduction = () => {
  const [orders, setOrders] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [matTarget, setMatTarget] = useState(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    productName: '',
    targetQuantity: 100,
    priority: 'NORMAL',
    plannedEndDate: '',
    estimatedCost: '',
    notes: '',
  });

  const [matForm, setMatForm] = useState({
    materialName: '',
    unit: 'meters',
    requiredQty: 50,
    consumedQty: 0,
    unitCost: '',
    supplier: '',
  });

  const load = async () => {
    try {
      const res = await api.get('/api/production');
      setOrders(res.productionOrders || []);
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
      await api.post('/api/production', {
        ...form,
        estimatedCost: form.estimatedCost ? Number(form.estimatedCost) : null,
      });
      setShowCreate(false);
      setForm({ productName: '', targetQuantity: 100, priority: 'NORMAL', plannedEndDate: '', estimatedCost: '', notes: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const advanceStage = async (po, nextStage) => {
    setError('');
    try {
      await api.patch(`/api/production/${po.id}`, {
        currentStage: nextStage,
        completedQuantity: nextStage === 'COMPLETED' ? po.targetQuantity : po.completedQuantity,
      });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const markDelayed = async (po) => {
    setError('');
    try {
      await api.patch(`/api/production/${po.id}`, { status: 'DELAYED' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const addMaterial = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/api/production/${matTarget.id}/materials`, {
        ...matForm,
        unitCost: matForm.unitCost ? Number(matForm.unitCost) : null,
      });
      setMatTarget(null);
      setMatForm({ materialName: '', unit: 'meters', requiredQty: 50, consumedQty: 0, unitCost: '', supplier: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1">Production Management</h4>
          <p className="text-muted small mb-0">Track factory floor stages, material consumption, and schedule delays. Completion requires a PASSED QC inspection.</p>
        </div>
        <button className="btn btn-sm text-white d-inline-flex align-items-center gap-1" style={{ backgroundColor: 'var(--color-primary)' }} onClick={() => setShowCreate(true)}>
          <FiPlus /> New Production Order
        </button>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="d-flex flex-column gap-3">
        {orders.length === 0 ? (
          <div className="bg-white p-4 rounded border text-muted">No production orders scheduled yet.</div>
        ) : (
          orders.map((po) => (
            <div key={po.id} className="bg-white p-4 rounded border shadow-sm">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                <div>
                  <span className="font-monospace fw-bold small me-2" style={{ color: 'var(--color-primary)' }}>
                    {po.productionNumber}
                  </span>
                  <span className={`badge me-1 ${po.isDelayed ? 'bg-danger' : po.status === 'COMPLETED' ? 'bg-success' : 'bg-dark'}`}>
                    {po.isDelayed ? 'DELAYED' : po.status.replace(/_/g, ' ')}
                  </span>
                  <span className="badge bg-light text-dark border">{po.priority}</span>
                  <h6 className="fw-bold mb-0 mt-1">{po.productName}</h6>
                  <div className="small text-muted">
                    Target: <strong>{po.targetQuantity}</strong> units &bull; Completed: <strong>{po.completedQuantity}</strong>
                    {po.plannedEndDate && <> &bull; Planned End: <strong>{new Date(po.plannedEndDate).toLocaleDateString()}</strong></>}
                  </div>
                </div>
                <div className="d-flex flex-wrap gap-2 align-items-center">
                  <select
                    className="form-select form-select-sm"
                    style={{ width: 'auto' }}
                    value={po.currentStage}
                    onChange={(e) => advanceStage(po, e.target.value)}
                  >
                    {STAGES.map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                  <button className="btn btn-sm btn-outline-dark" onClick={() => setMatTarget(po)}>
                    + Material
                  </button>
                  {po.status !== 'DELAYED' && po.status !== 'COMPLETED' && (
                    <button className="btn btn-sm btn-outline-warning" onClick={() => markDelayed(po)}>
                      <FiAlertTriangle size={13} /> Flag Delay
                    </button>
                  )}
                </div>
              </div>

              {/* Progress bar */}
              <div className="mb-3">
                <div className="d-flex justify-content-between small text-muted mb-1">
                  <span>Stage: <strong>{po.currentStage.replace(/_/g, ' ')}</strong></span>
                  <span>{po.progressPercent}%</span>
                </div>
                <div style={{ height: '8px', backgroundColor: '#eee', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${po.progressPercent}%`, height: '100%', backgroundColor: po.isDelayed ? '#dc2626' : 'var(--color-primary)' }} />
                </div>
              </div>

              {/* Materials */}
              {po.materials?.length > 0 && (
                <div className="border-top pt-2">
                  <div className="small fw-bold text-uppercase text-muted mb-1" style={{ fontSize: '0.7rem' }}>Materials</div>
                  <div className="d-flex flex-wrap gap-2">
                    {po.materials.map((m) => (
                      <span key={m.id} className="badge bg-light text-dark border p-2 fw-normal">
                        <strong>{m.materialName}</strong>: {m.consumedQty}/{m.requiredQty} {m.unit}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Create Production Order Modal */}
      {showCreate && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="bg-white p-4 rounded shadow" style={{ width: '100%', maxWidth: '480px' }}>
            <h5 className="fw-bold mb-3">Create Production Order</h5>
            <form onSubmit={handleCreate}>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label small fw-bold">Product / Batch Name *</label>
                  <input className="form-control" value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} required />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Target Quantity *</label>
                  <input type="number" min="1" className="form-control" value={form.targetQuantity} onChange={(e) => setForm({ ...form, targetQuantity: Number(e.target.value) })} required />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Priority</label>
                  <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                    {['LOW', 'NORMAL', 'HIGH', 'URGENT'].map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Planned End Date</label>
                  <input type="date" className="form-control" value={form.plannedEndDate} onChange={(e) => setForm({ ...form, plannedEndDate: e.target.value })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Estimated Cost ($)</label>
                  <input type="number" step="0.01" className="form-control" value={form.estimatedCost} onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })} />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-bold">Production Notes</label>
                  <textarea rows={2} className="form-control" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn text-white" style={{ backgroundColor: 'var(--color-primary)' }}>Create Order</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Material Modal */}
      {matTarget && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="bg-white p-4 rounded shadow" style={{ width: '100%', maxWidth: '460px' }}>
            <h5 className="fw-bold mb-1">Add Material Record</h5>
            <p className="small text-muted mb-3">{matTarget.productionNumber} — {matTarget.productName}</p>
            <form onSubmit={addMaterial}>
              <div className="row g-3">
                <div className="col-8">
                  <label className="form-label small fw-bold">Material Name *</label>
                  <input className="form-control" placeholder="e.g., 14oz Indigo Selvedge Denim" value={matForm.materialName} onChange={(e) => setMatForm({ ...matForm, materialName: e.target.value })} required />
                </div>
                <div className="col-4">
                  <label className="form-label small fw-bold">Unit</label>
                  <input className="form-control" value={matForm.unit} onChange={(e) => setMatForm({ ...matForm, unit: e.target.value })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Required Qty *</label>
                  <input type="number" step="0.1" className="form-control" value={matForm.requiredQty} onChange={(e) => setMatForm({ ...matForm, requiredQty: Number(e.target.value) })} required />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Consumed Qty</label>
                  <input type="number" step="0.1" className="form-control" value={matForm.consumedQty} onChange={(e) => setMatForm({ ...matForm, consumedQty: Number(e.target.value) })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Unit Cost ($)</label>
                  <input type="number" step="0.01" className="form-control" value={matForm.unitCost} onChange={(e) => setMatForm({ ...matForm, unitCost: e.target.value })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Supplier</label>
                  <input className="form-control" value={matForm.supplier} onChange={(e) => setMatForm({ ...matForm, supplier: e.target.value })} />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setMatTarget(null)}>Cancel</button>
                <button type="submit" className="btn btn-dark">Save Material</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProduction;

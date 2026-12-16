import React, { useState, useEffect } from 'react';
import { FiDollarSign, FiPlay } from 'react-icons/fi';
import { api } from '../../api/client';

const AdminManufacturing = () => {
  const [requests, setRequests] = useState([]);
  const [quoteTarget, setQuoteTarget] = useState(null);
  const [quoteForm, setQuoteForm] = useState({ unitCost: 25, estimatedDays: 21, breakdownNotes: '' });
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await api.get('/api/manufacturing');
      setRequests(res.requests || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, status) => {
    const adminNotes = window.prompt(`Optional factory note for status ${status}:`) ?? undefined;
    try {
      await api.patch(`/api/manufacturing/${id}/status`, { status, adminNotes });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const sendQuotation = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/api/manufacturing/${quoteTarget.id}/quotations`, quoteForm);
      setQuoteTarget(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const convertToProduction = async (reqItem) => {
    if (!window.confirm(`Convert ${reqItem.requestNumber} into an active Production Order?`)) return;
    try {
      await api.post(`/api/manufacturing/${reqItem.id}/convert-to-production`, { priority: 'NORMAL' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <h4 className="fw-bold mb-1">Custom Manufacturing Requests</h4>
      <p className="text-muted small mb-4">Review custom briefs, issue quotations, and convert approved requests into factory production orders.</p>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="d-flex flex-column gap-3">
        {requests.length === 0 ? (
          <div className="bg-white p-4 rounded border text-muted">No custom manufacturing requests submitted yet.</div>
        ) : (
          requests.map((r) => (
            <div key={r.id} className="bg-white p-4 rounded border shadow-sm">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                <div>
                  <span className="font-monospace fw-bold small me-2" style={{ color: 'var(--color-primary)' }}>
                    {r.requestNumber}
                  </span>
                  <span className="badge bg-dark">{r.status.replace(/_/g, ' ')}</span>
                  <h6 className="fw-bold mb-0 mt-1">{r.productType} — {r.requestedQuantity} units</h6>
                  <div className="small text-muted">Customer: {r.customer?.fullName} ({r.customer?.email})</div>
                </div>
                <div className="d-flex flex-wrap gap-2">
                  {r.status === 'SUBMITTED' && (
                    <button className="btn btn-sm btn-outline-dark" onClick={() => updateStatus(r.id, 'UNDER_REVIEW')}>
                      Mark Under Review
                    </button>
                  )}
                  {['SUBMITTED', 'UNDER_REVIEW', 'AWAITING_CUSTOMER_APPROVAL'].includes(r.status) && (
                    <button className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1" onClick={() => setQuoteTarget(r)}>
                      <FiDollarSign size={13} /> Send Quotation
                    </button>
                  )}
                  {r.status === 'APPROVED' && (
                    <button className="btn btn-sm btn-success d-inline-flex align-items-center gap-1" onClick={() => convertToProduction(r)}>
                      <FiPlay size={13} /> Start Production Order
                    </button>
                  )}
                </div>
              </div>

              <p className="small mb-2">{r.designDescription}</p>
              <div className="small text-muted mb-2">
                Fabric: <strong>{r.fabricPreference || 'Unspecified'}</strong> &bull; Sizes: <strong>{r.sizes}</strong> &bull; Colors: <strong>{r.colors}</strong>
                {r.preferredDeliveryDate && <> &bull; Target Date: <strong>{new Date(r.preferredDeliveryDate).toLocaleDateString()}</strong></>}
              </div>

              {r.referenceImages?.length > 0 && (
                <div className="d-flex gap-2 mb-2 flex-wrap">
                  {r.referenceImages.map((img) => (
                    <a key={img.id} href={img.url} target="_blank" rel="noreferrer">
                      <img src={img.url} alt="" style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #ddd' }} />
                    </a>
                  ))}
                </div>
              )}

              {r.quotations?.length > 0 && (
                <div className="mt-2 pt-2 border-top small">
                  {r.quotations.map((q) => (
                    <div key={q.id} className="d-flex justify-content-between">
                      <span>Quotation v{q.version}: ${Number(q.unitCost).toFixed(2)}/unit (Total ${Number(q.totalEstimatedCost).toFixed(2)}, {q.estimatedDays} days)</span>
                      <span className="badge bg-secondary">{q.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {quoteTarget && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="bg-white p-4 rounded shadow" style={{ width: '100%', maxWidth: '460px' }}>
            <h5 className="fw-bold mb-1">Prepare Quotation — {quoteTarget.requestNumber}</h5>
            <p className="small text-muted mb-3">{quoteTarget.productType} &times; {quoteTarget.requestedQuantity} units</p>
            <form onSubmit={sendQuotation}>
              <div className="mb-3">
                <label className="form-label small fw-bold">Unit Cost ($) *</label>
                <input type="number" step="0.01" min="0.01" className="form-control" value={quoteForm.unitCost} onChange={(e) => setQuoteForm({ ...quoteForm, unitCost: Number(e.target.value) })} required />
                <div className="form-text">Estimated Total: ${(quoteForm.unitCost * quoteTarget.requestedQuantity).toFixed(2)}</div>
              </div>
              <div className="mb-3">
                <label className="form-label small fw-bold">Estimated Production Days *</label>
                <input type="number" min="1" className="form-control" value={quoteForm.estimatedDays} onChange={(e) => setQuoteForm({ ...quoteForm, estimatedDays: Number(e.target.value) })} required />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-bold">Cost &amp; Timeline Breakdown</label>
                <textarea rows={3} className="form-control" value={quoteForm.breakdownNotes} onChange={(e) => setQuoteForm({ ...quoteForm, breakdownNotes: e.target.value })} />
              </div>
              <div className="d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setQuoteTarget(null)}>Cancel</button>
                <button type="submit" className="btn text-white" style={{ backgroundColor: 'var(--color-primary)' }}>Send Quotation</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminManufacturing;

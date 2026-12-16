import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiUpload, FiCheck, FiX, FiSliders, FiLock } from 'react-icons/fi';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { api } from '../api/client';

const CustomManufacturing = () => {
  const { isLoggedIn } = useCustomerAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [files, setFiles] = useState([]);

  const [form, setForm] = useState({
    productType: '',
    designDescription: '',
    fabricPreference: '',
    sizes: 'S, M, L, XL',
    colors: '',
    requestedQuantity: 100,
    specifications: '',
    preferredDeliveryDate: '',
    customerNotes: '',
  });

  const loadRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/manufacturing/my');
      setRequests(res.requests || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Custom Manufacturing Requests | TIRAZ';
    if (isLoggedIn) loadRequests();
  }, [isLoggedIn]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) fd.append(k, String(v));
      });
      Array.from(files).forEach((f) => fd.append('referenceImages', f));

      const res = await api.upload('/api/manufacturing', fd);
      setSuccess(`Manufacturing request ${res.request.requestNumber} submitted successfully!`);
      setForm({
        productType: '',
        designDescription: '',
        fabricPreference: '',
        sizes: 'S, M, L, XL',
        colors: '',
        requestedQuantity: 100,
        specifications: '',
        preferredDeliveryDate: '',
        customerNotes: '',
      });
      setFiles([]);
      loadRequests();
    } catch (err) {
      setError(err.message || 'Failed to submit manufacturing request.');
    } finally {
      setSubmitting(false);
    }
  };

  const respondQuotation = async (requestId, quotationId, action) => {
    try {
      await api.post(`/api/manufacturing/${requestId}/quotations/${quotationId}/respond`, {
        action,
        comment: action === 'ACCEPT' ? 'Approved by customer via portal' : 'Declined by customer',
      });
      loadRequests();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main style={{ paddingTop: '80px', minHeight: '100vh', backgroundColor: '#FAF9F6' }}>
      <section style={{ backgroundColor: '#1A0303', padding: '3.5rem 0 2.5rem' }}>
        <div className="container">
          <span style={{ color: 'var(--color-accent1)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Bespoke OEM / Private Label Production
          </span>
          <h1 className="font-sans fw-bold text-white mb-1 mt-1" style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)' }}>
            CUSTOM MANUFACTURING <span className="editorial-italic" style={{ color: 'var(--color-accent1)' }}>Requests</span>
          </h1>
          <p className="text-white-50 mb-0" style={{ maxWidth: '620px' }}>
            Submit your garment design brief and reference images directly to our factory production planners. Receive formal quotations, approve timelines, and track production stages.
          </p>
        </div>
      </section>

      <section className="py-5">
        <div className="container">
          {!isLoggedIn ? (
            <div className="bg-white p-5 rounded border shadow-sm text-center mx-auto" style={{ maxWidth: '520px' }}>
              <FiLock size={36} color="var(--color-primary)" className="mb-3" />
              <h4 className="font-sans fw-bold mb-2">Sign In to Submit a Manufacturing Request</h4>
              <p className="text-muted mb-4">
                Log in to upload design references, receive quotations, and monitor production status.
              </p>
              <div className="d-flex justify-content-center gap-3">
                <Link to="/login" className="btn text-white px-4 py-2" style={{ backgroundColor: 'var(--color-primary)' }}>
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-outline-dark px-4 py-2">
                  Register
                </Link>
              </div>
            </div>
          ) : (
            <div className="row g-4">
              {/* New Request Form */}
              <div className="col-lg-6">
                <div className="bg-white p-4 rounded border shadow-sm" style={{ borderTop: '4px solid var(--color-primary)' }}>
                  <h5 className="font-sans fw-bold mb-3 d-flex align-items-center gap-2">
                    <FiSliders color="var(--color-primary)" /> Submit New Manufacturing Brief
                  </h5>

                  {error && <div className="alert alert-danger py-2">{error}</div>}
                  {success && <div className="alert alert-success py-2">{success}</div>}

                  <form onSubmit={handleSubmit}>
                    <div className="row g-3">
                      <div className="col-md-7">
                        <label className="form-label small fw-bold">Product Type *</label>
                        <input className="form-control" placeholder="e.g., Heavyweight Zip Hoodie, Selvedge Denim Jacket" value={form.productType} onChange={(e) => setForm({ ...form, productType: e.target.value })} required />
                      </div>
                      <div className="col-md-5">
                        <label className="form-label small fw-bold">Quantity (Units) *</label>
                        <input type="number" min="1" className="form-control" value={form.requestedQuantity} onChange={(e) => setForm({ ...form, requestedQuantity: e.target.value })} required />
                      </div>
                      <div className="col-12">
                        <label className="form-label small fw-bold">Design Description *</label>
                        <textarea rows={3} className="form-control" placeholder="Describe silhouette, stitching, branding/embroidery, fit..." value={form.designDescription} onChange={(e) => setForm({ ...form, designDescription: e.target.value })} required />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-bold">Fabric / Material Preference</label>
                        <input className="form-control" placeholder="e.g., 420gsm Organic French Terry" value={form.fabricPreference} onChange={(e) => setForm({ ...form, fabricPreference: e.target.value })} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-bold">Preferred Delivery Date</label>
                        <input type="date" className="form-control" value={form.preferredDeliveryDate} onChange={(e) => setForm({ ...form, preferredDeliveryDate: e.target.value })} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-bold">Sizes *</label>
                        <input className="form-control" placeholder="S, M, L, XL" value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} required />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-bold">Colors *</label>
                        <input className="form-control" placeholder="Midnight Navy, Forest Green" value={form.colors} onChange={(e) => setForm({ ...form, colors: e.target.value })} required />
                      </div>
                      <div className="col-12">
                        <label className="form-label small fw-bold">Additional Specifications</label>
                        <textarea rows={2} className="form-control" placeholder="Custom woven labels, hangtags, packaging requirements..." value={form.specifications} onChange={(e) => setForm({ ...form, specifications: e.target.value })} />
                      </div>
                      <div className="col-12">
                        <label className="form-label small fw-bold d-flex align-items-center gap-1">
                          <FiUpload size={14} /> Reference Images (JPEG/PNG/WEBP, up to 6)
                        </label>
                        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="form-control" onChange={(e) => setFiles(e.target.files)} />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn w-100 text-white font-sans fw-bold text-uppercase py-3 mt-4"
                      style={{ backgroundColor: 'var(--color-primary)', fontSize: '0.82rem', letterSpacing: '0.08em' }}
                    >
                      {submitting ? 'Uploading & Submitting...' : 'Submit Manufacturing Request'}
                    </button>
                  </form>
                </div>
              </div>

              {/* My Submitted Requests */}
              <div className="col-lg-6">
                <h5 className="font-sans fw-bold mb-3">My Manufacturing Requests ({requests.length})</h5>
                {loading ? (
                  <div className="text-muted">Loading requests...</div>
                ) : requests.length === 0 ? (
                  <div className="bg-white p-4 rounded border text-muted">
                    You have not submitted any custom manufacturing requests yet.
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {requests.map((reqItem) => (
                      <div key={reqItem.id} className="bg-white p-4 rounded border shadow-sm">
                        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                          <div>
                            <span className="font-monospace fw-bold small" style={{ color: 'var(--color-primary)' }}>
                              {reqItem.requestNumber}
                            </span>
                            <h6 className="font-sans fw-bold mb-0">{reqItem.productType}</h6>
                          </div>
                          <span className="badge bg-dark">{reqItem.status.replace(/_/g, ' ')}</span>
                        </div>
                        <p className="small text-muted mb-2">{reqItem.designDescription}</p>
                        <div className="small mb-2">
                          <strong>Qty:</strong> {reqItem.requestedQuantity} &bull; <strong>Sizes:</strong> {reqItem.sizes} &bull; <strong>Colors:</strong> {reqItem.colors}
                        </div>

                        {reqItem.referenceImages?.length > 0 && (
                          <div className="d-flex gap-2 flex-wrap mb-2">
                            {reqItem.referenceImages.map((img) => (
                              <a key={img.id} href={img.url} target="_blank" rel="noreferrer">
                                <img src={img.url} alt="" style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #ddd' }} />
                              </a>
                            ))}
                          </div>
                        )}

                        {reqItem.adminNotes && (
                          <div className="p-2 rounded mb-2 small" style={{ backgroundColor: '#FAF9F6', borderLeft: '3px solid var(--color-primary)' }}>
                            <strong>Factory Response:</strong> {reqItem.adminNotes}
                          </div>
                        )}

                        {/* Quotations */}
                        {reqItem.quotations?.map((q) => (
                          <div key={q.id} className="p-3 rounded mt-2 border" style={{ backgroundColor: '#fdfcfb' }}>
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <strong className="small">Quotation v{q.version}</strong>
                              <span className="badge bg-secondary">{q.status}</span>
                            </div>
                            <div className="small">
                              Unit Cost: <strong>${Number(q.unitCost).toFixed(2)}</strong> &bull; Total: <strong>${Number(q.totalEstimatedCost).toFixed(2)}</strong> &bull; Lead Time: <strong>{q.estimatedDays} days</strong>
                            </div>
                            {q.breakdownNotes && <div className="small text-muted mt-1">{q.breakdownNotes}</div>}
                            {q.status === 'SENT' && (
                              <div className="d-flex gap-2 mt-2">
                                <button
                                  onClick={() => respondQuotation(reqItem.id, q.id, 'ACCEPT')}
                                  className="btn btn-sm btn-success d-inline-flex align-items-center gap-1"
                                >
                                  <FiCheck size={13} /> Approve Quotation
                                </button>
                                <button
                                  onClick={() => respondQuotation(reqItem.id, q.id, 'REJECT')}
                                  className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                                >
                                  <FiX size={13} /> Decline
                                </button>
                              </div>
                            )}
                          </div>
                        ))}

                        {/* Linked Production Progress */}
                        {reqItem.productionOrders?.length > 0 && (
                          <div className="mt-2 pt-2 border-top small">
                            {reqItem.productionOrders.map((po) => (
                              <div key={po.id} className="d-flex justify-content-between">
                                <span>Production <strong>{po.productionNumber}</strong>: {po.currentStage.replace(/_/g, ' ')}</span>
                                <span>{po.completedQuantity}/{po.targetQuantity} units</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default CustomManufacturing;

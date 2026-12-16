import React, { useState, useEffect, useCallback } from 'react';
import { FiPlus, FiArchive, FiUpload, FiLayers } from 'react-icons/fi';
import { api } from '../../api/client';
import { resolveMediaUrl } from '../../utils/productImages';

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [variantProduct, setVariantProduct] = useState(null);

  const [form, setForm] = useState({
    name: '',
    skuPrefix: '',
    categoryId: '',
    material: '',
    baseCostPrice: 20,
    baseSellingPrice: 55,
    description: '',
    featured: false,
  });

  const [varForm, setVarForm] = useState({
    sku: '',
    size: 'M',
    color: 'Black',
    costPrice: 20,
    sellingPrice: 55,
    initialStock: 25,
    minStockLevel: 10,
  });

  const fetchCatalog = useCallback(async () => {
    const [pRes, cRes] = await Promise.all([
      api.get('/api/products?includeArchived=false'),
      api.get('/api/products/categories'),
    ]);
    return {
      products: pRes.products || [],
      categories: cRes.categories || [],
    };
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchCatalog();
      setProducts(data.products);
      setCategories(data.categories);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchCatalog()
      .then((data) => {
        if (!active) return;
        setProducts(data.products);
        setCategories(data.categories);
        if (data.categories[0]) {
          setForm((f) => (f.categoryId ? f : { ...f, categoryId: data.categories[0].id }));
        }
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
  }, [fetchCatalog]);

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/products', form);
      setShowCreate(false);
      setForm({
        name: '',
        skuPrefix: '',
        categoryId: categories[0]?.id || '',
        material: '',
        baseCostPrice: 20,
        baseSellingPrice: 55,
        description: '',
        featured: false,
      });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddVariant = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/api/products/${variantProduct.id}/variants`, varForm);
      setVariantProduct(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUploadImage = async (productId, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('images', file);
    try {
      await api.upload(`/api/products/${productId}/images`, fd);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleFeatured = async (p) => {
    await api.patch(`/api/products/${p.id}`, { featured: !p.featured });
    load();
  };

  const handleArchive = async (p) => {
    if (!window.confirm(`Archive "${p.name}"? Existing order history will be preserved.`)) return;
    await api.delete(`/api/products/${p.id}`);
    load();
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1">Product &amp; Variant Management</h4>
          <p className="text-muted small mb-0">Manage catalog items, sellable size/color variants, pricing, and warehouse links.</p>
        </div>
        <button className="btn text-white btn-sm px-3 py-2 d-inline-flex align-items-center gap-1" style={{ backgroundColor: 'var(--color-primary)' }} onClick={() => setShowCreate(true)}>
          <FiPlus /> New Product
        </button>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="bg-white rounded border shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover table-sm align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Product</th>
                <th>SKU Prefix</th>
                <th>Category</th>
                <th className="text-end">Cost / Sell</th>
                <th className="text-end">Variants</th>
                <th className="text-end">Available Stock</th>
                <th>Featured</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-4 text-muted">Loading products...</td></tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <img src={resolveMediaUrl(p.imageUrl)} alt="" style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                        <div>
                          <div className="fw-semibold small">{p.name}</div>
                          <div className="text-muted" style={{ fontSize: '0.72rem' }}>{p.material || 'Factory Standard'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="font-monospace small">{p.skuPrefix}</td>
                    <td className="small">{p.categoryName}</td>
                    <td className="text-end small">${p.baseCostPrice.toFixed(2)} / <strong>${p.baseSellingPrice.toFixed(2)}</strong></td>
                    <td className="text-end small">{p.variants?.length || 0}</td>
                    <td className="text-end fw-bold">{p.totalAvailableStock}</td>
                    <td>
                      <button
                        className={`btn btn-sm ${p.featured ? 'btn-warning' : 'btn-outline-secondary'}`}
                        style={{ fontSize: '0.7rem' }}
                        onClick={() => toggleFeatured(p)}
                      >
                        {p.featured ? 'Featured' : 'Standard'}
                      </button>
                    </td>
                    <td className="text-end">
                      <div className="btn-group btn-group-sm">
                        <button
                          className="btn btn-outline-dark"
                          title="Add Variant"
                          onClick={() => {
                            setVariantProduct(p);
                            setVarForm({
                              sku: `${p.skuPrefix}-L-BLK`,
                              size: 'L',
                              color: 'Black',
                              costPrice: p.baseCostPrice,
                              sellingPrice: p.baseSellingPrice,
                              initialStock: 20,
                              minStockLevel: 10,
                            });
                          }}
                        >
                          <FiLayers size={13} /> +Var
                        </button>
                        <label className="btn btn-outline-primary mb-0" title="Upload Image" style={{ cursor: 'pointer' }}>
                          <FiUpload size={13} />
                          <input type="file" hidden accept="image/*" onChange={(e) => handleUploadImage(p.id, e.target.files?.[0])} />
                        </label>
                        <button className="btn btn-outline-danger" title="Archive" onClick={() => handleArchive(p)}>
                          <FiArchive size={13} />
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

      {/* Create Product Modal */}
      {showCreate && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="bg-white p-4 rounded shadow" style={{ width: '100%', maxWidth: '540px' }}>
            <h5 className="fw-bold mb-3">Create New Product</h5>
            <form onSubmit={handleCreateProduct}>
              <div className="row g-3">
                <div className="col-md-7">
                  <label className="form-label small fw-bold">Product Name *</label>
                  <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="col-md-5">
                  <label className="form-label small fw-bold">SKU Prefix *</label>
                  <input className="form-control" placeholder="Z7-NEW-01" value={form.skuPrefix} onChange={(e) => setForm({ ...form, skuPrefix: e.target.value })} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-bold">Category *</label>
                  <select className="form-select" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })} required>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-bold">Material</label>
                  <input className="form-control" placeholder="100% Organic Cotton" value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-bold">Cost Price ($) *</label>
                  <input type="number" step="0.01" className="form-control" value={form.baseCostPrice} onChange={(e) => setForm({ ...form, baseCostPrice: Number(e.target.value) })} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-bold">Selling Price ($) *</label>
                  <input type="number" step="0.01" className="form-control" value={form.baseSellingPrice} onChange={(e) => setForm({ ...form, baseSellingPrice: Number(e.target.value) })} required />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-bold">Description *</label>
                  <textarea rows={3} className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn text-white" style={{ backgroundColor: 'var(--color-primary)' }}>Create Product</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Variant Modal */}
      {variantProduct && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="bg-white p-4 rounded shadow" style={{ width: '100%', maxWidth: '480px' }}>
            <h5 className="fw-bold mb-1">Add Sellable Variant</h5>
            <p className="small text-muted mb-3">{variantProduct.name}</p>
            <form onSubmit={handleAddVariant}>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label small fw-bold">Variant SKU *</label>
                  <input className="form-control" value={varForm.sku} onChange={(e) => setVarForm({ ...varForm, sku: e.target.value })} required />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Size *</label>
                  <input className="form-control" value={varForm.size} onChange={(e) => setVarForm({ ...varForm, size: e.target.value })} required />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Color *</label>
                  <input className="form-control" value={varForm.color} onChange={(e) => setVarForm({ ...varForm, color: e.target.value })} required />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Cost ($)</label>
                  <input type="number" step="0.01" className="form-control" value={varForm.costPrice} onChange={(e) => setVarForm({ ...varForm, costPrice: Number(e.target.value) })} required />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Selling Price ($)</label>
                  <input type="number" step="0.01" className="form-control" value={varForm.sellingPrice} onChange={(e) => setVarForm({ ...varForm, sellingPrice: Number(e.target.value) })} required />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Initial Stock</label>
                  <input type="number" min="0" className="form-control" value={varForm.initialStock} onChange={(e) => setVarForm({ ...varForm, initialStock: Number(e.target.value) })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-bold">Min Stock Level</label>
                  <input type="number" min="0" className="form-control" value={varForm.minStockLevel} onChange={(e) => setVarForm({ ...varForm, minStockLevel: Number(e.target.value) })} />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setVariantProduct(null)}>Cancel</button>
                <button type="submit" className="btn btn-dark">Save Variant</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiArrowRight, FiShoppingBag, FiCheck, FiPackage, FiSliders } from 'react-icons/fi';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';
import { resolveMediaUrl } from '../utils/productImages';

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [activeImage, setActiveImage] = useState('');
  const [qty, setQty] = useState(1);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/api/products/${id}`);
        if (!active) return;
        const p = res.product;
        setProduct(p);
        setActiveImage(resolveMediaUrl(p.imageUrl || p.images?.[0]?.url));
        const firstInStock =
          p.variants?.find((v) => (v.inventory?.availableStock || 0) > 0) || p.variants?.[0];
        if (firstInStock) {
          setSelectedSize(firstInStock.size);
          setSelectedColor(firstInStock.color);
        }
        const relRes = await api.get(`/api/products?category=${encodeURIComponent(p.categoryName)}`);
        if (active) {
          setRelated((relRes.products || []).filter((item) => item.id !== p.id).slice(0, 4));
        }
      } catch {
        if (active) setProduct(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [id]);

  const sizes = useMemo(() => [...new Set((product?.variants || []).map((v) => v.size))], [product]);
  const colors = useMemo(() => [...new Set((product?.variants || []).map((v) => v.color))], [product]);

  const activeVariant = useMemo(() => {
    if (!product?.variants) return null;
    return (
      product.variants.find((v) => v.size === selectedSize && v.color === selectedColor) ||
      product.variants.find((v) => v.size === selectedSize) ||
      product.variants[0] ||
      null
    );
  }, [product, selectedSize, selectedColor]);

  const availableStock = activeVariant?.inventory?.availableStock ?? 0;

  useEffect(() => {
    if (qty > Math.max(1, availableStock)) {
      setQty(Math.max(1, availableStock));
    }
  }, [availableStock, qty]);

  const handleAddToCart = () => {
    const res = addItem(product, activeVariant, qty);
    if (res.ok) {
      setFeedback({ type: 'success', text: `${qty} × ${product.name} (${activeVariant.size} / ${activeVariant.color}) added to cart.` });
    } else {
      setFeedback({ type: 'error', text: res.error });
    }
  };

  if (loading) {
    return (
      <main style={{ paddingTop: '110px', minHeight: '70vh', backgroundColor: '#FAF9F6' }}>
        <div className="container py-5 text-center text-muted">Loading product specifications &amp; live inventory...</div>
      </main>
    );
  }

  if (!product) {
    return (
      <main style={{ paddingTop: '80px', minHeight: '60vh', backgroundColor: '#FAF9F6' }}>
        <section style={{ padding: '8rem 1rem', textAlign: 'center' }}>
          <div className="container">
            <h1 className="font-sans fw-bold mb-3">Product Not Found</h1>
            <p className="text-muted mb-4">This product does not exist or has been archived.</p>
            <Link to="/shop" className="btn text-white px-4 py-2" style={{ backgroundColor: 'var(--color-dark)' }}>
              Back to Shop <FiArrowRight className="ms-1" />
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const gallery = product.images?.length
    ? product.images.map((img) => resolveMediaUrl(img.url))
    : [resolveMediaUrl(product.imageUrl)];

  return (
    <main style={{ paddingTop: '80px', backgroundColor: '#FAF9F6' }}>
      {/* Breadcrumb */}
      <div style={{ backgroundColor: '#fff', padding: '1rem 0', borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
        <div className="container d-flex align-items-center gap-2" style={{ fontSize: '0.78rem', fontFamily: 'var(--font-sans)', color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          <Link to="/" style={{ color: '#888', textDecoration: 'none' }}>Home</Link>
          <span>/</span>
          <Link to="/shop" style={{ color: '#888', textDecoration: 'none' }}>Shop</Link>
          <span>/</span>
          <Link to={`/shop?category=${encodeURIComponent(product.categoryName)}`} style={{ color: '#888', textDecoration: 'none' }}>
            {product.categoryName}
          </Link>
          <span>/</span>
          <span style={{ color: 'var(--color-dark)', fontWeight: 700 }}>{product.name}</span>
        </div>
      </div>

      {/* Main Details */}
      <section style={{ padding: '4rem 0' }}>
        <div className="container">
          <div className="row gy-5 align-items-start">
            {/* Gallery */}
            <div className="col-lg-6">
              <div style={{ position: 'relative', overflow: 'hidden', borderRadius: '8px', backgroundColor: '#fff' }} className="shadow-sm">
                <img
                  src={activeImage || gallery[0]}
                  alt={product.name}
                  className="product-detail-image"
                  style={{ width: '100%', height: '560px', objectFit: 'cover', display: 'block' }}
                />
                {product.featured && (
                  <span className="badge font-sans text-uppercase" style={{ position: 'absolute', top: '1rem', left: '1rem', backgroundColor: 'var(--color-primary)', color: '#fff', padding: '0.45rem 0.85rem' }}>
                    Featured
                  </span>
                )}
              </div>
              {gallery.length > 1 && (
                <div className="d-flex gap-2 mt-3 flex-wrap">
                  {gallery.map((src, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveImage(src)}
                      style={{
                        width: '76px', height: '76px', padding: 0, borderRadius: '4px', overflow: 'hidden',
                        border: activeImage === src ? '2px solid var(--color-primary)' : '1px solid rgba(0,0,0,0.1)',
                        cursor: 'pointer',
                      }}
                    >
                      <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Info & Variant Selector */}
            <div className="col-lg-6 ps-lg-5">
              <button
                onClick={() => navigate(-1)}
                className="d-inline-flex align-items-center text-decoration-none font-sans fw-bold text-uppercase mb-3 border-0 bg-transparent"
                style={{ fontSize: '0.78rem', color: '#777', padding: 0, gap: '0.4rem' }}
              >
                <FiArrowLeft size={14} /> Back
              </button>

              <div className="d-flex align-items-center gap-2 mb-2">
                <span style={{ color: 'var(--color-primary)', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  {product.categoryName}
                </span>
                {activeVariant && (
                  <span className="badge bg-light text-dark border" style={{ fontFamily: 'monospace', fontSize: '0.72rem' }}>
                    SKU: {activeVariant.sku}
                  </span>
                )}
              </div>

              <h1 style={{ fontFamily: 'var(--font-sans)', fontWeight: 800, fontSize: 'clamp(1.9rem, 3.6vw, 2.7rem)', color: 'var(--color-dark)', marginBottom: '0.75rem' }}>
                {product.name}
              </h1>

              <div className="d-flex align-items-center gap-3 mb-3">
                <span style={{ fontFamily: 'var(--font-sans)', fontWeight: 800, fontSize: '1.8rem', color: 'var(--color-primary)' }}>
                  ${Number(activeVariant?.sellingPrice ?? product.baseSellingPrice).toFixed(2)}
                </span>
                <span
                  className="badge px-3 py-2"
                  style={{
                    backgroundColor: availableStock > 10 ? '#dcfce7' : availableStock > 0 ? '#fef3c7' : '#fee2e2',
                    color: availableStock > 10 ? '#166534' : availableStock > 0 ? '#92400e' : '#991b1b',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                  }}
                >
                  <FiPackage size={12} className="me-1" />
                  {availableStock > 0 ? `${availableStock} units available in warehouse` : 'Currently Out of Stock'}
                </span>
              </div>

              <p style={{ color: '#555', lineHeight: 1.75, fontSize: '0.98rem', marginBottom: '1.75rem' }}>
                {product.description}
              </p>

              {/* Size Selector */}
              {sizes.length > 0 && (
                <div className="mb-3">
                  <label className="font-sans fw-bold text-uppercase d-block mb-2" style={{ fontSize: '0.75rem', letterSpacing: '0.08em', color: '#555' }}>
                    Size: <span className="text-dark">{selectedSize}</span>
                  </label>
                  <div className="d-flex flex-wrap gap-2">
                    {sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        style={{
                          minWidth: '48px', padding: '0.5rem 0.9rem',
                          border: selectedSize === s ? '2px solid var(--color-primary)' : '1px solid rgba(0,0,0,0.16)',
                          backgroundColor: selectedSize === s ? 'var(--color-primary)' : '#fff',
                          color: selectedSize === s ? '#fff' : 'var(--color-dark)',
                          fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '0.85rem',
                          cursor: 'pointer', borderRadius: '4px',
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Color Selector */}
              {colors.length > 0 && (
                <div className="mb-4">
                  <label className="font-sans fw-bold text-uppercase d-block mb-2" style={{ fontSize: '0.75rem', letterSpacing: '0.08em', color: '#555' }}>
                    Color: <span className="text-dark">{selectedColor}</span>
                  </label>
                  <div className="d-flex flex-wrap gap-2">
                    {colors.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        style={{
                          padding: '0.5rem 1rem',
                          border: selectedColor === c ? '2px solid var(--color-dark)' : '1px solid rgba(0,0,0,0.16)',
                          backgroundColor: selectedColor === c ? 'var(--color-dark)' : '#fff',
                          color: selectedColor === c ? '#fff' : 'var(--color-dark)',
                          fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '0.85rem',
                          cursor: 'pointer', borderRadius: '4px',
                        }}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity & Add to Cart */}
              <div className="d-flex align-items-center gap-3 flex-wrap mb-3">
                <div style={{ display: 'flex', alignItems: 'center', border: '1px solid rgba(0,0,0,0.16)', backgroundColor: '#fff', borderRadius: '4px' }}>
                  <button
                    type="button"
                    disabled={availableStock <= 0 || qty <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    style={{ width: '42px', height: '44px', border: 'none', background: 'none', cursor: 'pointer', fontSize: '1.1rem' }}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span style={{ width: '48px', textAlign: 'center', fontFamily: 'var(--font-sans)', fontWeight: 700 }}>
                    {qty}
                  </span>
                  <button
                    type="button"
                    disabled={availableStock <= 0 || qty >= availableStock}
                    onClick={() => setQty((q) => Math.min(availableStock, q + 1))}
                    style={{ width: '42px', height: '44px', border: 'none', background: 'none', cursor: 'pointer', fontSize: '1.1rem' }}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={availableStock <= 0}
                  onClick={handleAddToCart}
                  className="d-inline-flex align-items-center text-white font-sans fw-bold text-uppercase px-4 py-3 border-0"
                  style={{
                    backgroundColor: availableStock > 0 ? 'var(--color-primary)' : '#aaa',
                    cursor: availableStock > 0 ? 'pointer' : 'not-allowed',
                    fontSize: '0.82rem', letterSpacing: '0.08em', gap: '0.5rem', borderRadius: '4px',
                  }}
                >
                  <FiShoppingBag size={16} />
                  {availableStock > 0 ? 'Add to Cart' : 'Out of Stock'}
                </button>

                <Link
                  to="/custom-manufacturing"
                  className="d-inline-flex align-items-center text-dark text-decoration-none font-sans fw-bold text-uppercase px-4 py-3"
                  style={{ border: '1px solid rgba(0,0,0,0.2)', fontSize: '0.8rem', letterSpacing: '0.07em', gap: '0.45rem', borderRadius: '4px', backgroundColor: '#fff' }}
                >
                  <FiSliders size={14} /> Custom Order
                </Link>
              </div>

              {feedback && (
                <div
                  className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-danger'} d-flex align-items-center justify-content-between py-2 px-3 mt-3`}
                  role="alert"
                >
                  <span style={{ fontSize: '0.88rem' }}>
                    {feedback.type === 'success' && <FiCheck className="me-1" />}
                    {feedback.text}
                  </span>
                  {feedback.type === 'success' && (
                    <Link to="/cart" className="fw-bold text-decoration-none ms-3" style={{ color: 'var(--color-primary)', fontSize: '0.8rem' }}>
                      View Cart →
                    </Link>
                  )}
                </div>
              )}

              {/* Specifications Table */}
              <div className="mt-4 pt-3" style={{ borderTop: '1px solid rgba(0,0,0,0.08)' }}>
                <h6 className="font-sans fw-bold text-uppercase mb-3" style={{ fontSize: '0.78rem', letterSpacing: '0.1em' }}>
                  Factory Specifications
                </h6>
                <div className="bg-white p-3 rounded border">
                  {[
                    { label: 'Material', value: activeVariant?.material || product.material || 'Premium Factory Grade' },
                    { label: 'Warehouse Location', value: activeVariant?.inventory?.warehouse?.name ? `${activeVariant.inventory.warehouse.name} (${activeVariant.inventory.locationCode})` : 'Main Warehouse' },
                    { label: 'Quality Standard', value: 'AQL 1.5 Export Grade Inspected' },
                    { label: 'Dispatch', value: 'Ships directly from TIRAZ Factory' },
                  ].map((row) => (
                    <div key={row.label} className="d-flex justify-content-between py-2 border-bottom" style={{ fontSize: '0.88rem' }}>
                      <span className="text-muted">{row.label}</span>
                      <span className="fw-semibold text-dark text-end">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section style={{ padding: '4rem 0', backgroundColor: '#fff', borderTop: '1px solid rgba(0,0,0,0.06)' }}>
          <div className="container">
            <h2 className="font-sans fw-bold mb-4" style={{ fontSize: '1.6rem' }}>Related Warehouse Products</h2>
            <div className="row g-4">
              {related.map((p) => (
                <div className="col-lg-3 col-md-6" key={p.id}>
                  <Link to={`/product/${p.id}`} className="text-decoration-none d-block group-hover-zoom">
                    <div style={{ overflow: 'hidden', borderRadius: '6px', marginBottom: '0.75rem' }}>
                      <img src={resolveMediaUrl(p.imageUrl)} alt={p.name} style={{ width: '100%', height: '240px', objectFit: 'cover' }} />
                    </div>
                    <div className="d-flex justify-content-between align-items-center">
                      <h6 className="font-sans fw-bold text-dark mb-0">{p.name}</h6>
                      <span className="fw-bold" style={{ color: 'var(--color-primary)' }}>${Number(p.baseSellingPrice).toFixed(2)}</span>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
};

export default ProductDetails;

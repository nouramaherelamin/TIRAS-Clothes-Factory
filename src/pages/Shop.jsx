import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiSearch, FiArrowRight, FiFilter, FiX } from 'react-icons/fi';
import { api } from '../api/client';
import { resolveMediaUrl } from '../utils/productImages';

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(['All']);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);

  useEffect(() => {
    document.title = 'Shop Ready-to-Ship Inventory | TIRAZ';
    return () => { document.title = 'TIRAZ | Factory Inventory & Direct Sales Platform'; };
  }, []);

  useEffect(() => {
    setCategory(searchParams.get('category') || 'All');
    setSearch(searchParams.get('search') || '');
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [prodRes, catRes] = await Promise.all([
          api.get('/api/products'),
          api.get('/api/products/categories'),
        ]);
        if (!active) return;
        setProducts(prodRes.products || []);
        setCategories(['All', ...(catRes.categories || []).map((c) => c.name)]);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load products.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, []);

  const allSizes = useMemo(
    () => [...new Set(products.flatMap((p) => p.sizes || []))],
    [products]
  );

  const allColors = useMemo(
    () => [...new Set(products.flatMap((p) => p.colors || []))],
    [products]
  );

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (category !== 'All' && p.categoryName !== category) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          (p.material || '').toLowerCase().includes(q) ||
          p.skuPrefix.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (selectedSize && !(p.sizes || []).includes(selectedSize)) return false;
      if (selectedColor && !(p.colors || []).includes(selectedColor)) return false;
      if (maxPrice && Number(p.baseSellingPrice) > Number(maxPrice)) return false;
      if (inStockOnly && !p.inStock) return false;
      return true;
    });
  }, [products, category, search, selectedSize, selectedColor, maxPrice, inStockOnly]);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    if (cat === 'All') setSearchParams({});
    else setSearchParams({ category: cat });
  };

  const clearFilters = () => {
    setCategory('All');
    setSearch('');
    setSelectedSize('');
    setSelectedColor('');
    setMaxPrice('');
    setInStockOnly(false);
    setSearchParams({});
  };

  const hasActiveFilters =
    category !== 'All' || search.trim() || selectedSize || selectedColor || maxPrice || inStockOnly;

  return (
    <main style={{ paddingTop: '80px', backgroundColor: '#FAF9F6', minHeight: '100vh' }}>
      {/* Header */}
      <section style={{ backgroundColor: '#FAF9F6', padding: '4.5rem 0 3rem' }}>
        <div className="container">
          <div className="row align-items-end gy-3">
            <div className="col-lg-8">
              <span className="d-inline-flex align-items-center mb-2" style={{ color: 'var(--color-primary)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                Direct Factory Warehouse Stock
              </span>
              <h1 className="mb-1 font-sans text-dark" style={{ fontWeight: 800, letterSpacing: '-0.03em', fontSize: 'clamp(2.4rem, 5vw, 3.8rem)', lineHeight: 1.02 }}>
                SHOP READY-TO-SHIP <span className="editorial-italic" style={{ color: 'var(--color-primary)' }}>Collections</span>
              </h1>
              <p className="mb-0" style={{ color: '#666', maxWidth: '580px', fontSize: '0.98rem' }}>
                Order finished garments directly from TIRAZ inventory with live warehouse stock visibility, or submit a custom production brief.
              </p>
            </div>
            <div className="col-lg-4 d-flex justify-content-lg-end">
              <Link
                to="/custom-manufacturing"
                className="d-inline-flex align-items-center text-white text-decoration-none font-sans fw-bold text-uppercase px-4 py-3"
                style={{ backgroundColor: 'var(--color-dark)', fontSize: '0.78rem', letterSpacing: '0.08em', gap: '0.5rem' }}
              >
                Custom Manufacturing <FiArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section style={{ backgroundColor: '#FFFFFF', borderTop: '1px solid rgba(0,0,0,0.06)', borderBottom: '1px solid rgba(0,0,0,0.06)', position: 'sticky', top: '64px', zIndex: 100 }}>
        <div className="container">
          {/* Category Tabs Row — full width so no category label is ever clipped */}
          <div style={{ display: 'flex', gap: '0.35rem', overflowX: 'auto', scrollbarWidth: 'none', borderBottom: '1px solid rgba(0,0,0,0.06)', paddingTop: '0.35rem' }}>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                style={{
                  padding: '0.65rem 1rem',
                  border: 'none',
                  borderBottom: `2px solid ${category === cat ? 'var(--color-primary)' : 'transparent'}`,
                  backgroundColor: 'transparent',
                  fontFamily: 'var(--font-sans)',
                  fontWeight: category === cat ? 700 : 500,
                  fontSize: '0.78rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: category === cat ? 'var(--color-primary)' : '#666',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search & Attribute Filters Row */}
          <div className="d-flex flex-wrap align-items-center gap-2 py-3">
              <div style={{ position: 'relative', minWidth: '210px', flex: '1 1 200px' }}>
                <FiSearch size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
                <input
                  type="text"
                  placeholder="Search name, SKU, fabric..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    width: '100%', padding: '0.55rem 0.85rem 0.55rem 2.3rem',
                    border: '1px solid rgba(0,0,0,0.12)', backgroundColor: '#FAF9F6',
                    fontSize: '0.85rem', borderRadius: '4px', color: 'var(--color-dark)',
                  }}
                />
              </div>

              <select
                value={selectedSize}
                onChange={(e) => setSelectedSize(e.target.value)}
                aria-label="Filter by size"
                style={{ padding: '0.55rem 0.75rem', border: '1px solid rgba(0,0,0,0.12)', backgroundColor: '#fff', fontSize: '0.82rem', borderRadius: '4px' }}
              >
                <option value="">All Sizes</option>
                {allSizes.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>

              <select
                value={selectedColor}
                onChange={(e) => setSelectedColor(e.target.value)}
                aria-label="Filter by color"
                style={{ padding: '0.55rem 0.75rem', border: '1px solid rgba(0,0,0,0.12)', backgroundColor: '#fff', fontSize: '0.82rem', borderRadius: '4px' }}
              >
                <option value="">All Colors</option>
                {allColors.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>

              <select
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                aria-label="Filter by max price"
                style={{ padding: '0.55rem 0.75rem', border: '1px solid rgba(0,0,0,0.12)', backgroundColor: '#fff', fontSize: '0.82rem', borderRadius: '4px' }}
              >
                <option value="">Any Price</option>
                <option value="50">Under $50</option>
                <option value="100">Under $100</option>
                <option value="200">Under $200</option>
                <option value="300">Under $300</option>
              </select>

              <label className="d-flex align-items-center gap-1 mb-0" style={{ fontSize: '0.82rem', cursor: 'pointer', padding: '0.45rem 0.6rem', backgroundColor: inStockOnly ? 'rgba(82,12,11,0.08)' : '#FAF9F6', borderRadius: '4px' }}>
                <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
                <span>In Stock</span>
              </label>

              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                  style={{ fontSize: '0.78rem' }}
                >
                  <FiX size={13} /> Reset
                </button>
              )}
          </div>
        </div>
      </section>

      {/* Product Grid */}
      <section style={{ padding: '3rem 0 6rem' }}>
        <div className="container">
          <div className="d-flex align-items-center justify-content-between mb-4">
            <p className="font-sans fw-bold mb-0" style={{ fontSize: '0.8rem', color: '#777', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              <FiFilter size={13} className="me-1" />
              {loading ? 'Loading inventory...' : `${filtered.length} product${filtered.length !== 1 ? 's' : ''} found`}
            </p>
          </div>

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <div className="row g-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div className="col-xl-3 col-lg-4 col-md-6" key={i}>
                  <div style={{ backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(0,0,0,0.06)', height: '420px' }}>
                    <div style={{ height: '270px', backgroundColor: '#eee' }} />
                    <div className="p-3">
                      <div style={{ height: '14px', width: '40%', backgroundColor: '#eee', marginBottom: '0.75rem' }} />
                      <div style={{ height: '18px', width: '75%', backgroundColor: '#eee', marginBottom: '0.75rem' }} />
                      <div style={{ height: '14px', width: '55%', backgroundColor: '#eee' }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '5rem 1rem', backgroundColor: '#fff', borderRadius: '8px', border: '1px solid rgba(0,0,0,0.06)' }}>
              <p className="font-sans fw-semibold mb-3" style={{ fontSize: '1.1rem', color: '#555' }}>
                No warehouse products match your current filters.
              </p>
              <button
                onClick={clearFilters}
                className="btn text-white font-sans fw-bold text-uppercase px-4 py-2"
                style={{ backgroundColor: 'var(--color-dark)', fontSize: '0.8rem' }}
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="row g-4">
              {filtered.map((product) => (
                <div className="col-xl-3 col-lg-4 col-md-6 col-12" key={product.id}>
                  <div
                    style={{
                      backgroundColor: '#fff',
                      overflow: 'hidden',
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      borderRadius: '8px',
                      border: '1px solid rgba(0,0,0,0.06)',
                    }}
                    className="shadow-sm group-hover-zoom card-hover-lift"
                  >
                    <div style={{ overflow: 'hidden', position: 'relative', flexShrink: 0 }}>
                      <Link to={`/product/${product.id}`}>
                        <img
                          src={resolveMediaUrl(product.imageUrl)}
                          alt={product.name}
                          style={{ width: '100%', height: '280px', objectFit: 'cover', display: 'block' }}
                        />
                      </Link>
                      {product.featured && (
                        <span
                          className="badge font-sans text-uppercase"
                          style={{
                            position: 'absolute', top: '0.85rem', left: '0.85rem',
                            backgroundColor: 'var(--color-primary)', color: '#fff',
                            fontSize: '0.62rem', fontWeight: 700, padding: '0.35rem 0.65rem', letterSpacing: '0.08em',
                          }}
                        >
                          Featured
                        </span>
                      )}
                      <span
                        className="badge font-sans"
                        style={{
                          position: 'absolute', top: '0.85rem', right: '0.85rem',
                          backgroundColor: product.inStock ? 'rgba(22, 101, 52, 0.92)' : 'rgba(153, 27, 27, 0.92)',
                          color: '#fff', fontSize: '0.65rem', fontWeight: 600, padding: '0.35rem 0.65rem',
                        }}
                      >
                        {product.inStock ? `${product.totalAvailableStock} in stock` : 'Out of Stock'}
                      </span>
                    </div>

                    <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--color-primary)' }}>
                          {product.categoryName}
                        </span>
                        <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.7rem', color: '#888' }}>
                          {product.variants?.length || 0} variant{product.variants?.length !== 1 ? 's' : ''}
                        </span>
                      </div>

                      <Link to={`/product/${product.id}`} className="text-decoration-none">
                        <h4 style={{ fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: '1.05rem', color: 'var(--color-dark)', marginBottom: '0.45rem' }}>
                          {product.name}
                        </h4>
                      </Link>

                      <p style={{ fontSize: '0.85rem', color: '#666', lineHeight: 1.5, flex: 1, marginBottom: '1rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {product.description}
                      </p>

                      <div className="d-flex align-items-center justify-content-between pt-2" style={{ borderTop: '1px solid rgba(0,0,0,0.06)' }}>
                        <span style={{ fontFamily: 'var(--font-sans)', fontWeight: 800, fontSize: '1.15rem', color: 'var(--color-dark)' }}>
                          ${Number(product.baseSellingPrice).toFixed(2)}
                        </span>
                        <Link
                          to={`/product/${product.id}`}
                          className="d-inline-flex align-items-center text-dark text-decoration-none font-sans fw-bold text-uppercase hover-arrow"
                          style={{ fontSize: '0.76rem', letterSpacing: '0.07em' }}
                        >
                          Select Options <FiArrowRight size={13} className="ms-1" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default Shop;

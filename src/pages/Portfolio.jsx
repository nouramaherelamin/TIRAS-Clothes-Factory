import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { resolveMediaUrl } from '../utils/productImages';

const Portfolio = () => {
  const [products, setProducts] = useState([]);
  const [active, setActive] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    api
      .get('/api/products')
      .then((res) => {
        if (mounted) setProducts(res.products || []);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const categories = ['All', ...Array.from(new Set(products.map((p) => p.categoryName)))];
  const visible = active === 'All' ? products : products.filter((p) => p.categoryName === active);

  return (
    <main style={{ paddingTop: '80px', backgroundColor: '#FAF9F6', minHeight: '100vh' }}>
      <section style={{ padding: '5rem 0 3.5rem' }}>
        <div className="container">
          <span className="d-inline-flex align-items-center mb-2" style={{ color: 'var(--color-primary)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Factory Showcase
          </span>
          <h1 className="mb-2 font-sans text-dark" style={{ fontWeight: 800, fontSize: 'clamp(2.6rem, 5.5vw, 4.5rem)', lineHeight: 1 }}>
            OUR WORK &amp; <span className="editorial-italic" style={{ color: 'var(--color-primary)' }}>Collections</span>
          </h1>
          <p style={{ color: '#555', fontSize: '1.05rem', maxWidth: '540px' }}>
            Explore TIRAZ production across garments, denim, formal wear, leather goods, and accessories.
          </p>
        </div>
      </section>

      <section style={{ backgroundColor: '#FFFFFF', borderTop: '1px solid rgba(0,0,0,0.06)', borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
        <div className="container py-3 d-flex gap-2 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActive(cat)}
              className={`btn btn-sm ${active === cat ? 'btn-dark' : 'btn-outline-secondary'}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      <section className="py-5">
        <div className="container">
          {loading ? (
            <div className="py-5 text-center text-muted">Loading portfolio...</div>
          ) : (
            <div className="row g-4">
              {visible.map((p) => (
                <div className="col-lg-4 col-md-6" key={p.id}>
                  <Link to={`/product/${p.id}`} className="text-decoration-none d-block bg-white rounded border shadow-sm overflow-hidden group-hover-zoom card-hover-lift">
                    <img src={resolveMediaUrl(p.imageUrl)} alt={p.name} style={{ width: '100%', height: '320px', objectFit: 'cover', display: 'block' }} />
                    <div className="p-3 d-flex justify-content-between align-items-center">
                      <div>
                        <span className="small text-uppercase fw-bold d-block" style={{ color: 'var(--color-primary)', fontSize: '0.7rem' }}>
                          {p.categoryName}
                        </span>
                        <h6 className="font-sans fw-bold text-dark mb-0">{p.name}</h6>
                      </div>
                      <span className="fw-bold text-dark">${Number(p.baseSellingPrice).toFixed(2)}</span>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default Portfolio;

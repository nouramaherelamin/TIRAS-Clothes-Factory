import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight } from 'react-icons/fi';
import { api } from '../api/client';
import { resolveMediaUrl } from '../utils/productImages';

const Blog = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');

  useEffect(() => {
    let active = true;
    api
      .get('/api/content/blog')
      .then((res) => {
        if (active) setPosts(res.posts || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const categories = ['All', ...Array.from(new Set(posts.map((p) => p.category)))];
  const filtered = activeCategory === 'All' ? posts : posts.filter((p) => p.category === activeCategory);
  const featured = posts[0];

  return (
    <main style={{ paddingTop: '80px', backgroundColor: '#FAF9F6', minHeight: '100vh' }}>
      <section style={{ backgroundColor: '#FAF9F6', padding: '5rem 0 3.5rem' }}>
        <div className="container">
          <span className="d-inline-flex align-items-center mb-2" style={{ color: 'var(--color-primary)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Insights &amp; Stories
          </span>
          <h1 className="mb-2 font-sans text-dark" style={{ fontWeight: 800, fontSize: 'clamp(2.6rem, 5.5vw, 4.5rem)', lineHeight: 1 }}>
            THE Z7 <span className="editorial-italic" style={{ color: 'var(--color-primary)' }}>Journal</span>
          </h1>
          <p style={{ color: '#555', fontSize: '1.05rem', maxWidth: '520px' }}>
            Manufacturing insights, textile innovation, and craftsmanship stories from our production floor.
          </p>
        </div>
      </section>

      {loading ? (
        <div className="container py-5 text-center text-muted">Loading journal articles...</div>
      ) : posts.length === 0 ? (
        <div className="container py-5 text-center text-muted">No articles published yet.</div>
      ) : (
        <>
          {featured && (
            <section style={{ padding: '4rem 0', backgroundColor: '#FFFFFF' }}>
              <div className="container">
                <p className="font-sans fw-bold mb-3 small text-uppercase" style={{ letterSpacing: '0.12em', color: 'var(--color-primary)' }}>
                  Featured Article
                </p>
                <div className="row align-items-center gy-4">
                  <div className="col-lg-7">
                    <div style={{ overflow: 'hidden', borderRadius: '8px' }} className="shadow-sm group-hover-zoom">
                      <Link to={`/blog/${featured.id}`}>
                        <img src={resolveMediaUrl(featured.imageUrl)} alt={featured.title} style={{ width: '100%', height: '420px', objectFit: 'cover', display: 'block' }} />
                      </Link>
                    </div>
                  </div>
                  <div className="col-lg-5 ps-lg-4">
                    <span className="d-block mb-2 fw-bold text-uppercase small" style={{ color: 'var(--color-primary)', letterSpacing: '0.08em' }}>
                      {featured.category}
                    </span>
                    <h2 className="font-sans fw-bold mb-3">{featured.title}</h2>
                    <p className="text-muted mb-2">{featured.excerpt}</p>
                    <p className="small text-muted mb-4">{new Date(featured.publishedAt).toLocaleDateString()}</p>
                    <Link to={`/blog/${featured.id}`} className="btn text-white font-sans fw-bold text-uppercase px-4 py-2 d-inline-flex align-items-center gap-2" style={{ backgroundColor: 'var(--color-dark)', fontSize: '0.8rem' }}>
                      Read Article <FiArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          )}

          <section style={{ padding: '4rem 0 6rem' }}>
            <div className="container">
              <div className="d-flex gap-2 flex-wrap mb-4">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`btn btn-sm ${activeCategory === cat ? 'btn-dark' : 'btn-outline-secondary'}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="row g-4">
                {filtered.map((post) => (
                  <div className="col-lg-4 col-md-6" key={post.id}>
                    <div className="bg-white rounded border shadow-sm h-100 d-flex flex-column overflow-hidden card-hover-lift">
                      <Link to={`/blog/${post.id}`} className="group-hover-zoom d-block">
                        <img src={resolveMediaUrl(post.imageUrl)} alt={post.title} style={{ width: '100%', height: '220px', objectFit: 'cover', display: 'block' }} />
                      </Link>
                      <div className="p-4 d-flex flex-column flex-1">
                        <span className="small fw-bold text-uppercase mb-1" style={{ color: 'var(--color-primary)', fontSize: '0.72rem' }}>
                          {post.category}
                        </span>
                        <Link to={`/blog/${post.id}`} className="text-decoration-none">
                          <h5 className="font-sans fw-bold text-dark mb-2">{post.title}</h5>
                        </Link>
                        <p className="small text-muted flex-1 mb-3">{post.excerpt}</p>
                        <Link to={`/blog/${post.id}`} className="small fw-bold text-dark text-decoration-none d-inline-flex align-items-center gap-1">
                          Read More <FiArrowRight size={13} />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
};

export default Blog;

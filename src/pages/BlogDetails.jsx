import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import { api } from '../api/client';
import { resolveMediaUrl } from '../utils/productImages';

const BlogDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([api.get(`/api/content/blog/${id}`), api.get('/api/content/blog')])
      .then(([postRes, allRes]) => {
        if (!active) return;
        setPost(postRes.post);
        setRelated((allRes.posts || []).filter((p) => p.id !== postRes.post.id).slice(0, 3));
      })
      .catch(() => {
        if (active) setPost(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return <main style={{ paddingTop: '120px', minHeight: '60vh' }} className="text-center py-5 text-muted">Loading article...</main>;
  }

  if (!post) {
    return (
      <main style={{ paddingTop: '120px', minHeight: '60vh', textAlign: 'center', backgroundColor: '#FAF9F6' }} className="py-5">
        <h2 className="font-sans fw-bold mb-3">Article Not Found</h2>
        <Link to="/blog" className="btn btn-dark px-4 py-2">Back to Blog</Link>
      </main>
    );
  }

  return (
    <main style={{ paddingTop: '80px', backgroundColor: '#FAF9F6', minHeight: '100vh' }}>
      <section style={{ position: 'relative', height: '55vh', minHeight: '380px', overflow: 'hidden' }}>
        <img src={resolveMediaUrl(post.imageUrl)} alt={post.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(26,3,3,0.2) 0%, rgba(26,3,3,0.78) 100%)' }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '3rem 0' }}>
          <div className="container">
            <span className="badge text-uppercase mb-2 px-3 py-2" style={{ backgroundColor: 'var(--color-primary)' }}>
              {post.category}
            </span>
            <h1 className="font-sans fw-bold text-white mb-2" style={{ fontSize: 'clamp(1.8rem, 4vw, 3.2rem)' }}>
              {post.title}
            </h1>
            <div className="small text-white-50">
              {post.authorName || 'Z7 Editorial Team'} &bull; {new Date(post.publishedAt).toLocaleDateString()}
            </div>
          </div>
        </div>
      </section>

      <section className="py-5">
        <div className="container" style={{ maxWidth: '820px' }}>
          <button onClick={() => navigate('/blog')} className="btn btn-link text-dark text-decoration-none p-0 mb-4 d-inline-flex align-items-center gap-1 small fw-bold text-uppercase">
            <FiArrowLeft size={14} /> Back to Journal
          </button>

          <article className="bg-white p-4 p-md-5 rounded border shadow-sm">
            <p className="lead fw-semibold text-dark mb-4">{post.excerpt}</p>
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9, color: '#444', fontSize: '1.02rem' }}>
              {post.content}
            </div>
          </article>

          {related.length > 0 && (
            <div className="mt-5">
              <h5 className="font-sans fw-bold mb-3">More from the Z7 Journal</h5>
              <div className="row g-3">
                {related.map((r) => (
                  <div className="col-md-4" key={r.id}>
                    <Link to={`/blog/${r.id}`} className="text-decoration-none d-block bg-white rounded border overflow-hidden h-100">
                      <img src={resolveMediaUrl(r.imageUrl)} alt={r.title} style={{ width: '100%', height: '140px', objectFit: 'cover' }} />
                      <div className="p-3">
                        <div className="small fw-bold text-dark">{r.title}</div>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default BlogDetails;

import React, { useState, useEffect } from 'react';
import { FiPlus, FiTrash2 } from 'react-icons/fi';
import { api } from '../../api/client';

const AdminContent = () => {
  const [tab, setTab] = useState('services');
  const [services, setServices] = useState([]);
  const [posts, setPosts] = useState([]);
  const [svcForm, setSvcForm] = useState({ title: '', description: '', iconKey: 'industry' });
  const [postForm, setPostForm] = useState({ title: '', category: 'Manufacturing', excerpt: '', content: '', published: true });

  const load = async () => {
    const [sRes, bRes] = await Promise.all([
      api.get('/api/content/services'),
      api.get('/api/content/blog?all=true'),
    ]);
    setServices(sRes.services || []);
    setPosts(bRes.posts || []);
  };

  useEffect(() => {
    load();
  }, []);

  const addService = async (e) => {
    e.preventDefault();
    await api.post('/api/content/services', svcForm);
    setSvcForm({ title: '', description: '', iconKey: 'industry' });
    load();
  };

  const deleteService = async (id) => {
    if (!window.confirm('Delete this service?')) return;
    await api.delete(`/api/content/services/${id}`);
    load();
  };

  const addPost = async (e) => {
    e.preventDefault();
    await api.post('/api/content/blog', postForm);
    setPostForm({ title: '', category: 'Manufacturing', excerpt: '', content: '', published: true });
    load();
  };

  const deletePost = async (id) => {
    if (!window.confirm('Delete this blog post?')) return;
    await api.delete(`/api/content/blog/${id}`);
    load();
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-1">Website Content Management</h4>
          <p className="text-muted small mb-0">Manage public Services and Journal / Blog articles stored in PostgreSQL.</p>
        </div>
        <div className="btn-group">
          <button className={`btn btn-sm ${tab === 'services' ? 'btn-dark' : 'btn-outline-dark'}`} onClick={() => setTab('services')}>
            Services ({services.length})
          </button>
          <button className={`btn btn-sm ${tab === 'blog' ? 'btn-dark' : 'btn-outline-dark'}`} onClick={() => setTab('blog')}>
            Blog Posts ({posts.length})
          </button>
        </div>
      </div>

      {tab === 'services' ? (
        <div className="row g-4">
          <div className="col-lg-5">
            <form onSubmit={addService} className="bg-white p-4 rounded border shadow-sm">
              <h6 className="fw-bold mb-3"><FiPlus /> Add Service</h6>
              <div className="mb-3">
                <label className="form-label small fw-bold">Title</label>
                <input className="form-control" value={svcForm.title} onChange={(e) => setSvcForm({ ...svcForm, title: e.target.value })} required />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-bold">Description</label>
                <textarea rows={3} className="form-control" value={svcForm.description} onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })} required />
              </div>
              <button type="submit" className="btn text-white btn-sm px-4" style={{ backgroundColor: 'var(--color-primary)' }}>Save Service</button>
            </form>
          </div>
          <div className="col-lg-7">
            <div className="bg-white rounded border shadow-sm">
              {services.map((s) => (
                <div key={s.id} className="p-3 border-bottom d-flex justify-content-between align-items-start gap-2">
                  <div>
                    <strong className="small">{s.title}</strong>
                    <p className="small text-muted mb-0">{s.description}</p>
                  </div>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => deleteService(s.id)}><FiTrash2 size={13} /></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-lg-5">
            <form onSubmit={addPost} className="bg-white p-4 rounded border shadow-sm">
              <h6 className="fw-bold mb-3"><FiPlus /> Publish Blog Post</h6>
              <div className="mb-2">
                <label className="form-label small fw-bold">Title</label>
                <input className="form-control" value={postForm.title} onChange={(e) => setPostForm({ ...postForm, title: e.target.value })} required />
              </div>
              <div className="mb-2">
                <label className="form-label small fw-bold">Category</label>
                <input className="form-control" value={postForm.category} onChange={(e) => setPostForm({ ...postForm, category: e.target.value })} required />
              </div>
              <div className="mb-2">
                <label className="form-label small fw-bold">Excerpt</label>
                <textarea rows={2} className="form-control" value={postForm.excerpt} onChange={(e) => setPostForm({ ...postForm, excerpt: e.target.value })} required />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-bold">Full Content</label>
                <textarea rows={4} className="form-control" value={postForm.content} onChange={(e) => setPostForm({ ...postForm, content: e.target.value })} required />
              </div>
              <button type="submit" className="btn text-white btn-sm px-4" style={{ backgroundColor: 'var(--color-primary)' }}>Publish Article</button>
            </form>
          </div>
          <div className="col-lg-7">
            <div className="bg-white rounded border shadow-sm">
              {posts.map((p) => (
                <div key={p.id} className="p-3 border-bottom d-flex justify-content-between align-items-start gap-2">
                  <div>
                    <span className="badge bg-light text-dark border me-2">{p.category}</span>
                    <strong className="small">{p.title}</strong>
                    <p className="small text-muted mb-0 mt-1">{p.excerpt}</p>
                  </div>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => deletePost(p.id)}><FiTrash2 size={13} /></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminContent;

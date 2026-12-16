import React, { useState, useEffect } from 'react';
import { FiTrash2, FiCheck, FiMail } from 'react-icons/fi';
import { api } from '../../api/client';

const AdminMessages = () => {
  const [messages, setMessages] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');

  const load = async () => {
    const res = await api.get('/api/content/messages');
    setMessages(res.messages || []);
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (m) => {
    setSelected(m);
    setReply(m.adminReply || '');
    if (!m.isRead) {
      await api.patch(`/api/content/messages/${m.id}`, { isRead: true });
      load();
    }
  };

  const sendReply = async (e) => {
    e.preventDefault();
    if (!selected) return;
    await api.patch(`/api/content/messages/${selected.id}`, { adminReply: reply });
    load();
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this message?')) return;
    await api.delete(`/api/content/messages/${id}`);
    if (selected?.id === id) setSelected(null);
    load();
  };

  return (
    <div>
      <h4 className="fw-bold mb-1">Customer Messages &amp; Inquiries</h4>
      <p className="text-muted small mb-4">All contact form submissions persisted in the factory database.</p>

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="bg-white rounded border shadow-sm">
            {messages.length === 0 ? (
              <div className="p-4 text-muted small text-center">No messages yet.</div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  onClick={() => markRead(m)}
                  className="p-3 border-bottom admin-message-row"
                  style={{
                    cursor: 'pointer',
                    backgroundColor: selected?.id === m.id ? 'rgba(82,12,11,0.06)' : !m.isRead ? '#fdfcfb' : '#fff',
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <strong className="small">
                      {!m.isRead && <span className="badge bg-danger me-1">New</span>}
                      {m.name}
                    </strong>
                    <span className="small text-muted">{new Date(m.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="small text-muted">{m.service || m.type} &bull; {m.email}</div>
                  <div className="small text-truncate mt-1">{m.message}</div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="col-lg-7">
          {selected ? (
            <div className="bg-white p-4 rounded border shadow-sm">
              <div className="d-flex justify-content-between align-items-start border-bottom pb-3 mb-3">
                <div>
                  <h5 className="fw-bold mb-1">{selected.name}</h5>
                  <div className="small text-muted">
                    {selected.email} {selected.phone ? `• ${selected.phone}` : ''} {selected.company ? `• ${selected.company}` : ''}
                  </div>
                </div>
                <button className="btn btn-sm btn-outline-danger" onClick={() => remove(selected.id)}>
                  <FiTrash2 size={14} /> Delete
                </button>
              </div>
              <p style={{ whiteSpace: 'pre-wrap' }} className="mb-4">{selected.message}</p>
              <form onSubmit={sendReply}>
                <label className="form-label small fw-bold">Admin Response / Notes</label>
                <textarea rows={3} className="form-control mb-2" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Record reply or internal follow-up..." />
                <button type="submit" className="btn btn-sm text-white d-inline-flex align-items-center gap-1" style={{ backgroundColor: 'var(--color-primary)' }}>
                  <FiCheck size={14} /> Save Response
                </button>
              </form>
            </div>
          ) : (
            <div className="bg-white p-5 rounded border text-center text-muted">
              <FiMail size={32} className="mb-2" />
              <div>Select a message to view details.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminMessages;

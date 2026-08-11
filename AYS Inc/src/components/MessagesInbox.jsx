import React, { useState, useEffect } from 'react';
import { ApiClient } from '../services/apiClient';
import { MessageSquare, User, Phone } from 'lucide-react';

export default function MessagesInbox() {
  const [messages, setMessages] = useState([]);
  const [filterStatus, setFilterStatus] = useState('ALL');

  useEffect(() => {
    loadMessages();
  }, []);

  const loadMessages = async () => {
    const fetched = await ApiClient.getMessages();
    setMessages(fetched);
  };

  const handleToggleStatus = async (id, currentStatus) => {
    const nextStatus = currentStatus === 'Pending' ? 'Resolved' : 'Pending';
    await ApiClient.updateMessageStatus(id, nextStatus);
    loadMessages();
  };

  const filteredMessages = messages.filter(m => filterStatus === 'ALL' || m.status === filterStatus);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Caller Messages & Action Items</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Detailed messages recorded by the backend receptionist agent core.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className={`btn ${filterStatus === 'ALL' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilterStatus('ALL')}>All</button>
          <button className={`btn ${filterStatus === 'Pending' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilterStatus('Pending')}>Pending</button>
          <button className={`btn ${filterStatus === 'Resolved' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilterStatus('Resolved')}>Resolved</button>
        </div>
      </div>

      {filteredMessages.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
          <MessageSquare size={48} color="var(--text-muted)" style={{ marginBottom: '1rem' }} />
          <h3 style={{ color: 'var(--text-secondary)' }}>No messages found</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Messages logged by callers will appear here.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))' }}>
          {filteredMessages.map(msg => (
            <div key={msg.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <span className={`badge ${msg.urgency === 'High' ? 'badge-rose' : 'badge-cyan'}`}>
                    {msg.urgency} Priority
                  </span>
                  <span className={`badge ${msg.status === 'Resolved' ? 'badge-emerald' : 'badge-amber'}`}>
                    {msg.status}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.25rem' }}>{msg.callerName}</h3>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}><Phone size={14} /> {msg.phone}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}><User size={14} /> Recipient: <strong>{msg.recipient}</strong></span>
                </div>

                <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '0.8rem 1rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                  "{msg.reason}"
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '0.8rem' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(msg.timestamp).toLocaleString()}</span>
                <button 
                  className={`btn ${msg.status === 'Resolved' ? 'btn-secondary' : 'btn-emerald'}`}
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
                  onClick={() => handleToggleStatus(msg.id, msg.status)}
                >
                  {msg.status === 'Resolved' ? 'Reopen Message' : 'Mark Resolved'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { ApiClient } from '../services/apiClient';
import { INTENT_CATEGORIES } from '../agent/receptionistPrompt';
import { Phone, Search, ArrowRight, Server } from 'lucide-react';

export default function CallLogs() {
  const [logs, setLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIntent, setSelectedIntent] = useState('ALL');
  const [activeLogModal, setActiveLogModal] = useState(null);

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    const fetched = await ApiClient.getCallLogs();
    setLogs(fetched);
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = (log.callerName || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (log.phone || '').includes(searchQuery);
    const matchesIntent = selectedIntent === 'ALL' || log.intent === selectedIntent;
    return matchesSearch && matchesIntent;
  });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Call Logs & Transcripts</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Real-time history of all incoming calls processed by the backend receptionist agent core.</p>
        </div>
        <button className="btn btn-secondary" onClick={loadLogs}>
          Refresh History
        </button>
      </div>

      {/* Filters */}
      <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder="Search caller name or phone..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '2.4rem' }}
          />
        </div>

        <div style={{ width: 220 }}>
          <select value={selectedIntent} onChange={e => setSelectedIntent(e.target.value)}>
            <option value="ALL">All Intent Categories</option>
            {INTENT_CATEGORIES.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Logs Table / Cards */}
      {filteredLogs.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
          <Phone size={48} color="var(--text-muted)" style={{ marginBottom: '1rem' }} />
          <h3 style={{ color: 'var(--text-secondary)' }}>No backend call logs found</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Click "Simulate Caller Phone" in the top bar to test incoming call sessions.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {filteredLogs.map(log => (
            <div key={log.id} className="glass-panel" style={{ padding: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(56, 189, 248, 0.12)', border: '1px solid rgba(56, 189, 248, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Phone size={20} color="#38bdf8" />
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <h4 style={{ fontSize: '1rem', fontWeight: 600 }}>{log.callerName}</h4>
                    <span className="badge badge-cyan" style={{ fontSize: '0.65rem' }}>{log.intent?.replace('_', ' ')}</span>
                  </div>
                  <div style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', marginTop: '2px', display: 'flex', gap: '1rem' }}>
                    <span>Phone: {log.phone}</span>
                    <span>•</span>
                    <span>Time: {new Date(log.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                {log.transferredTo && (
                  <span className="badge badge-emerald">Transferred: {log.transferredTo}</span>
                )}
                <button className="btn btn-secondary" onClick={() => setActiveLogModal(log)} style={{ fontSize: '0.85rem' }}>
                  View Transcript <ArrowRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Transcript Detail Modal */}
      {activeLogModal && (
        <div className="phone-modal-overlay">
          <div className="phone-modal" style={{ maxWidth: 650 }}>
            <div style={{ padding: '1.2rem 1.5rem', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Call Transcript Details</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Caller: {activeLogModal.callerName} ({activeLogModal.phone})</p>
              </div>
              <button className="btn btn-secondary" onClick={() => setActiveLogModal(null)}>Close</button>
            </div>

            <div style={{ padding: '1.5rem', overflowY: 'auto', maxHeight: '60vh', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {(activeLogModal.transcript || []).map((t, idx) => (
                <div key={idx} style={{ padding: '0.8rem 1rem', background: t.role === 'receptionist' ? 'rgba(30, 41, 59, 0.6)' : 'rgba(56, 189, 248, 0.1)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                    <strong>{t.role === 'receptionist' ? 'Virtual Receptionist' : 'Caller'}</strong> • {t.timestamp}
                  </div>
                  <div style={{ fontSize: '0.9rem' }}>{t.text}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

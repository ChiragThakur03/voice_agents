import React, { useState, useEffect } from 'react';
import { ApiClient } from '../services/apiClient';
import { Users, Phone, Mail, Shield, Search } from 'lucide-react';

export default function ClientDirectory() {
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    const fetched = await ApiClient.getClients();
    setClients(fetched);
  };

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.contactPerson.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search)
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Client Account Directory</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Authorized client business records from backend Repository data access layer.</p>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <Search size={18} color="var(--text-muted)" />
        <input 
          type="text" 
          placeholder="Search client organization, contact person, or phone number..." 
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.2rem' }}>
        {filteredClients.map(client => (
          <div key={client.id} className="glass-panel" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users size={22} color="#a855f7" />
              </div>
              <span className="badge badge-emerald">{client.status}</span>
            </div>

            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.2rem' }}>{client.name}</h3>
            <div style={{ fontSize: '0.85rem', color: 'var(--accent-cyan)', marginBottom: '0.8rem', fontWeight: 500 }}>
              Primary Contact: {client.contactPerson}
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.4rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.8rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Phone size={14} /> {client.phone}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Mail size={14} /> {client.email}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '4px' }}><Shield size={14} color="#38bdf8" /> Plan: <strong>{client.plan}</strong></span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

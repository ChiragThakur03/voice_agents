import React, { useState, useEffect } from 'react';
import { ApiClient } from '../services/apiClient';
import { UserCheck, Building, RefreshCw } from 'lucide-react';

export default function StaffDirectory() {
  const [staffList, setStaffList] = useState([]);

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    const fetched = await ApiClient.getStaff();
    setStaffList(fetched);
  };

  const handleStatusChange = async (id, newStatus) => {
    await ApiClient.updateStaffStatus(id, newStatus);
    loadStaff();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Staff & Department Directory</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Live availability status of employees. Change statuses below to test backend call transfer decisions!
          </p>
        </div>
        <button className="btn btn-secondary" onClick={loadStaff}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.2rem' }}>
        {staffList.map(staff => (
          <div key={staff.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(56, 189, 248, 0.15)', border: '1px solid rgba(56, 189, 248, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <UserCheck size={22} color="#38bdf8" />
                </div>
                <span className="badge badge-cyan">Ext. {staff.extension}</span>
              </div>

              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.2rem' }}>{staff.name}</h3>
              <div style={{ fontSize: '0.85rem', color: 'var(--accent-cyan)', fontWeight: 500, marginBottom: '0.4rem' }}>
                {staff.title}
              </div>
              <div style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '1rem' }}>
                <Building size={14} /> {staff.department}
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.8rem' }}>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>
                Backend Phone Status (for Transfer Test):
              </label>
              <select 
                value={staff.status} 
                onChange={(e) => handleStatusChange(staff.id, e.target.value)}
                style={{
                  background: staff.status === 'Available' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                  borderColor: staff.status === 'Available' ? '#10b981' : '#f59e0b',
                  color: staff.status === 'Available' ? '#34d399' : '#fbbf24',
                  fontWeight: 600
                }}
              >
                <option value="Available">Available (Transfers succeed)</option>
                <option value="In a Meeting">In a Meeting (Triggers message flow)</option>
                <option value="On Call">On Call (Triggers message flow)</option>
                <option value="Out of Office">Out of Office (Triggers message flow)</option>
              </select>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { ApiClient } from '../services/apiClient';
import { Calendar, Clock } from 'lucide-react';

export default function AppointmentManager() {
  const [appointments, setAppointments] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    const data = await ApiClient.getAppointments();
    setAppointments(data.appointments);
    setAvailableSlots(data.availableSlots);
  };

  const handleCancel = async (id) => {
    if (window.confirm('Are you sure you want to cancel this appointment via backend action?')) {
      await ApiClient.cancelAppointment(id);
      loadAppointments();
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Appointment Schedule & Availability</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Calendar slots and client appointments managed by the backend receptionist core.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        {/* Booked Appointments */}
        <div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={20} color="#38bdf8" /> Booked Appointments
          </h3>

          <div style={{ display: 'grid', gap: '1rem' }}>
            {appointments.map(app => (
              <div key={app.id} className="glass-panel" style={{ padding: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: app.status === 'Confirmed' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Calendar size={20} color={app.status === 'Confirmed' ? '#34d399' : '#fb7185'} />
                  </div>

                  <div>
                    <h4 style={{ fontSize: '1rem', fontWeight: 600 }}>{app.clientName}</h4>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {app.service} with <strong>{app.staffName || 'Consultant'}</strong>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', gap: '0.8rem' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Calendar size={13} /> {app.date}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Clock size={13} /> {app.time}</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                  <span className={`badge ${app.status === 'Confirmed' ? 'badge-emerald' : 'badge-rose'}`}>
                    {app.status}
                  </span>
                  {app.status === 'Confirmed' && (
                    <button className="btn btn-secondary" style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem' }} onClick={() => handleCancel(app.id)}>
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Open Time Slots */}
        <div className="glass-panel" style={{ padding: '1.5rem', height: 'fit-content' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Clock size={18} color="#34d399" /> Open Calendar Slots
          </h3>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '1.2rem' }}>
            Real-time open slots checked by backend ActionLayer when callers request a meeting.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {availableSlots.map((day, idx) => (
              <div key={idx} style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--accent-cyan)', marginBottom: '0.5rem' }}>
                  {day.date}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {(day.slots || []).map((slot, i) => (
                    <span key={i} className="badge badge-cyan" style={{ fontSize: '0.7rem' }}>
                      {slot}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import PhoneSimulator from './components/PhoneSimulator';
import CallLogs from './components/CallLogs';
import MessagesInbox from './components/MessagesInbox';
import AppointmentManager from './components/AppointmentManager';
import ClientDirectory from './components/ClientDirectory';
import StaffDirectory from './components/StaffDirectory';
import SystemPromptViewer from './components/SystemPromptViewer';
import { DataStore } from './services/dataStore';

import { 
  PhoneCall, LayoutDashboard, History, MessageSquare, 
  Calendar, Users, UserCheck, ShieldCheck, Phone, Activity
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('call_logs');
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);

  const [stats, setStats] = useState({
    totalCalls: 0,
    pendingMessages: 0,
    appointments: 0,
    availableStaff: 0
  });

  useEffect(() => {
    refreshStats();
  }, [isPhoneModalOpen, activeTab]);

  const refreshStats = () => {
    const logs = DataStore.getCallLogs();
    const msgs = DataStore.getMessages();
    const apps = DataStore.getAppointments();
    const staff = DataStore.getStaff();

    setStats({
      totalCalls: logs.length,
      pendingMessages: msgs.filter(m => m.status === 'Pending').length,
      appointments: apps.filter(a => a.status === 'Confirmed').length,
      availableStaff: staff.filter(s => s.status === 'Available').length
    });
  };

  const navItems = [
    { id: 'call_logs', label: 'Call Logs & Transcripts', icon: History, count: stats.totalCalls },
    { id: 'messages', label: 'Messages & Actions', icon: MessageSquare, count: stats.pendingMessages, badgeColor: 'badge-rose' },
    { id: 'appointments', label: 'Appointment Schedule', icon: Calendar, count: stats.appointments },
    { id: 'staff', label: 'Staff & Transfers', icon: UserCheck, count: stats.availableStaff },
    { id: 'clients', label: 'Client Directory', icon: Users },
    { id: 'system_prompt', label: 'AI Guidelines & Rules', icon: ShieldCheck }
  ];

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div style={{ padding: '0.5rem 0.5rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: 42, height: 42, borderRadius: '12px', background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-glow)' }}>
            <PhoneCall size={22} color="#fff" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.2rem', fontWeight: 800, background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              AYS Inc.
            </h1>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Virtual Receptionist
            </span>
          </div>
        </div>

        {/* Big Start Call Button */}
        <button 
          className="btn btn-emerald"
          onClick={() => setIsPhoneModalOpen(true)}
          style={{ width: '100%', padding: '0.9rem', fontSize: '0.95rem', borderRadius: '14px', marginBottom: '1.5rem', boxShadow: '0 4px 16px rgba(16,185,129,0.35)' }}
        >
          <PhoneCall size={18} /> Simulate Caller Phone
        </button>

        {/* Navigation items */}
        <nav style={{ flex: 1 }}>
          <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)', paddingLeft: '0.75rem', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>
            Console Views
          </div>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <div 
                key={item.id}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={18} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.count !== undefined && item.count > 0 && (
                  <span className={`badge ${item.badgeColor || 'badge-cyan'}`} style={{ fontSize: '0.65rem' }}>
                    {item.count}
                  </span>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer info */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginTop: 'auto', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            <Activity size={14} color="#34d399" />
            <span>AI Voice Engine: Online</span>
          </div>
          <div>AYS Inc. Virtual Desk v1.0</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-content">
        {/* Top Header */}
        <header className="header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span className={`status-dot ${isCallActive ? 'active' : 'idle'}`}></span>
              <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                {isCallActive ? 'Active Call In Progress' : 'System Standby'}
              </span>
            </div>

            {isCallActive && (
              <button 
                className="btn btn-primary" 
                style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem' }}
                onClick={() => setIsPhoneModalOpen(true)}
              >
                Open Softphone Window
              </button>
            )}
          </div>

          {/* Quick Metrics */}
          <div style={{ display: 'flex', gap: '1.2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.04)', padding: '0.4rem 0.8rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.825rem' }}>
              <Phone size={14} color="#38bdf8" /> Total Calls: <strong>{stats.totalCalls}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.04)', padding: '0.4rem 0.8rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.825rem' }}>
              <MessageSquare size={14} color="#fb7185" /> Pending Msgs: <strong>{stats.pendingMessages}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.04)', padding: '0.4rem 0.8rem', borderRadius: '10px', border: '1px solid var(--border-color)', fontSize: '0.825rem' }}>
              <Calendar size={14} color="#34d399" /> Appts: <strong>{stats.appointments}</strong>
            </div>
          </div>
        </header>

        {/* View Tabs */}
        <main className="page-body">
          {activeTab === 'call_logs' && <CallLogs />}
          {activeTab === 'messages' && <MessagesInbox />}
          {activeTab === 'appointments' && <AppointmentManager />}
          {activeTab === 'staff' && <StaffDirectory />}
          {activeTab === 'clients' && <ClientDirectory />}
          {activeTab === 'system_prompt' && <SystemPromptViewer />}
        </main>
      </div>

      {/* Interactive Softphone Drawer Modal */}
      <PhoneSimulator 
        isOpen={isPhoneModalOpen} 
        onClose={() => setIsPhoneModalOpen(false)} 
        onCallStateChange={(active) => setIsCallActive(active)}
      />
    </div>
  );
}

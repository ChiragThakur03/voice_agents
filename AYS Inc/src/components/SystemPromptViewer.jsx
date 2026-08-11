import React from 'react';
import { AYS_RECEPTIONIST_SYSTEM_PROMPT, INTENT_CATEGORIES } from '../agent/receptionistPrompt';
import { Shield, FileText, CheckCircle2, AlertOctagon, HeartHandshake } from 'lucide-react';

export default function SystemPromptViewer() {
  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.6rem', fontWeight: 700 }}>AYS Inc. Virtual Receptionist Guidelines & Configuration</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Authoritative instructions, intent categories, personality traits, and guardrails governing every call.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        {/* Main Prompt Text Panel */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText size={18} color="#38bdf8" /> Active System Prompt Instructions
          </h3>
          <pre style={{
            background: 'rgba(15, 23, 42, 0.8)',
            border: '1px solid var(--border-color)',
            padding: '1.2rem',
            borderRadius: '12px',
            color: '#e2e8f0',
            fontSize: '0.85rem',
            lineHeight: '1.6',
            whiteSpace: 'pre-wrap',
            fontFamily: 'monospace',
            maxHeight: '600px',
            overflowY: 'auto'
          }}>
            {AYS_RECEPTIONIST_SYSTEM_PROMPT}
          </pre>
        </div>

        {/* Intent Categories & Rules */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Shield size={18} color="#34d399" /> Key Behavioral Guardrails
            </h3>

            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <li style={{ display: 'flex', gap: '0.5rem' }}>
                <CheckCircle2 size={16} color="#34d399" style={{ flexShrink: 0, marginTop: 2 }} />
                <span><strong>Single Question Rule:</strong> Ask one question at a time to keep calls natural.</span>
              </li>
              <li style={{ display: 'flex', gap: '0.5rem' }}>
                <CheckCircle2 size={16} color="#34d399" style={{ flexShrink: 0, marginTop: 2 }} />
                <span><strong>No Invented Info:</strong> Never fabricate appointments, employees, or policies.</span>
              </li>
              <li style={{ display: 'flex', gap: '0.5rem' }}>
                <CheckCircle2 size={16} color="#34d399" style={{ flexShrink: 0, marginTop: 2 }} />
                <span><strong>Confidentiality:</strong> Refuse requests for passwords or sensitive client data.</span>
              </li>
              <li style={{ display: 'flex', gap: '0.5rem' }}>
                <CheckCircle2 size={16} color="#34d399" style={{ flexShrink: 0, marginTop: 2 }} />
                <span><strong>Silence Handler:</strong> Politely ask "Are you still with me?" on silence.</span>
              </li>
              <li style={{ display: 'flex', gap: '0.5rem' }}>
                <CheckCircle2 size={16} color="#34d399" style={{ flexShrink: 0, marginTop: 2 }} />
                <span><strong>Human Escalation:</strong> Route disputes, complaints, or complex requests to managers.</span>
              </li>
            </ul>
          </div>

          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem' }}>
              Supported Intent Categories ({INTENT_CATEGORIES.length})
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {INTENT_CATEGORIES.map(cat => (
                <span key={cat.id} className="badge badge-cyan" style={{ fontSize: '0.68rem' }}>
                  {cat.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

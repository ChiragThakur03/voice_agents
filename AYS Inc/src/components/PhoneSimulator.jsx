import React, { useState, useEffect, useRef } from 'react';
import { ApiClient } from '../services/apiClient';
import { speechService } from '../services/speechService';
import { 
  PhoneCall, PhoneOff, Mic, MicOff, Volume2, VolumeX, Send, 
  Sparkles, ShieldCheck, User, Calendar, MessageSquare, AlertCircle, Clock, Server
} from 'lucide-react';

export default function PhoneSimulator({ isOpen, onClose, onCallStateChange }) {
  const [sessionId, setSessionId] = useState(null);
  const [history, setHistory] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [currentIntent, setCurrentIntent] = useState('greeting');
  const [callActive, setCallActive] = useState(true);
  const [lastActionResult, setLastActionResult] = useState(null);
  const [missingInfo, setMissingInfo] = useState([]);

  const transcriptEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      initBackendCallSession();
    } else {
      speechService.stopSpeaking();
      speechService.stopListening();
      if (onCallStateChange) onCallStateChange(false);
    }
  }, [isOpen]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const initBackendCallSession = async () => {
    speechService.stopSpeaking();
    speechService.stopListening();

    const data = await ApiClient.startSession();
    if (data && data.sessionId) {
      setSessionId(data.sessionId);
      setHistory([
        {
          role: 'receptionist',
          text: data.initialGreeting || 'Thank you for calling AYS Inc. This is the virtual receptionist. How may I help you today?',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          intent: 'greeting'
        }
      ]);
      setCallActive(true);
      setCurrentIntent('greeting');
      setLastActionResult(null);
      setMissingInfo([]);

      if (onCallStateChange) onCallStateChange(true);

      if (voiceEnabled && data.initialGreeting) {
        speakText(data.initialGreeting);
      }
    }
  };

  const speakText = (text) => {
    if (!voiceEnabled) return;
    setIsSpeaking(true);
    speechService.onSpeakStart = () => setIsSpeaking(true);
    speechService.onSpeakEnd = () => setIsSpeaking(false);
    speechService.speak(text);
  };

  const handleSendUtterance = async (textToSend) => {
    const text = textToSend !== undefined ? textToSend : inputText;
    if (text.trim() === '' && text !== '') return;

    setInputText('');
    speechService.stopSpeaking();

    // Optimistically push caller turn
    const callerTurn = {
      role: 'caller',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      intent: 'processing'
    };

    setHistory(prev => [...prev, callerTurn]);

    // Send utterance to backend agent core
    const response = await ApiClient.processTurn(sessionId, text);

    if (response.success) {
      setCurrentIntent(response.intent || 'general_inquiry');
      setCallActive(response.callActive);
      setLastActionResult(response.actionResult);
      setMissingInfo(response.missingInfo || []);

      const receptionistTurn = {
        role: 'receptionist',
        text: response.replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        intent: response.intent
      };

      setHistory(prev => [...prev, receptionistTurn]);

      if (response.replyText && voiceEnabled) {
        speakText(response.replyText);
      }

      if (!response.callActive && onCallStateChange) {
        onCallStateChange(false);
      }
    } else {
      const errorTurn = {
        role: 'receptionist',
        text: response.replyText || 'Communication error with receptionist backend.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        intent: 'error'
      };
      setHistory(prev => [...prev, errorTurn]);
    }
  };

  const toggleMic = () => {
    if (isListening) {
      speechService.stopListening();
      setIsListening(false);
    } else {
      speechService.stopSpeaking();
      const started = speechService.startListening(
        (transcript) => {
          setIsListening(false);
          handleSendUtterance(transcript);
        },
        () => setIsListening(false),
        (err) => {
          setIsListening(false);
          console.warn('Mic error:', err);
        }
      );
      if (started) setIsListening(true);
    }
  };

  const handleEndCall = async () => {
    speechService.stopSpeaking();
    speechService.stopListening();
    if (sessionId) {
      await ApiClient.endSession(sessionId, 'user_hung_up');
    }
    setCallActive(false);
    if (onCallStateChange) onCallStateChange(false);
  };

  const quickScenarios = [
    { label: "Book Appointment", text: "I would like to book a consultation appointment for tomorrow." },
    { label: "Transfer Request", text: "Could you please transfer me to David Miller in Tech Support?" },
    { label: "Leave Message", text: "I want to leave an urgent message for Robert Chen." },
    { label: "File Complaint", text: "I have a major complaint about your service and I want to speak to a manager." },
    { label: "Simulate Silence", text: "" }
  ];

  if (!isOpen) return null;

  return (
    <div className="phone-modal-overlay">
      <div className="phone-modal">
        {/* Header */}
        <div style={{ padding: '1.2rem 1.5rem', background: 'rgba(19, 27, 46, 0.9)', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 15px rgba(56,189,248,0.4)' }}>
              <PhoneCall size={20} color="#fff" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>AYS Inc. Virtual Receptionist</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '2px' }}>
                <span className={`status-dot ${callActive ? 'active' : 'idle'}`}></span>
                <span style={{ fontSize: '0.8rem', color: callActive ? '#34d399' : 'var(--text-muted)' }}>
                  {callActive ? 'Call In Progress' : 'Call Ended'}
                </span>
                {currentIntent && (
                  <span className="badge badge-cyan" style={{ fontSize: '0.65rem' }}>{currentIntent.replace('_', ' ')}</span>
                )}
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                  <Server size={11} /> Backend Core Active
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button 
              className="btn btn-secondary" 
              style={{ padding: '0.4rem', borderRadius: '50%' }}
              onClick={() => setVoiceEnabled(!voiceEnabled)}
              title={voiceEnabled ? 'Mute Speech Output' : 'Enable Speech Output'}
            >
              {voiceEnabled ? <Volume2 size={18} color="#38bdf8" /> : <VolumeX size={18} color="#94a3b8" />}
            </button>
            <button className="btn btn-secondary" onClick={onClose} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
              Minimize
            </button>
          </div>
        </div>

        {/* Audio Waveform & Action Status Bar */}
        {callActive && (
          <div style={{ background: 'rgba(15, 23, 42, 0.95)', borderBottom: '1px solid var(--border-color)', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <div className="audio-visualizer">
                <div className={`wave-bar ${isSpeaking || isListening ? 'speaking' : ''}`}></div>
                <div className={`wave-bar ${isSpeaking || isListening ? 'speaking' : ''}`}></div>
                <div className={`wave-bar ${isSpeaking || isListening ? 'speaking' : ''}`}></div>
                <div className={`wave-bar ${isSpeaking || isListening ? 'speaking' : ''}`}></div>
                <div className={`wave-bar ${isSpeaking || isListening ? 'speaking' : ''}`}></div>
              </div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginLeft: '0.75rem' }}>
                {isSpeaking ? 'Receptionist speaking...' : isListening ? 'Listening to caller...' : 'Ready for input'}
              </span>
            </div>

            {lastActionResult && (
              <span className={`badge ${lastActionResult.success ? 'badge-emerald' : 'badge-rose'}`} style={{ fontSize: '0.65rem' }}>
                Backend Action: {lastActionResult.state || (lastActionResult.success ? 'SUCCESS' : 'FAILED')}
              </span>
            )}
          </div>
        )}

        {/* Transcript Area */}
        <div style={{ flex: 1, padding: '1.2rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', background: '#0b101d' }}>
          {history.map((turn, idx) => (
            <div 
              key={idx} 
              style={{ 
                alignSelf: turn.role === 'receptionist' ? 'flex-start' : 'flex-end',
                maxWidth: '85%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: turn.role === 'receptionist' ? 'flex-start' : 'flex-end'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <span>{turn.role === 'receptionist' ? 'Backend Virtual Receptionist' : 'Caller'}</span>
                <span>•</span>
                <span>{turn.timestamp}</span>
              </div>
              <div 
                style={{ 
                  background: turn.role === 'receptionist' ? 'var(--bg-secondary)' : 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
                  border: turn.role === 'receptionist' ? '1px solid var(--border-color)' : 'none',
                  padding: '0.8rem 1.1rem',
                  borderRadius: turn.role === 'receptionist' ? '4px 18px 18px 18px' : '18px 4px 18px 18px',
                  color: '#fff',
                  fontSize: '0.92rem',
                  lineHeight: '1.45',
                  boxShadow: turn.role === 'receptionist' ? 'none' : '0 4px 12px rgba(37,99,235,0.3)'
                }}
              >
                {turn.text || <i style={{ color: '#94a3b8' }}>[Caller remained silent]</i>}
              </div>
            </div>
          ))}
          <div ref={transcriptEndRef} />
        </div>

        {/* Quick Test Scenarios */}
        {callActive && (
          <div style={{ padding: '0.6rem 1rem', background: 'rgba(15, 23, 42, 0.7)', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '0.5rem', overflowX: 'auto' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.2rem', whiteSpace: 'nowrap' }}>
              <Sparkles size={12} /> Test Prompts:
            </span>
            {quickScenarios.map((sc, i) => (
              <button 
                key={i} 
                className="btn btn-secondary" 
                style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem', borderRadius: '12px', whiteSpace: 'nowrap' }}
                onClick={() => handleSendUtterance(sc.text)}
              >
                {sc.label}
              </button>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-color)' }}>
          {callActive ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <button 
                className={`btn ${isListening ? 'btn-danger' : 'btn-secondary'}`}
                style={{ borderRadius: '50%', padding: '0.75rem', flexShrink: 0 }}
                onClick={toggleMic}
                title={isListening ? 'Stop Mic' : 'Speak into Microphone'}
              >
                {isListening ? <MicOff size={20} /> : <Mic size={20} color="#38bdf8" />}
              </button>

              <input 
                type="text" 
                placeholder="Type caller turn to backend receptionist agent..." 
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendUtterance()}
                style={{ flex: 1 }}
              />

              <button 
                className="btn btn-primary" 
                onClick={() => handleSendUtterance()}
                style={{ flexShrink: 0, padding: '0.65rem 1rem' }}
              >
                <Send size={18} />
              </button>

              <button 
                className="btn btn-danger" 
                onClick={handleEndCall}
                style={{ flexShrink: 0, padding: '0.65rem 1rem' }}
                title="Hang Up Call"
              >
                <PhoneOff size={18} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Call session completed & logged by backend core.</span>
              <button 
                className="btn btn-emerald"
                onClick={initBackendCallSession}
              >
                <PhoneCall size={16} /> Start New Backend Call Session
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

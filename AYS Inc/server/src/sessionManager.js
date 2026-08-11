/**
 * Session Manager for AYS Inc. Virtual Receptionist
 * Handles isolated, simultaneous call sessions with complete conversation state.
 */

class SessionManager {
  constructor() {
    this.sessions = new Map();
  }

  createSession(customId = null) {
    const sessionId = customId || 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
    
    const session = {
      sessionId,
      callerInfo: {
        name: '',
        company: '',
        phone: '',
        email: '',
        targetPersonOrDept: '',
        reason: '',
        urgency: 'Normal',
        appointmentDate: '',
        appointmentTime: '',
        service: ''
      },
      currentIntent: 'general_inquiry',
      conversationHistory: [
        {
          role: 'receptionist',
          text: 'Thank you for calling AYS Inc. This is the virtual receptionist. How may I help you today?',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          intent: 'greeting'
        }
      ],
      collectedInfo: {},
      missingInfo: ['intent_clarification'],
      currentCallState: 'INITIAL', // INITIAL, COLLECTING_INFO, CONFIRMING, TRANSFERRING, COMPLETED, TERMINATED
      currentAction: null,
      transferState: { status: 'none', targetStaff: null },
      escalationState: { escalated: false, ticketId: null },
      appointmentState: { date: null, time: null, service: null, bookedAppId: null },
      messageState: { messageId: null, recorded: false },
      silenceCount: 0,
      startTime: new Date().toISOString(),
      endTime: null,
      callActive: true,
      endedReason: null
    };

    this.sessions.set(sessionId, session);
    return session;
  }

  getSession(sessionId) {
    if (!sessionId) return null;
    return this.sessions.get(sessionId) || null;
  }

  updateSession(sessionId, updates) {
    const session = this.getSession(sessionId);
    if (!session) return null;

    Object.assign(session, updates);
    return session;
  }

  endSession(sessionId, reason = 'normal_completion') {
    const session = this.getSession(sessionId);
    if (!session) return null;

    session.callActive = false;
    session.currentCallState = 'COMPLETED';
    session.endTime = new Date().toISOString();
    session.endedReason = reason;

    return session;
  }

  deleteSession(sessionId) {
    return this.sessions.delete(sessionId);
  }
}

export const sessionManager = new SessionManager();

/**
 * Session Manager for AYS Inc. Virtual Receptionist
 * Handles isolated, simultaneous call sessions with complete conversation state.
 *
 * Task 2.2 upgrades:
 *  - Session IDs use crypto.randomUUID() (UUID v4) instead of Math.random()
 *  - Sessions carry a lastActivityAt timestamp updated on every access/mutation
 *  - Configurable TTL (SESSION_TTL_MS, default 30 minutes)
 *  - isExpired(session)              — true when session has exceeded TTL
 *  - touchSession(sessionId)         — refreshes lastActivityAt; returns session or null
 *  - cleanupExpiredSessions()        — evicts all expired sessions; returns count removed
 */

import { createInitialConversationState, transition, ConversationStates } from './conversationState.js';
import { randomUUID } from 'node:crypto';

// ---------------------------------------------------------------------------
// TTL configuration
// Override via SESSION_TTL_MINUTES environment variable for testing convenience.
// ---------------------------------------------------------------------------
const DEFAULT_TTL_MINUTES = 30;
const TTL_MINUTES = Number(process.env.SESSION_TTL_MINUTES) || DEFAULT_TTL_MINUTES;
export const SESSION_TTL_MS = TTL_MINUTES * 60 * 1000;

// ---------------------------------------------------------------------------
// SessionManager
// ---------------------------------------------------------------------------

class SessionManager {
  constructor() {
    this.sessions = new Map();
  }

  // --------------------------------------------------------------------------
  // Session creation
  // --------------------------------------------------------------------------

  /**
   * Create a new isolated call session.
   *
   * @param {string|null} customId — Optional caller-supplied ID (must pass
   *   validation before reaching here). When null, a UUID v4 is generated.
   * @returns {object} The newly created session object.
   */
  createSession(customId = null) {
    const sessionId = customId || randomUUID();
    const now = new Date().toISOString();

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
      currentCallState: 'INITIAL', // legacy field — preserved for agentCore.js compatibility
      conversationState: createInitialConversationState(),
      currentAction: null,
      transferState: { status: 'none', targetStaff: null },
      escalationState: { escalated: false, ticketId: null },
      appointmentState: { date: null, time: null, service: null, bookedAppId: null },
      messageState: { messageId: null, recorded: false },
      silenceCount: 0,
      startTime: now,
      lastActivityAt: now,   // Task 2.2: tracks last access/mutation time
      endTime: null,
      callActive: true,
      endedReason: null
    };

    this.sessions.set(sessionId, session);
    return session;
  }

  // --------------------------------------------------------------------------
  // Session retrieval
  // --------------------------------------------------------------------------

  /**
   * Retrieve a session by ID and refresh its lastActivityAt timestamp.
   * Returns null when the session does not exist OR has expired.
   *
   * @param {string} sessionId
   * @returns {object|null}
   */
  getSession(sessionId) {
    if (!sessionId) return null;
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    // Expired sessions are treated as non-existent to callers.
    if (this.isExpired(session)) {
      this.sessions.delete(sessionId);
      return null;
    }

    session.lastActivityAt = new Date().toISOString();
    return session;
  }

  // --------------------------------------------------------------------------
  // Session mutation
  // --------------------------------------------------------------------------

  /**
   * Apply shallow updates to a session and refresh lastActivityAt.
   *
   * @param {string} sessionId
   * @param {object} updates
   * @returns {object|null}
   */
  updateSession(sessionId, updates) {
    const session = this.getSession(sessionId);
    if (!session) return null;

    Object.assign(session, updates);
    session.lastActivityAt = new Date().toISOString();
    return session;
  }

  /**
   * Refresh the lastActivityAt timestamp for a session without making other
   * changes. Useful for heartbeat/keepalive scenarios.
   *
   * @param {string} sessionId
   * @returns {object|null} The session with updated lastActivityAt, or null.
   */
  touchSession(sessionId) {
    if (!sessionId) return null;
    const session = this.sessions.get(sessionId);
    if (!session) return null;
    if (this.isExpired(session)) {
      this.sessions.delete(sessionId);
      return null;
    }
    session.lastActivityAt = new Date().toISOString();
    return session;
  }

  // --------------------------------------------------------------------------
  // Session termination
  // --------------------------------------------------------------------------

  /**
   * Mark a session as ended and advance its formal conversation state to the
   * appropriate terminal state.
   *
   * @param {string} sessionId
   * @param {string} reason
   * @returns {object|null}
   */
  endSession(sessionId, reason = 'normal_completion') {
    const session = this.sessions.get(sessionId); // bypass TTL check — always end cleanly
    if (!session) return null;

    session.callActive = false;
    session.currentCallState = 'COMPLETED';
    session.endTime = new Date().toISOString();
    session.lastActivityAt = session.endTime;
    session.endedReason = reason;

    // Advance formal conversation state to the appropriate terminal state.
    const terminalState =
      reason === 'silence_timeout' || reason === 'error'
        ? ConversationStates.TERMINATED
        : ConversationStates.COMPLETED;

    try {
      const current = session.conversationState.state;
      if (current !== terminalState) {
        session.conversationState = transition(session.conversationState, terminalState);
      }
    } catch (_) {
      // Force-set terminal state if normal transition path is blocked.
      session.conversationState = {
        state: terminalState,
        history: [...session.conversationState.history, terminalState]
      };
    }

    return session;
  }

  // --------------------------------------------------------------------------
  // TTL helpers
  // --------------------------------------------------------------------------

  /**
   * Returns true when a session's lastActivityAt is older than SESSION_TTL_MS.
   *
   * @param {object} session
   * @returns {boolean}
   */
  isExpired(session) {
    if (!session || !session.lastActivityAt) return false;
    const idleMs = Date.now() - new Date(session.lastActivityAt).getTime();
    return idleMs > SESSION_TTL_MS;
  }

  /**
   * Remove all expired sessions from memory.
   * Safe to call at any time — does not interrupt active requests.
   *
   * @returns {number} Number of sessions evicted.
   */
  cleanupExpiredSessions() {
    let removed = 0;
    for (const [id, session] of this.sessions) {
      if (this.isExpired(session)) {
        this.sessions.delete(id);
        removed++;
      }
    }
    return removed;
  }

  /**
   * Returns the current number of active (non-expired) sessions.
   * Note: does NOT trigger eviction; use cleanupExpiredSessions() for that.
   *
   * @returns {number}
   */
  getActiveSessionCount() {
    let count = 0;
    for (const session of this.sessions.values()) {
      if (!this.isExpired(session)) count++;
    }
    return count;
  }

  // --------------------------------------------------------------------------
  // Deletion
  // --------------------------------------------------------------------------

  deleteSession(sessionId) {
    return this.sessions.delete(sessionId);
  }
}

export const sessionManager = new SessionManager();

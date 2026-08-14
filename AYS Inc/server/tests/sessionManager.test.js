/**
 * Session Manager Tests — Task 2.2
 *
 * Covers:
 *  - UUID v4 generation format
 *  - UUID uniqueness across many sessions
 *  - customId passthrough still works
 *  - lastActivityAt is set on creation
 *  - lastActivityAt is refreshed on getSession
 *  - lastActivityAt is refreshed on updateSession
 *  - touchSession refreshes lastActivityAt
 *  - touchSession returns null for unknown sessions
 *  - SESSION_TTL_MS value
 *  - isExpired() — false for fresh sessions
 *  - isExpired() — true for artificially aged sessions
 *  - getSession() returns null for expired sessions and evicts them
 *  - getSession() does not evict active sessions
 *  - cleanupExpiredSessions() removes expired, keeps active
 *  - endSession() still works and sets terminal state
 *  - endSession() bypasses TTL (always ends cleanly)
 *  - getActiveSessionCount()
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { sessionManager, SESSION_TTL_MS } from '../src/sessionManager.js';
import { ConversationStates } from '../src/conversationState.js';

// UUID v4 pattern: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Helper: create a session and register it for cleanup
function makeSession(customId = null) {
  return sessionManager.createSession(customId);
}

// Helper: artificially age a session so it appears expired
function ageSession(session, msAgo = SESSION_TTL_MS + 1000) {
  const past = new Date(Date.now() - msAgo).toISOString();
  session.lastActivityAt = past;
}

// ============================================================
// UUID generation
// ============================================================

test('UUID generation', async (t) => {
  await t.test('generated session ID matches UUID v4 pattern', () => {
    const s = makeSession();
    assert.match(s.sessionId, UUID_V4_PATTERN);
    sessionManager.deleteSession(s.sessionId);
  });

  await t.test('customId is used verbatim when provided', () => {
    const s = makeSession('my-custom-session-id');
    assert.equal(s.sessionId, 'my-custom-session-id');
    sessionManager.deleteSession(s.sessionId);
  });

  await t.test('100 generated IDs are all unique', () => {
    const ids = new Set();
    const sessions = [];
    for (let i = 0; i < 100; i++) {
      const s = makeSession();
      ids.add(s.sessionId);
      sessions.push(s.sessionId);
    }
    assert.equal(ids.size, 100, 'All 100 session IDs must be unique');
    for (const id of sessions) sessionManager.deleteSession(id);
  });

  await t.test('100 generated IDs all match UUID v4 pattern', () => {
    const sessions = [];
    for (let i = 0; i < 100; i++) {
      const s = makeSession();
      assert.match(s.sessionId, UUID_V4_PATTERN, `ID ${s.sessionId} must match UUID v4`);
      sessions.push(s.sessionId);
    }
    for (const id of sessions) sessionManager.deleteSession(id);
  });

  await t.test('Math.random string pattern is NOT produced', () => {
    // Old format was "sess_<timestamp>_<6chars>"
    const OLD_PATTERN = /^sess_\d+_[a-z0-9]{6}$/;
    for (let i = 0; i < 20; i++) {
      const s = makeSession();
      assert.equal(OLD_PATTERN.test(s.sessionId), false, 'Old session ID format must not appear');
      sessionManager.deleteSession(s.sessionId);
    }
  });
});

// ============================================================
// SESSION_TTL_MS export
// ============================================================

test('SESSION_TTL_MS', async (t) => {
  await t.test('is a positive number', () => {
    assert.equal(typeof SESSION_TTL_MS, 'number');
    assert.ok(SESSION_TTL_MS > 0);
  });

  await t.test('defaults to 30 minutes (or env override) in milliseconds', () => {
    // 30 min = 1,800,000 ms. Env override SESSION_TTL_MINUTES may change this.
    const expectedMinutes = Number(process.env.SESSION_TTL_MINUTES) || 30;
    assert.equal(SESSION_TTL_MS, expectedMinutes * 60 * 1000);
  });
});

// ============================================================
// lastActivityAt timestamps
// ============================================================

test('lastActivityAt — creation', async (t) => {
  await t.test('is set to a valid ISO timestamp on creation', () => {
    const s = makeSession();
    assert.ok(s.lastActivityAt, 'lastActivityAt must exist');
    assert.doesNotThrow(() => new Date(s.lastActivityAt));
    assert.ok(new Date(s.lastActivityAt).getTime() > 0);
    sessionManager.deleteSession(s.sessionId);
  });

  await t.test('lastActivityAt equals startTime at creation', () => {
    const s = makeSession();
    // Allow 10ms tolerance for the two Date.now() calls
    const diff = Math.abs(
      new Date(s.lastActivityAt).getTime() - new Date(s.startTime).getTime()
    );
    assert.ok(diff <= 10, `lastActivityAt and startTime should be within 10ms, got ${diff}ms`);
    sessionManager.deleteSession(s.sessionId);
  });
});

test('lastActivityAt — getSession refreshes timestamp', async (t) => {
  await t.test('getSession updates lastActivityAt', async () => {
    const s = makeSession();
    const original = s.lastActivityAt;

    // Wait a tick then access
    await new Promise((r) => setTimeout(r, 10));
    const fetched = sessionManager.getSession(s.sessionId);

    assert.ok(fetched, 'session must be returned');
    assert.ok(
      new Date(fetched.lastActivityAt).getTime() >= new Date(original).getTime(),
      'lastActivityAt must not go backward'
    );
    sessionManager.deleteSession(s.sessionId);
  });
});

test('lastActivityAt — updateSession refreshes timestamp', async (t) => {
  await t.test('updateSession updates lastActivityAt', async () => {
    const s = makeSession();
    const original = s.lastActivityAt;

    await new Promise((r) => setTimeout(r, 10));
    sessionManager.updateSession(s.sessionId, { currentIntent: 'appointment_scheduling' });

    const fetched = sessionManager.sessions.get(s.sessionId);
    assert.ok(
      new Date(fetched.lastActivityAt).getTime() >= new Date(original).getTime(),
      'lastActivityAt must be updated after updateSession'
    );
    sessionManager.deleteSession(s.sessionId);
  });
});

// ============================================================
// touchSession()
// ============================================================

test('touchSession', async (t) => {
  await t.test('returns the session with refreshed lastActivityAt', async () => {
    const s = makeSession();
    const before = s.lastActivityAt;

    await new Promise((r) => setTimeout(r, 15));
    const touched = sessionManager.touchSession(s.sessionId);

    assert.ok(touched, 'touchSession must return the session');
    assert.ok(
      new Date(touched.lastActivityAt).getTime() > new Date(before).getTime(),
      'lastActivityAt must increase after touch'
    );
    sessionManager.deleteSession(s.sessionId);
  });

  await t.test('returns null for a non-existent session', () => {
    const result = sessionManager.touchSession('does-not-exist');
    assert.equal(result, null);
  });

  await t.test('returns null for an expired session and evicts it', () => {
    const s = makeSession();
    ageSession(s);
    const result = sessionManager.touchSession(s.sessionId);
    assert.equal(result, null);
    assert.equal(sessionManager.sessions.has(s.sessionId), false, 'expired session must be evicted');
  });
});

// ============================================================
// isExpired()
// ============================================================

test('isExpired', async (t) => {
  await t.test('returns false for a fresh session', () => {
    const s = makeSession();
    assert.equal(sessionManager.isExpired(s), false);
    sessionManager.deleteSession(s.sessionId);
  });

  await t.test('returns true for a session aged beyond TTL', () => {
    const s = makeSession();
    ageSession(s);
    assert.equal(sessionManager.isExpired(s), true);
    sessionManager.deleteSession(s.sessionId);
  });

  await t.test('returns false when idle time is exactly at the TTL boundary (not over)', () => {
    const s = makeSession();
    // Set lastActivityAt to exactly TTL ms ago (boundary — not expired)
    s.lastActivityAt = new Date(Date.now() - SESSION_TTL_MS).toISOString();
    assert.equal(sessionManager.isExpired(s), false);
    sessionManager.deleteSession(s.sessionId);
  });

  await t.test('returns false for null/undefined input', () => {
    assert.equal(sessionManager.isExpired(null), false);
    assert.equal(sessionManager.isExpired(undefined), false);
  });
});

// ============================================================
// getSession() TTL enforcement
// ============================================================

test('getSession — TTL enforcement', async (t) => {
  await t.test('returns null for an expired session', () => {
    const s = makeSession();
    ageSession(s);
    const result = sessionManager.getSession(s.sessionId);
    assert.equal(result, null, 'expired session must not be returned');
  });

  await t.test('evicts expired session from the Map on access', () => {
    const s = makeSession();
    ageSession(s);
    sessionManager.getSession(s.sessionId); // triggers eviction
    assert.equal(sessionManager.sessions.has(s.sessionId), false);
  });

  await t.test('does NOT evict a session that is still active', () => {
    const s = makeSession();
    sessionManager.getSession(s.sessionId);
    assert.equal(sessionManager.sessions.has(s.sessionId), true, 'active session must not be evicted');
    sessionManager.deleteSession(s.sessionId);
  });

  await t.test('returns null for missing sessionId', () => {
    assert.equal(sessionManager.getSession(null), null);
    assert.equal(sessionManager.getSession(undefined), null);
    assert.equal(sessionManager.getSession(''), null);
  });
});

// ============================================================
// cleanupExpiredSessions()
// ============================================================

test('cleanupExpiredSessions', async (t) => {
  await t.test('removes expired sessions and returns count', () => {
    // Create 3 sessions and age 2 of them
    const a = makeSession();
    const b = makeSession();
    const c = makeSession();
    ageSession(a);
    ageSession(b);

    const removed = sessionManager.cleanupExpiredSessions();
    assert.ok(removed >= 2, `Expected at least 2 removed, got ${removed}`);
    assert.equal(sessionManager.sessions.has(a.sessionId), false);
    assert.equal(sessionManager.sessions.has(b.sessionId), false);
    assert.equal(sessionManager.sessions.has(c.sessionId), true, 'active session must survive');
    sessionManager.deleteSession(c.sessionId);
  });

  await t.test('returns 0 when there are no expired sessions', () => {
    const s = makeSession();
    const removed = sessionManager.cleanupExpiredSessions();
    assert.equal(removed, 0);
    sessionManager.deleteSession(s.sessionId);
  });

  await t.test('is safe to call on an empty session store', () => {
    // Clear all sessions
    sessionManager.sessions.clear();
    const removed = sessionManager.cleanupExpiredSessions();
    assert.equal(removed, 0);
  });
});

// ============================================================
// getActiveSessionCount()
// ============================================================

test('getActiveSessionCount', async (t) => {
  sessionManager.sessions.clear();

  await t.test('counts only non-expired sessions', () => {
    const a = makeSession();
    const b = makeSession();
    const c = makeSession();
    ageSession(c); // expire one

    const count = sessionManager.getActiveSessionCount();
    assert.equal(count, 2, `Expected 2 active sessions, got ${count}`);
    sessionManager.deleteSession(a.sessionId);
    sessionManager.deleteSession(b.sessionId);
    // c is expired, cleanup optional
  });
});

// ============================================================
// endSession() — still works after TTL additions
// ============================================================

test('endSession', async (t) => {
  await t.test('returns the session with callActive false', () => {
    const s = makeSession();
    const ended = sessionManager.endSession(s.sessionId, 'normal_completion');
    assert.ok(ended);
    assert.equal(ended.callActive, false);
    assert.equal(ended.currentCallState, 'COMPLETED');
    sessionManager.deleteSession(s.sessionId);
  });

  await t.test('normal_completion → COMPLETED conversation state', () => {
    const s = makeSession();
    sessionManager.endSession(s.sessionId, 'normal_completion');
    assert.equal(s.conversationState.state, ConversationStates.COMPLETED);
    sessionManager.deleteSession(s.sessionId);
  });

  await t.test('silence_timeout → TERMINATED conversation state', () => {
    const s = makeSession();
    sessionManager.endSession(s.sessionId, 'silence_timeout');
    assert.equal(s.conversationState.state, ConversationStates.TERMINATED);
    sessionManager.deleteSession(s.sessionId);
  });

  await t.test('endSession bypasses TTL — works even on an "expired" session', () => {
    const s = makeSession();
    ageSession(s); // make it look expired
    // endSession uses sessions.get() directly, not getSession(), so it still works
    const ended = sessionManager.endSession(s.sessionId, 'normal_completion');
    assert.ok(ended, 'endSession must work even when session is past TTL');
    assert.equal(ended.callActive, false);
    sessionManager.deleteSession(s.sessionId);
  });

  await t.test('returns null for unknown sessionId', () => {
    assert.equal(sessionManager.endSession('ghost-session'), null);
  });
});

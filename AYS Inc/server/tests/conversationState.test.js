/**
 * Conversation State Machine Tests — Task 2.1
 *
 * Covers:
 *  - State constants correctness
 *  - createInitialConversationState() initialization
 *  - isValidState()
 *  - canTransition() — all valid and a representative set of invalid paths
 *  - transition() — success, invalid-state, invalid-transition errors
 *  - isTerminalState()
 *  - getAllowedTransitions()
 *  - SessionManager integration — every new session has a valid conversationState
 *  - SessionManager.endSession() — advances conversationState to terminal state
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ConversationStates,
  createInitialConversationState,
  isValidState,
  canTransition,
  transition,
  isTerminalState,
  getAllowedTransitions
} from '../src/conversationState.js';

import { sessionManager } from '../src/sessionManager.js';

// ============================================================
// State constants
// ============================================================

test('ConversationStates constants', (t) => {
  const expected = [
    'INITIAL',
    'GATHERING_CALLER_INFO',
    'INTENT_IDENTIFIED',
    'CONFIRMING_ACTION',
    'EXECUTING_ACTION',
    'COMPLETED',
    'TERMINATED'
  ];

  for (const s of expected) {
    assert.equal(ConversationStates[s], s, `ConversationStates.${s} must equal "${s}"`);
  }

  // Object is frozen — cannot add new states at runtime
  assert.throws(() => {
    ConversationStates.NEW_FAKE = 'NEW_FAKE';
  }, TypeError);
});

// ============================================================
// createInitialConversationState()
// ============================================================

test('createInitialConversationState', async (t) => {
  await t.test('returns an object with state INITIAL', () => {
    const cs = createInitialConversationState();
    assert.equal(cs.state, ConversationStates.INITIAL);
  });

  await t.test('history starts with exactly [INITIAL]', () => {
    const cs = createInitialConversationState();
    assert.deepEqual(cs.history, [ConversationStates.INITIAL]);
  });

  await t.test('each call returns a new independent object', () => {
    const a = createInitialConversationState();
    const b = createInitialConversationState();
    a.history.push('FAKE');
    assert.equal(b.history.length, 1, 'histories must be independent');
  });
});

// ============================================================
// isValidState()
// ============================================================

test('isValidState', async (t) => {
  await t.test('returns true for all defined states', () => {
    for (const s of Object.values(ConversationStates)) {
      assert.equal(isValidState(s), true, `${s} should be valid`);
    }
  });

  await t.test('returns false for an unknown string', () => {
    assert.equal(isValidState('COLLECTING_INFO'), false);
    assert.equal(isValidState('CONFIRMING'), false);
    assert.equal(isValidState(''), false);
  });

  await t.test('returns false for non-string values', () => {
    assert.equal(isValidState(null), false);
    assert.equal(isValidState(undefined), false);
    assert.equal(isValidState(42), false);
  });
});

// ============================================================
// canTransition()
// ============================================================

test('canTransition — valid paths', async (t) => {
  const validPaths = [
    ['INITIAL', 'GATHERING_CALLER_INFO'],
    ['INITIAL', 'INTENT_IDENTIFIED'],
    ['INITIAL', 'COMPLETED'],
    ['INITIAL', 'TERMINATED'],
    ['GATHERING_CALLER_INFO', 'GATHERING_CALLER_INFO'], // self-loop
    ['GATHERING_CALLER_INFO', 'INTENT_IDENTIFIED'],
    ['GATHERING_CALLER_INFO', 'CONFIRMING_ACTION'],
    ['GATHERING_CALLER_INFO', 'COMPLETED'],
    ['GATHERING_CALLER_INFO', 'TERMINATED'],
    ['INTENT_IDENTIFIED', 'GATHERING_CALLER_INFO'],
    ['INTENT_IDENTIFIED', 'CONFIRMING_ACTION'],
    ['INTENT_IDENTIFIED', 'EXECUTING_ACTION'],
    ['INTENT_IDENTIFIED', 'COMPLETED'],
    ['INTENT_IDENTIFIED', 'TERMINATED'],
    ['CONFIRMING_ACTION', 'GATHERING_CALLER_INFO'],
    ['CONFIRMING_ACTION', 'INTENT_IDENTIFIED'],
    ['CONFIRMING_ACTION', 'EXECUTING_ACTION'],
    ['CONFIRMING_ACTION', 'COMPLETED'],
    ['CONFIRMING_ACTION', 'TERMINATED'],
    ['EXECUTING_ACTION', 'GATHERING_CALLER_INFO'],
    ['EXECUTING_ACTION', 'INTENT_IDENTIFIED'],
    ['EXECUTING_ACTION', 'CONFIRMING_ACTION'],
    ['EXECUTING_ACTION', 'COMPLETED'],
    ['EXECUTING_ACTION', 'TERMINATED']
  ];

  for (const [from, to] of validPaths) {
    await t.test(`${from} → ${to}`, () => {
      assert.equal(canTransition(from, to), true, `Expected ${from} → ${to} to be allowed`);
    });
  }
});

test('canTransition — invalid paths', async (t) => {
  const invalidPaths = [
    ['INITIAL', 'EXECUTING_ACTION'],       // must go through INTENT_IDENTIFIED first
    ['INITIAL', 'CONFIRMING_ACTION'],      // must gather info first
    ['COMPLETED', 'INITIAL'],              // no exit from terminal states
    ['COMPLETED', 'GATHERING_CALLER_INFO'],
    ['COMPLETED', 'INTENT_IDENTIFIED'],
    ['TERMINATED', 'INITIAL'],
    ['TERMINATED', 'COMPLETED'],
    ['EXECUTING_ACTION', 'INITIAL']        // cannot go back to very start
  ];

  for (const [from, to] of invalidPaths) {
    await t.test(`${from} → ${to} must be rejected`, () => {
      assert.equal(canTransition(from, to), false, `Expected ${from} → ${to} to be disallowed`);
    });
  }

  await t.test('returns false for unknown state as "from"', () => {
    assert.equal(canTransition('FAKE_STATE', 'COMPLETED'), false);
  });

  await t.test('returns false for unknown state as "to"', () => {
    assert.equal(canTransition('INITIAL', 'FAKE_STATE'), false);
  });
});

// ============================================================
// transition()
// ============================================================

test('transition — success cases', async (t) => {
  await t.test('advances state and appends to history', () => {
    const cs = createInitialConversationState();
    const next = transition(cs, ConversationStates.GATHERING_CALLER_INFO);
    assert.equal(next.state, ConversationStates.GATHERING_CALLER_INFO);
    assert.deepEqual(next.history, [
      ConversationStates.INITIAL,
      ConversationStates.GATHERING_CALLER_INFO
    ]);
  });

  await t.test('chained transitions build correct history', () => {
    let cs = createInitialConversationState();
    cs = transition(cs, ConversationStates.GATHERING_CALLER_INFO);
    cs = transition(cs, ConversationStates.INTENT_IDENTIFIED);
    cs = transition(cs, ConversationStates.CONFIRMING_ACTION);
    cs = transition(cs, ConversationStates.EXECUTING_ACTION);
    cs = transition(cs, ConversationStates.COMPLETED);

    assert.equal(cs.state, ConversationStates.COMPLETED);
    assert.equal(cs.history.length, 6);
    assert.equal(cs.history[0], ConversationStates.INITIAL);
    assert.equal(cs.history[5], ConversationStates.COMPLETED);
  });

  await t.test('original conversationState object is not mutated', () => {
    const original = createInitialConversationState();
    transition(original, ConversationStates.GATHERING_CALLER_INFO);
    assert.equal(original.state, ConversationStates.INITIAL);
    assert.equal(original.history.length, 1);
  });
});

test('transition — error cases', async (t) => {
  await t.test('throws INVALID_TRANSITION for a disallowed path', () => {
    const cs = createInitialConversationState();
    assert.throws(
      () => transition(cs, ConversationStates.EXECUTING_ACTION),
      (err) => {
        assert.equal(err.code, 'INVALID_TRANSITION');
        assert.equal(err.from, ConversationStates.INITIAL);
        assert.equal(err.to, ConversationStates.EXECUTING_ACTION);
        return true;
      }
    );
  });

  await t.test('throws UNKNOWN_STATE for an unrecognised target state', () => {
    const cs = createInitialConversationState();
    assert.throws(
      () => transition(cs, 'COLLECTING_INFO'),
      (err) => {
        assert.equal(err.code, 'UNKNOWN_STATE');
        return true;
      }
    );
  });

  await t.test('throws INVALID_STATE_OBJECT when passed null', () => {
    assert.throws(
      () => transition(null, ConversationStates.COMPLETED),
      (err) => {
        assert.equal(err.code, 'INVALID_STATE_OBJECT');
        return true;
      }
    );
  });

  await t.test('throws INVALID_STATE_OBJECT when state property is missing', () => {
    assert.throws(
      () => transition({ history: [] }, ConversationStates.COMPLETED),
      (err) => {
        assert.equal(err.code, 'INVALID_STATE_OBJECT');
        return true;
      }
    );
  });

  await t.test('throws INVALID_TRANSITION from COMPLETED (terminal)', () => {
    let cs = createInitialConversationState();
    cs = transition(cs, ConversationStates.COMPLETED);
    assert.throws(
      () => transition(cs, ConversationStates.INITIAL),
      (err) => {
        assert.equal(err.code, 'INVALID_TRANSITION');
        return true;
      }
    );
  });

  await t.test('throws INVALID_TRANSITION from TERMINATED (terminal)', () => {
    let cs = createInitialConversationState();
    cs = transition(cs, ConversationStates.TERMINATED);
    assert.throws(
      () => transition(cs, ConversationStates.GATHERING_CALLER_INFO),
      (err) => {
        assert.equal(err.code, 'INVALID_TRANSITION');
        return true;
      }
    );
  });
});

// ============================================================
// isTerminalState()
// ============================================================

test('isTerminalState', async (t) => {
  await t.test('COMPLETED is terminal', () => {
    assert.equal(isTerminalState(ConversationStates.COMPLETED), true);
  });

  await t.test('TERMINATED is terminal', () => {
    assert.equal(isTerminalState(ConversationStates.TERMINATED), true);
  });

  const nonTerminal = [
    'INITIAL',
    'GATHERING_CALLER_INFO',
    'INTENT_IDENTIFIED',
    'CONFIRMING_ACTION',
    'EXECUTING_ACTION'
  ];

  for (const s of nonTerminal) {
    await t.test(`${s} is NOT terminal`, () => {
      assert.equal(isTerminalState(s), false);
    });
  }

  await t.test('returns false for unknown state', () => {
    assert.equal(isTerminalState('FAKE'), false);
  });
});

// ============================================================
// getAllowedTransitions()
// ============================================================

test('getAllowedTransitions', async (t) => {
  await t.test('returns non-empty array for non-terminal states', () => {
    const targets = getAllowedTransitions(ConversationStates.INITIAL);
    assert.ok(targets.length > 0);
    assert.ok(targets.includes(ConversationStates.GATHERING_CALLER_INFO));
  });

  await t.test('returns empty array for terminal states', () => {
    assert.deepEqual(getAllowedTransitions(ConversationStates.COMPLETED), []);
    assert.deepEqual(getAllowedTransitions(ConversationStates.TERMINATED), []);
  });

  await t.test('returns empty array for unknown states', () => {
    assert.deepEqual(getAllowedTransitions('FAKE'), []);
  });
});

// ============================================================
// SessionManager integration
// ============================================================

test('SessionManager — conversationState integration', async (t) => {
  await t.test('new session has conversationState field', () => {
    const session = sessionManager.createSession();
    assert.ok(session.conversationState, 'conversationState must exist');
    sessionManager.deleteSession(session.sessionId);
  });

  await t.test('new session conversationState.state is INITIAL', () => {
    const session = sessionManager.createSession();
    assert.equal(session.conversationState.state, ConversationStates.INITIAL);
    sessionManager.deleteSession(session.sessionId);
  });

  await t.test('new session conversationState.history starts with INITIAL', () => {
    const session = sessionManager.createSession();
    assert.deepEqual(session.conversationState.history, [ConversationStates.INITIAL]);
    sessionManager.deleteSession(session.sessionId);
  });

  await t.test('two sessions have independent conversationState objects', () => {
    const a = sessionManager.createSession();
    const b = sessionManager.createSession();
    a.conversationState.history.push('FAKE');
    assert.equal(b.conversationState.history.length, 1, 'Session B history must remain unaffected');
    sessionManager.deleteSession(a.sessionId);
    sessionManager.deleteSession(b.sessionId);
  });

  await t.test('endSession with normal reason → COMPLETED terminal state', () => {
    const session = sessionManager.createSession();
    const ended = sessionManager.endSession(session.sessionId, 'normal_completion');
    assert.equal(ended.conversationState.state, ConversationStates.COMPLETED);
    assert.ok(isTerminalState(ended.conversationState.state));
    sessionManager.deleteSession(session.sessionId);
  });

  await t.test('endSession with silence_timeout reason → TERMINATED terminal state', () => {
    const session = sessionManager.createSession();
    const ended = sessionManager.endSession(session.sessionId, 'silence_timeout');
    assert.equal(ended.conversationState.state, ConversationStates.TERMINATED);
    assert.ok(isTerminalState(ended.conversationState.state));
    sessionManager.deleteSession(session.sessionId);
  });

  await t.test('endSession with error reason → TERMINATED terminal state', () => {
    const session = sessionManager.createSession();
    const ended = sessionManager.endSession(session.sessionId, 'error');
    assert.equal(ended.conversationState.state, ConversationStates.TERMINATED);
    sessionManager.deleteSession(session.sessionId);
  });

  await t.test('endSession records terminal state in history', () => {
    const session = sessionManager.createSession();
    const ended = sessionManager.endSession(session.sessionId, 'normal_completion');
    assert.ok(ended.conversationState.history.includes(ConversationStates.COMPLETED));
    sessionManager.deleteSession(session.sessionId);
  });

  await t.test('existing currentCallState field is preserved after endSession', () => {
    const session = sessionManager.createSession();
    sessionManager.endSession(session.sessionId, 'normal_completion');
    assert.equal(session.currentCallState, 'COMPLETED');
    sessionManager.deleteSession(session.sessionId);
  });
});

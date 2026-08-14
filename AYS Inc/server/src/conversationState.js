/**
 * Conversation State Machine — Task 2.1
 *
 * Defines the formal, spec-compliant conversation states and allowed transitions
 * for the AYS Inc. receptionist agent.
 *
 * States (from docs/backend-agent-core-spec.md, Section: Conversation State Model):
 *   INITIAL              — Session just created, greeting delivered, no caller input yet.
 *   GATHERING_CALLER_INFO — Receptionist is collecting required caller information.
 *   INTENT_IDENTIFIED    — Caller intent has been determined; preparing for action.
 *   CONFIRMING_ACTION    — Reviewing collected details with the caller before executing.
 *   EXECUTING_ACTION     — Backend action (booking, transfer, message, etc.) is in progress.
 *   COMPLETED            — Call ended normally (caller hung up or task finished).
 *   TERMINATED           — Call ended abnormally (silence timeout, error, forced end).
 *
 * Allowed transitions are defined explicitly. Any transition not listed here
 * is invalid and will throw a structured error.
 */

// ---------------------------------------------------------------------------
// State constants
// ---------------------------------------------------------------------------

export const ConversationStates = Object.freeze({
  INITIAL: 'INITIAL',
  GATHERING_CALLER_INFO: 'GATHERING_CALLER_INFO',
  INTENT_IDENTIFIED: 'INTENT_IDENTIFIED',
  CONFIRMING_ACTION: 'CONFIRMING_ACTION',
  EXECUTING_ACTION: 'EXECUTING_ACTION',
  COMPLETED: 'COMPLETED',
  TERMINATED: 'TERMINATED'
});

// ---------------------------------------------------------------------------
// Allowed transitions
// Each key is a "from" state; its value is the Set of valid "to" states.
// ---------------------------------------------------------------------------

const ALLOWED_TRANSITIONS = new Map([
  [
    ConversationStates.INITIAL,
    new Set([
      ConversationStates.GATHERING_CALLER_INFO,
      ConversationStates.INTENT_IDENTIFIED,
      ConversationStates.COMPLETED,    // caller hangs up immediately
      ConversationStates.TERMINATED    // silence timeout from the very first turn
    ])
  ],
  [
    ConversationStates.GATHERING_CALLER_INFO,
    new Set([
      ConversationStates.GATHERING_CALLER_INFO, // still collecting — self-loop allowed
      ConversationStates.INTENT_IDENTIFIED,
      ConversationStates.CONFIRMING_ACTION,
      ConversationStates.COMPLETED,
      ConversationStates.TERMINATED
    ])
  ],
  [
    ConversationStates.INTENT_IDENTIFIED,
    new Set([
      ConversationStates.GATHERING_CALLER_INFO, // need more info for the identified intent
      ConversationStates.CONFIRMING_ACTION,
      ConversationStates.EXECUTING_ACTION,
      ConversationStates.COMPLETED,
      ConversationStates.TERMINATED
    ])
  ],
  [
    ConversationStates.CONFIRMING_ACTION,
    new Set([
      ConversationStates.GATHERING_CALLER_INFO, // caller corrects details — go back
      ConversationStates.INTENT_IDENTIFIED,     // caller changes mind on intent
      ConversationStates.EXECUTING_ACTION,
      ConversationStates.COMPLETED,
      ConversationStates.TERMINATED
    ])
  ],
  [
    ConversationStates.EXECUTING_ACTION,
    new Set([
      ConversationStates.GATHERING_CALLER_INFO, // action failed — ask for alternative info
      ConversationStates.INTENT_IDENTIFIED,     // action done — check for another request
      ConversationStates.CONFIRMING_ACTION,     // need re-confirmation after failure
      ConversationStates.COMPLETED,
      ConversationStates.TERMINATED
    ])
  ],
  // Terminal states have no outgoing transitions.
  [ConversationStates.COMPLETED, new Set()],
  [ConversationStates.TERMINATED, new Set()]
]);

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Returns a fresh conversation state object initialised to INITIAL.
 * This is the only entry point for creating a new state.
 *
 * @returns {{ state: string, history: string[] }}
 */
export function createInitialConversationState() {
  return {
    state: ConversationStates.INITIAL,
    history: [ConversationStates.INITIAL]
  };
}

/**
 * Returns true when the given state value is a recognised conversation state.
 *
 * @param {string} state
 * @returns {boolean}
 */
export function isValidState(state) {
  return Object.values(ConversationStates).includes(state);
}

/**
 * Returns true when a transition from `from` to `to` is permitted.
 *
 * @param {string} from
 * @param {string} to
 * @returns {boolean}
 */
export function canTransition(from, to) {
  if (!isValidState(from) || !isValidState(to)) return false;
  const allowed = ALLOWED_TRANSITIONS.get(from);
  return allowed ? allowed.has(to) : false;
}

/**
 * Attempts the transition from the current state to `nextState`.
 * Returns the updated conversation state object on success.
 * Throws a structured error on invalid transitions.
 *
 * @param {{ state: string, history: string[] }} conversationState
 * @param {string} nextState
 * @returns {{ state: string, history: string[] }}
 * @throws {{ code: string, message: string, from: string, to: string }}
 */
export function transition(conversationState, nextState) {
  if (!conversationState || typeof conversationState.state !== 'string') {
    throw {
      code: 'INVALID_STATE_OBJECT',
      message: 'conversationState must be an object with a valid state property.',
      from: undefined,
      to: nextState
    };
  }

  const from = conversationState.state;

  if (!isValidState(nextState)) {
    throw {
      code: 'UNKNOWN_STATE',
      message: `"${nextState}" is not a recognised conversation state.`,
      from,
      to: nextState
    };
  }

  if (!canTransition(from, nextState)) {
    throw {
      code: 'INVALID_TRANSITION',
      message: `Transition from "${from}" to "${nextState}" is not permitted.`,
      from,
      to: nextState
    };
  }

  const updated = {
    state: nextState,
    history: [...conversationState.history, nextState]
  };

  return updated;
}

/**
 * Returns true when the given state is a terminal state (no further transitions allowed).
 *
 * @param {string} state
 * @returns {boolean}
 */
export function isTerminalState(state) {
  if (!isValidState(state)) return false;
  const allowed = ALLOWED_TRANSITIONS.get(state);
  return allowed ? allowed.size === 0 : false;
}

/**
 * Returns the full set of states that are reachable from the given state.
 * Useful for documentation and debugging.
 *
 * @param {string} from
 * @returns {string[]}
 */
export function getAllowedTransitions(from) {
  if (!isValidState(from)) return [];
  const allowed = ALLOWED_TRANSITIONS.get(from);
  return allowed ? [...allowed] : [];
}

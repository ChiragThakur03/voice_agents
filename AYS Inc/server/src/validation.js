/**
 * Validation Module — Task 1.2
 *
 * Lightweight schema validation for API request payloads and Action Layer inputs.
 * Returns structured { valid, errors } results so callers can produce consistent
 * HTTP 400/422 error envelopes without leaking internal implementation details.
 *
 * Error categories align with the spec Error Contract (Section: API Contracts):
 *   INVALID_REQUEST   — malformed or missing payload fields
 *   INVALID_SESSION   — session identifier format violations
 *   VALIDATION_ERROR  — semantic constraint violations (type, range, length)
 */

// ---------------------------------------------------------------------------
// Core schema helper
// ---------------------------------------------------------------------------

/**
 * Run a list of rule functions against an object.
 * Each rule returns null on pass or a { field, message } object on failure.
 *
 * @param {object} data       — the object to validate
 * @param {Function[]} rules  — array of rule functions: (data) => null | { field, message }
 * @returns {{ valid: boolean, errors: Array<{ field: string, message: string }> }}
 */
function runRules(data, rules) {
  const errors = [];
  for (const rule of rules) {
    const result = rule(data);
    if (result) {
      errors.push(result);
    }
  }
  return { valid: errors.length === 0, errors };
}

// ---------------------------------------------------------------------------
// Primitive rule factories
// ---------------------------------------------------------------------------

/**
 * Require a field to be present and non-empty (non-null, non-undefined, non-blank-string).
 */
function required(field, label) {
  return (data) => {
    const val = data == null ? undefined : data[field];
    if (val === undefined || val === null || val === '') {
      return { field, message: `${label || field} is required.` };
    }
    return null;
  };
}

/**
 * Require a field to be a non-empty string when present.
 */
function isString(field, label) {
  return (data) => {
    const val = data == null ? undefined : data[field];
    if (val !== undefined && val !== null && typeof val !== 'string') {
      return { field, message: `${label || field} must be a string.` };
    }
    return null;
  };
}

/**
 * Require a string field not to exceed maxLength characters.
 */
function maxLength(field, max, label) {
  return (data) => {
    const val = data == null ? undefined : data[field];
    if (typeof val === 'string' && val.length > max) {
      return { field, message: `${label || field} must not exceed ${max} characters.` };
    }
    return null;
  };
}

/**
 * Require a string field to match a regular expression.
 */
function matches(field, regex, message) {
  return (data) => {
    const val = data == null ? undefined : data[field];
    if (val !== undefined && val !== null && typeof val === 'string' && !regex.test(val)) {
      return { field, message };
    }
    return null;
  };
}

/**
 * Require a field to be one of an allowed set of values when present.
 */
function oneOf(field, allowed, label) {
  return (data) => {
    const val = data == null ? undefined : data[field];
    if (val !== undefined && val !== null && !allowed.includes(val)) {
      return {
        field,
        message: `${label || field} must be one of: ${allowed.join(', ')}.`
      };
    }
    return null;
  };
}

// ---------------------------------------------------------------------------
// Session ID format rule
// ---------------------------------------------------------------------------

/**
 * A session ID is valid when it:
 *  - is a non-empty string
 *  - contains only alphanumeric chars, underscores, and hyphens
 *  - is between 1 and 128 characters
 */
const SESSION_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

function validSessionId(field) {
  return (data) => {
    const val = data == null ? undefined : data[field];
    if (val === undefined || val === null || val === '') {
      return { field, message: `${field} is required.` };
    }
    if (typeof val !== 'string') {
      return { field, message: `${field} must be a string.` };
    }
    if (!SESSION_ID_PATTERN.test(val)) {
      return {
        field,
        message: `${field} must be 1–128 characters and may only contain letters, digits, underscores, and hyphens.`
      };
    }
    return null;
  };
}

// ---------------------------------------------------------------------------
// API payload schemas
// ---------------------------------------------------------------------------

/**
 * POST /api/receptionist/start-session
 * customSessionId is optional; if provided it must be a valid session ID string.
 */
export function validateCreateSession(body) {
  const data = body || {};
  const rules = [
    isString('customSessionId', 'customSessionId'),
    maxLength('customSessionId', 128, 'customSessionId'),
    matches(
      'customSessionId',
      /^[a-zA-Z0-9_-]*$/,
      'customSessionId may only contain letters, digits, underscores, and hyphens.'
    )
  ];

  // Only validate customSessionId when it was supplied
  const filtered = rules.map((rule) => {
    if (!('customSessionId' in data) || data.customSessionId === undefined) {
      return () => null;
    }
    return rule;
  });

  return runRules(data, filtered);
}

/**
 * POST /api/receptionist/process-turn
 * Required: sessionId (valid session ID format)
 * Required: text (non-empty string, max 4096 chars — caller transcript)
 */
export function validateProcessTurn(body) {
  const data = body || {};
  return runRules(data, [
    validSessionId('sessionId'),
    required('text', 'text'),
    isString('text', 'text'),
    maxLength('text', 4096, 'text')
  ]);
}

/**
 * POST /api/receptionist/end-session
 * Required: sessionId (valid session ID format)
 * Optional: reason (string, max 256 chars)
 */
export function validateEndCall(body) {
  const data = body || {};
  return runRules(data, [
    validSessionId('sessionId'),
    isString('reason', 'reason'),
    maxLength('reason', 256, 'reason')
  ]);
}

// ---------------------------------------------------------------------------
// Action / Tool input schemas
// ---------------------------------------------------------------------------

/**
 * bookAppointment action input.
 * Required: clientName, date, time
 * Optional: service, phone, staffName
 */
export function validateBookAppointment(input) {
  const data = input || {};
  return runRules(data, [
    required('clientName', 'clientName'),
    isString('clientName', 'clientName'),
    maxLength('clientName', 256, 'clientName'),
    required('date', 'date'),
    isString('date', 'date'),
    matches('date', /^\d{4}-\d{2}-\d{2}$/, 'date must be in YYYY-MM-DD format.'),
    required('time', 'time'),
    isString('time', 'time'),
    maxLength('time', 64, 'time'),
    isString('service', 'service'),
    maxLength('service', 256, 'service'),
    isString('phone', 'phone'),
    maxLength('phone', 32, 'phone'),
    isString('staffName', 'staffName'),
    maxLength('staffName', 256, 'staffName')
  ]);
}

/**
 * rescheduleAppointment action input.
 * Required: appointmentId, newDate, newTime
 */
export function validateRescheduleAppointment(input) {
  const data = input || {};
  return runRules(data, [
    required('appointmentId', 'appointmentId'),
    isString('appointmentId', 'appointmentId'),
    maxLength('appointmentId', 128, 'appointmentId'),
    required('newDate', 'newDate'),
    isString('newDate', 'newDate'),
    matches('newDate', /^\d{4}-\d{2}-\d{2}$/, 'newDate must be in YYYY-MM-DD format.'),
    required('newTime', 'newTime'),
    isString('newTime', 'newTime'),
    maxLength('newTime', 64, 'newTime')
  ]);
}

/**
 * cancelAppointment action input.
 * Required: id (appointment identifier)
 */
export function validateCancelAppointment(input) {
  const data = input || {};
  return runRules(data, [
    required('id', 'id'),
    isString('id', 'id'),
    maxLength('id', 128, 'id')
  ]);
}

/**
 * createCallerMessage action input.
 * Required: callerName, phone, reason
 * Optional: email, recipient, urgency
 */
export function validateCreateMessage(input) {
  const data = input || {};
  return runRules(data, [
    required('callerName', 'callerName'),
    isString('callerName', 'callerName'),
    maxLength('callerName', 256, 'callerName'),
    required('phone', 'phone'),
    isString('phone', 'phone'),
    maxLength('phone', 32, 'phone'),
    required('reason', 'reason'),
    isString('reason', 'reason'),
    maxLength('reason', 2048, 'reason'),
    isString('email', 'email'),
    maxLength('email', 256, 'email'),
    isString('recipient', 'recipient'),
    maxLength('recipient', 256, 'recipient'),
    isString('urgency', 'urgency'),
    oneOf('urgency', ['Normal', 'Urgent', 'High'], 'urgency')
  ]);
}

/**
 * prepareCallTransfer action input.
 * Required: staffMember object with at minimum a name property.
 */
export function validateTransferCall(input) {
  const data = input || {};
  const errors = [];

  if (!data.staffMember || typeof data.staffMember !== 'object') {
    errors.push({ field: 'staffMember', message: 'staffMember is required and must be an object.' });
  } else if (!data.staffMember.name || typeof data.staffMember.name !== 'string') {
    errors.push({ field: 'staffMember.name', message: 'staffMember.name is required and must be a string.' });
  }

  return { valid: errors.length === 0, errors };
}

// ---------------------------------------------------------------------------
// HTTP response helper
// ---------------------------------------------------------------------------

/**
 * Build a structured 400 validation-error JSON response body.
 * This keeps the error envelope consistent across all routes.
 *
 * @param {Array<{ field: string, message: string }>} errors
 * @returns {object}
 */
export function buildValidationErrorResponse(errors) {
  return {
    success: false,
    errorCategory: 'INVALID_REQUEST',
    message: 'Request validation failed. Please correct the indicated fields and retry.',
    errors
  };
}

/**
 * Express middleware factory that validates the request body with the given
 * schema function and sends a 400 response if validation fails.
 *
 * Usage:
 *   app.post('/api/…', validate(validateProcessTurn), handler)
 *
 * @param {Function} schemaFn — one of the exported validate* functions
 * @returns {Function} Express middleware
 */
export function validate(schemaFn) {
  return (req, res, next) => {
    const result = schemaFn(req.body);
    if (!result.valid) {
      return res.status(400).json(buildValidationErrorResponse(result.errors));
    }
    next();
  };
}

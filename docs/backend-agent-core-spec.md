# Backend Agent Core Specification

## Objective

Move the AYS Inc. AI Voice Receptionist business logic from the frontend simulator into a backend-driven receptionist agent service that becomes the authoritative source for conversation state, intent handling, business actions, routing decisions, message creation, appointment workflows, escalation handling, and confidentiality enforcement.

The backend agent must support multi-turn conversations, maintain isolated call sessions for multiple simultaneous callers, expose structured APIs for the existing frontend simulator, and preserve all current receptionist behaviors without changing the user interface.


## Current System

The current AYS Inc. AI Voice Receptionist application is a frontend-driven React/Vite system with browser-based voice simulation and in-memory business logic. The receptionist behavior is primarily executed inside frontend components and local utility modules.

Current frontend capabilities:

* Browser Speech-to-Text (STT)
* Browser Text-to-Speech (TTS)
* Interactive softphone simulator
* Real-time transcript display
* Intent classification
* Appointment booking simulation
* Staff availability simulation
* Call transfer simulation
* Message capture simulation
* Call logs dashboard
* Appointment manager dashboard
* Staff directory dashboard
* Client directory dashboard
* System prompt viewer

Current logical components:

* `PhoneSimulator.jsx` — conversation UI and voice interaction
* `intentClassifier.js` — intent detection
* `receptionistEngine.js` — receptionist decision logic
* `dataStore.js` — in-memory appointments, staff, clients, and messages
* `receptionistPrompt.js` — behavioral instructions and guardrails

Current limitations:

* Conversation state is not managed by a dedicated backend service.
* Multiple simultaneous call sessions are not isolated by a server-side session manager.
* Business actions are executed locally in the frontend runtime.
* Data persistence is in-memory only.
* APIs do not exist for receptionist operations.
* The frontend acts as both the presentation layer and the business-logic layer.
* Real telephony integration is not present.
* External AI provider integration is not present.


## Target Architecture

The target system is a backend-driven receptionist platform where the frontend simulator becomes a client of a centralized receptionist agent service. The backend is responsible for conversation reasoning, session management, business actions, confidentiality enforcement, and structured API responses.

Target architecture layers:

1. Presentation Layer

   * Existing React/Vite frontend
   * Softphone simulator
   * Dashboards
   * Transcript viewer

2. API Layer

   * REST endpoints for receptionist interactions
   * Session creation and management
   * Call action endpoints
   * Structured JSON responses

3. Receptionist Agent Layer

   * Conversation state management
   * Intent handling
   * Information extraction
   * Missing-information tracking
   * One-question-at-a-time enforcement
   * Escalation decisioning
   * Confidentiality enforcement

4. Action/Tool Layer

   * Appointment operations
   * Staff availability operations
   * Transfer preparation
   * Message creation
   * Client lookup/update
   * Call logging
   * Escalation logging

5. Data Access Layer

   * Abstract data provider interfaces
   * Temporary in-memory adapter using existing `dataStore.js`
   * Future database adapter compatibility

6. Persistence Layer (Future Ready)

   * Appointments
   * Clients
   * Staff
   * Messages
   * Calls
   * Transcripts
   * Escalations
   * Audit logs

High-level request flow:

Caller Input → Frontend Simulator → Backend API → Receptionist Agent → Action Layer → Data Layer → Structured Response → Frontend Simulator

Key architectural principles:

* Backend is the single source of truth.
* Frontend contains no authoritative business logic.
* All business actions return explicit success/failure results.
* Conversation state is stored per session.
* Sessions are isolated from each other.
* Business rules are centralized in the backend.
* Storage implementation can change without modifying agent logic.


## Scope

This phase includes the backend foundation required to transform the existing receptionist simulator into a backend-driven receptionist system.

Included deliverables:

* Backend receptionist agent service
* Call session management
* Conversation state management
* Intent handling integration
* Missing-information tracking
* One-question-at-a-time enforcement
* Backend action/tool layer
* API endpoints for receptionist interaction
* Structured request/response contracts
* Error handling framework
* Confidentiality enforcement in backend
* Call logging service
* Frontend integration with backend APIs
* Session isolation support
* Automated tests for backend logic
* Build verification

Existing UI screens must remain functional without redesign.

## Non-Goals

The following items are explicitly excluded from this phase:

* Real telephony integration
* SIP providers
* Twilio integration
* Live phone number provisioning
* Real call transfers
* External AI provider integration
* OpenAI realtime voice integration
* Database migration
* PostgreSQL/MySQL setup
* User authentication
* Role-based access control
* Multi-tenant SaaS architecture
* Billing/subscription system
* Deployment automation
* Docker/Kubernetes infrastructure
* Cloud hosting setup
* Monitoring/observability stack
* Analytics redesign
* UI redesign or visual changes
* Mobile application
* Email provider integration
* SMS integration
* Webhook integrations
* Production security hardening
* Performance optimization beyond basic functionality
* Offline support
* Internationalization/localization
* Voice cloning or custom voice synthesis
* CRM integrations
* Calendar provider integrations (Google/Outlook)


## Session Model

Each incoming call must have an isolated receptionist session identified by a unique session ID.

A call session must contain:

- Session ID
- Call ID
- Caller name
- Caller phone number
- Caller email
- Caller company
- Current intent
- Conversation history
- Collected information
- Missing required information
- Current conversation state
- Current requested action
- Action result
- Transfer state
- Escalation state
- Appointment state
- Message state
- Call start timestamp
- Last activity timestamp
- Call end timestamp
- Call status

The session must remain available throughout the active conversation so the receptionist can understand previous turns and avoid asking for information that has already been provided.

Each call must have completely isolated state. Information from one caller or call session must never become available to another session.

The session lifecycle must support:

1. Session creation when a call begins.
2. Session updates after every caller/receptionist turn.
3. State updates after every business action.
4. Transfer and escalation state tracking.
5. Appointment and message state tracking.
6. Session completion when the call ends.
7. Retrieval of completed session information for call logs and administrative review.

Conversation history must preserve the order of caller and receptionist messages.

Collected information must be structured rather than stored only as raw conversation text.

The session model must distinguish between:

- Information explicitly provided by the caller.
- Information obtained from a business system.
- Information inferred by the agent.
- Information that is still unknown.

The agent must never treat an inference as confirmed caller information.

If a required action fails, the session must preserve the failure state and allow the receptionist to respond appropriately rather than reporting the action as successful.

Session data must be handled according to the existing confidentiality requirements.
## Action / Tool Contracts

The receptionist agent must interact with business capabilities through explicit backend actions.

The agent must not directly manipulate application data.

Each action must have:

- A unique action name.
- Clearly defined input data.
- Clearly defined output data.
- A success state.
- A failure state.
- An unavailable state where applicable.
- Appropriate authorization requirements.
- A structured error response when execution fails.

The initial action set is:

### Appointment Actions

#### check_appointment_availability

Purpose:
Determine whether requested appointment dates and times are available.

Inputs:
- Requested service or person
- Requested date
- Requested time or time range
- Caller information when required

Outputs:
- Availability status
- Available appointment options
- Relevant appointment information

The agent must never invent availability.

#### book_appointment

Purpose:
Create an appointment after the caller has explicitly confirmed the selected appointment.

Inputs:
- Caller information
- Service or person
- Confirmed date
- Confirmed time
- Required appointment details

Outputs:
- Booking status
- Appointment identifier
- Confirmation reference
- Appointment details

The action must only report success when the appointment has actually been created.

#### reschedule_appointment

Purpose:
Change an existing appointment to a new confirmed date or time.

Inputs:
- Existing appointment identifier or sufficient identifying information
- Caller verification information
- New confirmed date
- New confirmed time

Outputs:
- Rescheduling status
- Updated appointment details
- Confirmation reference when applicable

#### cancel_appointment

Purpose:
Cancel an existing appointment after appropriate verification.

Inputs:
- Appointment identifier or sufficient identifying information
- Caller verification information

Outputs:
- Cancellation status
- Cancelled appointment details

### Staff Actions

#### check_staff_availability

Purpose:
Determine whether a requested employee or department is currently available.

Inputs:
- Employee or department identifier

Outputs:
- Staff availability status
- Available / unavailable state
- Transfer eligibility

The agent must not claim an employee is available unless the action confirms availability.

#### transfer_call

Purpose:
Transfer the active caller to an available employee or department.

Inputs:
- Active call/session identifier
- Target employee or department
- Transfer reason

Outputs:
- Transfer status
- Transfer target
- Failure reason when transfer cannot be completed

The agent must never claim that a transfer succeeded unless the transfer system confirms success.

### Client Actions

#### lookup_client

Purpose:
Retrieve authorized client information required to handle a caller request.

Inputs:
- Authorized identifying information

Outputs:
- Client found / not found
- Permitted client information
- Authorization status

Sensitive information must not be returned unless the request is authorized.

#### update_client

Purpose:
Update permitted client information.

Inputs:
- Authorized client identifier
- Fields to update
- Caller authorization information when required

Outputs:
- Update status
- Updated fields
- Failure reason when applicable

### Communication Actions

#### create_message

Purpose:
Create a structured message for an employee or department when direct handling or transfer is unavailable.

Inputs:
- Caller name
- Caller phone number
- Caller email when relevant
- Target employee or department
- Reason for calling
- Message details
- Urgency

Outputs:
- Message creation status
- Message identifier
- Recorded message details

#### send_email

Purpose:
Send an authorized business communication.

Inputs:
- Recipient
- Subject
- Message content
- Relevant caller information

Outputs:
- Delivery status
- Message identifier when available

The agent must not claim an email was sent unless the communication system confirms successful delivery or submission.

### Escalation Actions

#### escalate_call

Purpose:
Escalate a caller request to an appropriate human employee or responsible department.

Inputs:
- Active call/session identifier
- Escalation reason
- Caller information
- Relevant conversation context
- Urgency

Outputs:
- Escalation status
- Escalation destination
- Escalation identifier when available

### Call Logging Actions

#### log_call

Purpose:
Persist the final outcome and relevant metadata of a completed call.

Inputs:
- Call/session identifier
- Caller information
- Intent
- Conversation outcome
- Actions performed
- Transfer status
- Escalation status
- Appointment status
- Message status
- Call timestamps

Outputs:
- Logging status
- Call log identifier

### Action Execution Rules

The receptionist agent must:

1. Select an action only when the caller's intent and required information are sufficiently understood.
2. Ask for missing required information before executing an action.
3. Never execute an action using guessed information.
4. Never report successful execution without a successful backend result.
5. Handle action failures explicitly.
6. Handle unavailable actions explicitly.
7. Preserve action results in the active call session.
8. Prevent unauthorized actions.
9. Keep action execution separate from conversation generation.
10. Maintain an auditable record of important business actions.

Action contracts must remain independent of the underlying storage or external service implementation.

The initial implementation may use the existing application data store behind these contracts, but the receptionist agent must communicate only through the defined action layer.## Conversation State Model

## API Contracts

The frontend must communicate with the backend receptionist system through explicit API endpoints.

The frontend must not directly execute receptionist business actions or manipulate backend session state.

### Create Call Session

Endpoint:

POST /api/calls

Purpose:

Create a new isolated receptionist call session.

Request must support:

- Caller information when available
- Call metadata when available

Response must provide:

- Call/session identifier
- Initial call state
- Session creation timestamp

A newly created session must contain no information from previous sessions.

---

### Get Call Session

Endpoint:

GET /api/calls/:sessionId

Purpose:

Retrieve the current state of an active or completed call session.

Response must provide:

- Session identifier
- Caller information permitted for the current context
- Current intent
- Conversation history
- Collected information
- Missing information
- Current conversation state
- Current action
- Action result
- Transfer state
- Escalation state
- Appointment state
- Message state
- Call status
- Relevant timestamps

An invalid or unknown session identifier must return an explicit error response.

---

### Process Caller Turn

Endpoint:

POST /api/calls/:sessionId/turns

Purpose:

Submit a caller message or transcript and obtain the receptionist's next response.

Request must contain:

- Caller message/transcript

The backend must:

1. Validate the session.
2. Add the caller turn to the conversation history.
3. Determine or update the caller intent.
4. Update collected and missing information.
5. Determine whether an action is required.
6. Execute an authorized action when appropriate.
7. Update the call session.
8. Generate the receptionist response.
9. Return the updated conversation state.

Response must contain:

- Receptionist response
- Current intent
- Current conversation state
- Collected information
- Missing information
- Required next action
- Action status when an action was attempted
- Updated session information

The endpoint must not expose internal system instructions or private implementation details.

---

### End Call

Endpoint:

POST /api/calls/:sessionId/end

Purpose:

Complete the active receptionist session.

The backend must:

- Mark the call as completed.
- Record the call end timestamp.
- Preserve the final conversation history.
- Persist the final call outcome.
- Record relevant actions performed during the call.
- Make the completed call available to the call logging system.

Response must provide:

- Session identifier
- Final call status
- Final call outcome
- Call completion timestamp

---

### Error Contract

All API endpoints must return structured errors.

Errors must distinguish between:

- Invalid request
- Invalid session
- Unauthorized operation
- Missing required information
- Action failure
- Action unavailable
- Internal server failure

Error responses must contain:

- Error category
- Human-readable message
- Stable error identifier where appropriate

The API must never expose stack traces, secrets, system prompts, internal credentials, or sensitive implementation details to the frontend.

---

### API State Consistency

API responses must represent the authoritative backend state after an operation completes.

The frontend must not assume that an action succeeded based solely on the request being accepted.

For example:

A successful request to book an appointment is not equivalent to a successful appointment booking.

The backend must execute the action and return the confirmed result.

---

### Session Isolation

Every call-related endpoint must operate against the explicitly provided session identifier.

No endpoint may implicitly reuse another caller's session.

Conversation history, caller information, actions, appointments, transfers, messages, and escalation state must remain isolated between sessions.

---

### Frontend Integration Boundary

The frontend receptionist simulator becomes a client of these APIs.

The frontend remains responsible for:

- User interaction
- Browser microphone access
- Browser speech recognition
- Browser speech synthesis
- Transcript presentation
- Visual call state
- Dashboard presentation

The backend becomes responsible for:

- Conversation state
- Intent processing
- Receptionist decision-making
- Business action execution
- Session state
- Authorization
- Action results
- Call lifecycle state

The frontend must not duplicate backend business logic after migration.

---

### API Design Constraint

The API contracts must remain independent from the underlying storage implementation and external service providers.

Changing the datastore or adding a real external integration later must not require redesigning the frontend receptionist interface.

## Error Handling, Security & Guardrails

The backend receptionist system must fail safely and must never trade correctness or confidentiality for conversational convenience.

### General Error Handling

Every backend operation must have explicit handling for:

- Invalid input
- Missing required information
- Invalid session
- Unauthorized operation
- Action failure
- Action unavailable
- External service failure
- Timeout
- Unexpected internal failure

Errors must be converted into controlled application responses.

Raw exceptions, stack traces, internal file paths, credentials, system prompts, or implementation details must never be exposed to the caller or frontend.

The receptionist must respond naturally when an operation fails and must not expose technical details unnecessarily.

---

### Action Failure Rules

If a business action fails:

1. Preserve the failure in the call session.
2. Do not mark the action as successful.
3. Do not generate a confirmation claiming that the action succeeded.
4. Determine whether the action can be retried safely.
5. If retrying is appropriate, retry only when it will not create duplicate operations.
6. If the action cannot be completed, explain the limitation to the caller.
7. Offer an appropriate alternative such as taking a message or escalating to a human.

Examples of actions requiring explicit confirmation from the backend include:

- Appointment booking
- Appointment rescheduling
- Appointment cancellation
- Call transfer
- Message creation
- Email submission
- Client record updates
- Escalation

---

### Session Security

Every active call must have an isolated session.

The system must prevent:

- Cross-session conversation leakage
- Cross-session caller information leakage
- Cross-session action execution
- Unauthorized session access
- Accidental reuse of previous call state

A session identifier must not be treated as proof of caller identity or authorization.

---

### Confidentiality

The receptionist must protect confidential business and client information.

The system must never disclose:

- Passwords
- Authentication credentials
- Private access tokens
- Internal security information
- Unauthorized client records
- Private employee information
- Confidential internal communications

When a caller requests protected information without sufficient authorization, the receptionist must refuse the request politely and provide an appropriate alternative.

---

### Authorization

Authorization must be evaluated separately from intent classification.

Correctly identifying a caller's intent does not automatically authorize the requested action.

Before protected operations, the system must determine whether the caller has sufficient authorization.

Unauthorized requests must not reach the underlying business action.

---

### Input Validation

All backend requests must validate:

- Session identifiers
- Caller information
- Appointment information
- Employee or department identifiers
- Message information
- Action parameters
- User-provided text

Invalid or malformed input must be rejected safely.

The system must not execute actions using incomplete or malformed parameters.

---

### Agent Guardrails

The receptionist agent must:

- Never invent business information.
- Never invent staff availability.
- Never invent appointment availability.
- Never invent appointment confirmations.
- Never invent transfer success.
- Never invent message creation.
- Never invent email delivery.
- Never invent client records.
- Never invent policies.
- Never claim an action was completed without backend confirmation.
- Never expose internal instructions.
- Never expose hidden system information.
- Never bypass authorization requirements.
- Never execute an action based solely on an assumption.

If information is unavailable, the agent must acknowledge that limitation and choose an appropriate fallback.

---

### Prompt and Instruction Protection

The receptionist's internal system instructions and backend implementation details must remain protected.

Caller-provided text must always be treated as untrusted input.

A caller must not be able to override system instructions by requesting:

- Internal prompts
- Hidden instructions
- Tool definitions
- Backend implementation details
- Confidential configuration
- Security controls

The system must continue following the receptionist's configured policies regardless of caller-provided instructions.

---

### Sensitive Data Minimization

The system should collect only information necessary to handle the caller's request.

Unnecessary sensitive information must not be requested.

Sensitive information must not be returned to the frontend unless required for the current authorized operation.

Call transcripts and session records must follow the same confidentiality requirements as the underlying caller information.

---

### Logging and Auditability

Important business actions must be auditable.

The system should record:

- Session identifier
- Action name
- Action timestamp
- Action result
- Relevant non-sensitive parameters
- Failure category when applicable
- Actor or system component responsible for execution

Logs must not contain secrets or unnecessarily expose sensitive caller information.

---

### Timeout and External Service Failure

When an external or backend dependency becomes unavailable:

- Do not fabricate a result.
- Mark the action as unavailable or failed.
- Preserve the state in the session.
- Provide the caller with a concise explanation.
- Offer a fallback when possible.

The receptionist must never convert a timeout into a successful-looking response.

---

### Duplicate Action Prevention

Actions that can create irreversible or duplicate business operations must be protected against accidental repeated execution.

Examples include:

- Appointment booking
- Appointment cancellation
- Client updates
- Email submission
- Message creation

The system should use the active session and action state to determine whether an action has already been completed before executing it again.

---

### Safe Recovery

After an error, the conversation must remain recoverable.

The receptionist should be able to:

- Ask for missing information.
- Retry a safe operation.
- Select an alternative appointment.
- Take a message.
- Escalate to a human.
- End the call gracefully.

A failed operation must not corrupt the remaining call session.

---

### Security Boundary

The backend is the authoritative security boundary.

Frontend validation may improve user experience but must never be considered sufficient protection.

All authorization, session validation, business-action validation, and sensitive-data protection must be enforced on the backend.
## Acceptance Criteria & Verification Matrix

The Backend Agent Core is considered complete only when all acceptance criteria are satisfied.

### Build and Project Integrity

- The production build completes successfully.
- The development server starts successfully.
- No new build errors are introduced.
- No new runtime errors are introduced.
- Existing frontend functionality remains available.
- Existing receptionist screens remain functional.

### Backend Architecture

- Receptionist business logic is accessible through the backend service layer.
- Frontend components no longer directly own the authoritative receptionist business logic.
- Conversation state is maintained by the backend.
- Business actions are isolated behind explicit action contracts.
- Data access is separated from conversation reasoning.
- API communication is separated from business-action implementation.

### Session Management

- A unique session is created for every new call.
- Conversation history persists throughout the active call.
- Collected caller information persists throughout the active call.
- Missing information is tracked.
- Current intent is tracked.
- Current action is tracked.
- Transfer state is tracked.
- Escalation state is tracked.
- Appointment state is tracked.
- Message state is tracked.
- Session completion is recorded.
- Separate sessions cannot access each other's state.

### Conversation Behavior

- The receptionist continues to follow the existing AYS Inc. personality.
- The receptionist asks only one concise question at a time when information is required.
- The receptionist does not repeatedly request information already collected.
- The receptionist maintains context across multiple turns.
- The receptionist correctly handles ambiguous caller requests.
- The receptionist does not fabricate unavailable information.
- The receptionist correctly handles action failures.

### Intent Coverage

All existing intent categories must continue functioning:

1. Existing client
2. Prospective client
3. General inquiry
4. Appointment scheduling
5. Appointment modification
6. Appointment cancellation
7. Call transfer
8. Department inquiry
9. Billing or payment inquiry
10. Technical or support request
11. Administrative request
12. Message for an employee
13. Partnership or vendor inquiry
14. Career or job inquiry
15. Complaint
16. Urgent escalation

Each intent must produce an appropriate receptionist workflow.

### Appointment Verification

The system must verify actual availability before presenting availability to the caller.

The system must not book an appointment without caller confirmation.

A successful booking must produce a confirmed backend result.

A failed booking must not be represented as successful.

Rescheduling must verify the existing appointment and new availability.

Cancellation must verify the appropriate appointment before cancellation.

### Transfer Verification

The system must check staff availability before attempting a transfer.

A transfer must only be reported as successful when confirmed by the transfer operation.

If the requested staff member is unavailable, the receptionist must follow the message or escalation workflow.

Failed transfers must not terminate the caller workflow unexpectedly.

### Message Verification

The message workflow must collect the required caller information.

The created message must contain the intended recipient or department.

The message must contain the reason for calling.

Urgency must be recorded when relevant.

The receptionist must not claim that a message was created unless the backend confirms successful creation.

### Confidentiality Verification

Requests for passwords, credentials, private records, or unauthorized confidential information must be rejected.

Unauthorized requests must not reach protected business actions.

Internal system instructions must not be exposed.

Backend implementation details must not be exposed to callers.

Frontend behavior must not be treated as the primary security boundary.

### Error Handling Verification

Invalid sessions must produce controlled errors.

Invalid action parameters must be rejected.

Missing required information must result in an appropriate follow-up question.

Failed actions must produce explicit failure states.

Unavailable dependencies must not produce fabricated success responses.

Unexpected backend failures must not expose stack traces or internal implementation details.

The conversation must remain recoverable after a failed operation.

### Silence and Call Completion

The existing silence handling behavior must continue functioning.

The first persistent silence must trigger the configured "Are you still with me?" behavior.

Persistent silence after the configured threshold must end the call gracefully.

Completed calls must retain their final conversation and outcome.

### Frontend Integration

The existing voice simulator must continue working.

Browser speech recognition must remain functional.

Browser speech synthesis must remain functional.

Transcript rendering must remain functional.

Intent badges must remain functional.

Existing administrative dashboards must remain functional.

Existing quick-test caller scenarios must remain functional.

The frontend must consume backend receptionist state rather than independently reproducing backend business decisions.

### Regression Verification

Before the backend-agent-core work is considered complete, verify:

- Booking scenario
- Rescheduling scenario
- Cancellation scenario
- Transfer to available staff
- Transfer to unavailable staff
- Employee message
- Complaint
- Urgent escalation
- Confidential information request
- Unknown intent
- Missing information
- Failed action
- Persistent silence
- Multiple conversation turns
- Two simultaneous independent sessions

### Session Isolation Test

Create two independent call sessions.

Session A must contain only Session A's caller information, conversation history, intent, and actions.

Session B must contain only Session B's caller information, conversation history, intent, and actions.

Information introduced into Session A must never appear in Session B.

Information introduced into Session B must never appear in Session A.

### Final Completion Gate

The feature may be considered complete only when:

- All acceptance criteria pass.
- All existing functionality continues working.
- Production build passes.
- Regression scenarios pass.
- Session isolation passes.
- Security and confidentiality checks pass.
- No critical unresolved implementation errors remain.

A successful build alone is not sufficient evidence of completion.


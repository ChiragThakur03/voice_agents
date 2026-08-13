# Backend Agent Core Specification Validation & Implementation Task Graph

## Overview

This document provides a comprehensive review and validation of `docs/backend-agent-core-spec.md` as the authoritative specification for the AYS Inc. AI Voice Receptionist Backend Agent Core, updated with approved architectural corrections.

In accordance with strict directives:
- **No application code or specification files have been modified.**
- **No implementation work has been executed.**

---

## 1. Specification Validation Findings & Approved Architectural Corrections

### A. Missing Requirements
1. **Empty Section `## Conversation State Model` (Line 493)**
   - **Defect**: Section title `## Conversation State Model` exists at line 493, but has zero content before `## API Contracts` at line 495.
   - **Impact**: The specification lacks an explicit state machine definition (e.g., `INITIAL` -> `COLLECTING_INFO` -> `CONFIRMING_ACTION` -> `EXECUTING_ACTION` -> `COMPLETED`), state transition rules, and invalid transition handling.
2. **Silence & Inactivity API Protocol**
   - **Defect**: Acceptance criteria mandate silence handling ("first persistent silence triggers 'Are you still with me?' behavior"), but `POST /api/calls/:sessionId/turns` schema does not define how silence turns are communicated (e.g., `text: ""` vs explicit event payload `isSilence: true`).
3. **Session Lifecycle Timeouts & Garbage Collection**
   - **Defect**: The spec specifies session start and completion lifecycle events, but lacks requirements for idle session TTL (Time-To-Live), maximum call duration, or automated memory eviction for abandoned sessions.
4. **Authentication & Authorization Protocol**
   - **Architectural Decision**: Authentication is treated as a separate future feature. For this phase, an explicit authorization-context boundary (`authContext`) is defined without implementing a complete authentication system (user tables, password hashing, JWT infrastructure).
5. **Administrative Dashboard APIs**
   - **Defect**: Spec details call session APIs (`/api/calls`), but omits specification of administrative endpoints required by existing frontend dashboards (`/api/receptionist/logs`, `/api/receptionist/messages`, `/api/receptionist/staff`, `/api/receptionist/clients`).

### B. Contradictory Requirements
1. **API Endpoint Routing Contradiction**
   - **Contradiction**: Spec Section "API Contracts" mandates `/api/calls`, `/api/calls/:sessionId`, `/api/calls/:sessionId/turns`, and `/api/calls/:sessionId/end`. However, the current prototype server (`server/index.js`) and frontend `ApiClient.js` use `/api/receptionist/start-session`, `/api/receptionist/process-turn`, and `/api/receptionist/end-session`.
   - **Resolution**: Backend server must implement spec-compliant `/api/calls` endpoints while providing temporary backward-compatible aliases during frontend migration.
2. **Confirmation Guarantees vs. Mock Non-Goals**
   - **Contradiction**: Spec requires actions like `send_email` and `escalate_call` to confirm backend delivery before claiming success, while Non-Goals explicitly exclude external integrations (email providers, CRM).
   - **Resolution**: The in-memory action adapter must provide deterministic mock success/failure confirmation contracts for initial phase validation.

### C. Ambiguous Requirements
1. **"One-Question-At-A-Time" Enforcement Standard**
   - **Ambiguity**: Required across conversation reasoning, but no response payload schema field explicitly separates the single follow-up question from conversational context.
2. **Turn Payload Schema Metadata**
   - **Ambiguity**: `POST /api/calls/:sessionId/turns` payload specifies `Caller message/transcript`, but doesn't clarify whether client metadata (e.g., speech recognition confidence, turn timestamp) is accepted.

### D. Missing Dependencies & Testing Framework
1. **Testing Runner**: Node's native test runner (`node --test`) with `supertest` will be used for Express backend testing. Vite-specific test runners (such as Vitest) are omitted to avoid unnecessary backend dependencies.
2. **Schema Validation Library**: Lightweight payload schema validation helper (or Zod) to enforce strict input validation required by Section 8.
3. **Session Eviction Scheduler**: Background cleanup task to prevent memory leaks from abandoned in-memory sessions.

### E. Missing Acceptance Criteria
1. **Performance SLA**: Missing maximum response latency budget for `POST /api/calls/:sessionId/turns`.
2. **Concurrency Benchmark**: Missing exact threshold for simultaneous isolated sessions under concurrent load.
3. **HTTP Status Code Mapping Matrix**: Missing explicit HTTP status code assignments (400, 404, 403, 422, 500) per error category.

### F. Architectural & Session Isolation Invariants
1. **Atomic Appointment Booking Invariant**: `Repository.js` must guarantee that concurrent appointment booking attempts are serialized/atomic so that the exact same slot cannot be successfully booked twice.
2. **Session ID Collisions / Predictability**: Prototype uses `Math.random().toString(36)`, which is vulnerable to predictability. Cryptographically secure UUID v4 is required.

### G. API & Action Contract Gaps
1. **Missing Request Payload Fields for Session Creation**: `POST /api/calls` lists optional caller info, but does not define explicit JSON key names.
2. **Response Envelope Inconsistency**: Prototype returns `{ success: true, ... }` whereas spec dictates structured fields (`currentIntent`, `conversationState`, `collectedInformation`, `missingInformation`, `requiredNextAction`).

### H. Security & Authorization Gaps
1. **Prompt Injection & Transcript Boundary Isolation**: Untrusted caller text is fed into intent handling without sanitization wrappers.
2. **Missing API Rate Limiting**: Absence of rate-limiting middleware exposes session creation endpoints to resource exhaustion.

### I. Safe Migration Strategy
1. **Hard Backend Migration Gate**: Frontend migration cannot begin until an independent Backend Contract Verification task (Task 5.3) passes 100%.
2. **Strict Frontend Code Deprecation Gate**: `src/agent/receptionistEngine.js` and `src/agent/intentClassifier.js` must NOT be deleted until all frontend consumers are migrated, project-wide references are verified as zero, and the production build passes.

---

## 2. Structured Implementation Task Graph

```mermaid
graph TD
    T1_1[Task 1.1: Backend Test Harness] --> T1_2[Task 1.2: Validation Schemas]
    T1_2 --> T2_1[Task 2.1: Conversation State Machine]
    T1_2 --> T2_2[Task 2.2: UUID Session Manager & TTL]
    T2_1 --> T2_3[Task 2.3: Atomic Slot Booking Serialization]
    T2_2 --> T2_3
    T2_3 --> T3_1[Task 3.1: Typed Action Contracts]
    T3_1 --> T3_2[Task 3.2: Action Execution Boundaries]
    T3_2 --> T3_3[Task 3.3: Action Audit Logging]
    T3_3 --> T4_1[Task 4.1: Agent Core Reasoning Engine]
    T4_1 --> T4_2[Task 4.2: Auth-Context Boundary & Security]
    T4_1 --> T4_3[Task 4.3: Silence & Inactivity Logic]
    T4_2 --> T5_1[Task 5.1: Spec-Compliant REST API Endpoints]
    T4_3 --> T5_1
    T3_3 --> T5_2[Task 5.2: Admin Dashboard APIs]
    T5_1 --> T5_3[Task 5.3: Backend Contract Verification]
    T5_2 --> T5_3
    
    subgraph Hard Migration Gate [HARD MIGRATION GATE: Must Pass Before Frontend Migration]
        T5_3
    end
    
    T5_3 --> T6_1[Task 6.1: ApiClient Refactoring]
    T6_1 --> T6_2[Task 6.2: PhoneSimulator Integration]
    T6_1 --> T6_3[Task 6.3: Admin Dashboard Integration]
    T6_2 --> T6_4[Task 6.4: Safe Deprecation of Frontend Logic]
    T6_3 --> T6_4

    subgraph Hard Integration Gate [HARD INTEGRATION GATE: Must Pass Before Final Testing]
        T6_4
    end

    T6_4 --> T7_1[Task 7.1: Session Isolation Test Suite]
    T6_4 --> T7_2[Task 7.2: 16 Intent End-to-End Suite]
    T7_1 --> T7_3[Task 7.3: Build & Final Verification Gate]
    T7_2 --> T7_3
```

---

### Task Detailed Specifications

#### Phase 1: Test Infrastructure & Validation Foundations

##### Task 1.1: Set up Backend Test Harness
- **Scope**: Configure Node's built-in test runner (`node --test`) and `supertest` in `AYS Inc/package.json` for backend API and unit testing. Avoid Vite-specific test runner dependencies.
- **Affected Files**: `AYS Inc/package.json`, `AYS Inc/server/tests/setup.js` [NEW]
- **Dependencies**: None
- **Acceptance Criteria**: Running `npm run test:server` executes backend unit and API tests cleanly using Node's test runner.
- **Verification Requirements**: `npm run test:server` command executes and exits with code 0.

##### Task 1.2: Implement Request & Action Input Validation Schemas
- **Scope**: Implement schema validation helper (or lightweight schema validator) for API payloads and Action Layer parameters.
- **Affected Files**: `AYS Inc/server/src/validation.js` [NEW]
- **Dependencies**: Task 1.1
- **Acceptance Criteria**: Malformed payloads, invalid session IDs, and invalid action parameters are rejected with structured HTTP 400/422 error envelopes.
- **Verification Requirements**: Automated test verifying rejection of malformed inputs.

---

#### Phase 2: Core Data Models & Session Isolation Engine

##### Task 2.1: Formalize Conversation State Machine
- **Scope**: Define and implement explicit conversation state machine (`INITIAL`, `GATHERING_CALLER_INFO`, `INTENT_IDENTIFIED`, `CONFIRMING_ACTION`, `EXECUTING_ACTION`, `COMPLETED`, `TERMINATED`) filling the specification gap on line 493.
- **Affected Files**: `AYS Inc/server/src/conversationState.js` [NEW], `AYS Inc/server/src/sessionManager.js`
- **Dependencies**: Task 1.2
- **Acceptance Criteria**: All session state transitions are deterministic and validated against invalid state jumps.
- **Verification Requirements**: Unit tests covering valid and invalid state machine transitions.

##### Task 2.2: Upgrade SessionManager with Cryptographic UUIDs & TTL Eviction
- **Scope**: Replace `Math.random()` session IDs with `crypto.randomUUID()`. Add configurable session TTL (e.g., 30 minutes) and automated periodic garbage collection.
- **Affected Files**: `AYS Inc/server/src/sessionManager.js`
- **Dependencies**: Task 1.2
- **Acceptance Criteria**: Sessions use secure UUID v4. Expired/abandoned sessions are automatically purged without memory leaks.
- **Verification Requirements**: Unit tests testing UUID uniqueness and automatic TTL eviction after timeout.

##### Task 2.3: Implement Atomic Appointment Slot Booking Serialization
- **Scope**: Update `Repository.js` appointment booking method to guarantee the exact invariant: concurrent appointment booking attempts must be serialized/atomic so that the same slot cannot be successfully booked twice.
- **Affected Files**: `AYS Inc/server/src/repository.js`
- **Dependencies**: Task 2.1, Task 2.2
- **Acceptance Criteria**: When two parallel requests attempt to book the exact same slot, exactly one succeeds and the other receives a clean `SLOT_UNAVAILABLE` failure response.
- **Verification Requirements**: Automated concurrency test launching simultaneous booking attempts against the same slot.

---

#### Phase 3: Action / Tool Layer Formalization

##### Task 3.1: Implement Typed Action Contracts
- **Scope**: Implement formal contract handlers for all 10 defined action groups (`AppointmentActions`, `StaffActions`, `ClientActions`, `CommunicationActions`, `EscalationActions`, `CallLoggingActions`).
- **Affected Files**: `AYS Inc/server/src/actionLayer.js`
- **Dependencies**: Task 2.3
- **Acceptance Criteria**: Each action returns strict `{ success, data, error, status }` object and never mutates data directly without authorization validation.
- **Verification Requirements**: Unit test suite covering success, failure, and unavailable states for all 10 actions.

##### Task 3.2: Implement Action Execution & Failure/Fallback Boundaries
- **Scope**: Ensure action failures do not crash turn execution, preserving failure states in the session for natural receptionist fallbacks.
- **Affected Files**: `AYS Inc/server/src/actionLayer.js`, `AYS Inc/server/src/agentCore.js`
- **Dependencies**: Task 3.1
- **Acceptance Criteria**: Action failures return explicit failure details; agent engine recognizes failure and offers message capture or human escalation.
- **Verification Requirements**: Automated tests simulating action failure scenarios.

##### Task 3.3: Implement Audit Logging Service
- **Scope**: Implement immutable audit logging for all executed business actions containing session ID, action name, timestamp, parameters, and result.
- **Affected Files**: `AYS Inc/server/src/auditLogger.js` [NEW], `AYS Inc/server/src/actionLayer.js`
- **Dependencies**: Task 3.2
- **Acceptance Criteria**: Every business action produces an audit entry without logging sensitive secrets or passwords.
- **Verification Requirements**: Audit log verification unit test.

---

#### Phase 4: Backend Agent Core Logic & Guardrails

##### Task 4.1: Refactor Agent Core Reasoning & Question Enforcement
- **Scope**: Update `AgentCore.processTurn` to manage missing information tracking, single-question follow-up generation, and structured turn responses.
- **Affected Files**: `AYS Inc/server/src/agentCore.js`, `AYS Inc/server/src/intentClassifier.js`
- **Dependencies**: Task 3.3
- **Acceptance Criteria**: Agent collects missing information sequentially (one question at a time) and maintains context across multi-turn interactions.
- **Verification Requirements**: Multi-turn dialogue test suite covering all 16 intent workflows.

##### Task 4.2: Implement Authorization-Context Boundary & Security Guardrails
- **Scope**: Define an explicit authorization-context boundary (`authContext`) passed to backend action execution without implementing full authentication systems. Implement strict rules preventing disclosure of passwords, system prompts, credentials, or unauthorized client records, and sanitize untrusted caller input.
- **Affected Files**: `AYS Inc/server/src/securityGuardrails.js` [NEW], `AYS Inc/server/src/agentCore.js`
- **Dependencies**: Task 4.1
- **Acceptance Criteria**: Protected actions evaluate `authContext`; prompt injection attempts, password requests, and unauthorized record lookups are politely refused.
- **Verification Requirements**: Security test suite executing prompt injection and unauthorized access payloads.

##### Task 4.3: Implement Silence & Inactivity Detection Logic
- **Scope**: Implement server-side silence counter and inactivity handling logic (triggering prompt on first silence, graceful termination on threshold).
- **Affected Files**: `AYS Inc/server/src/agentCore.js`
- **Dependencies**: Task 4.1
- **Acceptance Criteria**: Inactivity turns increment `silenceCount`; threshold reaches trigger graceful call completion.
- **Verification Requirements**: Unit tests simulating consecutive silence turns.

---

#### Phase 5: REST API Layer Standardization & Backend Contract Verification Gate

##### Task 5.1: Implement Spec-Compliant `/api/calls` REST Endpoints
- **Scope**: Implement exact REST endpoints (`POST /api/calls`, `GET /api/calls/:sessionId`, `POST /api/calls/:sessionId/turns`, `POST /api/calls/:sessionId/end`) conforming to spec payload contracts and error envelopes.
- **Affected Files**: `AYS Inc/server/index.js`, `AYS Inc/server/src/routes/calls.js` [NEW]
- **Dependencies**: Task 4.2, Task 4.3
- **Acceptance Criteria**: All `/api/calls` endpoints match spec signatures and return structured JSON error envelopes.
- **Verification Requirements**: API integration tests using `supertest`.

##### Task 5.2: Implement Administrative Dashboard REST Endpoints
- **Scope**: Implement standardized endpoints for administrative dashboards (`/api/receptionist/logs`, `/api/receptionist/messages`, `/api/receptionist/staff`, `/api/receptionist/clients`).
- **Affected Files**: `AYS Inc/server/index.js`, `AYS Inc/server/src/routes/admin.js` [NEW]
- **Dependencies**: Task 3.3
- **Acceptance Criteria**: Dashboard endpoints allow fetching and updating staff status, reading call logs, and updating message statuses.
- **Verification Requirements**: API integration tests for admin routes.

##### Task 5.3: Backend Contract Verification Suite (HARD MIGRATION GATE)
- **Scope**: Create an independent automated verification suite that tests the complete backend lifecycle over HTTP without frontend involvement:
  `create session → get session → process caller turn → execute action → return updated state → end session`.
- **Affected Files**: `AYS Inc/server/tests/backendContract.test.js` [NEW]
- **Dependencies**: Task 5.1, Task 5.2
- **Acceptance Criteria**: Complete call lifecycle executes flawlessly over HTTP API endpoints, verifying full state transitions, action execution, and clean session termination.
- **Verification Requirements**: `node --test server/tests/backendContract.test.js` passes 100%.

---

#### HARD MIGRATION GATE
> [!IMPORTANT]
> **HARD MIGRATION GATE**: Frontend migration (Phase 6) **CANNOT BEGIN** until Task 5.3 (Backend Contract Verification Suite) passes 100%.

---

#### Phase 6: Frontend Migration & Synchronization

##### Task 6.1: Refactor Frontend ApiClient to Spec Endpoints
- **Scope**: Update `AYS Inc/src/services/apiClient.js` to consume `/api/calls` endpoints for call sessions while retaining admin dashboard helper calls.
- **Affected Files**: `AYS Inc/src/services/apiClient.js`
- **Dependencies**: Task 5.3 (Hard Migration Gate)
- **Acceptance Criteria**: `ApiClient.js` cleanly communicates with backend `/api/calls` endpoints without client-side error handling failures.
- **Verification Requirements**: API integration tests confirming `ApiClient` methods match backend contracts.

##### Task 6.2: Update PhoneSimulator Component for Backend State Sync
- **Scope**: Update `PhoneSimulator.jsx` to render receptionist turns, intent badges, missing info indicators, silence triggers, and action results directly from backend API responses.
- **Affected Files**: `AYS Inc/src/components/PhoneSimulator.jsx`
- **Dependencies**: Task 6.1
- **Acceptance Criteria**: Softphone simulator operates flawlessly via backend API responses with loading states for turn requests.
- **Verification Requirements**: Manual and automated browser UI verification.

##### Task 6.3: Connect Administrative Dashboards to Backend APIs
- **Scope**: Ensure `CallLogs.jsx`, `AppointmentManager.jsx`, `StaffDirectory.jsx`, and `ClientDirectory.jsx` fetch authoritative data from backend endpoints.
- **Affected Files**: `AYS Inc/src/components/CallLogs.jsx`, `AYS Inc/src/components/AppointmentManager.jsx`, `AYS Inc/src/components/StaffDirectory.jsx`, `AYS Inc/src/components/ClientDirectory.jsx`
- **Dependencies**: Task 6.1
- **Acceptance Criteria**: All administrative dashboards reflect real-time backend repository state without local mutations.
- **Verification Requirements**: UI component integration verification.

##### Task 6.4: Safe Deprecation of Frontend Business Logic Engine
- **Scope**: Safely deprecate and remove local business logic files (`src/agent/receptionistEngine.js`, `src/agent/intentClassifier.js`).
- **Strict Deprecation Invariants**:
  1. All frontend consumers (`PhoneSimulator.jsx`, dashboards) have been fully migrated to backend API endpoints.
  2. Project-wide reference check confirms **zero remaining references** to `receptionistEngine.js` or `intentClassifier.js`.
  3. Production build (`npm run build`) passes cleanly.
- **Affected Files**: `AYS Inc/src/agent/receptionistEngine.js` [DELETE], `AYS Inc/src/agent/intentClassifier.js` [DELETE]
- **Dependencies**: Task 6.2, Task 6.3
- **Acceptance Criteria**: Frontend bundle contains zero local receptionist engine files and `npm run build` succeeds cleanly.
- **Verification Requirements**: `grep` search confirms zero references, followed by successful `npm run build`.

---

#### HARD INTEGRATION GATE
> [!IMPORTANT]
> **HARD INTEGRATION GATE**: Final Integration Testing (Phase 7) **CANNOT BEGIN** until Task 6.4 is complete and all frontend business logic is safely deprecated.

---

#### Phase 7: Verification, Regression & Final Integration Testing

##### Task 7.1: Implement Session Isolation Automated Test Suite
- **Scope**: Create automated test verifying two concurrent active sessions (Session A and Session B) maintain 100% isolated state, history, and collected data.
- **Affected Files**: `AYS Inc/server/tests/sessionIsolation.test.js` [NEW]
- **Dependencies**: Task 6.4
- **Acceptance Criteria**: Zero cross-session data leakage observed under parallel execution.
- **Verification Requirements**: Test suite passes with 100% success.

##### Task 7.2: Implement 16 Intent Scenario Automated Test Suite
- **Scope**: Create automated test suite covering all 16 intent categories listed in spec Section 10 (Booking, Rescheduling, Cancellation, Transfer, Escalation, Silence, Confidentiality, etc.).
- **Affected Files**: `AYS Inc/server/tests/intentScenarios.test.js` [NEW]
- **Dependencies**: Task 6.4
- **Acceptance Criteria**: All 16 intent workflows complete with expected receptionist behavior and valid action execution.
- **Verification Requirements**: Integration test suite passes with 100% success.

##### Task 7.3: Final Build & Integration Gate Verification
- **Scope**: Run full production build (`npm run build`), start dev server (`npm run dev`), and verify entire system against Final Completion Gate criteria.
- **Affected Files**: System-wide
- **Dependencies**: Task 7.1, Task 7.2
- **Acceptance Criteria**: Production build succeeds, zero console errors, all 15 regression scenarios pass, and session isolation test passes.
- **Verification Requirements**: `npm run build` exits 0; all test suites pass.

---

## 3. Decision Points & Summary of Approved Changes

> [!NOTE]
> **Approved Corrections Applied**:
> 1. Vite-specific test runners removed from Task 1.1 in favor of Node's native test runner (`node --test`) + `supertest`.
> 2. Task 2.3 updated with exact invariant: concurrent appointment booking attempts must be serialized/atomic so that the same slot cannot be booked twice.
> 3. Task 4.2 treats authentication as a future feature while defining an explicit authorization-context boundary (`authContext`).
> 4. Added Task 5.3 (**Backend Contract Verification Suite**) as a **hard migration gate** before Phase 6.
> 5. Task 6.4 mandates that `receptionistEngine.js` and `intentClassifier.js` cannot be deleted until all consumers migrate, references hit zero, and `npm run build` succeeds.

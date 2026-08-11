# GSD Project Roadmap: AYS Inc AI Voice Receptionist

## 🚩 Milestone 1: Core Foundation & Phone Simulator (Completed)
- [x] Initial React + Vite app structure
- [x] Express backend server setup with API routes
- [x] Web Speech API integration in `PhoneSimulator.jsx`
- [x] In-memory repository with seed data for clients, staff, and appointments
- [x] Basic intent classification (`BOOK_APPOINTMENT`, `CANCEL_APPOINTMENT`, `TRANSFER_CALL`, `LEAVE_MESSAGE`, `GENERAL_QUERY`)

## 🚩 Milestone 2: Administrative Dashboard & Management Tools (Completed)
- [x] Appointment management interface (`AppointmentManager.jsx`)
- [x] Real-time Call logs viewer (`CallLogs.jsx`)
- [x] Client directory UI (`ClientDirectory.jsx`)
- [x] Staff directory & routing rules (`StaffDirectory.jsx`)
- [x] Voicemail & message inbox (`MessagesInbox.jsx`)
- [x] System prompt customization viewer (`SystemPromptViewer.jsx`)

## 🚩 Milestone 3: Enhancements & Integrations (Active Backlog)
- [ ] **Phase 3.1: Audio Streaming & WebRTC Support**
  - Integrate real-time WebSocket connection for bidirectional audio streaming
- [ ] **Phase 3.2: LLM API Integration**
  - Connect live OpenAI / Claude / Gemini voice API model fallbacks in `agentCore.js`
- [ ] **Phase 3.3: Calendar Sync & Persistent Database**
  - Replace in-memory repository with SQLite/PostgreSQL and Google Calendar / Outlook API sync
- [ ] **Phase 3.4: Automated Testing & Verification Suite**
  - Unit tests for `intentClassifier.js` and integration tests for API endpoints

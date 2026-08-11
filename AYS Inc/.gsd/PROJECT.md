# GSD Project Profile: AYS Inc AI Voice Receptionist

## 📌 Executive Summary
**AYS Inc AI Voice Receptionist** is an intelligent, automated front-desk assistant and voice receptionist management system. It handles caller intents, books appointments, routes calls to appropriate staff, records transcripts/voicemails, and provides real-time front-desk administrative dashboards.

---

## 🏗️ Architecture & Tech Stack

```
AYS Inc AI Voice Receptionist
├── Frontend (React 18 + Vite)
│   ├── Interactive Web Phone Simulator (Speech Synthesis / Voice Web API)
│   ├── Real-time Call Logs & Transcripts
│   ├── Appointment Booking & Management Dashboard
│   ├── Client & Staff Directories
│   ├── Messages & Voicemail Inbox
│   └── System Prompt & AI Behavior Inspector
└── Backend (Node.js + Express)
    ├── Agent Core (`server/src/agentCore.js`)
    ├── Intent Classification Engine (`server/src/intentClassifier.js`)
    ├── Action Dispatcher (`server/src/actionLayer.js`)
    ├── In-Memory & File Repository (`server/src/repository.js`)
    └── Session Manager (`server/src/sessionManager.js`)
```

### Stack Components
* **Frontend**: React 18, Vite, Lucide React Icons, Modern Custom CSS Design System
* **Backend**: Node.js (ES Modules), Express.js, Concurrently (Dev runner)
* **Voice Simulation**: Web Speech API (`SpeechSynthesis`, `SpeechRecognition` adapter)

---

## 📂 Primary File Structure

* `src/App.jsx` - Main application dashboard layout & tab navigation
* `src/components/PhoneSimulator.jsx` - Interactive caller voice interface & live simulator
* `src/components/AppointmentManager.jsx` - Appointment scheduling & slot calendar
* `src/components/CallLogs.jsx` - Live & historical call logs with intent tagging
* `src/components/ClientDirectory.jsx` - Client directory & caller history
* `src/components/StaffDirectory.jsx` - Staff directory & routing configuration
* `src/components/MessagesInbox.jsx` - Inquiry messages & voicemail transcript inbox
* `src/components/SystemPromptViewer.jsx` - System prompt configuration inspector
* `server/index.js` - Express API entry point & routes
* `server/src/agentCore.js` - Core conversational agent processing pipeline
* `server/src/actionLayer.js` - Business logic actions (book, reschedule, lookup, route)
* `server/src/repository.js` - Persistent data layer for clients, staff, appointments, logs

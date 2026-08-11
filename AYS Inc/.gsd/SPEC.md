# GSD System Specification: AYS Inc AI Voice Receptionist

## 1. Domain Entities

### Client
* `id` (string): Unique identifier (e.g. `cli_001`)
* `name` (string): Full client name
* `phone` (string): Contact phone number
* `email` (string): Contact email address
* `notes` (string): Client notes & preferences

### Staff
* `id` (string): Unique identifier (e.g. `stf_001`)
* `name` (string): Staff member name
* `role` (string): Job title / department (e.g. "Senior Consultant", "Technical Support")
* `department` (string): Department name
* `available` (boolean): Current call routing availability

### Appointment
* `id` (string): Unique identifier (e.g. `apt_101`)
* `clientId` (string): Reference to client
* `clientName` (string): Client name cache
* `staffId` (string): Assigned staff member
* `staffName` (string): Assigned staff name cache
* `date` (string): Date string (`YYYY-MM-DD`)
* `time` (string): Time string (`HH:MM`)
* `status` (string): `SCHEDULED` | `COMPLETED` | `CANCELLED` | `RESCHEDULED`

### Call Log
* `id` (string): Unique log ID
* `timestamp` (ISO string): Call time
* `callerPhone` (string): Incoming phone number
* `callerName` (string): Identified caller name
* `duration` (number): Call duration in seconds
* `intent` (string): Primary detected intent
* `transcript` (Array<{sender: string, text: string}>): Full transcript history
* `summary` (string): AI-generated call summary

---

## 2. API Endpoints Contract

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/status` | Server health & readiness check |
| `POST` | `/api/agent/interact` | Send user audio/text utterance to Agent Core |
| `GET` | `/api/appointments` | List all appointments |
| `POST` | `/api/appointments` | Create a new appointment |
| `DELETE` | `/api/appointments/:id` | Cancel an existing appointment |
| `GET` | `/api/clients` | Retrieve client directory |
| `GET` | `/api/staff` | Retrieve staff directory & availability |
| `GET` | `/api/calls` | Fetch call history logs |
| `GET` | `/api/messages` | Fetch voicemails & inquiry messages |

---

## 3. Recognized Intents

1. `BOOK_APPOINTMENT` — Schedules a new slot with staff.
2. `CANCEL_APPOINTMENT` — Cancels or removes an existing booking.
3. `RESCHEDULE_APPOINTMENT` — Updates appointment date/time.
4. `TRANSFER_CALL` — Routes call to specific staff member or department.
5. `LEAVE_MESSAGE` — Records voicemail or message for staff.
6. `GENERAL_QUERY` — Answers business hours, location, or service questions.

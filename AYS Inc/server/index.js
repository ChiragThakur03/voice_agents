import express from 'express';
import cors from 'cors';
import { sessionManager } from './src/sessionManager.js';
import { AgentCore } from './src/agentCore.js';
import { Repository } from './src/repository.js';
import { ActionLayer } from './src/actionLayer.js';
import {
  validate,
  validateCreateSession,
  validateProcessTurn,
  validateEndCall,
  validateCancelAppointment
} from './src/validation.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health Check
app.get('/api/receptionist/health', (req, res) => {
  res.json({ status: 'online', service: 'AYS Inc. Virtual Receptionist Backend Core', timestamp: new Date().toISOString() });
});

// Start Call Session
app.post('/api/receptionist/start-session', validate(validateCreateSession), (req, res) => {
  try {
    const { customSessionId } = req.body || {};
    const session = sessionManager.createSession(customSessionId);
    
    res.json({
      success: true,
      sessionId: session.sessionId,
      initialGreeting: session.conversationHistory[0].text,
      session
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Process Turn in Session
app.post('/api/receptionist/process-turn', validate(validateProcessTurn), (req, res) => {
  try {
    const { sessionId, text } = req.body;

    const session = sessionManager.getSession(sessionId);
    if (!session) {
      return res.status(404).json({
        success: false,
        errorCategory: 'INVALID_SESSION',
        message: 'Call session not found or has already ended.'
      });
    }

    const result = AgentCore.processTurn(session, text);

    res.json({
      success: true,
      sessionId: session.sessionId,
      ...result
    });
  } catch (error) {
    res.status(500).json({ success: false, errorCategory: 'INTERNAL_ERROR', message: 'An internal error occurred.' });
  }
});

// End Call Session
app.post('/api/receptionist/end-session', validate(validateEndCall), (req, res) => {
  try {
    const { sessionId, reason } = req.body;

    const session = sessionManager.endSession(sessionId, reason || 'user_hung_up');
    if (session) {
      ActionLayer.logCall(session);
    }

    res.json({ success: true, sessionId, status: 'ENDED' });
  } catch (error) {
    res.status(500).json({ success: false, errorCategory: 'INTERNAL_ERROR', message: 'An internal error occurred.' });
  }
});

// Get Session Status
app.get('/api/receptionist/session/:id', (req, res) => {
  const session = sessionManager.getSession(req.params.id);
  if (!session) {
    return res.status(404).json({ success: false, error: 'Session not found' });
  }
  res.json({ success: true, session });
});

// Get Call Logs
app.get('/api/receptionist/logs', (req, res) => {
  res.json({ success: true, logs: Repository.getCallLogs() });
});

// Get Messages
app.get('/api/receptionist/messages', (req, res) => {
  res.json({ success: true, messages: Repository.getMessages() });
});

// Update Message Status
app.patch('/api/receptionist/messages/:id/status', (req, res) => {
  const { status } = req.body;
  const updated = Repository.updateMessageStatus(req.params.id, status);
  if (!updated) {
    return res.status(404).json({ success: false, error: 'Message not found' });
  }
  res.json({ success: true, message: updated });
});

// Get Appointments & Slot Availability
app.get('/api/receptionist/appointments', (req, res) => {
  res.json({
    success: true,
    appointments: Repository.getAppointments(),
    availableSlots: Repository.getAvailableSlots()
  });
});

// Cancel Appointment
app.post('/api/receptionist/appointments/cancel', validate(validateCancelAppointment), (req, res) => {
  const { id } = req.body;
  const result = ActionLayer.cancelAppointment(id);
  res.json(result);
});

// Get Staff Directory
app.get('/api/receptionist/staff', (req, res) => {
  res.json({ success: true, staff: Repository.getStaff() });
});

// Update Staff Status
app.patch('/api/receptionist/staff/:id/status', (req, res) => {
  const { status } = req.body;
  const updated = Repository.updateStaffStatus(req.params.id, status);
  if (!updated) {
    return res.status(404).json({ success: false, error: 'Staff member not found' });
  }
  res.json({ success: true, staff: updated });
});

// Get Client Directory
app.get('/api/receptionist/clients', (req, res) => {
  res.json({ success: true, clients: Repository.getClients() });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`AYS Inc. Virtual Receptionist Backend running on http://localhost:${PORT}`);
  });
}

export default app;
export { app };


/**
 * Frontend API Client for communicating with AYS Inc. Backend Agent Core
 * Includes full error handling and graceful fallbacks.
 */

const API_BASE = '/api/receptionist';

export const ApiClient = {
  // Call Sessions
  startSession: async () => {
    try {
      const res = await fetch(`${API_BASE}/start-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Backend server connection error:', err);
      return {
        success: false,
        error: 'Backend receptionist server is currently unavailable.',
        sessionId: 'offline_sess_' + Date.now(),
        initialGreeting: 'Thank you for calling AYS Inc. This is the virtual receptionist. How may I help you today?'
      };
    }
  },

  processTurn: async (sessionId, text) => {
    try {
      const res = await fetch(`${API_BASE}/process-turn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, text })
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Backend process turn error:', err);
      return {
        success: false,
        error: 'Failed to communicate with backend agent core.',
        replyText: 'I apologize, but I am experiencing a temporary connection issue. Please allow me a moment or try again.',
        callActive: true,
        intent: 'connection_error'
      };
    }
  },

  endSession: async (sessionId, reason = 'user_hung_up') => {
    try {
      const res = await fetch(`${API_BASE}/end-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, reason })
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Backend end session error:', err);
      return { success: false, error: err.message };
    }
  },

  // Call Logs
  getCallLogs: async () => {
    try {
      const res = await fetch(`${API_BASE}/logs`);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const data = await res.json();
      return data.logs || [];
    } catch (err) {
      console.warn('Error fetching call logs:', err);
      return [];
    }
  },

  // Messages
  getMessages: async () => {
    try {
      const res = await fetch(`${API_BASE}/messages`);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const data = await res.json();
      return data.messages || [];
    } catch (err) {
      console.warn('Error fetching messages:', err);
      return [];
    }
  },

  updateMessageStatus: async (id, status) => {
    try {
      const res = await fetch(`${API_BASE}/messages/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Error updating message status:', err);
      return { success: false, error: err.message };
    }
  },

  // Appointments
  getAppointments: async () => {
    try {
      const res = await fetch(`${API_BASE}/appointments`);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const data = await res.json();
      return {
        appointments: data.appointments || [],
        availableSlots: data.availableSlots || []
      };
    } catch (err) {
      console.warn('Error fetching appointments:', err);
      return { appointments: [], availableSlots: [] };
    }
  },

  cancelAppointment: async (id) => {
    try {
      const res = await fetch(`${API_BASE}/appointments/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Error cancelling appointment:', err);
      return { success: false, error: err.message };
    }
  },

  // Staff
  getStaff: async () => {
    try {
      const res = await fetch(`${API_BASE}/staff`);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const data = await res.json();
      return data.staff || [];
    } catch (err) {
      console.warn('Error fetching staff directory:', err);
      return [];
    }
  },

  updateStaffStatus: async (id, status) => {
    try {
      const res = await fetch(`${API_BASE}/staff/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Error updating staff status:', err);
      return { success: false, error: err.message };
    }
  },

  // Clients
  getClients: async () => {
    try {
      const res = await fetch(`${API_BASE}/clients`);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const data = await res.json();
      return data.clients || [];
    } catch (err) {
      console.warn('Error fetching clients:', err);
      return [];
    }
  }
};

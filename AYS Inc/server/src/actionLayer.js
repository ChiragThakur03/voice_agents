/**
 * Backend Action Layer (Tools)
 * Defines clean backend operations for appointments, staff availability,
 * transfers, messages, escalations, client lookups, and call logging.
 * Every action returns an explicit { success: boolean, data?: any, error?: string, state?: string } result payload.
 */

import { Repository } from './repository.js';

export const ActionLayer = {
  // Appointment Operations
  checkAppointmentAvailability: (date) => {
    try {
      const slots = Repository.getAvailableSlots();
      const match = slots.find(s => s.date === date);
      if (match) {
        return { success: true, data: { date, slots: match.slots }, state: 'AVAILABLE' };
      } else {
        return { success: false, error: `No available time slots found for date ${date}.`, state: 'UNAVAILABLE' };
      }
    } catch (e) {
      return { success: false, error: e.message, state: 'ERROR' };
    }
  },

  bookAppointment: (details) => {
    try {
      const { clientName, service, date, time, phone, staffName } = details;
      if (!clientName || !date || !time) {
        return { success: false, error: 'Missing required appointment fields (name, date, or time).', state: 'INVALID_PARAMS' };
      }

      const booked = Repository.addAppointment({
        clientName,
        service: service || 'Consultation',
        date,
        time,
        phone: phone || 'N/A',
        staffName: staffName || 'Consultant'
      });

      return { success: true, data: booked, state: 'BOOKED' };
    } catch (e) {
      return { success: false, error: e.message, state: 'ERROR' };
    }
  },

  rescheduleAppointment: (appointmentId, newDate, newTime) => {
    try {
      const appointments = Repository.getAppointments();
      const app = appointments.find(a => a.id === appointmentId);
      if (!app) {
        return { success: false, error: `Appointment ID ${appointmentId} not found.`, state: 'NOT_FOUND' };
      }

      app.date = newDate;
      app.time = newTime;
      app.status = 'Confirmed';
      return { success: true, data: { ...app }, state: 'RESCHEDULED' };
    } catch (e) {
      return { success: false, error: e.message, state: 'ERROR' };
    }
  },

  cancelAppointment: (appointmentId) => {
    try {
      const cancelled = Repository.cancelAppointment(appointmentId);
      if (cancelled) {
        return { success: true, data: cancelled, state: 'CANCELLED' };
      } else {
        return { success: false, error: `Appointment ID ${appointmentId} not found.`, state: 'NOT_FOUND' };
      }
    } catch (e) {
      return { success: false, error: e.message, state: 'ERROR' };
    }
  },

  // Staff & Transfer Operations
  checkStaffAvailability: (staffOrDept) => {
    try {
      if (!staffOrDept) {
        return { success: false, error: 'Target staff name or department required.', state: 'INVALID_PARAMS' };
      }

      // Try finding by name
      const staff = Repository.findStaffByName(staffOrDept);
      if (staff) {
        return {
          success: true,
          data: { staff, isAvailable: staff.status === 'Available' },
          state: staff.status === 'Available' ? 'AVAILABLE' : 'BUSY'
        };
      }

      // Try department
      const deptStaff = Repository.findStaffByDepartment(staffOrDept);
      const available = deptStaff.find(s => s.status === 'Available');

      if (available) {
        return { success: true, data: { staff: available, isAvailable: true }, state: 'AVAILABLE' };
      } else {
        return { success: false, error: `No available staff in ${staffOrDept} department right now.`, state: 'BUSY' };
      }
    } catch (e) {
      return { success: false, error: e.message, state: 'ERROR' };
    }
  },

  prepareCallTransfer: (staffMember) => {
    try {
      if (!staffMember || staffMember.status !== 'Available') {
        return { success: false, error: 'Staff member is not available for call transfer.', state: 'TRANSFER_FAILED' };
      }

      return {
        success: true,
        data: {
          transferredTo: staffMember.name,
          extension: staffMember.extension,
          department: staffMember.department
        },
        state: 'TRANSFERRED'
      };
    } catch (e) {
      return { success: false, error: e.message, state: 'ERROR' };
    }
  },

  // Message & Escalation Operations
  createCallerMessage: (details) => {
    try {
      const { callerName, phone, email, recipient, reason, urgency } = details;
      if (!callerName || !phone || !reason) {
        return { success: false, error: 'Missing required caller message fields (name, phone, or reason).', state: 'INVALID_PARAMS' };
      }

      const msg = Repository.addMessage({
        callerName,
        phone,
        email: email || 'N/A',
        recipient: recipient || 'General Services',
        reason,
        urgency: urgency || 'Normal'
      });

      return { success: true, data: msg, state: 'RECORDED' };
    } catch (e) {
      return { success: false, error: e.message, state: 'ERROR' };
    }
  },

  escalateCall: (details) => {
    try {
      const { callerName, phone, issueDetails } = details;
      const esc = Repository.addEscalation({
        callerName: callerName || 'Anonymous',
        phone: phone || 'Unknown',
        issueDetails: issueDetails || 'High priority caller dispute/complaint',
        urgency: 'Urgent Manager Escalation'
      });

      return { success: true, data: esc, state: 'ESCALATED' };
    } catch (e) {
      return { success: false, error: e.message, state: 'ERROR' };
    }
  },

  // Client Operations
  lookupClient: (query) => {
    try {
      const client = Repository.findClient(query);
      if (client) {
        return { success: true, data: client, state: 'FOUND' };
      } else {
        return { success: false, error: 'Client record not found.', state: 'NOT_FOUND' };
      }
    } catch (e) {
      return { success: false, error: e.message, state: 'ERROR' };
    }
  },

  updateClientInfo: (clientId, updates) => {
    try {
      const updated = Repository.updateClient(clientId, updates);
      if (updated) {
        return { success: true, data: updated, state: 'UPDATED' };
      } else {
        return { success: false, error: 'Client record not found for update.', state: 'NOT_FOUND' };
      }
    } catch (e) {
      return { success: false, error: e.message, state: 'ERROR' };
    }
  },

  // Call Logging
  logCall: (sessionData) => {
    try {
      const log = Repository.addCallLog({
        sessionId: sessionData.sessionId,
        intent: sessionData.currentIntent,
        callerName: sessionData.callerInfo.name || 'Anonymous Caller',
        phone: sessionData.callerInfo.phone || 'Unknown Phone',
        transcript: sessionData.conversationHistory,
        endedReason: sessionData.endedReason || 'completed',
        transferredTo: sessionData.transferState?.targetStaff
      });
      return { success: true, data: log, state: 'LOGGED' };
    } catch (e) {
      return { success: false, error: e.message, state: 'ERROR' };
    }
  },

  updateCallStatus: (sessionId, status) => {
    return { success: true, data: { sessionId, status }, state: 'UPDATED' };
  }
};

/**
 * Core Receptionist Engine for AYS Inc.
 * Implements conversation state management, intent logic, tool handlers, and single-question flow.
 */

import { classifyCallerIntent } from './intentClassifier.js';
import { DataStore, AVAILABLE_TIME_SLOTS } from '../services/dataStore.js';

export class ReceptionistEngine {
  constructor() {
    this.resetCall();
  }

  resetCall() {
    this.callActive = true;
    this.intent = null;
    this.step = 'INITIAL'; // INITIAL, COLLECTING_INFO, CONFIRMING, TRANSFERRING, COMPLETED
    this.callerDetails = {
      name: '',
      company: '',
      phone: '',
      email: '',
      targetPersonOrDept: '',
      reason: '',
      urgency: 'Normal',
      appointmentDate: '',
      appointmentTime: '',
      service: ''
    };
    this.history = [];
    this.silenceCount = 0;
    this.transferredTo = null;
    this.callEndedReason = null;

    // Add initial greeting turn
    const greetingText = "Thank you for calling AYS Inc. This is the virtual receptionist. How may I help you today?";
    this.history.push({
      role: 'receptionist',
      text: greetingText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      intent: 'greeting'
    });
  }

  processUserUtterance(text) {
    if (!this.callActive) {
      return {
        replyText: "The call has already ended. Click 'Start New Call' to begin a new session.",
        callActive: false
      };
    }

    // Handle silence / empty utterance
    if (!text || text.trim() === '') {
      this.silenceCount++;
      if (this.silenceCount === 1) {
        const reply = "Are you still with me?";
        this.addHistory('receptionist', reply, 'silence_check');
        return { replyText: reply, callActive: true };
      } else {
        const reply = "It seems we may have gotten disconnected. Thank you for calling AYS Inc. Have a great day.";
        this.callActive = false;
        this.callEndedReason = 'silence_timeout';
        this.addHistory('receptionist', reply, 'call_ended');
        this.finalizeCallLog();
        return { replyText: reply, callActive: false };
      }
    }

    // Reset silence count on active utterance
    this.silenceCount = 0;

    // Record caller message
    const detectedIntent = classifyCallerIntent(text);
    if (!this.intent || this.intent === 'other') {
      this.intent = detectedIntent;
    }
    this.addHistory('caller', text, detectedIntent);

    // Check for explicit call ending cues from caller
    const lower = text.toLowerCase();
    if (
      this.step === 'CONFIRMING' ||
      lower.startsWith('no') ||
      lower.includes('no thanks') ||
      lower.includes('nothing else') ||
      lower.includes('that is all') ||
      lower.includes('bye') ||
      lower.includes('have a good day')
    ) {
      if (lower.includes('no') || lower.includes('nothing else') || lower.includes('that is all') || lower.includes('bye')) {
        const reply = "Thank you for calling AYS Inc. Have a great day!";
        this.callActive = false;
        this.step = 'COMPLETED';
        this.callEndedReason = 'normal_completion';
        this.addHistory('receptionist', reply, 'call_ended');
        this.finalizeCallLog();
        return { replyText: reply, callActive: false };
      }
    }

    // Process turn based on intent category & current state
    const response = this.evaluateTurnResponse(text, detectedIntent);
    this.addHistory('receptionist', response.replyText, this.intent);

    if (!response.callActive) {
      this.callActive = false;
      this.finalizeCallLog();
    }

    return response;
  }

  evaluateTurnResponse(text, turnIntent) {
    const lower = text.toLowerCase();

    // Guardrail Check: Private credentials / Confidentiality request
    if (
      lower.includes('password') ||
      lower.includes('secret key') ||
      lower.includes('admin login') ||
      lower.includes('private data') ||
      lower.includes('ssn') ||
      lower.includes('security code')
    ) {
      return {
        replyText: "I'm sorry, but for security and privacy reasons, I am not authorized to share private credentials or confidential account details over the phone. I can connect you with your account manager or take a message for security review.",
        callActive: true
      };
    }

    // Extract basic information proactively if present in text
    this.extractInformation(text);

    // Route by active intent
    switch (this.intent) {
      case 'appointment_scheduling':
        return this.handleAppointmentScheduling(text);

      case 'appointment_modification':
      case 'appointment_cancellation':
        return this.handleAppointmentModOrCancel(text);

      case 'call_transfer':
      case 'department_inquiry':
        return this.handleCallTransfer(text);

      case 'message_for_employee':
        return this.handleMessageTaking(text);

      case 'complaint':
        return this.handleComplaintEscalation(text);

      case 'billing_inquiry':
        return this.handleBillingInquiry(text);

      case 'technical_support':
        return this.handleTechnicalSupport(text);

      case 'existing_client':
      case 'prospective_client':
        return this.handleClientInquiry(text);

      case 'general_inquiry':
      case 'career_inquiry':
      case 'vendor_inquiry':
      default:
        return this.handleGeneralInquiry(text);
    }
  }

  extractInformation(text) {
    const lower = text.toLowerCase();
    
    // Extract phone number patterns (e.g. 555-123-4567 or 10 digits)
    const phoneMatch = text.match(/(\d{3}[-\s]?\d{3}[-\s]?\d{4})/);
    if (phoneMatch && !this.callerDetails.phone) {
      this.callerDetails.phone = phoneMatch[1];
    }

    // Extract email if present
    const emailMatch = text.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (emailMatch && !this.callerDetails.email) {
      this.callerDetails.email = emailMatch[1];
    }

    // Extract name if introduced (e.g., "My name is John", "This is Sarah Sterling")
    const nameMatch = text.match(/(?:my name is|this is|i am|i'm)\s+([A-Z][a-z]+\s+[A-Z][a-z]+|[A-Z][a-z]+)/i);
    if (nameMatch && !this.callerDetails.name) {
      this.callerDetails.name = nameMatch[1];
    }

    // Extract staff/department targets
    const staffList = DataStore.getStaff();
    for (const staff of staffList) {
      if (lower.includes(staff.name.toLowerCase()) || lower.includes(staff.name.split(' ')[0].toLowerCase())) {
        this.callerDetails.targetPersonOrDept = staff.name;
        break;
      }
      if (lower.includes(staff.department.toLowerCase())) {
        this.callerDetails.targetPersonOrDept = staff.department;
      }
    }
  }

  // Handle Appointment Scheduling
  handleAppointmentScheduling(text) {
    const d = this.callerDetails;

    if (!d.service) {
      if (text.toLowerCase().includes('consultation')) d.service = 'Consultation';
      else if (text.toLowerCase().includes('review')) d.service = 'Account Review';
      else d.service = 'General Meeting';
    }

    if (!d.appointmentDate) {
      if (text.toLowerCase().includes('tomorrow') || text.toLowerCase().includes('aug 12') || text.toLowerCase().includes('12th')) {
        d.appointmentDate = '2026-08-12';
      } else if (text.toLowerCase().includes('thursday') || text.toLowerCase().includes('aug 13') || text.toLowerCase().includes('13th')) {
        d.appointmentDate = '2026-08-13';
      } else if (text.toLowerCase().includes('friday') || text.toLowerCase().includes('aug 14') || text.toLowerCase().includes('14th')) {
        d.appointmentDate = '2026-08-14';
      } else {
        return {
          replyText: "I can certainly assist you with scheduling an appointment. What date were you hoping to meet with us? We currently have availability on August 12th, 13th, or 14th.",
          callActive: true
        };
      }
    }

    if (!d.appointmentTime) {
      const slotObj = AVAILABLE_TIME_SLOTS.find(s => s.date === d.appointmentDate);
      const available = slotObj ? slotObj.slots.join(', ') : '10:00 AM, 02:00 PM';
      
      const timeMatch = text.match(/(\d{1,2}(?::\d{2})?\s*(?:am|pm))/i);
      if (timeMatch) {
        d.appointmentTime = timeMatch[1].toUpperCase();
      } else {
        return {
          replyText: `Great, for ${d.appointmentDate}, our available times are: ${available}. Which time works best for you?`,
          callActive: true
        };
      }
    }

    if (!d.name) {
      return {
        replyText: `Got it. May I please have your full name for the booking?`,
        callActive: true
      };
    }

    if (!d.phone) {
      return {
        replyText: `Thank you, ${d.name}. What is the best callback phone number to confirm this appointment?`,
        callActive: true
      };
    }

    if (this.step !== 'CONFIRMING') {
      this.step = 'CONFIRMING';
      return {
        replyText: `Just to confirm: I have scheduled a ${d.service} for ${d.name} on ${d.appointmentDate} at ${d.appointmentTime}. Your callback number is ${d.phone}. Is that information correct?`,
        callActive: true
      };
    }

    // Confirmation received
    if (text.toLowerCase().includes('yes') || text.toLowerCase().includes('correct') || text.toLowerCase().includes('right') || text.toLowerCase().includes('sure')) {
      const bookedApp = DataStore.addAppointment({
        clientName: d.name,
        service: d.service,
        date: d.appointmentDate,
        time: d.appointmentTime,
        phone: d.phone,
        staffName: d.targetPersonOrDept || 'Senior Consultant'
      });

      return {
        replyText: `Your appointment has been successfully booked! Reference code is ${bookedApp.id}. Is there anything else I can help you with today?`,
        callActive: true
      };
    } else {
      return {
        replyText: `No problem at all. Which detail would you like to update?`,
        callActive: true
      };
    }
  }

  // Handle Appointment Modification / Cancellation
  handleAppointmentModOrCancel(text) {
    const d = this.callerDetails;

    if (!d.name) {
      return {
        replyText: "I can help you with your appointment request. May I please have your name or company name to locate your existing reservation?",
        callActive: true
      };
    }

    const apps = DataStore.getAppointments();
    const existing = apps.find(a => a.clientName.toLowerCase().includes(d.name.toLowerCase()));

    if (!existing) {
      return {
        replyText: `I couldn't locate an active appointment under the name "${d.name}". Would you like me to take a message for our scheduling department or try searching under another phone number?`,
        callActive: true
      };
    }

    if (this.intent === 'appointment_cancellation') {
      DataStore.cancelAppointment(existing.id);
      return {
        replyText: `Your appointment for ${existing.service} on ${existing.date} at ${existing.time} has been cancelled. Is there anything else I can assist you with today?`,
        callActive: true
      };
    } else { // Reschedule
      return {
        replyText: `I found your appointment for ${existing.date} at ${existing.time}. What new date and time would you prefer?`,
        callActive: true
      };
    }
  }

  // Handle Call Transfer Simulation
  handleCallTransfer(text) {
    const d = this.callerDetails;

    if (!d.targetPersonOrDept) {
      return {
        replyText: "I would be happy to connect you. Who or which department are you trying to reach today?",
        callActive: true
      };
    }

    // Check staff availability
    const staff = DataStore.findStaffByName(d.targetPersonOrDept);
    
    if (staff) {
      if (staff.status === 'Available') {
        this.transferredTo = staff.name;
        this.step = 'TRANSFERRING';
        return {
          replyText: `I see that ${staff.name} in ${staff.department} is currently available. Please hold for just a moment while I transfer your call to extension ${staff.extension}.`,
          callActive: true,
          transferred: true,
          staff
        };
      } else {
        return {
          replyText: `I apologize, but ${staff.name} is currently ${staff.status.toLowerCase()} and unavailable to take calls. Would you like to leave a detailed message for them, or speak with someone else in ${staff.department}?`,
          callActive: true
        };
      }
    } else {
      // Search department
      const deptStaff = DataStore.findStaffByDepartment(d.targetPersonOrDept);
      const availableDeptStaff = deptStaff.find(s => s.status === 'Available');

      if (availableDeptStaff) {
        this.transferredTo = availableDeptStaff.name;
        this.step = 'TRANSFERRING';
        return {
          replyText: `I am connecting you with ${availableDeptStaff.name} from ${availableDeptStaff.department}. Please hold while I transfer your call.`,
          callActive: true,
          transferred: true,
          staff: availableDeptStaff
        };
      } else {
        return {
          replyText: `I apologize, but representatives in the ${d.targetPersonOrDept} department are currently assisting other clients or away from their desks. May I take a message and have someone call you back promptly?`,
          callActive: true
        };
      }
    }
  }

  // Handle Message Taking
  handleMessageTaking(text) {
    const d = this.callerDetails;

    if (!d.name) {
      return {
        replyText: "I'd be glad to take a message for you. May I please have your full name?",
        callActive: true
      };
    }

    if (!d.phone) {
      return {
        replyText: `Thank you, ${d.name}. What is the best callback phone number where they can reach you?`,
        callActive: true
      };
    }

    if (!d.targetPersonOrDept) {
      return {
        replyText: "And who or which department should this message be directed to?",
        callActive: true
      };
    }

    if (!d.reason) {
      return {
        replyText: `Got it. What is the main reason for your call or message for ${d.targetPersonOrDept}?`,
        callActive: true
      };
    }

    if (this.step !== 'CONFIRMING') {
      this.step = 'CONFIRMING';
      return {
        replyText: `Let me confirm your message details: You are ${d.name}, calling regarding "${d.reason}" for ${d.targetPersonOrDept}, and your callback number is ${d.phone}. Is everything correct?`,
        callActive: true
      };
    }

    // Confirm message recorded
    if (text.toLowerCase().includes('yes') || text.toLowerCase().includes('correct') || text.toLowerCase().includes('right')) {
      const savedMsg = DataStore.saveMessage({
        callerName: d.name,
        phone: d.phone,
        email: d.email || 'N/A',
        recipient: d.targetPersonOrDept,
        reason: d.reason,
        urgency: d.urgency || 'Normal'
      });

      return {
        replyText: `Thank you! Your message has been logged under reference ${savedMsg.id} and routed directly to ${d.targetPersonOrDept}. Is there anything else I can help you with today?`,
        callActive: true
      };
    } else {
      return {
        replyText: "What detail should I correct for your message?",
        callActive: true
      };
    }
  }

  // Handle Complaint & Escalation
  handleComplaintEscalation(text) {
    const d = this.callerDetails;

    if (!d.reason) {
      d.reason = text;
    }

    if (!d.name) {
      return {
        replyText: "I am truly sorry that you've experienced this issue. I want to make sure your concern is escalated immediately to our management team. May I have your name?",
        callActive: true
      };
    }

    if (!d.phone) {
      return {
        replyText: `Thank you, ${d.name}. What is your direct phone number so a senior supervisor can follow up with you?`,
        callActive: true
      };
    }

    const esc = DataStore.saveEscalation({
      callerName: d.name,
      phone: d.phone,
      issueDetails: d.reason,
      urgency: 'High Escalation'
    });

    return {
      replyText: `I have logged an urgent escalation (Ticket ${esc.id}) for our Operations Manager, Robert Chen. He will review your issue and reach out to you at ${d.phone} as a priority. Is there anything else I can do for you right now?`,
      callActive: true
    };
  }

  // Handle Billing Inquiry
  handleBillingInquiry(text) {
    return {
      replyText: "For billing questions, invoice payments, or plan updates, our Account & Billing department handles all client ledgers. Would you like me to connect you with Amanda Vance in Billing, or may I take a message for her to review your account?",
      callActive: true
    };
  }

  // Handle Technical Support Inquiry
  handleTechnicalSupport(text) {
    return {
      replyText: "AYS Inc. technical support is available to assist with portal access and call routing setups. Would you like me to transfer your call to Lead Support Specialist David Miller, or schedule a technical callback?",
      callActive: true
    };
  }

  // Handle Client Inquiry
  handleClientInquiry(text) {
    return {
      replyText: "Welcome to AYS Inc. We provide 24/7 professional virtual receptionist services, call filtering, calendar appointment booking, and custom call routing for companies nationwide. How can our receptionist team support your business today?",
      callActive: true
    };
  }

  // Handle General Inquiry
  handleGeneralInquiry(text) {
    return {
      replyText: "AYS Inc. business office hours are Monday through Friday from 8:00 AM to 6:00 PM EST, with 24/7 automated virtual receptionist coverage. How may I direct your inquiry today?",
      callActive: true
    };
  }

  addHistory(role, text, intent) {
    this.history.push({
      role,
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      intent
    });
  }

  finalizeCallLog() {
    DataStore.saveCallLog({
      intent: this.intent || 'general_inquiry',
      callerName: this.callerDetails.name || 'Anonymous Caller',
      phone: this.callerDetails.phone || 'Unknown Phone',
      transcript: this.history,
      endedReason: this.callEndedReason || 'completed',
      transferredTo: this.transferredTo
    });
  }
}

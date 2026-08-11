/**
 * Authoritative Backend Receptionist Agent Core
 * Responsible for conversation reasoning, intent evaluation, single-question enforcement,
 * confidentiality guardrails, tool execution, and session state transitions.
 */

import { classifyCallerIntent } from './intentClassifier.js';
import { ActionLayer } from './actionLayer.js';
import { Repository } from './repository.js';

export const AgentCore = {
  processTurn: (session, text) => {
    if (!session || !session.callActive) {
      return {
        replyText: "The call session has ended or is invalid. Please start a new call session.",
        callActive: false,
        intent: 'session_ended',
        actionResult: { success: false, error: 'Session inactive' }
      };
    }

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    // Handle silence / empty turn
    if (!text || text.trim() === '') {
      session.silenceCount = (session.silenceCount || 0) + 1;
      if (session.silenceCount === 1) {
        const replyText = "Are you still with me?";
        session.conversationHistory.push({ role: 'receptionist', text: replyText, timestamp, intent: 'silence_check' });
        return {
          replyText,
          callActive: true,
          intent: session.currentIntent,
          currentCallState: session.currentCallState,
          actionResult: null,
          collectedInfo: session.collectedInfo,
          missingInfo: session.missingInfo,
          session
        };
      } else {
        const replyText = "It seems we may have gotten disconnected. Thank you for calling AYS Inc. Have a great day.";
        session.callActive = false;
        session.currentCallState = 'COMPLETED';
        session.endedReason = 'silence_timeout';
        session.endTime = new Date().toISOString();
        session.conversationHistory.push({ role: 'receptionist', text: replyText, timestamp, intent: 'call_ended' });
        
        // Log call to backend repository
        ActionLayer.logCall(session);

        return {
          replyText,
          callActive: false,
          intent: session.currentIntent,
          currentCallState: 'COMPLETED',
          actionResult: { success: true, state: 'CALL_ENDED' },
          collectedInfo: session.collectedInfo,
          missingInfo: [],
          session
        };
      }
    }

    // Reset silence count on active text
    session.silenceCount = 0;

    // Record caller turn
    const detectedIntent = classifyCallerIntent(text);
    if (!session.currentIntent || session.currentIntent === 'general_inquiry' || session.currentIntent === 'other') {
      session.currentIntent = detectedIntent;
    }

    session.conversationHistory.push({
      role: 'caller',
      text,
      timestamp,
      intent: detectedIntent
    });

    // Check explicit caller hangup / call end phrasing
    const lower = text.toLowerCase();
    if (
      session.currentCallState === 'CONFIRMING' ||
      lower.startsWith('no') ||
      lower.includes('no thanks') ||
      lower.includes('nothing else') ||
      lower.includes('that is all') ||
      lower.includes('bye') ||
      lower.includes('have a good day')
    ) {
      if (lower.includes('no') || lower.includes('nothing else') || lower.includes('that is all') || lower.includes('bye')) {
        const replyText = "Thank you for calling AYS Inc. Have a great day!";
        session.callActive = false;
        session.currentCallState = 'COMPLETED';
        session.endedReason = 'normal_completion';
        session.endTime = new Date().toISOString();
        session.conversationHistory.push({ role: 'receptionist', text: replyText, timestamp, intent: 'call_ended' });
        
        ActionLayer.logCall(session);

        return {
          replyText,
          callActive: false,
          intent: session.currentIntent,
          currentCallState: 'COMPLETED',
          actionResult: { success: true, state: 'CALL_ENDED' },
          collectedInfo: session.collectedInfo,
          missingInfo: [],
          session
        };
      }
    }

    // Confidentiality Guardrail Check
    if (
      lower.includes('password') ||
      lower.includes('secret key') ||
      lower.includes('admin login') ||
      lower.includes('private data') ||
      lower.includes('ssn') ||
      lower.includes('security code')
    ) {
      const replyText = "I'm sorry, but for security and privacy reasons, I am not authorized to share private credentials or confidential account details over the phone. I can connect you with your account manager or take a message for security review.";
      session.conversationHistory.push({ role: 'receptionist', text: replyText, timestamp, intent: 'guardrail_rejection' });
      return {
        replyText,
        callActive: true,
        intent: session.currentIntent,
        currentCallState: session.currentCallState,
        actionResult: { success: false, error: 'Unauthorized request rejected by security guardrail' },
        collectedInfo: session.collectedInfo,
        missingInfo: session.missingInfo,
        session
      };
    }

    // Extract information from turn
    AgentCore.extractInformation(session, text);

    // Evaluate response & execute tools based on active intent
    let turnOutput;
    switch (session.currentIntent) {
      case 'appointment_scheduling':
        turnOutput = AgentCore.handleAppointmentScheduling(session, text);
        break;

      case 'appointment_modification':
      case 'appointment_cancellation':
        turnOutput = AgentCore.handleAppointmentModOrCancel(session, text);
        break;

      case 'call_transfer':
      case 'department_inquiry':
        turnOutput = AgentCore.handleCallTransfer(session, text);
        break;

      case 'message_for_employee':
        turnOutput = AgentCore.handleMessageTaking(session, text);
        break;

      case 'complaint':
        turnOutput = AgentCore.handleComplaintEscalation(session, text);
        break;

      case 'billing_inquiry':
        turnOutput = AgentCore.handleBillingInquiry(session, text);
        break;

      case 'technical_support':
        turnOutput = AgentCore.handleTechnicalSupport(session, text);
        break;

      case 'existing_client':
      case 'prospective_client':
        turnOutput = AgentCore.handleClientInquiry(session, text);
        break;

      case 'general_inquiry':
      case 'career_inquiry':
      case 'vendor_inquiry':
      default:
        turnOutput = AgentCore.handleGeneralInquiry(session, text);
        break;
    }

    session.conversationHistory.push({
      role: 'receptionist',
      text: turnOutput.replyText,
      timestamp,
      intent: session.currentIntent
    });

    if (!turnOutput.callActive) {
      session.callActive = false;
      session.currentCallState = 'COMPLETED';
      session.endTime = new Date().toISOString();
      ActionLayer.logCall(session);
    }

    return {
      replyText: turnOutput.replyText,
      callActive: session.callActive,
      intent: session.currentIntent,
      currentCallState: session.currentCallState,
      actionResult: turnOutput.actionResult || null,
      collectedInfo: session.collectedInfo,
      missingInfo: session.missingInfo,
      session
    };
  },

  extractInformation: (session, text) => {
    const c = session.callerInfo;
    const lower = text.toLowerCase();

    // Phone
    const phoneMatch = text.match(/(\d{3}[-\s]?\d{3}[-\s]?\d{4})/);
    if (phoneMatch && !c.phone) {
      c.phone = phoneMatch[1];
      session.collectedInfo.phone = c.phone;
    }

    // Email
    const emailMatch = text.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (emailMatch && !c.email) {
      c.email = emailMatch[1];
      session.collectedInfo.email = c.email;
    }

    // Name
    const nameMatch = text.match(/(?:my name is|this is|i am|i'm)\s+([A-Z][a-z]+\s+[A-Z][a-z]+|[A-Z][a-z]+)/i);
    if (nameMatch && !c.name) {
      c.name = nameMatch[1];
      session.collectedInfo.name = c.name;
    }

    // Staff or Department target
    const staffList = Repository.getStaff();
    for (const staff of staffList) {
      if (lower.includes(staff.name.toLowerCase()) || lower.includes(staff.name.split(' ')[0].toLowerCase())) {
        c.targetPersonOrDept = staff.name;
        session.collectedInfo.targetPersonOrDept = staff.name;
        break;
      }
      if (lower.includes(staff.department.toLowerCase())) {
        c.targetPersonOrDept = staff.department;
        session.collectedInfo.targetPersonOrDept = staff.department;
      }
    }
  },

  // Appointment Flow with Action Layer
  handleAppointmentScheduling: (session, text) => {
    const c = session.callerInfo;
    const missing = [];

    if (!c.service) {
      if (text.toLowerCase().includes('consultation')) c.service = 'Consultation';
      else if (text.toLowerCase().includes('review')) c.service = 'Account Review';
      else c.service = 'General Meeting';
      session.collectedInfo.service = c.service;
    }

    if (!c.appointmentDate) {
      if (text.toLowerCase().includes('tomorrow') || text.toLowerCase().includes('aug 12') || text.toLowerCase().includes('12th')) {
        c.appointmentDate = '2026-08-12';
        session.collectedInfo.appointmentDate = c.appointmentDate;
      } else if (text.toLowerCase().includes('thursday') || text.toLowerCase().includes('aug 13') || text.toLowerCase().includes('13th')) {
        c.appointmentDate = '2026-08-13';
        session.collectedInfo.appointmentDate = c.appointmentDate;
      } else if (text.toLowerCase().includes('friday') || text.toLowerCase().includes('aug 14') || text.toLowerCase().includes('14th')) {
        c.appointmentDate = '2026-08-14';
        session.collectedInfo.appointmentDate = c.appointmentDate;
      } else {
        session.missingInfo = ['appointmentDate'];
        return {
          replyText: "I can certainly assist you with scheduling an appointment. What date were you hoping to meet with us? We currently have availability on August 12th, 13th, or 14th.",
          callActive: true,
          actionResult: null
        };
      }
    }

    // Invoke ActionLayer to check slot availability
    const availCheck = ActionLayer.checkAppointmentAvailability(c.appointmentDate);

    if (!c.appointmentTime) {
      const available = availCheck.success ? availCheck.data.slots.join(', ') : '10:00 AM, 02:00 PM';
      const timeMatch = text.match(/(\d{1,2}(?::\d{2})?\s*(?:am|pm))/i);
      if (timeMatch) {
        c.appointmentTime = timeMatch[1].toUpperCase();
        session.collectedInfo.appointmentTime = c.appointmentTime;
      } else {
        session.missingInfo = ['appointmentTime'];
        return {
          replyText: `Great, for ${c.appointmentDate}, our available times are: ${available}. Which time works best for you?`,
          callActive: true,
          actionResult: availCheck
        };
      }
    }

    if (!c.name) {
      session.missingInfo = ['name'];
      return {
        replyText: `Got it. May I please have your full name for the booking?`,
        callActive: true,
        actionResult: null
      };
    }

    if (!c.phone) {
      session.missingInfo = ['phone'];
      return {
        replyText: `Thank you, ${c.name}. What is the best callback phone number to confirm this appointment?`,
        callActive: true,
        actionResult: null
      };
    }

    if (session.currentCallState !== 'CONFIRMING') {
      session.currentCallState = 'CONFIRMING';
      session.missingInfo = ['confirmation'];
      return {
        replyText: `Just to confirm: I have scheduled a ${c.service} for ${c.name} on ${c.appointmentDate} at ${c.appointmentTime}. Your callback number is ${c.phone}. Is that information correct?`,
        callActive: true,
        actionResult: null
      };
    }

    // Confirmation step
    if (text.toLowerCase().includes('yes') || text.toLowerCase().includes('correct') || text.toLowerCase().includes('right') || text.toLowerCase().includes('sure')) {
      // Execute backend ActionLayer tool
      const bookResult = ActionLayer.bookAppointment({
        clientName: c.name,
        service: c.service,
        date: c.appointmentDate,
        time: c.appointmentTime,
        phone: c.phone,
        staffName: c.targetPersonOrDept || 'Senior Consultant'
      });

      if (bookResult.success) {
        session.appointmentState = {
          date: c.appointmentDate,
          time: c.appointmentTime,
          service: c.service,
          bookedAppId: bookResult.data.id
        };
        session.missingInfo = [];
        return {
          replyText: `Your appointment has been successfully booked! Reference code is ${bookResult.data.id}. Is there anything else I can help you with today?`,
          callActive: true,
          actionResult: bookResult
        };
      } else {
        return {
          replyText: `I apologize, but there was an issue booking your appointment: ${bookResult.error}. Would you like to pick another time?`,
          callActive: true,
          actionResult: bookResult
        };
      }
    } else {
      session.currentCallState = 'COLLECTING_INFO';
      return {
        replyText: `No problem at all. Which detail would you like to update?`,
        callActive: true,
        actionResult: null
      };
    }
  },

  // Appointment Cancel/Reschedule Flow
  handleAppointmentModOrCancel: (session, text) => {
    const c = session.callerInfo;

    if (!c.name) {
      session.missingInfo = ['name'];
      return {
        replyText: "I can help you with your appointment request. May I please have your name or company name to locate your existing reservation?",
        callActive: true,
        actionResult: null
      };
    }

    const clientApp = Repository.findAppointmentByClient(c.name);

    if (!clientApp) {
      return {
        replyText: `I couldn't locate an active appointment under the name "${c.name}". Would you like me to take a message for our scheduling department or search under another phone number?`,
        callActive: true,
        actionResult: { success: false, error: 'Appointment not found' }
      };
    }

    if (session.currentIntent === 'appointment_cancellation') {
      const cancelResult = ActionLayer.cancelAppointment(clientApp.id);
      session.missingInfo = [];
      return {
        replyText: `Your appointment for ${clientApp.service} on ${clientApp.date} at ${clientApp.time} has been cancelled. Is there anything else I can assist you with today?`,
        callActive: true,
        actionResult: cancelResult
      };
    } else { // Reschedule
      return {
        replyText: `I found your appointment for ${clientApp.date} at ${clientApp.time}. What new date and time would you prefer?`,
        callActive: true,
        actionResult: { success: true, data: clientApp }
      };
    }
  },

  // Call Transfer Flow with Action Layer
  handleCallTransfer: (session, text) => {
    const c = session.callerInfo;

    if (!c.targetPersonOrDept) {
      session.missingInfo = ['targetPersonOrDept'];
      return {
        replyText: "I would be happy to connect you. Who or which department are you trying to reach today?",
        callActive: true,
        actionResult: null
      };
    }

    // ActionLayer check staff availability
    const staffCheck = ActionLayer.checkStaffAvailability(c.targetPersonOrDept);

    if (staffCheck.success && staffCheck.data.isAvailable) {
      const transferResult = ActionLayer.prepareCallTransfer(staffCheck.data.staff);
      session.transferState = {
        status: 'transferred',
        targetStaff: staffCheck.data.staff.name
      };
      session.currentCallState = 'TRANSFERRING';
      session.missingInfo = [];

      return {
        replyText: `I see that ${staffCheck.data.staff.name} in ${staffCheck.data.staff.department} is currently available. Please hold for just a moment while I transfer your call to extension ${staffCheck.data.staff.extension}.`,
        callActive: true,
        actionResult: transferResult
      };
    } else {
      session.transferState = { status: 'failed', targetStaff: c.targetPersonOrDept };
      const staffName = staffCheck.data?.staff?.name || c.targetPersonOrDept;
      return {
        replyText: `I apologize, but ${staffName} is currently unavailable or assisting another client. Would you like to leave a detailed message for them, or speak with someone else?`,
        callActive: true,
        actionResult: staffCheck
      };
    }
  },

  // Message Taking Flow with Action Layer
  handleMessageTaking: (session, text) => {
    const c = session.callerInfo;

    if (!c.name) {
      session.missingInfo = ['name'];
      return { replyText: "I'd be glad to take a message for you. May I please have your full name?", callActive: true, actionResult: null };
    }

    if (!c.phone) {
      session.missingInfo = ['phone'];
      return { replyText: `Thank you, ${c.name}. What is the best callback phone number where they can reach you?`, callActive: true, actionResult: null };
    }

    if (!c.targetPersonOrDept) {
      session.missingInfo = ['targetPersonOrDept'];
      return { replyText: "And who or which department should this message be directed to?", callActive: true, actionResult: null };
    }

    if (!c.reason) {
      if (!text.toLowerCase().includes(c.name.toLowerCase()) && !text.toLowerCase().includes(c.phone)) {
        c.reason = text;
        session.collectedInfo.reason = c.reason;
      } else {
        session.missingInfo = ['reason'];
        return { replyText: `Got it. What is the main reason for your call or message for ${c.targetPersonOrDept}?`, callActive: true, actionResult: null };
      }
    }

    if (session.currentCallState !== 'CONFIRMING') {
      session.currentCallState = 'CONFIRMING';
      session.missingInfo = ['confirmation'];
      return {
        replyText: `Let me confirm your message details: You are ${c.name}, calling regarding "${c.reason}" for ${c.targetPersonOrDept}, and your callback number is ${c.phone}. Is everything correct?`,
        callActive: true,
        actionResult: null
      };
    }

    if (text.toLowerCase().includes('yes') || text.toLowerCase().includes('correct') || text.toLowerCase().includes('right')) {
      // Execute backend ActionLayer message creation
      const msgResult = ActionLayer.createCallerMessage({
        callerName: c.name,
        phone: c.phone,
        email: c.email || 'N/A',
        recipient: c.targetPersonOrDept,
        reason: c.reason,
        urgency: c.urgency || 'Normal'
      });

      if (msgResult.success) {
        session.messageState = { messageId: msgResult.data.id, recorded: true };
        session.missingInfo = [];
        return {
          replyText: `Thank you! Your message has been logged under reference ${msgResult.data.id} and routed directly to ${c.targetPersonOrDept}. Is there anything else I can help you with today?`,
          callActive: true,
          actionResult: msgResult
        };
      } else {
        return {
          replyText: `I encountered an issue recording your message: ${msgResult.error}. Could you please repeat your request?`,
          callActive: true,
          actionResult: msgResult
        };
      }
    } else {
      session.currentCallState = 'COLLECTING_INFO';
      return { replyText: "What detail should I correct for your message?", callActive: true, actionResult: null };
    }
  },

  // Complaint Escalation with Action Layer
  handleComplaintEscalation: (session, text) => {
    const c = session.callerInfo;

    if (!c.reason) {
      c.reason = text;
      session.collectedInfo.reason = c.reason;
    }

    if (!c.name) {
      session.missingInfo = ['name'];
      return {
        replyText: "I am truly sorry that you've experienced this issue. I want to make sure your concern is escalated immediately to our management team. May I have your name?",
        callActive: true,
        actionResult: null
      };
    }

    if (!c.phone) {
      session.missingInfo = ['phone'];
      return {
        replyText: `Thank you, ${c.name}. What is your direct phone number so a senior supervisor can follow up with you?`,
        callActive: true,
        actionResult: null
      };
    }

    const escResult = ActionLayer.escalateCall({
      callerName: c.name,
      phone: c.phone,
      issueDetails: c.reason
    });

    session.escalationState = { escalated: true, ticketId: escResult.data?.id };
    session.missingInfo = [];

    return {
      replyText: `I have logged an urgent escalation (Ticket ${escResult.data?.id}) for our Operations Manager, Robert Chen. He will review your issue and reach out to you at ${c.phone} as a priority. Is there anything else I can do for you right now?`,
      callActive: true,
      actionResult: escResult
    };
  },

  // Billing Inquiry
  handleBillingInquiry: (session, text) => {
    return {
      replyText: "For billing questions, invoice payments, or plan updates, our Account & Billing department handles all client ledgers. Would you like me to connect you with Amanda Vance in Billing, or may I take a message for her to review your account?",
      callActive: true,
      actionResult: { success: true, state: 'BILLING_ROUTED' }
    };
  },

  // Technical Support
  handleTechnicalSupport: (session, text) => {
    return {
      replyText: "AYS Inc. technical support is available to assist with portal access and call routing setups. Would you like me to transfer your call to Lead Support Specialist David Miller, or schedule a technical callback?",
      callActive: true,
      actionResult: { success: true, state: 'TECH_ROUTED' }
    };
  },

  // Client Inquiry
  handleClientInquiry: (session, text) => {
    return {
      replyText: "Welcome to AYS Inc. We provide 24/7 professional virtual receptionist services, call filtering, calendar appointment booking, and custom call routing for companies nationwide. How can our receptionist team support your business today?",
      callActive: true,
      actionResult: { success: true, state: 'CLIENT_INFO_PROVIDED' }
    };
  },

  // General Inquiry
  handleGeneralInquiry: (session, text) => {
    return {
      replyText: "AYS Inc. business office hours are Monday through Friday from 8:00 AM to 6:00 PM EST, with 24/7 automated virtual receptionist coverage. How may I direct your inquiry today?",
      callActive: true,
      actionResult: { success: true, state: 'GENERAL_INFO_PROVIDED' }
    };
  }
};

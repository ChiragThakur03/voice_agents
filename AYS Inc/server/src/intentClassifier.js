/**
 * Server-side Intent Classifier for AYS Inc. Virtual Receptionist
 * Categorizes caller turns into 16 distinct intent classes.
 */

export function classifyCallerIntent(text) {
  if (!text || typeof text !== 'string') return 'general_inquiry';

  const lower = text.toLowerCase();

  // Complaints / Escalations
  if (
    lower.includes('complain') ||
    lower.includes('manager') ||
    lower.includes('unacceptable') ||
    lower.includes('horrible') ||
    lower.includes('frustrated') ||
    lower.includes('human') ||
    lower.includes('speak to a real person') ||
    lower.includes('dispute') ||
    lower.includes('angry')
  ) {
    return 'complaint';
  }

  // Appointment scheduling
  if (
    (lower.includes('book') || lower.includes('schedule') || lower.includes('set up') || lower.includes('make')) &&
    (lower.includes('appointment') || lower.includes('meeting') || lower.includes('consultation') || lower.includes('call') || lower.includes('slot'))
  ) {
    return 'appointment_scheduling';
  }

  // Appointment modification / rescheduling
  if (
    lower.includes('reschedule') ||
    lower.includes('move my appointment') ||
    lower.includes('change my appointment') ||
    lower.includes('postpone') ||
    lower.includes('different time')
  ) {
    return 'appointment_modification';
  }

  // Appointment cancellation
  if (
    lower.includes('cancel') &&
    (lower.includes('appointment') || lower.includes('meeting') || lower.includes('booking'))
  ) {
    return 'appointment_cancellation';
  }

  // Call Transfer
  if (
    lower.includes('transfer') ||
    lower.includes('connect me') ||
    lower.includes('speak with') ||
    lower.includes('put me through') ||
    lower.includes('talk to')
  ) {
    return 'call_transfer';
  }

  // Billing / Payment
  if (
    lower.includes('billing') ||
    lower.includes('invoice') ||
    lower.includes('payment') ||
    lower.includes('charge') ||
    lower.includes('refund') ||
    lower.includes('pricing') ||
    lower.includes('cost')
  ) {
    return 'billing_inquiry';
  }

  // Technical / Support
  if (
    lower.includes('tech') ||
    lower.includes('support') ||
    lower.includes('issue') ||
    lower.includes('bug') ||
    lower.includes('portal') ||
    lower.includes('system down') ||
    lower.includes('not working')
  ) {
    return 'technical_support';
  }

  // Message for Employee
  if (
    lower.includes('leave a message') ||
    lower.includes('take a message') ||
    lower.includes('pass a message') ||
    lower.includes('tell them') ||
    lower.includes('call me back')
  ) {
    return 'message_for_employee';
  }

  // Prospective Client
  if (
    lower.includes('new client') ||
    lower.includes('services') ||
    lower.includes('interested in') ||
    lower.includes('sign up') ||
    lower.includes('quote') ||
    lower.includes('hire')
  ) {
    return 'prospective_client';
  }

  // Existing Client
  if (
    lower.includes('existing client') ||
    lower.includes('my account') ||
    lower.includes('client id') ||
    lower.includes('current package')
  ) {
    return 'existing_client';
  }

  // Department Inquiry
  if (
    lower.includes('department') ||
    lower.includes('sales team') ||
    lower.includes('hr') ||
    lower.includes('accounting')
  ) {
    return 'department_inquiry';
  }

  // Job / Career
  if (
    lower.includes('job') ||
    lower.includes('career') ||
    lower.includes('hiring') ||
    lower.includes('resume') ||
    lower.includes('interview')
  ) {
    return 'career_inquiry';
  }

  // Vendor / Partnership
  if (
    lower.includes('vendor') ||
    lower.includes('partner') ||
    lower.includes('supplier') ||
    lower.includes('proposal')
  ) {
    return 'vendor_inquiry';
  }

  // General Inquiry
  if (
    lower.includes('hours') ||
    lower.includes('location') ||
    lower.includes('address') ||
    lower.includes('what do you do') ||
    lower.includes('info')
  ) {
    return 'general_inquiry';
  }

  return 'other';
}

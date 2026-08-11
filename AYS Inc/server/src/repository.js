/**
 * Data Access Layer (Repository)
 * Isolates data storage operations so underlying persistence (in-memory/file/database)
 * can be replaced without changing backend receptionist agent core logic.
 */

// In-Memory Data Store with default mock data
let staffDirectory = [
  { id: 'emp_1', name: 'Sarah Jenkins', department: 'Client Services', title: 'Senior Account Executive', extension: '101', email: 's.jenkins@aysinc.com', status: 'Available' },
  { id: 'emp_2', name: 'David Miller', department: 'Technical Support', title: 'Lead Support Specialist', extension: '102', email: 'd.miller@aysinc.com', status: 'In a Meeting' },
  { id: 'emp_3', name: 'Amanda Vance', department: 'Billing & Accounting', title: 'Billing Manager', extension: '103', email: 'a.vance@aysinc.com', status: 'On Call' },
  { id: 'emp_4', name: 'Robert Chen', department: 'Executive Management', title: 'Director of Operations', extension: '104', email: 'r.chen@aysinc.com', status: 'Available' },
  { id: 'emp_5', name: 'Elena Rostova', department: 'Sales & Onboarding', title: 'Client Onboarding Consultant', extension: '105', email: 'e.rostova@aysinc.com', status: 'Available' }
];

let clientRecords = [
  { id: 'cli_101', name: 'Apex Law Group', contactPerson: 'Mark Sterling', phone: '555-234-5678', email: 'msterling@apexlaw.com', plan: 'Enterprise Virtual Desk', status: 'Active' },
  { id: 'cli_102', name: 'Vanguard Tech Solutions', contactPerson: 'Jessica Alba', phone: '555-876-5432', email: 'jalba@vanguardtech.io', plan: 'Professional Receptionist', status: 'Active' },
  { id: 'cli_103', name: 'Summit Financial Partners', contactPerson: 'Michael Chang', phone: '555-345-6789', email: 'mchang@summitfin.com', plan: 'Standard Desk', status: 'Active' }
];

let appointmentsList = [
  { id: 'app_1', clientName: 'Mark Sterling', service: 'Quarterly Review', date: '2026-08-12', time: '10:00 AM', staffName: 'Robert Chen', status: 'Confirmed', phone: '555-234-5678' },
  { id: 'app_2', clientName: 'Jessica Alba', service: 'Technical Consultation', date: '2026-08-12', time: '02:30 PM', staffName: 'David Miller', status: 'Confirmed', phone: '555-876-5432' }
];

let openTimeSlots = [
  { date: '2026-08-12', slots: ['09:00 AM', '11:30 AM', '01:30 PM', '04:00 PM'] },
  { date: '2026-08-13', slots: ['10:00 AM', '11:00 AM', '02:00 PM', '03:30 PM'] },
  { date: '2026-08-14', slots: ['09:30 AM', '01:00 PM', '03:00 PM', '04:30 PM'] }
];

let callLogsStore = [];
let messagesStore = [];
let escalationsStore = [];

export const Repository = {
  // Staff Directory
  getStaff: () => [...staffDirectory],
  findStaffByName: (name) => {
    if (!name) return null;
    const lower = name.toLowerCase();
    return staffDirectory.find(s => s.name.toLowerCase().includes(lower) || lower.includes(s.name.toLowerCase()));
  },
  findStaffByDepartment: (dept) => {
    if (!dept) return [];
    const lower = dept.toLowerCase();
    return staffDirectory.filter(s => s.department.toLowerCase().includes(lower));
  },
  updateStaffStatus: (id, newStatus) => {
    const staff = staffDirectory.find(s => s.id === id);
    if (!staff) return null;
    staff.status = newStatus;
    return { ...staff };
  },

  // Clients
  getClients: () => [...clientRecords],
  findClient: (query) => {
    if (!query) return null;
    const q = query.toLowerCase();
    return clientRecords.find(c => c.name.toLowerCase().includes(q) || c.contactPerson.toLowerCase().includes(q) || c.phone.includes(q));
  },
  addClient: (clientData) => {
    const newClient = { id: 'cli_' + Date.now(), status: 'Active', ...clientData };
    clientRecords.unshift(newClient);
    return newClient;
  },
  updateClient: (id, updates) => {
    const client = clientRecords.find(c => c.id === id);
    if (!client) return null;
    Object.assign(client, updates);
    return { ...client };
  },

  // Appointments
  getAppointments: () => [...appointmentsList],
  getAvailableSlots: () => [...openTimeSlots],
  findAppointmentByClient: (name) => {
    if (!name) return null;
    const q = name.toLowerCase();
    return appointmentsList.find(a => a.clientName.toLowerCase().includes(q) && a.status === 'Confirmed');
  },
  addAppointment: (appData) => {
    const newApp = { id: 'app_' + Date.now(), status: 'Confirmed', ...appData };
    appointmentsList.unshift(newApp);
    return newApp;
  },
  cancelAppointment: (id) => {
    const app = appointmentsList.find(a => a.id === id);
    if (!app) return null;
    app.status = 'Cancelled';
    return { ...app };
  },

  // Messages
  getMessages: () => [...messagesStore],
  addMessage: (msgData) => {
    const newMsg = { id: 'msg_' + Date.now(), timestamp: new Date().toISOString(), status: 'Pending', ...msgData };
    messagesStore.unshift(newMsg);
    return newMsg;
  },
  updateMessageStatus: (id, status) => {
    const msg = messagesStore.find(m => m.id === id);
    if (!msg) return null;
    msg.status = status;
    return { ...msg };
  },

  // Escalations
  getEscalations: () => [...escalationsStore],
  addEscalation: (escData) => {
    const newEsc = { id: 'esc_' + Date.now(), timestamp: new Date().toISOString(), status: 'Open', ...escData };
    escalationsStore.unshift(newEsc);
    return newEsc;
  },

  // Call Logs
  getCallLogs: () => [...callLogsStore],
  addCallLog: (logData) => {
    const newLog = { id: 'call_' + Date.now(), timestamp: new Date().toISOString(), ...logData };
    callLogsStore.unshift(newLog);
    return newLog;
  }
};

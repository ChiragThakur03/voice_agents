/**
 * DataStore Service for AYS Inc. Virtual Receptionist
 * Handles initial mock data & LocalStorage persistence
 */

const STORAGE_KEYS = {
  STAFF: 'ays_staff_directory',
  CLIENTS: 'ays_client_records',
  APPOINTMENTS: 'ays_appointments',
  CALL_LOGS: 'ays_call_logs',
  MESSAGES: 'ays_messages',
  ESCALATIONS: 'ays_escalations'
};

// Initial Mock Staff Directory
const MOCK_STAFF = [
  { id: 'emp_1', name: 'Sarah Jenkins', department: 'Client Services', title: 'Senior Account Executive', extension: '101', email: 's.jenkins@aysinc.com', status: 'Available' },
  { id: 'emp_2', name: 'David Miller', department: 'Technical Support', title: 'Lead Support Specialist', extension: '102', email: 'd.miller@aysinc.com', status: 'In a Meeting' },
  { id: 'emp_3', name: 'Amanda Vance', department: 'Billing & Accounting', title: 'Billing Manager', extension: '103', email: 'a.vance@aysinc.com', status: 'On Call' },
  { id: 'emp_4', name: 'Robert Chen', department: 'Executive Management', title: 'Director of Operations', extension: '104', email: 'r.chen@aysinc.com', status: 'Available' },
  { id: 'emp_5', name: 'Elena Rostova', department: 'Sales & Onboarding', title: 'Client Onboarding Consultant', extension: '105', email: 'e.rostova@aysinc.com', status: 'Available' }
];

// Initial Mock Clients
const MOCK_CLIENTS = [
  { id: 'cli_101', name: 'Apex Law Group', contactPerson: 'Mark Sterling', phone: '555-234-5678', email: 'msterling@apexlaw.com', plan: 'Enterprise Virtual Desk', status: 'Active' },
  { id: 'cli_102', name: 'Vanguard Tech Solutions', contactPerson: 'Jessica Alba', phone: '555-876-5432', email: 'jalba@vanguardtech.io', plan: 'Professional Receptionist', status: 'Active' },
  { id: 'cli_103', name: 'Summit Financial Partners', contactPerson: 'Michael Chang', phone: '555-345-6789', email: 'mchang@summitfin.com', plan: 'Standard Desk', status: 'Active' }
];

// Initial Mock Appointments & Available Slots
const MOCK_APPOINTMENTS = [
  { id: 'app_1', clientName: 'Mark Sterling', service: 'Quarterly Review', date: '2026-08-12', time: '10:00 AM', staffName: 'Robert Chen', status: 'Confirmed' },
  { id: 'app_2', clientName: 'Jessica Alba', service: 'Technical Consultation', date: '2026-08-12', time: '02:30 PM', staffName: 'David Miller', status: 'Confirmed' }
];

// Available Time Slots for Booking
export const AVAILABLE_TIME_SLOTS = [
  { date: '2026-08-12', slots: ['09:00 AM', '11:30 AM', '01:30 PM', '04:00 PM'] },
  { date: '2026-08-13', slots: ['10:00 AM', '11:00 AM', '02:00 PM', '03:30 PM'] },
  { date: '2026-08-14', slots: ['09:30 AM', '01:00 PM', '03:00 PM', '04:30 PM'] }
];

// Helper to load or init data from LocalStorage
function getStoredData(key, fallback) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    console.error(`Error reading ${key} from LocalStorage`, e);
    return fallback;
  }
}

function setStoredData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Error writing ${key} to LocalStorage`, e);
  }
}

export const DataStore = {
  // Staff
  getStaff: () => getStoredData(STORAGE_KEYS.STAFF, MOCK_STAFF),
  findStaffByName: (name) => {
    const staff = getStoredData(STORAGE_KEYS.STAFF, MOCK_STAFF);
    return staff.find(s => s.name.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(s.name.toLowerCase()));
  },
  findStaffByDepartment: (dept) => {
    const staff = getStoredData(STORAGE_KEYS.STAFF, MOCK_STAFF);
    return staff.filter(s => s.department.toLowerCase().includes(dept.toLowerCase()));
  },

  // Clients
  getClients: () => getStoredData(STORAGE_KEYS.CLIENTS, MOCK_CLIENTS),
  findClientByNameOrPhone: (query) => {
    const clients = getStoredData(STORAGE_KEYS.CLIENTS, MOCK_CLIENTS);
    const q = query.toLowerCase();
    return clients.find(c => c.name.toLowerCase().includes(q) || c.contactPerson.toLowerCase().includes(q) || c.phone.includes(q));
  },
  addClientRecord: (newClient) => {
    const clients = getStoredData(STORAGE_KEYS.CLIENTS, MOCK_CLIENTS);
    const updated = [newClient, ...clients];
    setStoredData(STORAGE_KEYS.CLIENTS, updated);
    return newClient;
  },

  // Appointments
  getAppointments: () => getStoredData(STORAGE_KEYS.APPOINTMENTS, MOCK_APPOINTMENTS),
  addAppointment: (app) => {
    const appointments = getStoredData(STORAGE_KEYS.APPOINTMENTS, MOCK_APPOINTMENTS);
    const newApp = { id: 'app_' + Date.now(), status: 'Confirmed', ...app };
    setStoredData(STORAGE_KEYS.APPOINTMENTS, [newApp, ...appointments]);
    return newApp;
  },
  cancelAppointment: (id) => {
    const appointments = getStoredData(STORAGE_KEYS.APPOINTMENTS, MOCK_APPOINTMENTS);
    const updated = appointments.map(a => a.id === id ? { ...a, status: 'Cancelled' } : a);
    setStoredData(STORAGE_KEYS.APPOINTMENTS, updated);
    return true;
  },

  // Call Logs
  getCallLogs: () => getStoredData(STORAGE_KEYS.CALL_LOGS, []),
  saveCallLog: (callLog) => {
    const logs = getStoredData(STORAGE_KEYS.CALL_LOGS, []);
    const newLog = { id: 'call_' + Date.now(), timestamp: new Date().toISOString(), ...callLog };
    setStoredData(STORAGE_KEYS.CALL_LOGS, [newLog, ...logs]);
    return newLog;
  },

  // Messages
  getMessages: () => getStoredData(STORAGE_KEYS.MESSAGES, []),
  saveMessage: (msg) => {
    const msgs = getStoredData(STORAGE_KEYS.MESSAGES, []);
    const newMsg = { id: 'msg_' + Date.now(), timestamp: new Date().toISOString(), status: 'Pending', ...msg };
    setStoredData(STORAGE_KEYS.MESSAGES, [newMsg, ...msgs]);
    return newMsg;
  },
  updateMessageStatus: (id, status) => {
    const msgs = getStoredData(STORAGE_KEYS.MESSAGES, []);
    const updated = msgs.map(m => m.id === id ? { ...m, status } : m);
    setStoredData(STORAGE_KEYS.MESSAGES, updated);
    return true;
  },

  // Escalations
  getEscalations: () => getStoredData(STORAGE_KEYS.ESCALATIONS, []),
  saveEscalation: (esc) => {
    const escalations = getStoredData(STORAGE_KEYS.ESCALATIONS, []);
    const newEsc = { id: 'esc_' + Date.now(), timestamp: new Date().toISOString(), status: 'Open', ...esc };
    setStoredData(STORAGE_KEYS.ESCALATIONS, [newEsc, ...escalations]);
    return newEsc;
  }
};

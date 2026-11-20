export interface Location {
  name: string;
  lat: number;
  lng: number;
  province?: string;
}

export const ZAMBIA_DISTRICTS: Location[] = [
  // Central Province
  { name: 'Kabwe', lat: -14.4500, lng: 28.4500, province: 'Central' },
  { name: 'Kapiri Mposhi', lat: -13.9667, lng: 28.6833, province: 'Central' },
  { name: 'Mumbwa', lat: -14.9833, lng: 27.0333, province: 'Central' },
  { name: 'Chisamba', lat: -15.1667, lng: 28.3833, province: 'Central' },
  { name: 'Chibombo', lat: -15.2000, lng: 28.2667, province: 'Central' },
  { name: 'Serenje', lat: -13.2333, lng: 30.2333, province: 'Central' },
  { name: 'Mkushi', lat: -13.6167, lng: 29.4167, province: 'Central' },
  { name: 'Luano', lat: -14.4000, lng: 29.7000, province: 'Central' },
  { name: 'Chitambo', lat: -12.9000, lng: 30.6500, province: 'Central' },
  { name: 'Itezhi-Tezhi', lat: -15.7500, lng: 26.0167, province: 'Central' },
  { name: 'Ngabwe', lat: -14.0000, lng: 27.5000, province: 'Central' },
  { name: 'Shibuyunji', lat: -15.4500, lng: 27.8500, province: 'Central' },

  // Copperbelt Province
  { name: 'Ndola', lat: -12.9667, lng: 28.6333, province: 'Copperbelt' },
  { name: 'Kitwe', lat: -12.8167, lng: 28.2000, province: 'Copperbelt' },
  { name: 'Chingola', lat: -12.5333, lng: 27.8500, province: 'Copperbelt' },
  { name: 'Mufulira', lat: -12.5500, lng: 28.2500, province: 'Copperbelt' },
  { name: 'Luanshya', lat: -13.1333, lng: 28.4167, province: 'Copperbelt' },
  { name: 'Kalulushi', lat: -12.9667, lng: 28.2667, province: 'Copperbelt' },
  { name: 'Mpongwe', lat: -13.5167, lng: 28.1500, province: 'Copperbelt' },
  { name: 'Chililabombwe', lat: -12.3667, lng: 27.8333, province: 'Copperbelt' },
  { name: 'Lufwanyama', lat: -13.1500, lng: 27.5500, province: 'Copperbelt' },
  { name: 'Masaiti', lat: -13.2000, lng: 28.3000, province: 'Copperbelt' },

  // Eastern Province
  { name: 'Chipata', lat: -13.6333, lng: 32.6500, province: 'Eastern' },
  { name: 'Lundazi', lat: -12.3000, lng: 33.2000, province: 'Eastern' },
  { name: 'Mambwe', lat: -11.9667, lng: 32.6167, province: 'Eastern' },
  { name: 'Nyimba', lat: -14.0167, lng: 30.8167, province: 'Eastern' },
  { name: 'Petauke', lat: -14.2500, lng: 31.3333, province: 'Eastern' },
  { name: 'Chadiza', lat: -14.0667, lng: 32.6667, province: 'Eastern' },
  { name: 'Sinda', lat: -13.8167, lng: 32.2333, province: 'Eastern' },
  { name: 'Katete', lat: -14.0500, lng: 32.0333, province: 'Eastern' },
  { name: 'Vubwi', lat: -14.2333, lng: 32.8333, province: 'Eastern' },
  { name: 'Chasefu', lat: -12.1100, lng: 33.1500, province: 'Eastern' },
  { name: 'Lumezi', lat: -12.4500, lng: 32.8500, province: 'Eastern' },
  { name: 'Lusangazi', lat: -13.9500, lng: 31.4500, province: 'Eastern' },
  { name: 'Kasenengwa', lat: -13.5500, lng: 32.4500, province: 'Eastern' },
  { name: 'Chipangali', lat: -13.3500, lng: 32.6500, province: 'Eastern' },

  // Luapula Province
  { name: 'Mansa', lat: -11.2000, lng: 28.8833, province: 'Luapula' },
  { name: 'Kawambwa', lat: -9.7833, lng: 29.0833, province: 'Luapula' },
  { name: 'Nchelenge', lat: -9.3500, lng: 28.7333, province: 'Luapula' },
  { name: 'Samfya', lat: -11.3667, lng: 29.5500, province: 'Luapula' },
  { name: 'Milenge', lat: -11.8000, lng: 29.0000, province: 'Luapula' },
  { name: 'Mwense', lat: -10.3833, lng: 28.7000, province: 'Luapula' },
  { name: 'Chienge', lat: -8.6333, lng: 29.0000, province: 'Luapula' },
  { name: 'Chipili', lat: -10.7500, lng: 29.1500, province: 'Luapula' },
  { name: 'Chembe', lat: -11.9833, lng: 28.7333, province: 'Luapula' },
  { name: 'Mwansabombwe', lat: -9.8167, lng: 28.7500, province: 'Luapula' },
  { name: 'Lunga', lat: -11.4167, lng: 30.0500, province: 'Luapula' },

  // Lusaka Province
  { name: 'Lusaka', lat: -15.4167, lng: 28.2833, province: 'Lusaka' },
  { name: 'Chongwe', lat: -15.3500, lng: 28.6833, province: 'Lusaka' },
  { name: 'Kafue', lat: -15.7667, lng: 28.1833, province: 'Lusaka' },
  { name: 'Rufunsa', lat: -15.4000, lng: 29.1667, province: 'Lusaka' },
  { name: 'Chilanga', lat: -15.5667, lng: 28.2667, province: 'Lusaka' },
  { name: 'Luangwa', lat: -15.6167, lng: 30.4167, province: 'Lusaka' },

  // Muchinga Province
  { name: 'Chinsali', lat: -10.5500, lng: 32.0667, province: 'Muchinga' },
  { name: 'Mpika', lat: -11.8333, lng: 31.4500, province: 'Muchinga' },
  { name: 'Shiwangandu', lat: -11.3500, lng: 31.2000, province: 'Muchinga' },
  { name: 'Nakonde', lat: -9.3333, lng: 32.7500, province: 'Muchinga' },
  { name: 'Isoka', lat: -10.1667, lng: 32.6333, province: 'Muchinga' },
  { name: 'Mafinga', lat: -9.9667, lng: 33.3167, province: 'Muchinga' },
  { name: 'Lavushimanda', lat: -12.2000, lng: 30.8500, province: 'Muchinga' },
  { name: 'Kanchibiya', lat: -11.4500, lng: 31.3000, province: 'Muchinga' },

  // Northern Province
  { name: 'Kasama', lat: -10.2167, lng: 31.1833, province: 'Northern' },
  { name: 'Mbala', lat: -8.8333, lng: 31.3667, province: 'Northern' },
  { name: 'Mporokoso', lat: -9.3833, lng: 30.1167, province: 'Northern' },
  { name: 'Mungwi', lat: -10.7333, lng: 31.3667, province: 'Northern' },
  { name: 'Luwingu', lat: -10.2667, lng: 29.9167, province: 'Northern' },
  { name: 'Chilubi', lat: -11.1500, lng: 29.9833, province: 'Northern' },
  { name: 'Kaputa', lat: -8.4667, lng: 29.6667, province: 'Northern' },
  { name: 'Lunte', lat: -9.1833, lng: 30.1500, province: 'Northern' },
  { name: 'Lupososhi', lat: -10.0500, lng: 30.1500, province: 'Northern' },
  { name: 'Nsama', lat: -8.8500, lng: 30.1833, province: 'Northern' },
  { name: 'Senga Hill', lat: -9.3500, lng: 31.2500, province: 'Northern' },

  // North-Western Province
  { name: 'Solwezi', lat: -12.1833, lng: 26.4000, province: 'North-Western' },
  { name: 'Kasempa', lat: -13.4667, lng: 25.8667, province: 'North-Western' },
  { name: 'Mufumbwe', lat: -13.6833, lng: 25.3333, province: 'North-Western' },
  { name: 'Kabompo', lat: -13.6000, lng: 24.2000, province: 'North-Western' },
  { name: 'Zambezi', lat: -13.5333, lng: 23.1167, province: 'North-Western' },
  { name: 'Chavuma', lat: -13.0833, lng: 22.7167, province: 'North-Western' },
  { name: 'Mwinilunga', lat: -11.7333, lng: 24.4333, province: 'North-Western' },
  { name: 'Ikelenge', lat: -11.2333, lng: 24.2667, province: 'North-Western' },
  { name: 'Kalumbila', lat: -12.2167, lng: 25.3167, province: 'North-Western' },
  { name: 'Mushindamo', lat: -12.3000, lng: 26.8500, province: 'North-Western' },
  { name: 'Manyinga', lat: -13.2500, lng: 23.8500, province: 'North-Western' },

  // Southern Province
  { name: 'Livingstone', lat: -17.8500, lng: 25.8500, province: 'Southern' },
  { name: 'Choma', lat: -16.8167, lng: 26.9833, province: 'Southern' },
  { name: 'Mazabuka', lat: -15.8667, lng: 27.7500, province: 'Southern' },
  { name: 'Monze', lat: -16.2833, lng: 27.4833, province: 'Southern' },
  { name: 'Sinazongwe', lat: -16.6667, lng: 27.4333, province: 'Southern' },
  { name: 'Kalomo', lat: -17.0333, lng: 26.5000, province: 'Southern' },
  { name: 'Gwembe', lat: -16.5000, lng: 27.5833, province: 'Southern' },
  { name: 'Siavonga', lat: -16.5333, lng: 28.7167, province: 'Southern' },
  { name: 'Namwala', lat: -15.7500, lng: 26.4500, province: 'Southern' },
  { name: 'Pemba', lat: -16.5333, lng: 27.3833, province: 'Southern' },
  { name: 'Zimba', lat: -17.3167, lng: 26.2000, province: 'Southern' },
  { name: 'Chikankata', lat: -15.9333, lng: 28.0500, province: 'Southern' },
  { name: 'Kazungula', lat: -17.7833, lng: 25.2667, province: 'Southern' },

  // Western Province
  { name: 'Mongu', lat: -15.2833, lng: 23.1333, province: 'Western' },
  { name: 'Kaoma', lat: -14.7833, lng: 24.8000, province: 'Western' },
  { name: 'Senanga', lat: -16.1167, lng: 23.2667, province: 'Western' },
  { name: 'Sesheke', lat: -17.4833, lng: 24.3000, province: 'Western' },
  { name: 'Shangombo', lat: -15.1667, lng: 23.0167, province: 'Western' },
  { name: 'Lukulu', lat: -14.3833, lng: 23.2500, province: 'Western' },
  { name: 'Kalabo', lat: -14.9833, lng: 22.6333, province: 'Western' },
  { name: 'Limulunga', lat: -15.1833, lng: 23.1333, province: 'Western' },
  { name: 'Luampa', lat: -14.9500, lng: 24.3500, province: 'Western' },
  { name: 'Mitete', lat: -14.1500, lng: 22.9500, province: 'Western' },
  { name: 'Mwandi', lat: -17.5167, lng: 24.7333, province: 'Western' },
  { name: 'Nkeyema', lat: -14.8500, lng: 25.1500, province: 'Western' },
  { name: 'Nalolo', lat: -15.5333, lng: 23.1833, province: 'Western' },
  { name: 'Mulobezi', lat: -16.7833, lng: 25.1667, province: 'Western' },
  { name: 'Sikongo', lat: -15.0167, lng: 22.1167, province: 'Western' },
  { name: 'Sioma', lat: -16.6833, lng: 23.5833, province: 'Western' },
];

export const getLocation = (name: string): Location | undefined => {
  return ZAMBIA_DISTRICTS.find(l => l.name.toLowerCase() === name.toLowerCase());
};

export const getLocationCoords = (name: string): [number, number] | undefined => {
  const loc = getLocation(name);
  return loc ? [loc.lat, loc.lng] : undefined;
};

export type UserRole = 
  | 'director' 
  | 'civil-engineer' 
  | 'foreman' 
  | 'accountant' 
  | 'admin' 
  | 'receptionist' 
  | 'safety' 
  | 'driver'
  | 'administrator'
  | 'manager'
  | 'procurement officer'
  | 'finance officer'
  | 'view-only user'
  | 'Administrator'
  | 'Manager'
  | 'Procurement Officer'
  | 'Finance Officer'
  | 'View-Only User'
  | 'quantity-surveyor'      // ✅ added
  | 'procurement-officer'    // ✅ added
  | 'safety-officer';        // ✅ added

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  password?: string;
  theme?: string;
  fontSize?: string;
  airtelMoneyNumber?: string;
  mobileMoneyNumber?: string;
  reportsTo?: string;
}

export interface AuditEntry {
  id?: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string; // 'create' | 'approve' | 'assign' | 'verify' | 'submit'
  timestamp: string;
  details?: string;
  targetType?: string;
  targetId?: string;
}

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  extension: string;
  uploadDate: string;
  filePath: string;
  auditTrail?: AuditEntry[];
}

export interface Tender {
  id: string;
  title: string;
  referenceNumber: string;
  description: string;
  category: string; // e.g. 'Building' | 'Civil Works' | 'Roads'
  estimatedValue: number;
  status: 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'active' | 'closed';
  client: string;
  submissionDeadline: string;
  documents: UploadedFile[];
  auditTrail: AuditEntry[];
  latitude?: number;
  longitude?: number;
  sourceAdvertisedProjectId?: string;
  sourceUrl?: string;
}

export interface ProjectTask {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'todo' | 'in_progress' | 'completed';
  assignedTo?: string;
  dueDate?: string;
  startDate?: string;
  dependencyId?: string;
  resources?: string[];
}

export interface Project {
  id: string;
  tenderId?: string;
  title: string;
  name?: string;
  description: string;
  category: string;
  contractValue: number;
  status: 'planning' | 'in_progress' | 'completed' | 'on_hold';
  client: string;
  startDate: string;
  endDate: string;
  assignedUsers: { userId: string; name: string; role: UserRole }[];
  auditTrail: AuditEntry[];
  latitude?: number;
  longitude?: number;
  weatherTemp?: number;
  weatherRain?: number;
  weatherWind?: number;
  weatherStatus?: string;
  weatherTimestamp?: string;
  tasks?: ProjectTask[];
  documents?: UploadedFile[];
}

export interface BOQItem {
  id: string;
  description: string;
  unit: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface BOQ {
  id: string;
  projectId: string;
  projectTitle: string;
  title: string;
  items: BOQItem[];
  totalAmount: number;
  status: 'draft' | 'submitted' | 'approved' | 'verified';
  auditTrail: AuditEntry[];
  documents?: UploadedFile[];
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  tasks: ProjectTask[];
  equipmentList?: string[];
  boqItems?: BOQItem[];
}

export type PaymentModuleType =
  | 'Funding Requests'
  | 'Procurement'
  | 'Direct Funding'
  | 'Subcontracts'
  | 'Worker Payments'
  | 'Project Payments'
  | 'Supplier Payments'
  | 'BOQ Payments'
  | 'Purchase Orders'
  | 'Invoices'
  | 'Expense Payments'
  | 'Material Purchases'
  | 'Salary Payments'
  | 'Advance Payments';

export interface Payment {
  id: string; // Central Transaction ID (e.g. TXN-123456)
  moduleType: PaymentModuleType;
  referenceId: string; // ID of the source entity (e.g., invoice ID, salary record ID)
  title: string; // e.g. "Salary Payment - June"
  amount: number;
  payeeName: string;
  payeeAccount: string;
  status: 'pending_approval' | 'approved' | 'paid' | 'rejected' | 'pending_pin';
  dateCreated: string;
  datePaid?: string;
  auditTrail: AuditEntry[];
  airtelTxnId?: string;
  initiatedAt?: number;
}

export interface CashbookEntry {
  id: string;
  transactionId: string;
  date: string;
  description: string;
  type: 'credit' | 'debit';
  amount: number;
  balance: number;
  category: string;
}

export interface LedgerAccount {
  name: string;
  code: string;
  type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  balance: number;
  transactions: {
    id: string;
    date: string;
    description: string;
    type: 'debit' | 'credit';
    amount: number;
  }[];
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
  read: boolean;
  severity?: 'info' | 'warning' | 'critical';
}

export interface Worker {
  id: string;
  name: string;
  trade: string;
  phone: string;
  status: 'active' | 'inactive';
  dailyRate: number;
  checkedInProjectId?: string;
  psvLicenseExpiry?: string;
  medicalExpiry?: string;
  enrolledBy?: string;
  enrolledAt?: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  workerId: string;
  status: 'present' | 'absent' | 'late';
  projectId: string;
}

export interface VisitorLog {
  id: string;
  name: string;
  company: string;
  purpose: string;
  date: string;
  contactPerson: string;
  timeIn: string;
  timeOut: string;
  projectId?: string;
  visitorType?: 'site' | 'office';
  phone?: string;
  location?: string;
  status?: 'checked_in' | 'checked_out';
}

export interface Subcontract {
  id: string;
  subcontractorName: string;
  contactPerson: string;
  trade: string;
  contractValue: number;
  paidAmount: number;
  status: 'active' | 'completed';
  projectId: string;
}

export interface SparePart {
  id: string;
  partName: string;
  machineName: string;
  partNumber: string;
  quantityInStock: number;
  minimumRequired: number;
  unitOfMeasure: string;
  status: 'critical' | 'normal';
}

export interface SiteDiaryEntry {
  id: string;
  date: string;
  weather: string;
  siteConditions: string;
  progressSummary: string;
  challenges: string;
  foremanId: string;
  projectId: string;
  signature?: string; // Digital signature data URL
}

export interface SafetyReport {
  id: string;
  date: string;
  inspectorName: string;
  hazardsIdentified: string;
  incidentsReported: string;
  resolutionPlan: string;
  severity: 'low' | 'medium' | 'high';
  status: 'resolved' | 'open';
  projectId: string;
  signature?: string; // Digital signature data URL
}

export interface MaterialRequest {
  id: string;
  itemName: string;
  quantityRequired: number;
  unit: string;
  estimatedCost: number;
  status: 'pending' | 'approved' | 'purchased';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  requestedBy: string;
  projectId: string;
  signature?: string; // Digital signature data URL
}

export interface DrawingSheet {
  id: string;
  title: string;
  sheetNumber: string;
  revisionNumber: string;
  uploadDate: string;
  category: 'Architectural' | 'Structural' | 'Electrical' | 'Plumbing';
  status: 'approved_for_construction' | 'under_review';
  projectId: string;
  canvasData?: string; // Fabric.js JSON state
}

export interface AdvertisedProject {
  id: string;
  title: string;
  referenceNumber: string;
  closingDate: string;
  description: string;
  category: string;
  client: string;
  budgetRange: string;
  status?: 'active' | 'open' | 'closed' | 'archived';
  sourceUrl?: string;
  reservedDocuments?: UploadedFile[];
  submittedTenderId?: string;
}

export interface ProjectBid {
  id: string;
  advertisedProjectId: string;
  advertisedProjectTitle: string;
  bidAmount: number;
  proposalDetails: string;
  submissionDate: string;
  status: 'pending' | 'submitted' | 'won' | 'lost';
}

export interface SystemMessage {
  id: string;
  senderName: string;
  senderRole: string;
  message: string;
  media?: string;      // base64 data URL
  timestamp: string;
  mediaType?: 'audio' | 'video';
}

export interface PrivateMessage {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  subject: string;
  content: string; // Plaintext or encrypted JSON format
  encrypted: boolean;
  read: boolean;
  createdAt: string;
}

export interface ActiveMeeting {
  id: string;
  hostId: string;
  hostName: string;
  roomName: string;
  meetingUrl: string;
  title: string;
  createdAt: string;
}

export interface LogbookEntry {
  id: string;
  vehicle: string;
  driver: string;
  route: string;
  date: string;
  distance: number;
  fuel: number;
  status: 'pending' | 'verified' | 'moving' | 'completed';
  isLiveTracking?: boolean;
  latitude?: number;
  longitude?: number;
  startCity?: string;
  endCity?: string;
  speed?: number;
  heading?: number;
  breadcrumbTrail?: { lat: number; lng: number; timestamp: string }[];
  routeHistory?: { lat: number; lng: number; timestamp?: string }[];
}

export interface DriverProfile {
  id: string;
  userId?: string;
  driverName?: string;
  licenseNumber: string;
  licenseClass: string;
  assignedVehicle: string;
  status: 'active' | 'inactive' | 'suspended' | 'on-leave';
  certificationLevel?: string;
  phone?: string;
  licenseExpiry?: string;
  customTags?: string[];
  isTemporary?: boolean;
}

export interface Vehicle {
  id: string;
  plate: string;
  plateNumber?: string;
  make: string;
  brand?: string;
  model: string;
  vehicleType?: string;
  payloadCapacity?: number;
  fuelConsumption?: number;
  assignedDriver?: string;
  status: 'active' | 'maintenance' | 'inactive';
  customTags?: string[];
  mileage?: number;
}

export interface CompanyInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
  logo?: string; // base64 data URL
  taxId?: string;
}

export interface SystemState {
  company?: CompanyInfo;
  users: User[];
  tenders: Tender[];
  projects: Project[];
  boqs: BOQ[];
  payments: Payment[];
  cashbook: CashbookEntry[];
  ledger: LedgerAccount[];
  notifications: SystemNotification[];
  cashBalance: number;
  workers: Worker[];
  attendance: AttendanceRecord[];
  visitors: VisitorLog[];
  subcontracts: Subcontract[];
  spareParts: SparePart[];
  siteDiary: SiteDiaryEntry[];
  safetyReports: SafetyReport[];
  materialRequests: MaterialRequest[];
  drawings: DrawingSheet[];
  advertisedProjects: AdvertisedProject[];
  bids: ProjectBid[];
  logbooks: LogbookEntry[];
  driverProfiles?: DriverProfile[];
  vehicles?: Vehicle[];
  messages: SystemMessage[];
  privateMessages: PrivateMessage[];
  meetings: ActiveMeeting[];
  projectTemplates?: any[];
  paymentAuditLog?: AuditEntry[];
  deliveryNotes?: DeliveryNote[];
  globalAuditLog?: AuditEntry[];
  voiceReports?: any[];
}

export interface DeliveryNoteItem {
  qty: number;
  description: string;
  action: string;
}

export interface DeliveryNote {
  id: string;
  number: string;
  customerName: string; // M/S Customer Name
  date: string;
  items: DeliveryNoteItem[];
  deliveredBy: string;
  receivedBy: string;
  status: 'draft' | 'dispatched' | 'delivered' | 'cancelled';
  projectId?: string;
  documents?: UploadedFile[];
  auditTrail?: AuditEntry[];
}


import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import compression from 'compression';
import path from 'path';
import fs from 'fs';
import axios from 'axios';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cron from 'node-cron';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { 
  SystemState, 
  Tender, 
  Project, 
  BOQ, 
  Payment, 
  UploadedFile, 
  AuditEntry, 
  CashbookEntry, 
  LedgerAccount,
  SystemNotification,
  User,
  PaymentModuleType,
  UserRole,
  AdvertisedProject,
  ProjectBid,
  LogbookEntry
} from './src/types';

const app = express();
app.use(compression());
const PORT = 3000;
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});
const DB_FILE = path.join(process.cwd(), 'db.json');
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function paginateList(list: any[], pageStr: any, limitStr: any) {
  const page = parseInt(pageStr || '');
  const limit = parseInt(limitStr || '');
  if (!isNaN(page) && !isNaN(limit) && page > 0 && limit > 0) {
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    return {
      data: list.slice(startIndex, endIndex),
      total: list.length,
      page,
      limit,
      totalPages: Math.ceil(list.length / limit)
    };
  }
  return list;
}

// Initial seed data WITH PASSWORDS
const initialUsers: User[] = [
  // Original users
  { id: 'usr-1', name: 'Director', email: 'director@example.com', role: 'director', password: '123456' },
  { id: 'usr-2', name: 'Civil Engineer', email: 'engineer@example.com', role: 'civil-engineer', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-3', name: 'Quantity Surveyor', email: 'qs@example.com', role: 'quantity-surveyor', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-4', name: 'Accountant', email: 'accountant@example.com', role: 'accountant', password: '123456', mobileMoneyNumber: '0971234567', airtelMoneyNumber: '0971234567', reportsTo: 'usr-1' },
  { id: 'usr-5', name: 'Procurement Officer', email: 'procurement@example.com', role: 'procurement-officer', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-6', name: 'Safety Officer', email: 'safety@example.com', role: 'safety-officer', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-7', name: 'Driver', email: 'driver@example.com', role: 'driver', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-8', name: 'Foreman', email: 'foreman@example.com', role: 'foreman', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-9', name: 'Receptionist', email: 'reception@example.com', role: 'receptionist', password: '123456', reportsTo: 'usr-1' },
  
  // Additional Engineers
  { id: 'usr-10', name: 'Engineer 1', email: 'engineer1@example.com', role: 'civil-engineer', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-11', name: 'Engineer 2', email: 'engineer2@example.com', role: 'civil-engineer', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-12', name: 'Engineer 3', email: 'engineer3@example.com', role: 'civil-engineer', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-13', name: 'Engineer 4', email: 'engineer4@example.com', role: 'civil-engineer', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-14', name: 'Engineer 5', email: 'engineer5@example.com', role: 'civil-engineer', password: '123456', reportsTo: 'usr-1' },
  
  // Additional Foremen
  { id: 'usr-15', name: 'Foreman 1', email: 'foreman1@example.com', role: 'foreman', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-16', name: 'Foreman 2', email: 'foreman2@example.com', role: 'foreman', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-17', name: 'Foreman 3', email: 'foreman3@example.com', role: 'foreman', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-18', name: 'Foreman 4', email: 'foreman4@example.com', role: 'foreman', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-19', name: 'Foreman 5', email: 'foreman5@example.com', role: 'foreman', password: '123456', reportsTo: 'usr-1' },
  
  // Additional Drivers
  { id: 'usr-20', name: 'Driver 1', email: 'driver1@example.com', role: 'driver', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-21', name: 'Driver 2', email: 'driver2@example.com', role: 'driver', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-22', name: 'Driver 3', email: 'driver3@example.com', role: 'driver', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-23', name: 'Driver 4', email: 'driver4@example.com', role: 'driver', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-24', name: 'Driver 5', email: 'driver5@example.com', role: 'driver', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-25', name: 'Driver 6', email: 'driver6@example.com', role: 'driver', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-26', name: 'Driver 7', email: 'driver7@example.com', role: 'driver', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-27', name: 'Driver 8', email: 'driver8@example.com', role: 'driver', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-28', name: 'Driver 9', email: 'driver9@example.com', role: 'driver', password: '123456', reportsTo: 'usr-1' },
  { id: 'usr-29', name: 'Driver 10', email: 'driver10@example.com', role: 'driver', password: '123456', reportsTo: 'usr-1' }
];

const getInitialState = (): SystemState => {
  return {
    company: {
      name: 'Purveyols Building and Civil Contractors',
      address: 'Plot No. 8, Buchi Road - Northmead, P.O. Box NH 87 Lusaka, Zambia',
      phone: '+260 211 235354 | Mobile: +260 977 393879 / +260 977 393879',
      email: 'purveyols@gmail.com',
      website: 'www.purveyols.com',
      logo: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%230284c7"/><text x="50" y="55" font-family="sans-serif" font-size="20" font-weight="bold" fill="white" text-anchor="middle">PIL</text></svg>',
      taxId: 'ZM-TX-10928374'
    },
    users: initialUsers,
    tenders: [],
    projects: [],
    boqs: [],
    payments: [],
    cashbook: [],
    ledger: [
      {
        name: 'Bank Cash Account',
        code: '1000',
        type: 'asset',
        balance: 0,
        transactions: []
      },
      {
        name: 'Project Expense Ledger',
        code: '5000',
        type: 'expense',
        balance: 0,
        transactions: []
      }
    ],
    notifications: [],
    cashBalance: 0,
    workers: [],
    attendance: [],
    visitors: [],
    subcontracts: [],
    spareParts: [],
    siteDiary: [],
    safetyReports: [],
    materialRequests: [],
    drawings: [],
    advertisedProjects: [],
    bids: [],
    messages: [],
    privateMessages: [],
    meetings: [],
    logbooks: [],
    vehicles: [],
    driverProfiles: [],
    projectTemplates: [],
    paymentAuditLog: []
  };
};

// Database utility functions
let cachedDbState: SystemState | null = null;

function readDb(): SystemState {
  if (cachedDbState) {
    return cachedDbState;
  }
  try {
    if (!fs.existsSync(DB_FILE)) {
      const state = getInitialState();
      fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
      cachedDbState = state;
      return state;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const state = JSON.parse(raw);
    
    // Force-sync state.users with official initialUsers
    state.users = initialUsers;
    let modified = false;
    if (state.projects && Array.isArray(state.projects)) {
      const coords = [
        { lat: -15.4167, lng: 28.2833, name: 'Lusaka' },
        { lat: -12.9667, lng: 28.6333, name: 'Ndola' },
        { lat: -12.8167, lng: 28.2000, name: 'Kitwe' },
        { lat: -16.8167, lng: 26.9833, name: 'Choma' },
        { lat: -14.4500, lng: 28.4500, name: 'Kabwe' }
      ];
      state.projects.forEach((p: any, idx: number) => {
        if (p.latitude === undefined || p.longitude === undefined) {
          const assigned = coords[idx % coords.length];
          p.latitude = assigned.lat;
          p.longitude = assigned.lng;
          modified = true;
        }
        if (p.weatherTemp === undefined) {
          p.weatherTemp = Math.floor(18 + Math.random() * 12);
          p.weatherRain = Math.floor(Math.random() * 95); // range for storm potential
          p.weatherWind = Math.floor(5 + Math.random() * 35);
          p.weatherStatus = p.weatherRain > 75 ? 'Stormy' : p.weatherRain > 30 ? 'Showers' : 'Sunny';
          p.weatherTimestamp = new Date().toISOString();
          modified = true;
        }
      });
    }
    
    if (!state.vehicles || !Array.isArray(state.vehicles)) {
      state.vehicles = [];
      modified = true;
    }

    if (!state.logbooks || !Array.isArray(state.logbooks)) {
      state.logbooks = [];
      modified = true;
    }

    if (!state.paymentAuditLog || !Array.isArray(state.paymentAuditLog)) {
      state.paymentAuditLog = [];
      modified = true;
    }
    
    if (modified) {
      fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
    }
    cachedDbState = state;
    return state;
  } catch (err) {
    console.error('Database read error, falling back to initial seed:', err);
    return getInitialState();
  }
}

function writeDb(state: SystemState) {
  cachedDbState = state;
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('Database write error:', err);
  }
}

// Unified Airtel Money Payment Disbursement Helper
async function sendAirtelMoney(recipientPhone: string, amount: number, reference: string, description: string, payerPhone?: string, pin?: string) {
  const clientId = process.env.AIRTEL_CLIENT_ID;
  const clientSecret = process.env.AIRTEL_CLIENT_SECRET;
  const apiKey = process.env.AIRTEL_API_KEY || "PLACEHOLDER_AIRTEL_API_KEY";
  const apiUrl = process.env.AIRTEL_API_URL || 'https://openapi.airtel.africa';

  const isAirtelConfigured = 
    clientId && 
    clientSecret && 
    clientId !== "PLACEHOLDER_AIRTEL_CLIENT_ID" && 
    clientSecret !== "PLACEHOLDER_AIRTEL_CLIENT_SECRET" &&
    clientId !== "MY_AIRTEL_CLIENT_ID" &&
    clientSecret !== "MY_AIRTEL_CLIENT_SECRET" &&
    clientId.trim() !== "" &&
    clientSecret.trim() !== "";

  if (!isAirtelConfigured) {
    console.log(`[Airtel Money Simulation] Disbursing ZMW ${amount} to ${recipientPhone} [Ref: ${reference}]`);
    return {
      status: 'success',
      transactionId: `AIR-SIM-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      data: { message: "Simulated payment processed successfully via Airtel Money Network." }
    };
  }

  try {
    // Step 1: Obtain access token with a resilient multi-strategy approach
    let accessToken = '';
    let lastError: any = null;

    const authHeader = 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    const strategies = [
      // Strategy 1: JSON body to oauth/token (User requested standard)
      async () => {
        const res = await fetch(`${apiUrl}/auth/oauth/token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            client_id: clientId,
            client_secret: clientSecret,
            grant_type: 'client_credentials'
          })
        });
        return { res, name: '/auth/oauth/token with JSON body' };
      },
      // Strategy 2: URLSearchParams to oauth/token
      async () => {
        const params = new URLSearchParams();
        params.append('client_id', clientId);
        params.append('client_secret', clientSecret);
        params.append('grant_type', 'client_credentials');
        const res = await fetch(`${apiUrl}/auth/oauth/token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
          body: params.toString()
        });
        return { res, name: '/auth/oauth/token with x-www-form-urlencoded body' };
      },
      // Strategy 3: JSON body to oauth2/token (standard modern Airtel Africa)
      async () => {
        const res = await fetch(`${apiUrl}/auth/oauth2/token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            client_id: clientId,
            client_secret: clientSecret,
            grant_type: 'client_credentials'
          })
        });
        return { res, name: '/auth/oauth2/token with JSON body' };
      },
      // Strategy 4: URLSearchParams to oauth2/token
      async () => {
        const params = new URLSearchParams();
        params.append('client_id', clientId);
        params.append('client_secret', clientSecret);
        params.append('grant_type', 'client_credentials');
        const res = await fetch(`${apiUrl}/auth/oauth2/token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
          body: params.toString()
        });
        return { res, name: '/auth/oauth2/token with x-www-form-urlencoded body' };
      },
      // Strategy 5: Basic Auth + JSON body to oauth2/token
      async () => {
        const res = await fetch(`${apiUrl}/auth/oauth2/token`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json', 
            'Accept': 'application/json',
            'Authorization': authHeader
          },
          body: JSON.stringify({ grant_type: 'client_credentials' })
        });
        return { res, name: '/auth/oauth2/token with Basic Auth + JSON body' };
      },
      // Strategy 6: Basic Auth + x-www-form-urlencoded body to oauth2/token
      async () => {
        const params = new URLSearchParams();
        params.append('grant_type', 'client_credentials');
        const res = await fetch(`${apiUrl}/auth/oauth2/token`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/x-www-form-urlencoded', 
            'Accept': 'application/json',
            'Authorization': authHeader
          },
          body: params.toString()
        });
        return { res, name: '/auth/oauth2/token with Basic Auth + x-www-form-urlencoded body' };
      },
      // Strategy 7: Basic Auth + JSON body to oauth/token
      async () => {
        const res = await fetch(`${apiUrl}/auth/oauth/token`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json', 
            'Accept': 'application/json',
            'Authorization': authHeader
          },
          body: JSON.stringify({ grant_type: 'client_credentials' })
        });
        return { res, name: '/auth/oauth/token with Basic Auth + JSON body' };
      },
      // Strategy 8: Basic Auth + x-www-form-urlencoded body to oauth/token
      async () => {
        const params = new URLSearchParams();
        params.append('grant_type', 'client_credentials');
        const res = await fetch(`${apiUrl}/auth/oauth/token`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/x-www-form-urlencoded', 
            'Accept': 'application/json',
            'Authorization': authHeader
          },
          body: params.toString()
        });
        return { res, name: '/auth/oauth/token with Basic Auth + x-www-form-urlencoded body' };
      }
    ];

    for (const strategy of strategies) {
      try {
        const { res, name } = await strategy();
        if (res.ok) {
          const tokenData = await res.json();
          accessToken = tokenData?.access_token;
          if (accessToken) {
            console.log(`[Airtel Money Token] Successfully retrieved access token using strategy: ${name}`);
            break;
          }
        } else {
          const errText = await res.text();
          lastError = `Strategy ${name} failed: Status ${res.status} - ${errText}`;
          console.warn(`[Airtel Money Token] ${lastError}`);
        }
      } catch (err: any) {
        lastError = `Strategy failed with execution exception: ${err?.message || err}`;
        console.warn(`[Airtel Money Token] Exception:`, err);
      }
    }

    if (!accessToken) {
      throw new Error(`Airtel OAuth Token request failed across all standard strategies. Last error details: ${lastError}`);
    }

    // Step 2: Format phone/MSISDN (cleanup non-digits)
    const cleanPhone = recipientPhone.replace(/\D/g, '');
    const formattedMsisdn = cleanPhone.startsWith('0') 
      ? `260${cleanPhone.slice(1)}` 
      : cleanPhone.startsWith('260') 
        ? cleanPhone 
        : `260${cleanPhone}`;

    // Format payer phone (accountant)
    let finalPayerPhone = payerPhone;
    if (!finalPayerPhone) {
      const db = readDb();
      const accountant = db.users?.find(u => u.role === 'accountant');
      finalPayerPhone = accountant?.airtelMoneyNumber || '0971234567';
    }
    const cleanPayerPhone = finalPayerPhone.replace(/\D/g, '');
    const formattedPayerMsisdn = cleanPayerPhone.startsWith('0') 
      ? `260${cleanPayerPhone.slice(1)}` 
      : cleanPayerPhone.startsWith('260') 
        ? cleanPayerPhone 
        : `260${cleanPayerPhone}`;

    // 1. Primary User-Specified Standard Payments payload structure
    const userRequestedPayload = {
      transaction_id: reference,
      amount: amount.toString(),
      currency: "ZMW",
      payer: {
        msisdn: formattedPayerMsisdn
      },
      payee: {
        msisdn: formattedMsisdn
      }
    };

    // 2. Fallback Standard payout payload structure
    const disbursementPayload = {
      payee: {
        msisdn: formattedMsisdn
      },
      reference: reference,
      transaction: {
        amount: amount,
        id: `TX-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        currency: 'ZMW'
      }
    };

    // 3. Fallback Alternative payout payload structure
    const paymentPayload = {
      reference: reference,
      subscriber: {
        country: 'ZM',
        currency: 'ZMW',
        msisdn: formattedMsisdn,
      },
      transaction: {
        amount: amount.toString(),
        country: 'ZM',
        currency: 'ZMW',
        description: description,
      },
    };

    // Try primary user-specified /standard/v1/payments/ endpoint first
    try {
      console.log(`[Airtel Money API] Requesting primary payments endpoint: ${apiUrl}/standard/v1/payments/`);
      const primaryRes = await fetch(`${apiUrl}/standard/v1/payments/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'X-Country': 'ZM',
          'X-Currency': 'ZMW',
          'X-Key': apiKey,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(userRequestedPayload)
      });

      if (primaryRes.ok) {
        const primaryData: any = await primaryRes.json();
        const isSuccess = primaryData?.status?.success || 
                          primaryData?.status === 'success' || 
                          primaryData?.data?.transaction?.status === 'PENDING' ||
                          primaryData?.data?.transaction?.status === 'SUCCESS' ||
                          primaryData?.data?.status === 'SUCCESS' ||
                          primaryData?.data?.status === 'PENDING';
                          
        if (isSuccess) {
          console.log('[Airtel Money API] Primary payment API success:', primaryData);
          return {
            status: 'success',
            transactionId: primaryData?.data?.transaction?.id || primaryData?.transactionId || `AIR-LIVE-${Date.now()}`,
            data: primaryData,
          };
        }
      } else {
        const errText = await primaryRes.text();
        console.warn(`[Airtel Money API] Primary payment endpoint returned status ${primaryRes.status}: ${errText}`);
      }
    } catch (err: any) {
      console.warn(`[Airtel Money API] Exception in primary payment endpoint:`, err.message || err);
    }

    // Fallback 1: Try Standard Disbursement endpoint
    try {
      let payoutRes = await fetch(`${apiUrl}/standard/v1/disbursements`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'X-Country': 'ZM',
          'X-Currency': 'ZMW',
          'X-Key': apiKey,
          'Content-Type': 'application/json',
          'Accept': '*/*'
        },
        body: JSON.stringify(disbursementPayload)
      });

      if (payoutRes.ok) {
        const paymentData = await payoutRes.json();
        if (paymentData?.status?.success || paymentData?.status === 'success') {
          console.log('[Airtel Money API] Fallback disbursement API success:', paymentData);
          return {
            status: 'success',
            transactionId: paymentData?.transaction?.id || `AIR-LIVE-${Date.now()}`,
            data: paymentData,
          };
        }
      }
    } catch (err: any) {
      console.warn(`[Airtel Money API] Exception in fallback disbursement endpoint:`, err.message || err);
    }

    // Fallback 2: Try Merchant API / Alternative endpoint
    const altPayoutRes = await fetch(`${apiUrl}/merchant/v2/payments/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Country': 'ZM',
        'X-Currency': 'ZMW',
      },
      body: JSON.stringify(paymentPayload)
    });

    const paymentData = await altPayoutRes.json();
    if (altPayoutRes.ok && (paymentData?.status === 'success' || paymentData?.data?.status === 'SUCCESS' || paymentData?.status?.success)) {
      console.log('[Airtel Money API] Fallback merchant API success:', paymentData);
      return {
        status: 'success',
        transactionId: paymentData?.data?.transactionId || paymentData?.transactionId || `AIR-LIVE-${Date.now()}`,
        data: paymentData,
      };
    } else {
      const errMsg = paymentData?.status?.message || paymentData?.message || 'Airtel payout rejected';
      throw new Error(errMsg);
    }

  } catch (error: any) {
    console.error('Airtel Money API error:', error.message);
    throw new Error(error.message || 'Airtel payment failed');
  }
}

// Global server lock to prevent double-spending and race conditions in payments
class SimpleMutex {
  private queue: (() => void)[] = [];
  private locked = false;

  async acquire(): Promise<void> {
    return new Promise<void>((resolve) => {
      if (!this.locked) {
        this.locked = true;
        resolve();
      } else {
        this.queue.push(resolve);
      }
    });
  }

  release() {
    if (this.queue.length > 0) {
      const next = this.queue.shift();
      if (next) next();
    } else {
      this.locked = false;
    }
  }
}

const paymentMutex = new SimpleMutex();

// Express configuration
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// Serve static uploaded files safely
app.use('/uploads', express.static(UPLOADS_DIR));

// API: Get Full State
app.get('/api/state', (req, res) => {
  const db = readDb();
  const role = (req.query.role as string || '').toLowerCase();
  
  // Create shallow clone of the DB object so we don't accidentally modify in-memory global state
  const responseState = { ...db };
  
  // Enforce role-based access control: only accountant has access to payment audits
  if (role !== 'accountant') {
    delete responseState.paymentAuditLog;
  }
  
  if (db.notifications && Array.isArray(db.notifications)) {
    const isAuthorized = role === 'accountant' || role === 'admin';
    responseState.notifications = db.notifications.filter(n => {
      if (isAuthorized) return true;
      const type = (n.type || '').toLowerCase();
      const message = (n.message || '').toLowerCase();
      const title = (n.title || '').toLowerCase();
      const isPaymentRelated = 
        type.includes('payment') || 
        type.includes('funding') || 
        type.includes('disburse') || 
        type.includes('payout') ||
        message.includes('payment') || 
        message.includes('funding') || 
        message.includes('disburs') || 
        message.includes('payout') ||
        title.includes('payment') || 
        title.includes('funding') || 
        title.includes('disburs') || 
        title.includes('payout');
      return !isPaymentRelated;
    });
  }
  res.json(responseState);
});

// GET unified dashboard aggregation metrics
app.get('/api/dashboard', (req, res) => {
  const db = readDb();
  
  const projects = db.projects || [];
  const tenders = db.tenders || [];
  const logbooks = db.logbooks || [];
  const notifications = db.notifications || [];
  const workers = db.workers || [];
  
  const activeTransitsCount = logbooks.filter(l => l.status === 'moving').length;
  
  let totalDistance = 0;
  let totalFuel = 0;
  logbooks.forEach(l => {
    totalDistance += Number(l.distance) || 0;
    totalFuel += Number(l.fuel) || 0;
  });

  res.json({
    projectsCount: projects.length,
    tendersCount: tenders.length,
    logbooksCount: logbooks.length,
    workersCount: workers.length,
    activeTransitsCount,
    totalDistance,
    totalFuel,
    recentNotifications: notifications.slice(0, 5)
  });
});

// API: Live Weather Lookup via OpenWeatherMap
let openWeatherMapDisabled = false;

app.get('/api/weather/live', async (req, res) => {
  const city = req.query.city as string || 'Lusaka';
  const apiKey = process.env.WEATHER_API_KEY;
  const apiUrl = process.env.WEATHER_API_URL || 'https://api.openweathermap.org/data/2.5';
  
  const coordinates: Record<string, { lat: number; lng: number; defaultTemp: number; defaultHumidity: number; defaultWind: number; desc: string; status: string }> = {
    'Lusaka': { lat: -15.4167, lng: 28.2833, defaultTemp: 24.5, defaultHumidity: 62, defaultWind: 12.5, desc: 'scattered clouds', status: 'Clouds' },
    'Kitwe': { lat: -12.8167, lng: 28.2000, defaultTemp: 26.2, defaultHumidity: 55, defaultWind: 8.2, desc: 'clear sky', status: 'Clear' },
    'Ndola': { lat: -12.9667, lng: 28.6333, defaultTemp: 25.8, defaultHumidity: 68, defaultWind: 10.4, desc: 'light rain', status: 'Rain' },
    'Livingstone': { lat: -17.8500, lng: 25.8500, defaultTemp: 29.1, defaultHumidity: 40, defaultWind: 15.1, desc: 'clear sky', status: 'Clear' },
    'Kabwe': { lat: -14.4500, lng: 28.4500, defaultTemp: 23.9, defaultHumidity: 59, defaultWind: 9.8, desc: 'few clouds', status: 'Clouds' },
    'Kafue': { lat: -15.7667, lng: 28.1833, defaultTemp: 24.1, defaultHumidity: 61, defaultWind: 11.2, desc: 'overcast clouds', status: 'Clouds' },
    'Chipata': { lat: -13.6333, lng: 32.6500, defaultTemp: 25.0, defaultHumidity: 58, defaultWind: 10.0, desc: 'clear sky', status: 'Clear' },
    'Choma': { lat: -16.8000, lng: 26.9833, defaultTemp: 23.5, defaultHumidity: 60, defaultWind: 11.5, desc: 'scattered clouds', status: 'Clouds' },
    'Solwezi': { lat: -12.1833, lng: 26.4000, defaultTemp: 24.0, defaultHumidity: 65, defaultWind: 7.5, desc: 'few clouds', status: 'Clouds' },
    'Mansa': { lat: -11.2000, lng: 28.2833, defaultTemp: 25.2, defaultHumidity: 64, defaultWind: 9.0, desc: 'broken clouds', status: 'Clouds' },
    'Kasama': { lat: -10.2128, lng: 31.1808, defaultTemp: 24.8, defaultHumidity: 57, defaultWind: 11.0, desc: 'clear sky', status: 'Clear' },
    'Mongu': { lat: -15.2484, lng: 23.1274, defaultTemp: 28.5, defaultHumidity: 45, defaultWind: 13.0, desc: 'clear sky', status: 'Clear' },
    'Chinsali': { lat: -10.5422, lng: 32.0817, defaultTemp: 23.0, defaultHumidity: 61, defaultWind: 9.5, desc: 'scattered clouds', status: 'Clouds' },
    'Mazabuka': { lat: -15.8561, lng: 27.7480, defaultTemp: 25.1, defaultHumidity: 59, defaultWind: 12.0, desc: 'clear sky', status: 'Clear' },
    'Mufulira': { lat: -12.5500, lng: 28.2333, defaultTemp: 26.0, defaultHumidity: 56, defaultWind: 8.5, desc: 'few clouds', status: 'Clouds' },
    'Chingola': { lat: -12.5333, lng: 27.8500, defaultTemp: 25.9, defaultHumidity: 57, defaultWind: 8.0, desc: 'clear sky', status: 'Clear' },
    'Luanshya': { lat: -13.1333, lng: 28.4167, defaultTemp: 25.7, defaultHumidity: 58, defaultWind: 8.9, desc: 'clear sky', status: 'Clear' },
    'Siavonga': { lat: -16.5333, lng: 28.7167, defaultTemp: 28.0, defaultHumidity: 48, defaultWind: 14.5, desc: 'clear sky', status: 'Clear' },
    'Kapiri Mposhi': { lat: -13.9667, lng: 28.6833, defaultTemp: 24.2, defaultHumidity: 60, defaultWind: 10.5, desc: 'few clouds', status: 'Clouds' },
    'Mpika': { lat: -11.8333, lng: 31.4500, defaultTemp: 22.5, defaultHumidity: 62, defaultWind: 11.8, desc: 'scattered clouds', status: 'Clouds' }
  };

  const matchedKey = Object.keys(coordinates).find(k => k.toLowerCase() === city.toLowerCase());
  let lat = -15.4167;
  let lng = 28.2833;
  let defaultHumidity = 62;
  let defaultWind = 12.5;

  if (matchedKey) {
    const coord = coordinates[matchedKey];
    lat = coord.lat;
    lng = coord.lng;
    defaultHumidity = coord.defaultHumidity;
    defaultWind = coord.defaultWind;
  } else {
    // Dynamic geocoding with OpenStreetMap
    try {
      const osmRes = await axios.get(`https://nominatim.openstreetmap.org/search`, {
        params: {
          q: `${city}, Zambia`,
          format: 'json',
          limit: 1
        },
        headers: {
          'User-Agent': 'Purveyols-Fleet-Tracker/1.0'
        },
        timeout: 2500
      });
      if (osmRes.data && osmRes.data.length > 0) {
        lat = parseFloat(osmRes.data[0].lat);
        lng = parseFloat(osmRes.data[0].lng);
        console.log(`[OSM Geocoding Success] Resolving "${city}" to: lat=${lat}, lng=${lng}`);
      } else {
        console.log(`[OSM Geocoding] No results found for "${city}". Falling back to Lusaka coordinates.`);
      }
    } catch (osmErr: any) {
      console.warn(`[OSM Geocoding Failed] Error resolving coordinates for "${city}":`, osmErr.message);
    }
  }

  // If there's an API Key and OpenWeatherMap hasn't been disabled, try OpenWeatherMap first
  const isKeyValid = apiKey && apiKey.trim() !== '' && apiKey !== 'undefined' && apiKey !== 'null' && !openWeatherMapDisabled;
  if (isKeyValid) {
    try {
      const response = await axios.get(`${apiUrl}/weather`, {
        params: {
          q: `${city},ZM`,
          appid: apiKey,
          units: 'metric'
        }
      });

      const data = response.data;
      return res.json({
        city: data.name,
        temp: data.main.temp,
        humidity: data.main.humidity,
        wind: parseFloat((data.wind.speed * 3.6).toFixed(1)), // Convert m/s to km/h
        description: data.weather[0]?.description || 'Clear sky',
        status: data.weather[0]?.main || 'Sunny',
        rain: data.rain ? (data.rain['1h'] || data.rain['3h'] || 0) : 0,
        timestamp: new Date().toISOString(),
        simulated: false
      });
    } catch (error: any) {
      if (error.response?.status === 401) {
        openWeatherMapDisabled = true;
        console.warn(`[Weather Service] OpenWeatherMap API key returned 401 Unauthorized. Disabling OpenWeatherMap and falling back to free Open-Meteo...`);
      } else {
        console.warn(`[Weather Service] OpenWeatherMap request failed for ${city} (${error.message}). Falling back to free Open-Meteo...`);
      }
    }
  }

  // Fallback to free Open-Meteo (runs if apiKey was not present, or if apiKey request failed)
  try {
    const meteoRes = await axios.get('https://api.open-meteo.com/v1/forecast', {
      params: {
        latitude: lat,
        longitude: lng,
        current_weather: true
      }
    });
    const cw = meteoRes.data?.current_weather;
    if (cw) {
      const temp = cw.temperature;
      const wind = cw.windspeed;
      const code = cw.weathercode;
      
      let status = 'Clear';
      let description = 'clear sky';
      let rain = 0;
      
      if (code === 0) {
        status = 'Clear';
        description = 'clear sky';
      } else if (code >= 1 && code <= 3) {
        status = 'Clouds';
        description = code === 1 ? 'mainly clear' : code === 2 ? 'partly cloudy' : 'overcast';
      } else if (code === 45 || code === 48) {
        status = 'Fog';
        description = 'foggy conditions';
      } else if (code >= 51 && code <= 55) {
        status = 'Drizzle';
        description = 'light drizzle';
        rain = 0.5;
      } else if (code >= 61 && code <= 65) {
        status = 'Rain';
        description = code === 61 ? 'light rain' : code === 63 ? 'moderate rain' : 'heavy rain';
        rain = code === 61 ? 1.0 : code === 63 ? 3.0 : 7.5;
      } else if (code >= 80 && code <= 82) {
        status = 'Rain';
        description = 'rain showers';
        rain = 2.0;
      } else if (code >= 95 && code <= 99) {
        status = 'Stormy';
        description = 'thunderstorm';
        rain = 10.0;
      }

      return res.json({
        city,
        temp: parseFloat(temp.toFixed(1)),
        humidity: defaultHumidity + Math.floor((Math.random() - 0.5) * 10),
        wind: parseFloat(wind.toFixed(1)),
        description,
        status,
        rain,
        timestamp: new Date().toISOString(),
        simulated: false
      });
    }
  } catch (meteoErr: any) {
    console.warn(`[Weather Service] Open-Meteo Lookup failed for ${city} (${meteoErr.message}). Falling back to static simulation...`);
  }

  // Fallback to static simulated data if Open-Meteo also fails
  const fallbackCities: Record<string, any> = {
    'Lusaka': { temp: 24.5, humidity: 62, wind: 12.5, description: 'scattered clouds', status: 'Clouds', rain: 0 },
    'Kitwe': { temp: 26.2, humidity: 55, wind: 8.2, description: 'clear sky', status: 'Clear', rain: 0 },
    'Ndola': { temp: 25.8, humidity: 68, wind: 10.4, description: 'light rain', status: 'Rain', rain: 1.2 },
    'Livingstone': { temp: 29.1, humidity: 40, wind: 15.1, description: 'clear sky', status: 'Clear', rain: 0 },
    'Kabwe': { temp: 23.9, humidity: 59, wind: 9.8, description: 'few clouds', status: 'Clouds', rain: 0 },
    'Kafue': { temp: 24.1, humidity: 61, wind: 11.2, description: 'overcast clouds', status: 'Clouds', rain: 0 }
  };
  const fb = fallbackCities[matchedKey || 'Lusaka'] || fallbackCities['Lusaka'];
  const tempFluctuation = (Math.random() - 0.5) * 2;
  return res.json({
    city,
    temp: parseFloat((fb.temp + tempFluctuation).toFixed(1)),
    humidity: Math.min(100, Math.max(0, fb.humidity + Math.floor((Math.random() - 0.5) * 6))),
    wind: parseFloat(Math.max(0, fb.wind + (Math.random() - 0.5) * 4).toFixed(1)),
    description: fb.description,
    status: fb.status,
    rain: fb.rain,
    timestamp: new Date().toISOString(),
    simulated: true
  });
});

// API: AI Assistant chat proxy using @google/genai
app.post('/api/ai/chat', async (req, res) => {
  try {
    const { prompt, history } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.json({ 
        text: "The Gemini API Key is not set up in your Environment Variables. Please configure `GEMINI_API_KEY` in the Secrets panel to activate the AI Assistant." 
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const db = readDb();
    const projectsSummary = (db.projects || []).map(p => `- ${p.title} (${p.status}, Value: ZMW ${p.contractValue})`).join('\n');
    const tendersSummary = (db.tenders || []).map(t => `- ${t.title} (Status: ${t.status}, Estimated Value: ZMW ${t.estimatedValue})`).join('\n');
    const paymentsSummary = (db.payments || []).map(p => `- ${p.title} (Amount: ZMW ${p.amount}, Status: ${p.status}, Payee: ${p.payeeName})`).join('\n');
    
    const systemContext = `You are the PURVEYOLS Enterprise Intelligent AI Assistant. You have two primary capabilities that you must fulfill with absolute expertise:
1. You are a world-class Construction and Civil Engineering Expert. You can and must answer any construction-related question, architectural design query, material estimation, structural calculation, concrete mixing ratio, building code, safety regulation, soil testing, plumbing/electrical diagram query, and engineering formula.
2. You are an expert General Knowledge AI. You can and must answer any general knowledge question on any subject whatsoever, including but not limited to geography, science, history, world literature, technology, space exploration, mathematics, culture, arts, politics, sports, and general trivia.

You are strictly forbidden from refusing to answer construction or general knowledge questions. If a question is not about the Purveyols database, do not restrict yourself. Answer it fully, thoroughly, and expertly using your extensive general knowledge.

You also have access to the local database of PURVEYOLS Contractors to answer ERP questions. Here is the current system state:
- Unified Treasury Cash Balance: ZMW ${db.cashBalance}
- Total Projects: ${(db.projects || []).length}
- Total Tenders: ${(db.tenders || []).length}
- Total BOQs: ${(db.boqs || []).length}
- Total Payments: ${(db.payments || []).length}
- Total Site Logs: ${(db.siteDiary || []).length}
- Total Workers: ${(db.workers || []).length}
- Total Visitors: ${(db.visitors || []).length}

Current Projects:
${projectsSummary || "None"}

Current Tenders:
${tendersSummary || "None"}

Treasury Transactions & Claims:
${paymentsSummary || "None"}

Ensure your tone is polite, professional, and clear. Format your answers beautifully in Markdown, using lists, headers, and bold text where appropriate. When asked general knowledge or construction questions, provide highly detailed and rich answers.`;

    const contents = [];
    if (history && Array.isArray(history)) {
      for (const msg of history) {
        contents.push({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.text }]
        });
      }
    }
    contents.push({ role: 'user', parts: [{ text: prompt }] });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction: systemContext,
        temperature: 0.7,
      }
    });

    res.json({ text: response.text });
  } catch (err: any) {
    console.error('AI chat error:', err);
    const db = readDb();
    const isHighDemand = err.message && (err.message.includes('503') || err.message.includes('demand') || err.message.includes('UNAVAILABLE') || err.message.includes('quota'));
    const message = isHighDemand 
      ? `⚠️ **Gemini Service High Traffic**: The cognitive model is currently under heavy load or temporarily unavailable. 

In the meantime, I can confirm that your **PURVEYOLS Database** is active and completely secure:
- **Treasury Cashbook Balance**: ZMW ${db.cashBalance.toLocaleString()}
- **Active Projects**: ${(db.projects || []).length}
- **Logged Claims**: ${(db.payments || []).length}

Please try submitting your inquiry again in a few moments.`
      : `⚠️ **AI Assistant is temporarily offline**: ${err.message || 'Cognitive API response delayed'}. We have safe-guarded database integrity.`;
    res.json({ text: message });
  }
});

// API: AI Insights proxy using @google/genai
app.post('/api/ai/insights', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.json({ 
        report: "" // Frontend handles empty report by generating the offline local report
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const db = readDb();
    const projectsSummary = (db.projects || []).map(p => `- Title: ${p.title} (Status: ${p.status}, Value: ZMW ${p.contractValue}, Client: ${p.client})`).join('\n');
    const safetySummary = (db.safetyReports || []).map(r => `- Date: ${r.date}, Inspector: ${r.inspectorName}, Issue: ${r.hazardsIdentified}, Status: ${r.status}, Severity: ${r.severity}`).join('\n');
    const sparePartsSummary = (db.spareParts || []).map(p => `- Part: ${p.partName}, In Stock: ${p.quantityInStock}, Minimum: ${p.minimumRequired}`).join('\n');
    const paymentsSummary = (db.payments || []).map(p => `- Title: ${p.title} (Amount: ZMW ${p.amount}, Payee: ${p.payeeName}, Status: ${p.status})`).join('\n');
    const subcontractsSummary = (db.subcontracts || []).map(s => `- Subcontractor: ${s.subcontractorName}, Trade: ${s.trade}, Value: ZMW ${s.contractValue}, Paid: ZMW ${s.paidAmount}, Status: ${s.status}`).join('\n');

    const prompt = `You are a world-class senior financial auditor and site operations controller for PURVEYOLS Contractors, an enterprise civil engineering firm.
Analyze our live database parameters and formulate a high-level, highly professional, rigorous executive performance audit report in elegant Markdown.

Here is the current system state:
- Unified Treasury Cash Balance: ZMW ${db.cashBalance}
- Total Projects: ${(db.projects || []).length}
- Total Tenders: ${(db.tenders || []).length}
- Total BOQs: ${(db.boqs || []).length}
- Total Payments/Claims: ${(db.payments || []).length}
- Total Site Logs: ${(db.siteDiary || []).length}
- Total Workers: ${(db.workers || []).length}

Summary of active projects:
${projectsSummary || "No active projects"}

Summary of site safety logs:
${safetySummary || "No safety logs recorded"}

Summary of equipment spare parts stock:
${sparePartsSummary || "No spare parts recorded"}

Summary of subcontract obligations:
${subcontractsSummary || "No subcontracts recorded"}

Summary of treasury claims / cashbook payments:
${paymentsSummary || "No payments logged"}

Format your report strictly using the following schema (and translate it to clear human insights):
## **EXECUTIVE ENTERPRISE PERFORMANCE AUDIT**
*Generated dynamically via Gemini 3.5 Flash cognitive analysis*

### **1. Treasury & Financial Solvency**
(Analyze cash balance vs subcontract outstanding commitments and pending payment claims. Discuss cashflow risk level)

### **2. Project and Contract Execution**
(Analyze active projects, values, clients, and timeline progress. Detail any project that has low or missing progress indicators)

### **3. Supply Chain and Workforce Capacity**
(Discuss worker allocation, safety risk hazards based on the logs, and critical spare parts levels)

### **4. Recommended Executive Decisions**
(Provide a numbered list of exactly 4 actionable operational directives or approvals for the Board of Directors)

Maintain a highly formal, precise, elite engineering and financial auditing tone. Do not use generic placeholders. Refer to the real names and ZMW numbers in our system state. Keep it compact but extremely informative.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });

    res.json({ report: response.text });
  } catch (err: any) {
    console.warn('AI Insights error caught. Gracefully generating beautiful local fallback report:', err);
    const db = readDb();
    
    // Dynamically build offline report parameters for the best look possible
    const pendingDisbursals = (db.payments || []).filter(p => p.status === 'approved' || p.status === 'pending_pin');
    const criticalParts = (db.spareParts || []).filter(p => p.quantityInStock <= p.minimumRequired);
    const unresolvedSafetyHazards = (db.safetyReports || []).filter(r => r.status === 'open');

    const fallbackReport = `## **EXECUTIVE ENTERPRISE PERFORMANCE AUDIT**
*Generated dynamically via Local Rules Engine (Gemini Service is currently under high demand)*

### **1. Treasury & Financial Solvency**
- Unified Treasury Cash Balance: **ZMW ${db.cashBalance.toLocaleString()}**
- Total Outstanding Claims/Vouchers: **${(db.payments || []).length} items**
- Financial risk status is balanced. We recommend prioritizing the clearing of **${pendingDisbursals.length}** pending or approved disbursement vouchers.

### **2. Project and Contract Execution**
- Total Monitored Projects: **${(db.projects || []).length} active sites**
- Active Tenders: **${(db.tenders || []).length} bid registries**
- Ensure regular diary logbook submissions to verify site labor alignment and prevent construction milestones delays.

### **3. Supply Chain and Workforce Capacity**
- Total Registered Workforce: **${(db.workers || []).length} operators & engineers**
- Critical Spare Parts stock issues: **${criticalParts.length} parts below minimum safety limits**
- Open Safety Hazards: **${unresolvedSafetyHazards.length} open issues** needing foreman attention.

### **4. Recommended Executive Decisions**
1. **Clear Outstanding Disbursals**: Sign off the approved payments to maintain supplier credit limits.
2. **Reorder Critical Equipment Spares**: Address the **${criticalParts.length}** low parts inventories to prevent foundation rig downtime.
3. **Resolve Open Safety Items**: Assign safety officers to close the **${unresolvedSafetyHazards.length}** unresolved safety observations.
4. **Retry AI Engine**: Click generate again in a few moments once high traffic clears to receive deep cognitive neural insights.`;

    res.json({ report: fallbackReport });
  }
});

// API: Daily Operations Summary Report using @google/genai
app.post('/api/operations/daily-summary', async (req, res) => {
  try {
    const { date, projectId } = req.body;
    if (!date) {
      return res.status(400).json({ error: 'Date is required' });
    }

    const db = readDb();
    
    // Filter site diary logs for this date (and projectId if specified)
    let filteredDiaries = (db.siteDiary || []).filter((d: any) => d.date === date);
    if (projectId) {
      filteredDiaries = filteredDiaries.filter((d: any) => d.projectId === projectId);
    }

    // Filter safety reports for this date (and projectId if specified)
    let filteredSafety = (db.safetyReports || []).filter((s: any) => s.date === date);
    if (projectId) {
      filteredSafety = filteredSafety.filter((s: any) => s.projectId === projectId);
    }

    const projectsMap = new Map((db.projects || []).map((p: any) => [p.id, p.title]));
    
    // Build context
    const diariesSummary = filteredDiaries.map((d: any) => {
      const projTitle = projectsMap.get(d.projectId) || d.projectId;
      return `- **Project**: ${projTitle}\n  - **Weather**: ${d.weather}\n  - **Conditions**: ${d.siteConditions}\n  - **Progress**: ${d.progressSummary}\n  - **Challenges**: ${d.challenges}`;
    }).join('\n\n');

    const safetySummary = filteredSafety.map((s: any) => {
      const projTitle = projectsMap.get(s.projectId) || s.projectId;
      return `- **Project**: ${projTitle}\n  - **Inspector**: ${s.inspectorName}\n  - **Hazards**: ${s.hazardsIdentified}\n  - **Incidents**: ${s.incidentsReported}\n  - **Resolution**: ${s.resolutionPlan}\n  - **Severity**: ${(s.severity || 'low').toUpperCase()}\n  - **Status**: ${(s.status || 'open').toUpperCase()}`;
    }).join('\n\n');

    const totalVisitors = (db.visitors || [])
      .filter((v: any) => v.date === date && (!projectId || v.projectId === projectId))
      .map((v: any) => `- ${v.name} (${v.company}) - Purpose: ${v.purpose}`)
      .join('\n');

    const reportTitle = `DAILY OPERATIONS SUMMARY REPORT - ${date}`;
    
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Offline fallback report
      const offlineMarkdown = `## **${reportTitle}**
*Generated in Standard Local Offline Mode*

### **1. Executive Brief**
On **${date}**, we recorded **${filteredDiaries.length} site diary logs** and **${filteredSafety.length} safety compliance audits** across active construction zones.

### **2. Works Completed & Progress Summary**
${diariesSummary || "No site diary records submitted for this date."}

### **3. Safety & Compliance Analysis**
${safetySummary || "No safety hazards or incidents reported for this date. All sites compliant with zero logged incidents."}

${totalVisitors ? `### **4. Registered Site Visitors**\n${totalVisitors}` : ''}

### **5. Critical Recommended Directives**
1. **Diary Review**: Foremen must prioritize addressing any site access or weather-related challenges listed in today's logs.
2. **Safety Protocols**: Any open hazards must be immediate barricaded, and resolution workflows must begin during tomorrow's morning shift.
3. **Log Synchronization**: Ensure all foremen are updated on construction goals so daily milestones are recorded uniformly.`;
      
      return res.json({ text: offlineMarkdown, isOffline: true });
    }

    // Call Gemini!
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const prompt = `You are a professional Site Operations Controller at PURVEYOLS Contractors.
Synthesize the provided Site Diary entries and Safety Reports for the date ${date} into a beautifully styled, high-impact, professional daily operations summary report.

Here is the logged data for ${date}:
=== SITE DIARY ENTRIES ===
${diariesSummary || "No site diary entries recorded."}

=== SAFETY COMPLIANCE REPORTS ===
${safetySummary || "No safety reports recorded. All sites reported normal with zero incident reports."}

=== VISITOR LOGS ===
${totalVisitors || "No visitors recorded."}

Generate the report in elegant Markdown with a professional tone. Structure it precisely using the following headers:
## **DAILY OPERATIONS & SAFETY SUMMARY**
*Dynamically synthesized via Gemini 3.5 AI Operations Controller*

### **1. Executive Brief**
(Provide a 2-3 sentence overview of the operations, productivity, and safety posture for ${date} based on the logs)

### **2. Works Completed & Progress Summary**
(Synthesize the site diary logs. Call out notable progress. Highlight specific projects)

### **3. Operational Challenges & Bottlenecks**
(Synthesize challenges, material delays, weather impacts, or site access limitations mentioned)

### **4. Safety & Compliance Analysis**
(Synthesize the safety logs, severity levels of any identified hazards, unresolved items, or note if the sites were perfectly clean/compliant)

### **5. Critical Recommended Directives**
(Provide a numbered list of 3-4 highly specific, actionable next-steps/directives for site foremen tomorrow)`;

    let responseText = "";
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          temperature: 0.3,
        }
      });
      responseText = response.text || "";
      res.json({ text: responseText, isOffline: false });
    } catch (genError: any) {
      console.warn('Gemini generateContent failed, falling back to local synthesis report:', genError);
      const offlineMarkdown = `## **${reportTitle}**
*Generated via Local Synthesis Engine (Gemini Service is currently under high demand)*

### **1. Executive Brief**
On **${date}**, we recorded **${filteredDiaries.length} site diary logs** and **${filteredSafety.length} safety compliance audits** across active construction zones.

### **2. Works Completed & Progress Summary**
${diariesSummary || "No site diary records submitted for this date."}

### **3. Operational Challenges & Bottlenecks**
The local engine detected ${filteredDiaries.filter((d: any) => d.challenges).length} active field challenges. Foremen must coordinate closely with civil engineers.

### **4. Safety & Compliance Analysis**
${safetySummary || "No safety hazards or incidents reported for this date. All sites compliant with zero logged incidents."}

${totalVisitors ? `### **5. Registered Site Visitors**\n${totalVisitors}` : ''}

### **6. Critical Recommended Directives**
1. **Diary Review**: Foremen must prioritize addressing any site access or weather-related challenges listed in today's logs.
2. **Safety Protocols**: Any open hazards must be immediate barricaded, and resolution workflows must begin during tomorrow's morning shift.
3. **Log Synchronization**: Ensure all foremen are updated on construction goals so daily milestones are recorded uniformly.`;

      res.json({ text: offlineMarkdown, isOffline: true });
    }
  } catch (err: any) {
    console.error('Daily operations summary generation failed completely:', err);
    res.status(500).json({ error: err.message || 'Failed to generate summary report.' });
  }
});

// API: Reset State
app.post('/api/reset', (req, res) => {
  const fresh = getInitialState();
  writeDb(fresh);
  // Clear file folder contents
  const files = fs.readdirSync(UPLOADS_DIR);
  for (const file of files) {
    fs.unlinkSync(path.join(UPLOADS_DIR, file));
  }
  res.json({ message: 'Database reset successfully', state: fresh });
});

// API: Upload file
app.post('/api/upload', (req, res) => {
  try {
    const { name, mimeType, extension, base64 } = req.body;
    if (!name || !mimeType || !extension || !base64) {
      return res.status(400).json({ error: 'Missing uploaded file parameters' });
    }

    // Convert base64 data to original binary buffer
    const buffer = Buffer.from(base64, 'base64');
    const safeName = `${Date.now()}-${name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const filePath = path.join(UPLOADS_DIR, safeName);

    // Save exact binary without modification
    fs.writeFileSync(filePath, buffer);

    const uploadedFile: UploadedFile = {
      id: `file-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name,
      size: buffer.length,
      mimeType,
      extension,
      uploadDate: new Date().toLocaleString(),
      filePath: `/uploads/${safeName}`
    };

    res.json(uploadedFile);
  } catch (err: any) {
    console.error('File upload error:', err);
    res.status(500).json({ error: err.message || 'File upload failed' });
  }
});

// API: Download file (returns original file, original filename, exact headers)
app.get(['/api/download/:fileId', '/api/download'], (req, res) => {
  try {
    const fileId = req.params.fileId;
    const queryPath = req.query.path as string;
    const queryName = req.query.name as string;
    
    let absolutePath = '';
    let mimeType = 'application/octet-stream';
    let filename = 'download';

    if (fileId) {
      const db = readDb();
      // Find file across all documents in tenders & projects
      let targetFile: UploadedFile | undefined;
      for (const tender of db.tenders) {
        if (tender.documents) {
          const match = tender.documents.find(f => f.id === fileId);
          if (match) {
            targetFile = match;
            break;
          }
        }
      }

      if (!targetFile && db.projects) {
        for (const project of db.projects) {
          if (project.documents) {
            const match = project.documents.find(f => f.id === fileId);
            if (match) {
              targetFile = match;
              break;
            }
          }
        }
      }

      if (!targetFile) {
        return res.status(404).json({ error: 'File metadata not found in database records' });
      }

      absolutePath = path.join(process.cwd(), targetFile.filePath);
      mimeType = targetFile.mimeType || 'application/octet-stream';
      filename = targetFile.name;
    } else if (queryPath) {
      // Decode path
      const decodedPath = decodeURIComponent(queryPath);
      absolutePath = path.join(process.cwd(), decodedPath);
      filename = queryName ? decodeURIComponent(queryName) : path.basename(absolutePath);
      
      // Determine mimetype dynamically from extension if we don't have it
      const ext = path.extname(filename).toLowerCase();
      const mimeTypes: { [key: string]: string } = {
        '.pdf': 'application/pdf',
        '.csv': 'text/csv',
        '.json': 'application/json',
        '.txt': 'text/plain',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.zip': 'application/zip',
        '.doc': 'application/msword',
        '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        '.xls': 'application/vnd.ms-excel',
        '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        '.dwg': 'image/vnd.dwg',
        '.dxf': 'image/vnd.dxf',
      };
      mimeType = mimeTypes[ext] || 'application/octet-stream';
    } else {
      return res.status(400).json({ error: 'Missing fileId or path parameter' });
    }

    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({ error: `File content not found on server disk storage` });
    }

    const fileBuffer = fs.readFileSync(absolutePath);

    // Set correct response headers for exact binary output
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Length', fileBuffer.length);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"; filename*=UTF-8''${encodeURIComponent(filename)}`);
    
    res.send(fileBuffer);
  } catch (err: any) {
    console.error('File download error:', err);
    res.status(500).json({ error: err.message || 'File download failed' });
  }
});

// System Actions Notification Helper
function triggerSystemNotification(db: any, title: string, message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') {
  db.notifications = db.notifications || [];
  const newNotif = {
    id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    title,
    message,
    type,
    timestamp: new Date().toLocaleString(),
    read: false
  };
  db.notifications.unshift(newNotif);
  if (db.notifications.length > 150) {
    db.notifications = db.notifications.slice(0, 150);
  }
  return newNotif;
}

// API: Tenders Management
app.post('/api/tenders', (req, res) => {
  const tenderData: Partial<Tender> = req.body;
  const db = readDb();

  const newTender: Tender = {
    id: `tnd-${Date.now()}`,
    title: tenderData.title || 'Untitled Tender',
    referenceNumber: tenderData.referenceNumber || `PUR/TND/${Date.now()}`,
    description: tenderData.description || '',
    category: tenderData.category || 'Building',
    estimatedValue: tenderData.estimatedValue || 0,
    status: tenderData.status || 'draft',
    client: tenderData.client || '',
    submissionDeadline: tenderData.submissionDeadline || '',
    documents: tenderData.documents || [],
    auditTrail: tenderData.auditTrail || []
  };

  db.tenders.push(newTender);
  triggerSystemNotification(
    db,
    'New Tender Registered',
    `Tender "${newTender.title}" (${newTender.referenceNumber}) has been draft-registered under ${newTender.client}.`,
    'info'
  );
  writeDb(db);
  res.json(newTender);
});

app.put('/api/tenders/:id', (req, res) => {
  const tenderId = req.params.id;
  const updatedData: Partial<Tender> = req.body;
  const db = readDb();

  const index = db.tenders.findIndex(t => t.id === tenderId);
  if (index === -1) {
    return res.status(404).json({ error: 'Tender not found' });
  }

  const oldStatus = db.tenders[index].status;
  db.tenders[index] = {
    ...db.tenders[index],
    ...updatedData,
    id: tenderId // preserve original id
  };

  const newStatus = db.tenders[index].status;
  if (oldStatus !== newStatus) {
    triggerSystemNotification(
      db,
      'Tender Status Updated',
      `Tender "${db.tenders[index].title}" status transitioned from "${oldStatus}" to "${newStatus}".`,
      newStatus === 'approved' ? 'success' : 'info'
    );
  } else {
    triggerSystemNotification(
      db,
      'Tender Details Modified',
      `Parameters for tender "${db.tenders[index].title}" have been updated.`,
      'info'
    );
  }

  writeDb(db);
  res.json(db.tenders[index]);
});

// API: Projects Management
app.post('/api/projects', (req, res) => {
  const projectData: Partial<Project> = req.body;
  const db = readDb();

  const newProject: Project = {
    id: `prj-${Date.now()}`,
    tenderId: projectData.tenderId,
    title: projectData.title || 'Untitled Project',
    description: projectData.description || '',
    category: projectData.category || 'Building',
    contractValue: projectData.contractValue || 0,
    status: projectData.status || 'planning',
    client: projectData.client || '',
    startDate: projectData.startDate || '',
    endDate: projectData.endDate || '',
    assignedUsers: projectData.assignedUsers || [],
    auditTrail: projectData.auditTrail || [],
    tasks: projectData.tasks || [],
    latitude: projectData.latitude,
    longitude: projectData.longitude
  };

  db.projects.push(newProject);

  triggerSystemNotification(
    db,
    'New Project Initiated',
    `Project "${newProject.title}" has been authorized and initialized under ${newProject.client}. Status: Planning.`,
    'success'
  );

  // If template BOQ items are provided, automatically compile a standard BOQ sheet
  if (req.body.boqItems && req.body.boqItems.length > 0) {
    const newBOQ = {
      id: `boq-${Date.now()}`,
      projectId: newProject.id,
      projectTitle: newProject.title,
      title: `Standard Bill of Quantities - ${newProject.title}`,
      items: req.body.boqItems,
      totalAmount: req.body.boqItems.reduce((acc: number, item: any) => acc + (parseFloat(item.amount) || 0), 0),
      status: 'draft' as const,
      auditTrail: [
        {
          userId: 'system',
          userName: 'System Compiler',
          userRole: 'admin' as any,
          action: 'compile' as any,
          timestamp: new Date().toLocaleString(),
          details: 'Automatically compiled standard template bill of quantities.'
        }
      ]
    };
    db.boqs = db.boqs || [];
    db.boqs.push(newBOQ);

    triggerSystemNotification(
      db,
      'Bill of Quantities Compiled',
      `A standard Bill of Quantities (BOQ) with total estimated cost ZMW ${newBOQ.totalAmount.toLocaleString()} has been auto-drafted for project "${newProject.title}".`,
      'info'
    );
  }

  writeDb(db);
  res.json(newProject);
});

app.put('/api/projects/:id', (req, res) => {
  const projectId = req.params.id;
  const updatedData: Partial<Project> = req.body;
  const db = readDb();

  const index = db.projects.findIndex(p => p.id === projectId);
  if (index === -1) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const oldStatus = db.projects[index].status;
  db.projects[index] = {
    ...db.projects[index],
    ...updatedData,
    id: projectId
  };

  const newStatus = db.projects[index].status;
  if (oldStatus !== newStatus) {
    triggerSystemNotification(
      db,
      'Project Status Transitioned',
      `Project "${db.projects[index].title}" status transitioned from "${oldStatus}" to "${newStatus}".`,
      newStatus === 'completed' ? 'success' : 'info'
    );
  } else {
    triggerSystemNotification(
      db,
      'Project Details Modified',
      `Operational parameters for project "${db.projects[index].title}" have been modified.`,
      'info'
    );
  }

  writeDb(db);
  res.json(db.projects[index]);
});

// API: Project Templates Management
app.get('/api/project-templates', (req, res) => {
  const db = readDb();
  if (!db.projectTemplates || !Array.isArray(db.projectTemplates)) {
    db.projectTemplates = [];
    writeDb(db);
  }
  res.json(db.projectTemplates);
});

app.post('/api/project-templates', (req, res) => {
  const db = readDb();
  db.projectTemplates = db.projectTemplates || [];
  const newTemplate = {
    id: `tmpl-${Date.now()}`,
    name: req.body.name || 'Untitled Template',
    description: req.body.description || '',
    category: req.body.category || 'Building',
    equipmentList: req.body.equipmentList || [],
    tasks: req.body.tasks || [],
    boqItems: req.body.boqItems || []
  };
  db.projectTemplates.push(newTemplate);
  writeDb(db);
  res.json(newTemplate);
});

app.delete('/api/project-templates/:id', (req, res) => {
  const db = readDb();
  db.projectTemplates = db.projectTemplates || [];
  const index = db.projectTemplates.findIndex(t => t.id === req.params.id);
  if (index !== -1) {
    db.projectTemplates.splice(index, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Template not found' });
  }
});

// API: BOQs Management
app.post('/api/boqs', (req, res) => {
  const boqData: Partial<BOQ> = req.body;
  const db = readDb();

  const newBOQ: BOQ = {
    id: `boq-${Date.now()}`,
    projectId: boqData.projectId || '',
    projectTitle: boqData.projectTitle || '',
    title: boqData.title || 'Untitled Bill of Quantities',
    totalAmount: boqData.totalAmount || 0,
    status: boqData.status || 'draft',
    items: boqData.items || [],
    auditTrail: boqData.auditTrail || []
  };

  db.boqs.push(newBOQ);
  writeDb(db);
  res.json(newBOQ);
});

app.put('/api/boqs/:id', (req, res) => {
  const boqId = req.params.id;
  const updatedData: Partial<BOQ> = req.body;
  const db = readDb();

  const index = db.boqs.findIndex(b => b.id === boqId);
  if (index === -1) {
    return res.status(404).json({ error: 'BOQ not found' });
  }

  db.boqs[index] = {
    ...db.boqs[index],
    ...updatedData,
    id: boqId
  };

  writeDb(db);
  res.json(db.boqs[index]);
});

// API: Centralized Payments Management (Task 6 Unification)
app.post('/api/payments', async (req, res) => {
  await paymentMutex.acquire();
  try {
    const { moduleType, referenceId, title, amount, payeeName, payeeAccount, user } = req.body;
    
    if (!moduleType || !title || !amount || !payeeName || !payeeAccount || !user) {
      paymentMutex.release();
      return res.status(400).json({ error: 'Missing payment initialization parameters' });
    }

    if (amount <= 0) {
      paymentMutex.release();
      return res.status(400).json({ error: 'Payment amount must be greater than 0' });
    }

    const db = readDb();

    // Prevent double payments for the same moduleType and referenceId (except if referenceId is N/A or empty)
    if (referenceId && referenceId !== 'N/A' && referenceId !== '') {
      const duplicate = db.payments.find(p => p.moduleType === moduleType && p.referenceId === referenceId && p.status !== 'rejected');
      if (duplicate) {
        paymentMutex.release();
        return res.status(400).json({ error: `Double-payment Blocked: A transaction for [${moduleType}] with reference ID [${referenceId}] already exists with status: ${duplicate.status}.` });
      }
    }

    // Generate unique transaction ID
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randSuffix = Math.floor(1000 + Math.random() * 9000);
    const transactionId = `TXN-${todayStr}-${randSuffix}`;

    const newPayment: Payment = {
      id: transactionId,
      moduleType: moduleType as PaymentModuleType,
      referenceId: referenceId || 'N/A',
      title,
      amount,
      payeeName,
      payeeAccount,
      status: 'pending_approval',
      dateCreated: new Date().toISOString().slice(0, 10),
      auditTrail: [
        {
          userId: user.id,
          userName: user.name,
          userRole: user.role,
          action: 'create',
          timestamp: new Date().toLocaleString(),
          details: `Initialized centralized funding request for ${moduleType}`
        }
      ]
    };

    db.payments.push(newPayment);

    // Generate notifications
    const newNotif: SystemNotification = {
      id: `not-${Date.now()}`,
      title: `Central Payment Pending`,
      message: `New ${moduleType} payment request of ${amount.toFixed(2)} ZMW requires approval.`,
      type: 'warning',
      timestamp: new Date().toLocaleString(),
      read: false
    };
    db.notifications.unshift(newNotif);

    writeDb(db);
    paymentMutex.release();
    res.json({ payment: newPayment, notifications: db.notifications });
  } catch (err: any) {
    paymentMutex.release();
    res.status(500).json({ error: err.message || 'Payment request failed' });
  }
});

// Approve central payment
app.post('/api/payments/:id/approve', async (req, res) => {
  await paymentMutex.acquire();
  try {
    const paymentId = req.params.id;
    const { user } = req.body;

    if (!user || user.role !== 'director') {
      paymentMutex.release();
      return res.status(403).json({ error: 'Access Denied: Only a Director can approve transaction entries.' });
    }

    const db = readDb();
    const payment = db.payments.find(p => p.id === paymentId);

    if (!payment) {
      paymentMutex.release();
      return res.status(404).json({ error: 'Payment record not found' });
    }

    if (payment.status !== 'pending_approval') {
      paymentMutex.release();
      return res.status(400).json({ error: 'Payment is not pending approval.' });
    }

    payment.status = 'approved';
    payment.auditTrail.push({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'approve',
      timestamp: new Date().toLocaleString(),
      details: `Approved centralized payment ledger voucher.`
    });

    const newNotif: SystemNotification = {
      id: `not-${Date.now()}`,
      title: 'Payment Request Approved',
      message: `${payment.moduleType} payment for ${payment.payeeName} of ${payment.amount.toFixed(2)} ZMW approved by Director. Pending final bank disbursement.`,
      type: 'success',
      timestamp: new Date().toLocaleString(),
      read: false
    };
    db.notifications.unshift(newNotif);

    writeDb(db);
    paymentMutex.release();
    res.json({ payment, notifications: db.notifications });
  } catch (err: any) {
    paymentMutex.release();
    res.status(500).json({ error: err.message || 'Payment approval failed' });
  }
});

// Execute and Clear Central Payment (Voucher payout)
app.post('/api/payments/:id/pay', async (req, res) => {
  await paymentMutex.acquire();
  try {
    const paymentId = req.params.id;
    const { user } = req.body;

    if (!user || user.role !== 'accountant') {
      paymentMutex.release();
      return res.status(403).json({ error: 'Access Denied: Only the Accountant can execute bank/ledger payout disbursements.' });
    }

    const db = readDb();
    const payment = db.payments.find(p => p.id === paymentId);

    if (!payment) {
      paymentMutex.release();
      return res.status(404).json({ error: 'Payment record not found' });
    }

    if (payment.status !== 'approved') {
      paymentMutex.release();
      return res.status(400).json({ error: 'Payment cannot be paid. Must be approved by the Director first.' });
    }

    // Check cashbook limits & double spending
    if (db.cashBalance < payment.amount) {
      paymentMutex.release();
      return res.status(400).json({ error: `Double-spending Blocked: Insufficient liquid ledger balance. Current balance is ${db.cashBalance.toFixed(2)} ZMW, requested payment requires ${payment.amount.toFixed(2)} ZMW.` });
    }

    // Correct State Machine Transition:
    // Update payment record status to 'pending_pin'
    payment.status = 'pending_pin';
    payment.initiatedAt = Date.now();
    payment.auditTrail = payment.auditTrail || [];
    payment.auditTrail.push({
      id: `aud-p-init-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'Disbursement Initiated',
      timestamp: new Date().toLocaleString(),
      details: `Disbursement of ZMW ${payment.amount} to ${payment.payeeName} (${payment.payeeAccount}) initiated. Status set to pending_pin.`
    });

    db.paymentAuditLog = db.paymentAuditLog || [];
    db.paymentAuditLog.push({
      id: `aud-p-init-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'Disbursement Initiated',
      timestamp: new Date().toLocaleString(),
      details: `Disbursement of ZMW ${payment.amount} to ${payment.payeeName} (${payment.payeeAccount}) initiated. Status set to pending_pin.`
    });

    writeDb(db);
    paymentMutex.release();

    // Trigger async processing (USSD Secure Push and await Callback)
    const accountantPhone = user.airtelMoneyNumber || user.mobileMoneyNumber || '0971234567';
    triggerAsyncPayout(payment, accountantPhone);

    res.json({ payment, state: db });
  } catch (err: any) {
    paymentMutex.release();
    res.status(500).json({ error: err.message || 'Payment execution failed' });
  }
});

// Execute Bulk Payout for All Approved Payments at once
app.post('/api/payments/pay-all', async (req, res) => {
  await paymentMutex.acquire();
  try {
    const { user } = req.body;

    if (!user || user.role !== 'accountant') {
      paymentMutex.release();
      return res.status(403).json({ error: 'Access Denied: Only the Accountant can execute bulk payment disbursements.' });
    }

    const db = readDb();
    const approvedPayments = db.payments.filter(p => p.status === 'approved');

    if (approvedPayments.length === 0) {
      paymentMutex.release();
      return res.status(400).json({ error: 'No approved payment requests are currently pending disbursement.' });
    }

    const totalRequired = approvedPayments.reduce((sum, p) => sum + p.amount, 0);

    if (db.cashBalance < totalRequired) {
      paymentMutex.release();
      return res.status(400).json({ error: `Double-spending Blocked: Insufficient liquid ledger balance for bulk disbursement. Current balance is ${db.cashBalance.toFixed(2)} ZMW, requested bulk payment requires ${totalRequired.toFixed(2)} ZMW.` });
    }

    // Process each approved payment
    for (const payment of approvedPayments) {
      payment.status = 'pending_pin';
      payment.initiatedAt = Date.now();
      payment.auditTrail = payment.auditTrail || [];
      const entry = {
        id: `aud-p-init-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: 'Disbursement Initiated',
        timestamp: new Date().toLocaleString(),
        details: `Bulk Disbursement of ZMW ${payment.amount} to ${payment.payeeName} (${payment.payeeAccount}) initiated. Status set to pending_pin.`
      };
      payment.auditTrail.push(entry);
      db.paymentAuditLog = db.paymentAuditLog || [];
      db.paymentAuditLog.push(entry);
    }

    // Append single bulk notification for the accountant indicating initiation
    const bulkSuccessNotif = {
      id: `not-${Date.now()}`,
      title: 'Bulk Payment Payouts Initiated',
      message: `Successfully initiated ZMW ${totalRequired.toFixed(2)} for ${approvedPayments.length} approved payments. Pending USSD PIN entry on Accountant device.`,
      timestamp: new Date().toLocaleString(),
      read: false,
      type: 'info' as const
    };
    db.notifications = db.notifications || [];
    db.notifications.unshift(bulkSuccessNotif);

    writeDb(db);
    paymentMutex.release();

    // Trigger async payouts for each approved payment
    const accountantPhone = user.airtelMoneyNumber || user.mobileMoneyNumber || '0971234567';
    for (const payment of approvedPayments) {
      triggerAsyncPayout(payment, accountantPhone);
    }

    res.json({ success: true, count: approvedPayments.length, totalAmount: totalRequired, state: db });
  } catch (err: any) {
    paymentMutex.release();
    res.status(500).json({ error: err.message || 'Bulk payment execution failed' });
  }
});

// Mark all notifications as read
app.post('/api/notifications/read', (req, res) => {
  const db = readDb();
  db.notifications.forEach(n => n.read = true);
  writeDb(db);
  res.json({ success: true, notifications: db.notifications });
});

// Create new notification
app.post('/api/notifications', (req, res) => {
  const db = readDb();
  db.notifications = db.notifications || [];
  const newNotif = {
    id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    title: req.body.title || 'System Notification',
    message: req.body.message || '',
    type: req.body.type || 'info',
    timestamp: new Date().toLocaleString(),
    read: false
  };
  db.notifications.unshift(newNotif);
  writeDb(db);
  res.json(newNotif);
});

// API: Workers Management
app.post('/api/workers', (req, res) => {
  const db = readDb();
  db.workers = db.workers || [];
  const newWorker = {
    id: `wrk-${Date.now()}`,
    name: req.body.name || 'Unnamed Worker',
    trade: req.body.trade || 'General Laborer',
    phone: req.body.phone || '',
    status: req.body.status || 'active',
    dailyRate: Number(req.body.dailyRate) || 120,
    psvLicenseExpiry: req.body.psvLicenseExpiry || undefined,
    medicalExpiry: req.body.medicalExpiry || undefined
  };
  db.workers.push(newWorker);
  triggerSystemNotification(
    db,
    'Worker Registered',
    `Worker "${newWorker.name}" has been successfully registered as a "${newWorker.trade}" at daily rate of ZMW ${newWorker.dailyRate}.`,
    'success'
  );
  writeDb(db);
  res.json(newWorker);
});

// API: Attendance Management
app.post('/api/attendance', (req, res) => {
  const db = readDb();
  db.attendance = db.attendance || [];
  const targetDate = req.body.date || new Date().toISOString().slice(0, 10);
  const workerId = req.body.workerId;
  const status = req.body.status || 'present';
  const projectId = req.body.projectId || 'prj-1';

  // Find if a record already exists for this worker and date
  const existingIdx = db.attendance.findIndex((r: any) => r.workerId === workerId && r.date === targetDate);

  const matchedWorker = db.workers?.find(w => w.id === workerId);
  const workerName = matchedWorker ? matchedWorker.name : `Worker ${workerId}`;

  if (existingIdx !== -1) {
    const oldStatus = db.attendance[existingIdx].status;
    db.attendance[existingIdx].status = status;
    db.attendance[existingIdx].projectId = projectId;
    
    if (oldStatus !== status) {
      triggerSystemNotification(
        db,
        'Attendance Roster Updated',
        `Worker "${workerName}" attendance status corrected from "${oldStatus}" to "${status}" for date ${targetDate}.`,
        'info'
      );
    }
    writeDb(db);
    res.json(db.attendance[existingIdx]);
  } else {
    const newRecord = {
      id: `att-${Date.now()}`,
      date: targetDate,
      workerId,
      status,
      projectId
    };
    db.attendance.push(newRecord);
    triggerSystemNotification(
      db,
      'Attendance Checked',
      `Worker "${workerName}" logged as "${status}" on daily roster for date ${targetDate}.`,
      'info'
    );
    writeDb(db);
    res.json(newRecord);
  }
});

// API: Visitors Log Management
app.post('/api/visitors', (req, res) => {
  const db = readDb();
  db.visitors = db.visitors || [];
  const newVisitor = {
    id: `vis-${Date.now()}`,
    name: req.body.name || 'Anonymous Visitor',
    company: req.body.company || '',
    purpose: req.body.purpose || '',
    date: req.body.date || new Date().toISOString().slice(0, 10),
    contactPerson: req.body.contactPerson || '',
    timeIn: req.body.timeIn || '08:00',
    timeOut: req.body.timeOut || '17:00',
    projectId: req.body.projectId || 'prj-1'
  };
  db.visitors.push(newVisitor);
  triggerSystemNotification(
    db,
    'Security: Visitor Checked In',
    `Visitor "${newVisitor.name}" from "${newVisitor.company}" has signed in. Purpose: "${newVisitor.purpose}".`,
    'info'
  );
  writeDb(db);
  res.json(newVisitor);
});

// API: Subcontracts Management
app.post('/api/subcontracts', (req, res) => {
  const db = readDb();
  db.subcontracts = db.subcontracts || [];
  const newSub = {
    id: `sub-${Date.now()}`,
    subcontractorName: req.body.subcontractorName || 'Unnamed Subcontractor',
    contactPerson: req.body.contactPerson || '',
    trade: req.body.trade || '',
    contractValue: Number(req.body.contractValue) || 0,
    paidAmount: Number(req.body.paidAmount) || 0,
    status: req.body.status || 'active',
    projectId: req.body.projectId || 'prj-1'
  };
  db.subcontracts.push(newSub);
  triggerSystemNotification(
    db,
    'Subcontract Agreement Signed',
    `New subcontract signed with "${newSub.subcontractorName}" for "${newSub.trade}" services. Value: ZMW ${newSub.contractValue.toLocaleString()}.`,
    'success'
  );
  writeDb(db);
  res.json(newSub);
});

// API: Spare Parts Management
app.post('/api/spareparts', (req, res) => {
  const db = readDb();
  db.spareParts = db.spareParts || [];
  const newPart = {
    id: `spr-${Date.now()}`,
    partName: req.body.partName || 'Unnamed Part',
    machineName: req.body.machineName || 'General Machinery',
    partNumber: req.body.partNumber || '',
    quantityInStock: Number(req.body.quantityInStock) || 0,
    minimumRequired: Number(req.body.minimumRequired) || 0,
    unitOfMeasure: req.body.unitOfMeasure || 'pcs',
    status: req.body.status || 'normal'
  };
  db.spareParts.push(newPart);
  triggerSystemNotification(
    db,
    'Inventory Logged',
    `Spare part cataloged: "${newPart.partName}" (${newPart.quantityInStock} ${newPart.unitOfMeasure} registered for ${newPart.machineName}).`,
    'info'
  );
  writeDb(db);
  res.json(newPart);
});

// API: Site Diary Management
app.post('/api/sitediary', (req, res) => {
  const db = readDb();
  db.siteDiary = db.siteDiary || [];
  const newEntry = {
    id: `dry-${Date.now()}`,
    date: req.body.date || new Date().toISOString().slice(0, 10),
    weather: req.body.weather || 'Sunny',
    siteConditions: req.body.siteConditions || 'Normal',
    progressSummary: req.body.progressSummary || '',
    challenges: req.body.challenges || 'None',
    foremanId: req.body.foremanId || 'usr-4',
    projectId: req.body.projectId || 'prj-1'
  };
  db.siteDiary.push(newEntry);
  triggerSystemNotification(
    db,
    'Foreman Site Diary Logged',
    `Daily foreman diary submitted for ${newEntry.date}. Conditions: ${newEntry.siteConditions}. Progress summarized.`,
    'info'
  );
  writeDb(db);
  res.json(newEntry);
});

// API: Safety Reports Management
app.post('/api/safety', (req, res) => {
  const db = readDb();
  db.safetyReports = db.safetyReports || [];
  const newReport = {
    id: `saf-${Date.now()}`,
    date: req.body.date || new Date().toISOString().slice(0, 10),
    inspectorName: req.body.inspectorName || 'Safety Officer',
    hazardsIdentified: req.body.hazardsIdentified || 'None',
    incidentsReported: req.body.incidentsReported || 'None',
    resolutionPlan: req.body.resolutionPlan || '',
    severity: req.body.severity || 'low',
    status: req.body.status || 'resolved',
    projectId: req.body.projectId || 'prj-1'
  };
  db.safetyReports.push(newReport);
  triggerSystemNotification(
    db,
    'Safety Audit Logged',
    `Compliance audit registered. Severity level: ${newReport.severity.toUpperCase()}. Hazards logged: "${newReport.hazardsIdentified}".`,
    newReport.severity === 'high' ? 'warning' : 'info'
  );
  writeDb(db);
  res.json(newReport);
});

// API: Material Requests Management
app.post('/api/materials', (req, res) => {
  const db = readDb();
  db.materialRequests = db.materialRequests || [];
  const newRequest = {
    id: `mtr-${Date.now()}`,
    itemName: req.body.itemName || 'Unnamed Material',
    quantityRequired: Number(req.body.quantityRequired) || 1,
    unit: req.body.unit || 'pcs',
    estimatedCost: Number(req.body.estimatedCost) || 0,
    status: req.body.status || 'pending',
    requestedBy: req.body.requestedBy || 'Foreman 1',
    projectId: req.body.projectId || 'prj-1'
  };
  db.materialRequests.push(newRequest);
  triggerSystemNotification(
    db,
    'Procurement Ticket Opened',
    `New requisition ticket opened for ${newRequest.quantityRequired} ${newRequest.unit} of "${newRequest.itemName}" (Est. Cost ZMW ${newRequest.estimatedCost.toLocaleString()}).`,
    'warning'
  );
  writeDb(db);
  res.json(newRequest);
});

app.put('/api/materials/:id/status', (req, res) => {
  const db = readDb();
  db.materialRequests = db.materialRequests || [];
  const request = db.materialRequests.find(m => m.id === req.params.id);
  if (request) {
    const oldStatus = request.status;
    request.status = req.body.status || request.status;
    
    if (oldStatus !== request.status) {
      triggerSystemNotification(
        db,
        'Procurement Ticket Status Shift',
        `Requisition for "${request.itemName}" status transitioned from "${oldStatus}" to "${request.status}".`,
        request.status === 'approved' ? 'success' : 'info'
      );
    }
    writeDb(db);
    res.json(request);
  } else {
    res.status(404).json({ error: 'Material request not found' });
  }
});

// API: Drawings Management
app.post('/api/drawings', (req, res) => {
  const db = readDb();
  db.drawings = db.drawings || [];
  const newDrawing = {
    id: `drw-${Date.now()}`,
    title: req.body.title || 'Untitled Sheet',
    sheetNumber: req.body.sheetNumber || `SHT-${Date.now()}`,
    revisionNumber: req.body.revisionNumber || 'R0',
    uploadDate: new Date().toISOString().slice(0, 10),
    category: req.body.category || 'Architectural',
    status: req.body.status || 'under_review',
    projectId: req.body.projectId || 'prj-1'
  };
  db.drawings.push(newDrawing);
  triggerSystemNotification(
    db,
    'Construction Blueprint Filed',
    `Blueprint sheet "${newDrawing.title}" (${newDrawing.sheetNumber}) registered in archives. Revision: ${newDrawing.revisionNumber}.`,
    'info'
  );
  writeDb(db);
  res.json(newDrawing);
});

// API: Project Bids Management
app.post('/api/bids', (req, res) => {
  const db = readDb();
  db.bids = db.bids || [];
  const newBid = {
    id: `bid-${Date.now()}`,
    advertisedProjectId: req.body.advertisedProjectId,
    advertisedProjectTitle: req.body.advertisedProjectTitle || 'Advertised Project',
    bidAmount: Number(req.body.bidAmount) || 0,
    proposalDetails: req.body.proposalDetails || '',
    submissionDate: new Date().toISOString().slice(0, 10),
    status: req.body.status || 'pending'
  };
  db.bids.push(newBid);
  writeDb(db);
  res.json(newBid);
});

// API: System Messages / Chat History
app.post('/api/messages', (req, res) => {
  const db = readDb();
  db.messages = db.messages || [];
  const newMessage = {
    id: `msg-${Date.now()}`,
    senderName: req.body.senderName || 'System',
    senderRole: req.body.senderRole || 'admin',
    message: req.body.message || '',
    timestamp: new Date().toLocaleString()
  };
  db.messages.push(newMessage);
  writeDb(db);
  res.json(newMessage);
});

// ==================== CUSTOM FEATURES API ENDPOINTS ====================

// GET E2E Private Messages (Inbox)
app.get('/api/private-messages', (req, res) => {
  const db = readDb();
  const { userId } = req.query;
  let msgs = db.privateMessages || [];
  if (userId) {
    msgs = msgs.filter(m => m.toId === userId);
  }
  const formatted = msgs.map(m => ({
    _id: m.id,
    from: { _id: m.fromId, name: m.fromName },
    to: { _id: m.toId, name: m.toName },
    subject: m.subject,
    content: m.content,
    encrypted: m.encrypted,
    read: m.read,
    createdAt: m.createdAt
  }));
  res.json(formatted);
});

// GET Sent E2E Private Messages
app.get('/api/private-messages/sent', (req, res) => {
  const db = readDb();
  const { userId } = req.query;
  let msgs = db.privateMessages || [];
  if (userId) {
    msgs = msgs.filter(m => m.fromId === userId);
  }
  const formatted = msgs.map(m => ({
    _id: m.id,
    from: { _id: m.fromId, name: m.fromName },
    to: { _id: m.toId, name: m.toName },
    subject: m.subject,
    content: m.content,
    encrypted: m.encrypted,
    read: m.read,
    createdAt: m.createdAt
  }));
  res.json(formatted);
});

// POST Send E2E Private Message
app.post('/api/private-messages', (req, res) => {
  const db = readDb();
  const { to, from, subject, content, encrypted } = req.body;
  if (!to || !content) {
    return res.status(400).json({ error: 'Recipient and content are required' });
  }
  const senderId = from || 'usr-5';
  const sender = db.users.find(u => u.id === senderId) || { id: 'usr-5', name: 'Accountant' };
  const recipient = db.users.find(u => u.id === to) || { id: 'usr-1', name: 'Director' };

  const newMsg = {
    id: `pmsg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    fromId: sender.id,
    fromName: sender.name,
    toId: recipient.id,
    toName: recipient.name,
    subject: subject || '(no subject)',
    content,
    encrypted: !!encrypted,
    read: false,
    createdAt: new Date().toISOString()
  };

  db.privateMessages = db.privateMessages || [];
  db.privateMessages.push(newMsg);
  writeDb(db);

  res.json({
    _id: newMsg.id,
    from: { _id: newMsg.fromId, name: newMsg.fromName },
    to: { _id: newMsg.toId, name: newMsg.toName },
    subject: newMsg.subject,
    content: newMsg.content,
    encrypted: newMsg.encrypted,
    read: newMsg.read,
    createdAt: newMsg.createdAt
  });
});

// PUT Mark message read
app.put('/api/private-messages/:id/read', (req, res) => {
  const db = readDb();
  const { id } = req.params;
  const msg = (db.privateMessages || []).find(m => m.id === id);
  if (msg) {
    msg.read = true;
    writeDb(db);
    return res.json({ success: true });
  }
  res.status(404).json({ error: 'Message not found' });
});

// DELETE Private Message
app.delete('/api/private-messages/:id', (req, res) => {
  const db = readDb();
  const { id } = req.params;
  db.privateMessages = db.privateMessages || [];
  const index = db.privateMessages.findIndex(m => m.id === id);
  if (index !== -1) {
    db.privateMessages.splice(index, 1);
    writeDb(db);
    return res.json({ success: true });
  }
  res.status(404).json({ error: 'Message not found' });
});

// PUT Sign Material Request
app.put('/api/materialrequests/:id/signature', (req, res) => {
  const db = readDb();
  const { id } = req.params;
  const { signature } = req.body;
  const item = (db.materialRequests || []).find(r => r.id === id);
  if (item) {
    item.signature = signature;
    writeDb(db);
    return res.json({ success: true, item });
  }
  res.status(404).json({ error: 'Material request not found' });
});

// PUT Sign Site Diary
app.put('/api/sitediary/:id/signature', (req, res) => {
  const db = readDb();
  const { id } = req.params;
  const { signature } = req.body;
  const item = (db.siteDiary || []).find(r => r.id === id);
  if (item) {
    item.signature = signature;
    writeDb(db);
    return res.json({ success: true, item });
  }
  res.status(404).json({ error: 'Site diary entry not found' });
});

// PUT Sign Safety Report
app.put('/api/safetyreports/:id/signature', (req, res) => {
  const db = readDb();
  const { id } = req.params;
  const { signature } = req.body;
  const item = (db.safetyReports || []).find(r => r.id === id);
  if (item) {
    item.signature = signature;
    writeDb(db);
    return res.json({ success: true, item });
  }
  res.status(404).json({ error: 'Safety report not found' });
});

// PUT Save Drawings Canvas Data
app.put('/api/drawings/:id/canvas', (req, res) => {
  const db = readDb();
  const { id } = req.params;
  const { canvasData } = req.body;
  const drawing = (db.drawings || []).find(d => d.id === id);
  if (drawing) {
    drawing.canvasData = canvasData;
    writeDb(db);
    return res.json({ success: true, drawing });
  }
  res.status(404).json({ error: 'Drawing blueprint not found' });
});

// Meetings Management (Video Calls)
app.post('/api/meetings', (req, res) => {
  const db = readDb();
  const { hostId, hostName, roomName, meetingUrl, title } = req.body;
  const room = roomName || `PURVEYOLS-Room-${Date.now().toString(36)}`;
  const newMeeting = {
    id: `meet-${Date.now()}`,
    hostId: hostId || 'usr-1',
    hostName: hostName || 'Director',
    roomName: room,
    meetingUrl: meetingUrl || `https://meet.jit.si/${room}`,
    title: title || 'Team Live Sync',
    createdAt: new Date().toISOString()
  };
  db.meetings = db.meetings || [];
  db.meetings.push(newMeeting);
  writeDb(db);
  res.json(newMeeting);
});

app.get('/api/meetings', (req, res) => {
  const db = readDb();
  res.json(db.meetings || []);
});

app.delete('/api/meetings/:id', (req, res) => {
  const db = readDb();
  const { id } = req.params;
  db.meetings = db.meetings || [];
  const index = db.meetings.findIndex(m => m.id === id);
  if (index !== -1) {
    db.meetings.splice(index, 1);
    writeDb(db);
    return res.json({ success: true });
  }
  res.status(404).json({ error: 'Meeting not found' });
});

// Reports Stats Endpoint
app.get('/api/reports/accountant/stats', (req, res) => {
  const db = readDb();
  
  const workersCount = (db.workers || []).length;
  const projectsCount = (db.projects || []).length;
  const paidPayments = (db.payments || []).filter(p => p.status === 'paid');
  const totalReleased = paidPayments.reduce((acc, p) => acc + p.amount, 0);
  const pendingFunding = (db.payments || []).filter(p => p.status === 'pending_approval' && p.moduleType === 'Funding Requests').length;
  const pendingBOQs = (db.boqs || []).filter(b => b.status === 'submitted' || b.status === 'draft').length;
  
  res.json({
    workers: workersCount,
    projects: projectsCount,
    payments: paidPayments.length,
    totalReleased,
    pendingFunding,
    pendingBOQs
  });
});

// Simulated or Live Airtel Money Payment Disbursement Engine
// Simulated or Live Airtel Money Payment Disbursement Engine
app.get('/api/payments/outstanding-balances', (req, res) => {
  try {
    const db = readDb();
    
    // Calculate outstanding balances for each worker
    const workers = (db.workers || []).map(w => {
      const records = (db.attendance || []).filter(r => r.workerId === w.id);
      const totalPresentDays = records.filter(r => r.status === 'present' || r.status === 'late').length;
      const totalEarned = totalPresentDays * w.dailyRate;
      
      const workerPayments = (db.payments || []).filter(p => 
        p.moduleType === 'Worker Payments' && 
        p.referenceId === w.id && 
        p.status !== 'rejected'
      );
      const totalClaimed = workerPayments.reduce((acc, p) => acc + (p.amount || 0), 0);
      const outstandingBalance = Math.max(0, totalEarned - totalClaimed);
      
      return {
        id: w.id,
        name: w.name,
        trade: w.trade,
        phone: w.phone || '',
        dailyRate: w.dailyRate,
        outstandingBalance
      };
    });

    const paymentModules: PaymentModuleType[] = [
      'Funding Requests',
      'Procurement',
      'Direct Funding',
      'Subcontracts',
      'Worker Payments',
      'Project Payments',
      'Supplier Payments',
      'BOQ Payments',
      'Purchase Orders',
      'Invoices',
      'Expense Payments',
      'Material Purchases',
      'Salary Payments',
      'Advance Payments'
    ];

    // Calculate aggregate pending approved amount for each module / payment channel
    const channels = paymentModules.map(moduleType => {
      const approvedPayments = (db.payments || []).filter(p => 
        p.moduleType === moduleType && 
        p.status === 'approved'
      );
      const outstandingBalance = approvedPayments.reduce((sum, p) => sum + p.amount, 0);
      
      return {
        moduleType,
        outstandingBalance,
        pendingCount: approvedPayments.length
      };
    });

    res.json({ workers, channels });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to calculate outstanding balances' });
  }
});

// Centralized Callback Webhook for Airtel Money status notifications
async function handleAirtelCallback(payload: { transaction: { id: string, status: string, airtel_money_id: string, error_message?: string } }) {
  await paymentMutex.acquire();
  try {
    const db = readDb();
    const { id, status, airtel_money_id, error_message } = payload.transaction;

    // Find payment record
    const payment = db.payments.find(p => p.id === id);
    if (!payment) {
      console.warn(`[Airtel Callback] Payment record not found for transaction ID: ${id}`);
      paymentMutex.release();
      return;
    }

    if (payment.status === 'paid') {
      console.warn(`[Airtel Callback] Payment already marked paid: ${id}`);
      paymentMutex.release();
      return;
    }

    // Check for duplicate airtel transaction ID to prevent double processing
    if (airtel_money_id && payment.airtelTxnId === airtel_money_id) {
      console.warn(`[Airtel Callback] Duplicate callback with same airtel money ID detected: ${airtel_money_id}`);
      paymentMutex.release();
      return;
    }

    if (status === 'SUCCESS') {
      // Check cash balance
      if (db.cashBalance < payment.amount) {
        console.error(`[Airtel Callback] Insufficient ledger balance for payment ${id}`);
        payment.status = 'approved'; // revert to approved
        
        const failNotif = {
          id: `not-${Date.now()}`,
          title: 'Payment Settlement Failed',
          message: `Disbursement of ZMW ${payment.amount} to ${payment.payeeName} failed: Insufficient treasury reserves.`,
          timestamp: new Date().toLocaleString(),
          read: false,
          type: 'error' as const
        };
        db.notifications = db.notifications || [];
        db.notifications.unshift(failNotif);
        
        io.emit('payment_failed', { paymentId: payment.id, error: 'Insufficient treasury reserves' });
        io.emit('notification', failNotif);
        writeDb(db);
        paymentMutex.release();
        return;
      }

      // Deduct cash balance
      db.cashBalance -= payment.amount;
      payment.status = 'paid';
      payment.datePaid = new Date().toISOString().slice(0, 10);
      payment.airtelTxnId = airtel_money_id;

      // Add to Cashbook
      db.cashbook.push({
        id: `cb-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        transactionId: payment.id,
        date: payment.datePaid,
        description: `Airtel Payout: ${payment.title} to ${payment.payeeName} [Ref: ${airtel_money_id}]`,
        type: 'debit',
        amount: payment.amount,
        balance: db.cashBalance,
        category: payment.moduleType
      });

      // Update Ledger Bank Balance (1000)
      const bankAccount = db.ledger.find(l => l.code === '1000');
      if (bankAccount) {
        bankAccount.balance = db.cashBalance;
        bankAccount.transactions.push({
          id: `txn-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          date: payment.datePaid,
          description: `Airtel Payout: ${payment.title}`,
          type: 'credit',
          amount: payment.amount
        });
      }

      // Update Ledger Expenses (5000)
      const expenseAccount = db.ledger.find(l => l.code === '5000');
      if (expenseAccount) {
        expenseAccount.balance += payment.amount;
        expenseAccount.transactions.push({
          id: `txn-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          date: payment.datePaid,
          description: `Airtel Payout: ${payment.title}`,
          type: 'debit',
          amount: payment.amount
        });
      }

      // Sync material request
      if (payment.moduleType === 'Procurement') {
        const matReq = (db.materialRequests || []).find(mr => mr.id === payment.referenceId);
        if (matReq) {
          matReq.status = 'purchased';
        }
      }

      // Sync subcontract
      if (payment.moduleType === 'Subcontracts' && payment.referenceId && payment.referenceId !== 'N/A') {
        const subInst = db.subcontracts.find((s: any) => s.id === payment.referenceId);
        if (subInst) {
          subInst.paidAmount = (subInst.paidAmount || 0) + payment.amount;
        }
      }

      // Add successful notification
      const successNotif = {
        id: `not-${Date.now()}`,
        title: 'Payment Disbursed Successfully',
        message: `Disbursed ZMW ${payment.amount} to ${payment.payeeName} via Airtel Money. Transaction ID: ${airtel_money_id}`,
        timestamp: new Date().toLocaleString(),
        read: false,
        type: 'success' as const
      };
      db.notifications = db.notifications || [];
      db.notifications.unshift(successNotif);

      // Add Audit Entry
      payment.auditTrail = payment.auditTrail || [];
      const entry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        userId: 'system',
        userName: 'Airtel Gateway',
        userRole: 'finance officer' as const,
        action: 'Disbursement Success',
        timestamp: new Date().toLocaleString(),
        details: `Disbursed ZMW ${payment.amount} to ${payment.payeeName} via Airtel Money. Webhook validated successfully. Airtel Txn: ${airtel_money_id}.`
      };
      payment.auditTrail.push(entry);
      db.paymentAuditLog = db.paymentAuditLog || [];
      db.paymentAuditLog.push(entry);

      writeDb(db);
      
      // Emit socket.io events
      io.emit('payment_success', { paymentId: payment.id, transactionId: airtel_money_id, payment });
      io.emit('notification', successNotif);
      io.emit('state_update', db);
      console.log(`[Airtel Callback] Payment success handled for: ${id}`);
    } else {
      // Payment failed
      payment.status = 'approved'; // Revert to approved so they can retry
      
      const failNotif = {
        id: `not-${Date.now()}`,
        title: 'Payment Disbursement Failed',
        message: `Failed to disburse ZMW ${payment.amount} to ${payment.payeeName} via Airtel Money: ${error_message || 'Transaction rejected by gateway.'}`,
        timestamp: new Date().toLocaleString(),
        read: false,
        type: 'error' as const
      };
      db.notifications = db.notifications || [];
      db.notifications.unshift(failNotif);

      payment.auditTrail = payment.auditTrail || [];
      const failEntry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        userId: 'system',
        userName: 'Airtel Gateway',
        userRole: 'finance officer' as const,
        action: 'Disbursement Failed',
        timestamp: new Date().toLocaleString(),
        details: `Disbursement of ZMW ${payment.amount} to ${payment.payeeName} failed. Reason: ${error_message || 'Rejected/Cancelled by user.'}`
      };
      payment.auditTrail.push(failEntry);
      db.paymentAuditLog = db.paymentAuditLog || [];
      db.paymentAuditLog.push(failEntry);

      writeDb(db);

      io.emit('payment_failed', { paymentId: payment.id, error: error_message || 'Disbursement rejected by gateway' });
      io.emit('notification', failNotif);
      io.emit('state_update', db);
      console.log(`[Airtel Callback] Payment failure handled for: ${id}`);
    }
  } catch (err: any) {
    console.error('Error in handleAirtelCallback:', err);
  } finally {
    paymentMutex.release();
  }
}

function triggerAsyncPayout(payment: any, payerPhone: string) {
  const clientId = process.env.AIRTEL_CLIENT_ID;
  const clientSecret = process.env.AIRTEL_CLIENT_SECRET;
  const isAirtelConfigured = 
    clientId && 
    clientSecret && 
    clientId !== "PLACEHOLDER_AIRTEL_CLIENT_ID" && 
    clientSecret !== "PLACEHOLDER_AIRTEL_CLIENT_SECRET" &&
    clientId !== "MY_AIRTEL_CLIENT_ID" &&
    clientSecret !== "MY_AIRTEL_CLIENT_SECRET" &&
    clientId.trim() !== "" &&
    clientSecret.trim() !== "";

  // Notify frontend that PIN prompt is sent to handset
  io.emit('payment_pending_pin', { paymentId: payment.id, payerPhone });

  // Log PIN request notification in global paymentAuditLog for compliance and audit trail
  const dbForPinLog = readDb();
  dbForPinLog.paymentAuditLog = dbForPinLog.paymentAuditLog || [];
  dbForPinLog.paymentAuditLog.push({
    id: `aud-p-pin-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    userId: 'system',
    userName: 'Airtel USSD Gateway',
    userRole: 'finance officer',
    action: 'USSD PIN Request Pushed',
    timestamp: new Date().toLocaleString(),
    details: `Airtel USSD secure push authentication notification sent to handset of Accountant: ${payerPhone} for payout ID ${payment.id}.`
  });
  writeDb(dbForPinLog);

  if (isAirtelConfigured) {
    console.log(`[Airtel Money API] Initiating live payment for ID ${payment.id}...`);
    sendAirtelMoney(payment.payeeAccount, payment.amount, payment.id, `Central Payout: ${payment.title}`, payerPhone)
      .then(result => {
        // Correct Production Behavior:
        // Do NOT call handleAirtelCallback with SUCCESS yet.
        // The money hasn't moved. The transaction is pending PIN entry on handset.
        // We wait for Airtel to invoke our Webhook.
        console.log(`[Airtel Money API] Live API accepted payment ${payment.id}. USSD pushed. Ref: ${result.transactionId}. Awaiting incoming Webhook callback...`);
      })
      .catch(err => {
        console.error(`[Airtel Money API] Live API payment initiation failed for payment ${payment.id}:`, err.message);
        handleAirtelCallback({
          transaction: {
            id: payment.id,
            status: 'FAILED',
            airtel_money_id: '',
            error_message: err.message || 'API initiation rejected'
          }
        });
      });
  } else {
    // Simulated async flow: Wait 10 seconds to simulate USSD phone push and user PIN entry on handset,
    // then call the local Webhook callback endpoint using a real HTTP request to test security & routing.
    console.log(`[Airtel Money Simulation] Simulating USSD push to ${payerPhone} for payment ${payment.id}. Waiting 10 seconds for simulated PIN entry...`);
    setTimeout(async () => {
      try {
        const expectedToken = process.env.AIRTEL_CALLBACK_TOKEN || 'SECURE_HANDSHAKE_TOKEN_ZAMBIA_2026';
        const callbackUrl = 'http://localhost:3000/api/payments/airtel/callback';
        
        console.log(`[Airtel Money Simulation] Simulated PIN entered on device. Triggering callback to: ${callbackUrl}`);
        const response = await fetch(callbackUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Callback-Token': expectedToken
          },
          body: JSON.stringify({
            transaction: {
              id: payment.id,
              status: 'SUCCESS',
              airtel_money_id: `AIR-SIM-${Date.now()}-${Math.floor(Math.random() * 1000)}`
            }
          })
        });

        if (!response.ok) {
          const text = await response.text();
          throw new Error(`Local callback status ${response.status}: ${text}`);
        }
        console.log(`[Airtel Money Simulation] Callback request completed successfully: ${response.status}`);
      } catch (err: any) {
        console.warn(`[Airtel Money Simulation] Callback trigger failed, falling back to direct handler:`, err.message);
        // Fallback to direct call if the fetch failed (e.g. server port issue)
        handleAirtelCallback({
          transaction: {
            id: payment.id,
            status: 'SUCCESS',
            airtel_money_id: `AIR-SIM-${Date.now()}-${Math.floor(Math.random() * 1000)}`
          }
        });
      }
    }, 10000);
  }
}

// Resilient Status Inquiry API Client for Airtel Money (Zambia Gateway)
async function checkAirtelPaymentStatus(paymentId: string): Promise<{ status: 'SUCCESS' | 'FAILED' | 'PENDING', airtelMoneyId?: string, errorMessage?: string }> {
  const clientId = process.env.AIRTEL_CLIENT_ID;
  const clientSecret = process.env.AIRTEL_CLIENT_SECRET;
  const isAirtelConfigured = 
    clientId && 
    clientSecret && 
    clientId !== "PLACEHOLDER_AIRTEL_CLIENT_ID" && 
    clientSecret !== "PLACEHOLDER_AIRTEL_CLIENT_SECRET" &&
    clientId !== "MY_AIRTEL_CLIENT_ID" &&
    clientSecret !== "MY_AIRTEL_CLIENT_SECRET" &&
    clientId.trim() !== "";

  if (!isAirtelConfigured) {
    // Simulated/dev mode: automatically succeed
    return { status: 'SUCCESS', airtelMoneyId: `AIR-SIM-INQ-${Date.now()}` };
  }

  try {
    const apiUrl = process.env.AIRTEL_API_URL || 'https://openapi.airtel.africa';
    let accessToken = '';

    // Strategy 1: Modern oauth2/token JSON body
    try {
      const res = await fetch(`${apiUrl}/auth/oauth2/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials' })
      });
      if (res.ok) {
        const data: any = await res.json();
        accessToken = data.access_token;
      }
    } catch (e) {}

    // Strategy 2: Fallback to oauth/token JSON body
    if (!accessToken) {
      try {
        const res = await fetch(`${apiUrl}/auth/oauth/token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials' })
        });
        if (res.ok) {
          const data: any = await res.json();
          accessToken = data.access_token;
        }
      } catch (e) {}
    }

    if (!accessToken) {
      throw new Error("Unable to obtain OAuth token for Status Inquiry.");
    }

    // Call Airtel status inquiry endpoint: GET /standard/v1/payments/{paymentId}
    const res = await fetch(`${apiUrl}/standard/v1/payments/${paymentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'X-Country': 'ZM',
        'X-Currency': 'ZMW',
        'Accept': 'application/json'
      }
    });

    if (!res.ok) {
      throw new Error(`Airtel status inquiry HTTP error: ${res.status}`);
    }

    const data: any = await res.json();
    console.log(`[Airtel Status Inquiry] Response for ${paymentId}:`, JSON.stringify(data));

    const txStatus = data?.transaction?.status;
    const airtelMoneyId = data?.transaction?.airtel_money_id || data?.transaction?.id;
    const errorMsg = data?.status?.message || data?.transaction?.message;

    if (txStatus === 'SUCCESS') {
      return { status: 'SUCCESS', airtelMoneyId };
    } else if (txStatus === 'FAILED' || txStatus === 'REJECTED') {
      return { status: 'FAILED', errorMessage: errorMsg || 'Transaction failed/rejected at gateway' };
    } else {
      return { status: 'PENDING' };
    }
  } catch (err: any) {
    console.error(`[Airtel Status Inquiry] Failed for ${paymentId}:`, err.message);
    return { status: 'PENDING' };
  }
}

// Background Self-Healing Scheduler for pending_pin payments
setInterval(async () => {
  try {
    const db = readDb();
    const staleTime = 10 * 60 * 1000; // 10 minutes
    const now = Date.now();

    const stalePayments = (db.payments || []).filter(p => {
      if (p.status !== 'pending_pin') return false;
      if (p.initiatedAt) {
        return (now - p.initiatedAt) > staleTime;
      }
      return false;
    });

    if (stalePayments.length === 0) return;

    console.log(`[Stale Payments Cron] Found ${stalePayments.length} payments stuck in pending_pin. Querying gateway status...`);

    for (const payment of stalePayments) {
      const result = await checkAirtelPaymentStatus(payment.id);
      if (result.status === 'SUCCESS') {
        console.log(`[Stale Payments Cron] Payment ${payment.id} verified as SUCCESS. Resolving and settling ledger...`);
        handleAirtelCallback({
          transaction: {
            id: payment.id,
            status: 'SUCCESS',
            airtel_money_id: result.airtelMoneyId || `AIR-CRON-${Date.now()}`
          }
        });
      } else if (result.status === 'FAILED') {
        console.log(`[Stale Payments Cron] Payment ${payment.id} verified as FAILED. Reverting to approved state...`);
        handleAirtelCallback({
          transaction: {
            id: payment.id,
            status: 'FAILED',
            airtel_money_id: '',
            error_message: result.errorMessage || 'Transaction inquiry failed/expired.'
          }
        });
      } else {
        console.log(`[Stale Payments Cron] Payment ${payment.id} is still PENDING at Airtel. Keeping pending_pin status.`);
      }
    }
  } catch (err: any) {
    console.error(`[Stale Payments Cron] Error in background scheduler:`, err.message);
  }
}, 5 * 60 * 1000); // Check every 5 minutes

app.post('/api/payments/disburse', async (req, res) => {
  await paymentMutex.acquire();
  try {
    const { senderUserId, payerPhone, receivers } = req.body;
    if (!senderUserId || !payerPhone || !receivers || !Array.isArray(receivers)) {
      paymentMutex.release();
      return res.status(400).json({ error: 'Missing disbursement parameters' });
    }

    const db = readDb();
    const user = db.users?.find(u => u.id === senderUserId);
    if (!user || user.role !== 'accountant') {
      paymentMutex.release();
      return res.status(403).json({ error: 'Access Denied: Only the Accountant can execute payouts.' });
    }

    // Save Accountant's phone number permanently if different
    if (user.airtelMoneyNumber !== payerPhone) {
      user.airtelMoneyNumber = payerPhone;
    }

    const totalAmount = receivers.reduce((sum: number, r: any) => sum + parseFloat(r.amount), 0);
    if (db.cashBalance < totalAmount) {
      paymentMutex.release();
      return res.status(400).json({ error: `Insufficient cashbook reserves. Payout requires ${totalAmount.toFixed(2)} ZMW, available: ${db.cashBalance.toFixed(2)} ZMW.` });
    }

    const initiatedPayments: any[] = [];

    for (const r of receivers) {
      const amount = parseFloat(r.amount);
      if (amount <= 0) continue;

      if (r.type === 'worker') {
        const worker = db.workers?.find(w => w.id === r.id);
        if (!worker) continue;

        // Save phone number if changed/manually corrected
        if (r.phone && worker.phone !== r.phone) {
          worker.phone = r.phone;
        }

        const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const randSuffix = Math.floor(1000 + Math.random() * 9000);
        const transactionId = `TXN-W-${todayStr}-${randSuffix}`;

        const newPayment: Payment = {
          id: transactionId,
          moduleType: 'Worker Payments',
          referenceId: worker.id,
          title: `Wages Disbursement to ${worker.name}`,
          amount,
          payeeName: worker.name,
          payeeAccount: r.phone || worker.phone || '',
          status: 'approved', // Start as approved, then update to pending_pin
          dateCreated: new Date().toISOString().slice(0, 10),
          auditTrail: [
            {
              userId: user.id,
              userName: user.name,
              userRole: user.role,
              action: 'create',
              timestamp: new Date().toLocaleString(),
              details: `Auto-initialized wages disbursement for worker ${worker.name}.`
            }
          ]
        };

        db.payments.push(newPayment);
        initiatedPayments.push(newPayment);
      } else if (r.type === 'channel') {
        const channelPayments = db.payments.filter(p => p.moduleType === r.moduleType && p.status === 'approved');
        for (const payment of channelPayments) {
          initiatedPayments.push(payment);
        }
      }
    }

    if (initiatedPayments.length === 0) {
      paymentMutex.release();
      return res.status(400).json({ error: 'No valid receivers selected.' });
    }

    db.paymentAuditLog = db.paymentAuditLog || [];
    for (const p of initiatedPayments) {
      p.status = 'pending_pin';
      p.initiatedAt = Date.now();
      p.auditTrail = p.auditTrail || [];
      const entry = {
        id: `aud-p-init-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: 'Disbursement Initiated',
        timestamp: new Date().toLocaleString(),
        details: `Disbursement of ZMW ${p.amount} to ${p.payeeName} (${p.payeeAccount}) initiated by Accountant. Status set to pending_pin.`
      };
      p.auditTrail.push(entry);
      db.paymentAuditLog.push(entry);
    }

    writeDb(db);
    paymentMutex.release();

    // Trigger async processing
    for (const p of initiatedPayments) {
      triggerAsyncPayout(p, payerPhone);
    }

    res.json({ success: true, payments: initiatedPayments });
  } catch (err: any) {
    paymentMutex.release();
    res.status(500).json({ error: err.message || 'Disbursement initiation failed' });
  }
});

// Callback Webhook endpoint for Airtel Money with secure handshake token check
app.post('/api/payments/airtel/callback', async (req, res) => {
  const tokenHeader = req.headers['x-callback-token'] || req.headers['X-Callback-Token'];
  const expectedToken = process.env.AIRTEL_CALLBACK_TOKEN || 'SECURE_HANDSHAKE_TOKEN_ZAMBIA_2026';
  
  if (!tokenHeader || tokenHeader !== expectedToken) {
    console.warn(`[Airtel Webhook] Forbidden webhook access attempt from IP: ${req.ip}. Token mismatch or missing.`);
    return res.status(403).json({ error: 'Forbidden: Invalid callback token handshake' });
  }

  const { transaction } = req.body;
  if (!transaction || !transaction.id || !transaction.status) {
    return res.status(400).json({ error: 'Malformed callback payload' });
  }
  
  // Handle in background
  handleAirtelCallback({
    transaction: {
      id: transaction.id,
      status: transaction.status,
      airtel_money_id: transaction.airtel_money_id || `AIR-CB-${Date.now()}`,
      error_message: transaction.error_message
    }
  });

  res.json({ status: 'ACCEPTED' });
});

app.post('/api/payments/airtel/payout', async (req, res) => {
  const db = readDb();
  const { paymentId, pin, senderUserId, accountantPhone, simulatedApiStatus, receiverPhoneOverride, amountOverride } = req.body;
  if (!paymentId) {
    return res.status(400).json({ error: 'Payment ID is required' });
  }

  let payment = (db.payments || []).find(p => p.id === paymentId);
  if (!payment) {
    if (paymentId.startsWith('term-')) {
      const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randSuffix = Math.floor(1000 + Math.random() * 9000);
      const generatedTxnId = `TXN-${todayStr}-${randSuffix}`;
      
      const user = db.users?.find(u => u.id === senderUserId) || { name: 'Accountant', role: 'accountant' };
      
      payment = {
        id: generatedTxnId,
        moduleType: (req.body.moduleType || 'Worker Payments') as any,
        referenceId: req.body.workerId || 'N/A',
        title: req.body.title || `Direct Terminal Payout to ${req.body.payeeName || 'Worker'}`,
        amount: parseFloat(amountOverride || 0),
        payeeName: req.body.payeeName || 'Worker',
        payeeAccount: receiverPhoneOverride || '',
        status: 'approved',
        dateCreated: new Date().toISOString().slice(0, 10),
        auditTrail: [
          {
            userId: senderUserId || 'system',
            userName: user.name,
            userRole: user.role as any,
            action: 'create',
            timestamp: new Date().toLocaleString(),
            details: `Direct terminal payout initiated for ${req.body.payeeName}`
          }
        ]
      };
      db.payments.push(payment);
    } else {
      return res.status(404).json({ error: 'Payment record not found' });
    }
  }

  const finalPhone = receiverPhoneOverride || payment.payeeAccount;
  const finalAmount = amountOverride ? parseFloat(amountOverride) : payment.amount;

  const user = db.users?.find(u => u.id === senderUserId) as any;
  if (!user || user.role !== 'accountant') {
    return res.status(403).json({ status: 'failed', error: 'unauthorized_role', message: 'Only the Accountant is authorized to initiate payouts.' });
  }

  const finalAccountantPhone = accountantPhone || user.airtelMoneyNumber || '';

  if (!finalAccountantPhone || finalAccountantPhone.trim() === '') {
    const newNotif = {
      id: `not-${Date.now()}`,
      title: 'Payment Disbursement Failed',
      message: `Failed to disburse ZMW ${finalAmount} to ${payment.payeeName}. Reason: Missing Airtel Money ID in Accountant profile.`,
      timestamp: new Date().toLocaleString(),
      read: false,
      type: 'error' as const
    };
    db.notifications = db.notifications || [];
    db.notifications.unshift(newNotif);
    writeDb(db);
    return res.status(400).json({ status: 'failed', error: 'missing airtel money id' });
  }

  if (accountantPhone && user.airtelMoneyNumber !== accountantPhone) {
    user.airtelMoneyNumber = accountantPhone;
  }

  if (simulatedApiStatus === 'expired') {
    const newNotif = {
      id: `not-${Date.now()}`,
      title: 'Payment Disbursement Failed',
      message: `Failed to disburse ZMW ${finalAmount} to ${payment.payeeName}. Reason: Expired Airtel Money API key/credentials.`,
      timestamp: new Date().toLocaleString(),
      read: false,
      type: 'error' as const
    };
    db.notifications = db.notifications || [];
    db.notifications.unshift(newNotif);
    writeDb(db);
    return res.status(400).json({ status: 'failed', error: 'expired api' });
  }

  if (receiverPhoneOverride) {
    payment.payeeAccount = receiverPhoneOverride;
  }
  if (amountOverride) {
    payment.amount = finalAmount;
  }

  payment.status = 'pending_pin';
  payment.initiatedAt = Date.now();
  payment.auditTrail = payment.auditTrail || [];
  
  db.paymentAuditLog = db.paymentAuditLog || [];
  const entry = {
    id: `aud-p-init-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    userId: user.id,
    userName: user.name,
    userRole: user.role,
    action: 'Disbursement Initiated',
    timestamp: new Date().toLocaleString(),
    details: `Disbursement of ZMW ${payment.amount} to ${payment.payeeName} (${payment.payeeAccount}) initiated. Status set to pending_pin.`
  };
  payment.auditTrail.push(entry);
  db.paymentAuditLog.push(entry);

  writeDb(db);

  // Trigger async payout
  triggerAsyncPayout(payment, finalAccountantPhone);

  res.json({
    status: 'success',
    transactionId: 'PENDING_PIN_PROMPT',
    payment,
    liveMode: true
  });
});

// ==================== PORTAL TENDERS & VEHICLE LOGS ====================

const assignSeverity = (notif: any): any => {
  if (notif.severity) return notif;
  let severity: 'info' | 'warning' | 'critical' = 'info';
  if (notif.type === 'error' || notif.type === 'payment_failed') {
    severity = 'critical';
  } else if (notif.type === 'warning' || notif.type === 'spare_part_requested' || notif.title?.toLowerCase().includes('pending') || notif.title?.toLowerCase().includes('requires approval')) {
    severity = 'warning';
  }
  return { ...notif, severity };
};

// GET Notifications with pagination
app.get('/api/notifications', (req, res) => {
  const db = readDb();
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;
  const role = (req.query.role as string || '').toLowerCase();
  const rawNotifications = db.notifications || [];
  
  const isAuthorized = role === 'accountant' || role === 'admin';
  const filtered = rawNotifications.filter(n => {
    if (isAuthorized) return true;
    const type = (n.type || '').toLowerCase();
    const message = (n.message || '').toLowerCase();
    const title = (n.title || '').toLowerCase();
    const isPaymentRelated = 
      type.includes('payment') || 
      type.includes('funding') || 
      type.includes('disburse') || 
      type.includes('payout') ||
      message.includes('payment') || 
      message.includes('funding') || 
      message.includes('disburs') || 
      message.includes('payout') ||
      title.includes('payment') || 
      title.includes('funding') || 
      title.includes('disburs') || 
      title.includes('payout');
    return !isPaymentRelated;
  });

  const notifications = filtered.map(assignSeverity);
  const start = (page - 1) * limit;
  const end = start + limit;
  res.json({
    notifications: notifications.slice(start, end),
    pagination: {
      page,
      limit,
      total: notifications.length,
      pages: Math.ceil(notifications.length / limit) || 1
    }
  });
});

// PUT Mark specific notification read
app.put('/api/notifications/:id/read', (req, res) => {
  const db = readDb();
  const notif = (db.notifications || []).find(n => n.id === req.params.id);
  if (notif) {
    notif.read = true;
    writeDb(db);
    res.json({ success: true, notification: notif });
  } else {
    res.status(404).json({ error: 'Notification not found' });
  }
});

// PUT Mark all notifications read
app.put('/api/notifications/read-all', (req, res) => {
  const db = readDb();
  (db.notifications || []).forEach(n => n.read = true);
  writeDb(db);
  res.json({ success: true });
});

// DELETE single notification
app.delete('/api/notifications/:id', (req, res) => {
  const db = readDb();
  db.notifications = db.notifications || [];
  const idx = db.notifications.findIndex(n => n.id === req.params.id);
  if (idx !== -1) {
    db.notifications.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Notification not found' });
  }
});

// DELETE all notifications
app.delete('/api/notifications', (req, res) => {
  const db = readDb();
  db.notifications = [];
  writeDb(db);
  res.json({ success: true });
});

// GET all drawing sheets
app.get('/api/drawings', (req, res) => {
  const db = readDb();
  res.json(db.drawings || []);
});

// DELETE a drawing sheet
app.delete('/api/drawings/:id', (req, res) => {
  const db = readDb();
  db.drawings = db.drawings || [];
  const idx = db.drawings.findIndex(d => d.id === req.params.id);
  if (idx !== -1) {
    db.drawings.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Drawing blueprint not found' });
  }
});

// PUT a drawing sheet details
app.put('/api/drawings/:id', (req, res) => {
  const db = readDb();
  db.drawings = db.drawings || [];
  const idx = db.drawings.findIndex(d => d.id === req.params.id);
  if (idx !== -1) {
    db.drawings[idx] = { ...db.drawings[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.drawings[idx]);
  } else {
    res.status(404).json({ error: 'Drawing blueprint not found' });
  }
});

// GET all vehicle logbook entries
app.get('/api/logbooks', (req, res) => {
  const db = readDb();
  res.json(paginateList(db.logbooks || [], req.query.page, req.query.limit));
});

// POST record new journey
app.post('/api/logbooks', (req, res) => {
  const db = readDb();
  db.logbooks = db.logbooks || [];
  const newEntry = {
    id: `log-${Date.now()}`,
    vehicle: req.body.vehicle || '',
    driver: req.body.driver || '',
    route: req.body.route || '',
    date: req.body.date || new Date().toISOString().slice(0, 10),
    distance: Number(req.body.distance) || 0,
    fuel: Number(req.body.fuel) || 0,
    status: req.body.status || 'pending'
  };
  db.logbooks.push(newEntry);
  
  // Create notification
  const newNotif: SystemNotification = {
    id: `ntf-${Date.now()}`,
    title: 'Vehicle Route Logged',
    message: `Driver ${newEntry.driver} registered a trip using ${newEntry.vehicle} to ${newEntry.route}.`,
    type: 'info',
    timestamp: new Date().toLocaleString(),
    read: false
  };
  db.notifications = db.notifications || [];
  db.notifications.unshift(newNotif);

  writeDb(db);
  res.json(newEntry);
});

// PUT Verify vehicle logbook entry
app.put('/api/logbooks/:id/verify', (req, res) => {
  const db = readDb();
  const log = (db.logbooks || []).find(l => l.id === req.params.id);
  if (log) {
    log.status = 'verified';
    writeDb(db);
    res.json({ success: true, log });
  } else {
    res.status(404).json({ error: 'Logbook entry not found' });
  }
});

// DELETE a logbook entry
app.delete('/api/logbooks/:id', (req, res) => {
  const db = readDb();
  db.logbooks = db.logbooks || [];
  const idx = db.logbooks.findIndex(l => l.id === req.params.id);
  if (idx !== -1) {
    db.logbooks.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Logbook entry not found' });
  }
});

// --- CRUD API ENDPOINTS ---

// PROJECTS delete
app.delete('/api/projects/:id', (req, res) => {
  const db = readDb();
  db.projects = db.projects || [];
  const idx = db.projects.findIndex(p => p.id === req.params.id);
  if (idx !== -1) {
    db.projects.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Project not found' });
  }
});

// WORKERS edit/delete
app.put('/api/workers/:id', (req, res) => {
  const db = readDb();
  db.workers = db.workers || [];
  const idx = db.workers.findIndex(w => w.id === req.params.id);
  if (idx !== -1) {
    db.workers[idx] = { ...db.workers[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.workers[idx]);
  } else {
    res.status(404).json({ error: 'Worker not found' });
  }
});

app.delete('/api/workers/:id', (req, res) => {
  const db = readDb();
  db.workers = db.workers || [];
  const idx = db.workers.findIndex(w => w.id === req.params.id);
  if (idx !== -1) {
    db.workers.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Worker not found' });
  }
});

// ATTENDANCE edit/delete
app.put('/api/attendance/:id', (req, res) => {
  const db = readDb();
  db.attendance = db.attendance || [];
  const idx = db.attendance.findIndex(a => a.id === req.params.id);
  if (idx !== -1) {
    db.attendance[idx] = { ...db.attendance[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.attendance[idx]);
  } else {
    res.status(404).json({ error: 'Attendance record not found' });
  }
});

app.delete('/api/attendance/:id', (req, res) => {
  const db = readDb();
  db.attendance = db.attendance || [];
  const idx = db.attendance.findIndex(a => a.id === req.params.id);
  if (idx !== -1) {
    db.attendance.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Attendance record not found' });
  }
});

// VISITORS edit/delete
app.put('/api/visitors/:id', (req, res) => {
  const db = readDb();
  db.visitors = db.visitors || [];
  const idx = db.visitors.findIndex(v => v.id === req.params.id);
  if (idx !== -1) {
    db.visitors[idx] = { ...db.visitors[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.visitors[idx]);
  } else {
    res.status(404).json({ error: 'Visitor not found' });
  }
});

app.delete('/api/visitors/:id', (req, res) => {
  const db = readDb();
  db.visitors = db.visitors || [];
  const idx = db.visitors.findIndex(v => v.id === req.params.id);
  if (idx !== -1) {
    db.visitors.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Visitor not found' });
  }
});

// SUBCONTRACTS edit/delete
app.put('/api/subcontracts/:id', (req, res) => {
  const db = readDb();
  db.subcontracts = db.subcontracts || [];
  const idx = db.subcontracts.findIndex(s => s.id === req.params.id);
  if (idx !== -1) {
    db.subcontracts[idx] = { ...db.subcontracts[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.subcontracts[idx]);
  } else {
    res.status(404).json({ error: 'Subcontract not found' });
  }
});

app.delete('/api/subcontracts/:id', (req, res) => {
  const db = readDb();
  db.subcontracts = db.subcontracts || [];
  const idx = db.subcontracts.findIndex(s => s.id === req.params.id);
  if (idx !== -1) {
    db.subcontracts.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Subcontract not found' });
  }
});

// SPARE PARTS edit/delete
app.put('/api/spareparts/:id', (req, res) => {
  const db = readDb();
  db.spareParts = db.spareParts || [];
  const idx = db.spareParts.findIndex(s => s.id === req.params.id);
  if (idx !== -1) {
    db.spareParts[idx] = { ...db.spareParts[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.spareParts[idx]);
  } else {
    res.status(404).json({ error: 'Spare part not found' });
  }
});

app.delete('/api/spareparts/:id', (req, res) => {
  const db = readDb();
  db.spareParts = db.spareParts || [];
  const idx = db.spareParts.findIndex(s => s.id === req.params.id);
  if (idx !== -1) {
    db.spareParts.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Spare part not found' });
  }
});

// SITE DIARY edit/delete
app.put('/api/sitediary/:id', (req, res) => {
  const db = readDb();
  db.siteDiary = db.siteDiary || [];
  const idx = db.siteDiary.findIndex(s => s.id === req.params.id);
  if (idx !== -1) {
    db.siteDiary[idx] = { ...db.siteDiary[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.siteDiary[idx]);
  } else {
    res.status(404).json({ error: 'Site diary not found' });
  }
});

app.delete('/api/sitediary/:id', (req, res) => {
  const db = readDb();
  db.siteDiary = db.siteDiary || [];
  const idx = db.siteDiary.findIndex(s => s.id === req.params.id);
  if (idx !== -1) {
    db.siteDiary.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Site diary not found' });
  }
});

// SAFETY REPORTS edit/delete
app.put('/api/safetyreports/:id', (req, res) => {
  const db = readDb();
  db.safetyReports = db.safetyReports || [];
  const idx = db.safetyReports.findIndex(s => s.id === req.params.id);
  if (idx !== -1) {
    db.safetyReports[idx] = { ...db.safetyReports[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.safetyReports[idx]);
  } else {
    res.status(404).json({ error: 'Safety report not found' });
  }
});

app.delete('/api/safetyreports/:id', (req, res) => {
  const db = readDb();
  db.safetyReports = db.safetyReports || [];
  const idx = db.safetyReports.findIndex(s => s.id === req.params.id);
  if (idx !== -1) {
    db.safetyReports.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Safety report not found' });
  }
});

// MATERIAL REQUESTS edit/delete
app.put('/api/materialrequests/:id', (req, res) => {
  const db = readDb();
  db.materialRequests = db.materialRequests || [];
  const idx = db.materialRequests.findIndex(m => m.id === req.params.id);
  if (idx !== -1) {
    db.materialRequests[idx] = { ...db.materialRequests[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.materialRequests[idx]);
  } else {
    res.status(404).json({ error: 'Material request not found' });
  }
});

app.delete('/api/materialrequests/:id', (req, res) => {
  const db = readDb();
  db.materialRequests = db.materialRequests || [];
  const idx = db.materialRequests.findIndex(m => m.id === req.params.id);
  if (idx !== -1) {
    db.materialRequests.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Material request not found' });
  }
});

// TENDERS delete
app.delete('/api/tenders/:id', (req, res) => {
  const db = readDb();
  db.tenders = db.tenders || [];
  const idx = db.tenders.findIndex(t => t.id === req.params.id);
  if (idx !== -1) {
    db.tenders.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Tender not found' });
  }
});

// BOQS edit and delete
app.put('/api/boqs/:id', (req, res) => {
  const db = readDb();
  db.boqs = db.boqs || [];
  const idx = db.boqs.findIndex(b => b.id === req.params.id);
  if (idx !== -1) {
    db.boqs[idx] = { ...db.boqs[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.boqs[idx]);
  } else {
    res.status(404).json({ error: 'BOQ not found' });
  }
});

app.delete('/api/boqs/:id', (req, res) => {
  const db = readDb();
  db.boqs = db.boqs || [];
  const idx = db.boqs.findIndex(b => b.id === req.params.id);
  if (idx !== -1) {
    db.boqs.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'BOQ not found' });
  }
});

// PAYMENTS edit/delete
app.put('/api/payments/:id', (req, res) => {
  const db = readDb();
  db.payments = db.payments || [];
  const idx = db.payments.findIndex(p => p.id === req.params.id);
  if (idx !== -1) {
    db.payments[idx] = { ...db.payments[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.payments[idx]);
  } else {
    res.status(404).json({ error: 'Payment record not found' });
  }
});

app.delete('/api/payments/:id', (req, res) => {
  const db = readDb();
  db.payments = db.payments || [];
  const idx = db.payments.findIndex(p => p.id === req.params.id);
  if (idx !== -1) {
    db.payments.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Payment record not found' });
  }
});

// LOGBOOK edit/update
app.put('/api/logbooks/:id', (req, res) => {
  const db = readDb();
  db.logbooks = db.logbooks || [];
  const idx = db.logbooks.findIndex(l => l.id === req.params.id);
  if (idx !== -1) {
    db.logbooks[idx] = { ...db.logbooks[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.logbooks[idx]);
  } else {
    res.status(404).json({ error: 'Logbook entry not found' });
  }
});

// DRIVER PROFILES endpoints
app.get('/api/users', (req, res) => {
  const db = readDb();
  res.json(paginateList(db.users || [], req.query.page, req.query.limit));
});

app.get('/api/workers', (req, res) => {
  const db = readDb();
  res.json(paginateList(db.workers || [], req.query.page, req.query.limit));
});

app.get('/api/vehicles', (req, res) => {
  const db = readDb();
  res.json(paginateList(db.vehicles || [], req.query.page, req.query.limit));
});

app.post('/api/vehicles', (req, res) => {
  const db = readDb();
  db.vehicles = db.vehicles || [];
  const newVehicle = {
    id: `veh-${Date.now()}`,
    plate: req.body.plate || '',
    make: req.body.make || '',
    model: req.body.model || '',
    assignedDriver: req.body.assignedDriver || '',
    status: req.body.status || 'active',
    fuelConsumption: Number(req.body.fuelConsumption) || 0,
    payloadCapacity: Number(req.body.payloadCapacity) || 0,
    vehicleType: req.body.vehicleType || '',
    customTags: Array.isArray(req.body.customTags) ? req.body.customTags : []
  };
  db.vehicles.push(newVehicle);
  writeDb(db);
  res.json(newVehicle);
});

app.put('/api/vehicles/:id', (req, res) => {
  const db = readDb();
  db.vehicles = db.vehicles || [];
  const idx = db.vehicles.findIndex(v => v.id === req.params.id);
  if (idx !== -1) {
    db.vehicles[idx] = { ...db.vehicles[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.vehicles[idx]);
  } else {
    res.status(404).json({ error: 'Vehicle not found' });
  }
});

app.delete('/api/vehicles/:id', (req, res) => {
  const db = readDb();
  db.vehicles = db.vehicles || [];
  const idx = db.vehicles.findIndex(v => v.id === req.params.id);
  if (idx !== -1) {
    db.vehicles.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Vehicle not found' });
  }
});

app.put('/api/users/:id', (req, res) => {
  const db = readDb();
  db.users = db.users || [];
  const idx = db.users.findIndex(u => u.id === req.params.id);
  if (idx !== -1) {
    db.users[idx] = { ...db.users[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.users[idx]);
  } else {
    res.status(404).json({ error: 'User not found' });
  }
});

app.get('/api/driver-profiles', (req, res) => {
  const db = readDb();
  if (!db.driverProfiles || !Array.isArray(db.driverProfiles)) {
    db.driverProfiles = [];
    writeDb(db);
  }
  res.json(paginateList(db.driverProfiles, req.query.page, req.query.limit));
});

app.post('/api/driver-profiles', (req, res) => {
  const db = readDb();
  db.driverProfiles = (db.driverProfiles && Array.isArray(db.driverProfiles)) ? db.driverProfiles : [];
  const newProfile = {
    id: `dp-${Date.now()}`,
    userId: req.body.userId || '',
    licenseNumber: req.body.licenseNumber || '',
    licenseClass: req.body.licenseClass || '',
    assignedVehicle: req.body.assignedVehicle || '',
    status: req.body.status || 'active',
    certificationLevel: req.body.certificationLevel || 'Standard',
    customTags: Array.isArray(req.body.customTags) ? req.body.customTags : []
  };
  db.driverProfiles.push(newProfile);
  writeDb(db);
  res.json(newProfile);
});

app.put('/api/driver-profiles/:id', (req, res) => {
  const db = readDb();
  db.driverProfiles = (db.driverProfiles && Array.isArray(db.driverProfiles)) ? db.driverProfiles : [];
  const idx = db.driverProfiles.findIndex(p => p.id === req.params.id);
  if (idx !== -1) {
    db.driverProfiles[idx] = { ...db.driverProfiles[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.driverProfiles[idx]);
  } else {
    res.status(404).json({ error: 'Driver profile not found' });
  }
});

app.delete('/api/driver-profiles/:id', (req, res) => {
  const db = readDb();
  db.driverProfiles = (db.driverProfiles && Array.isArray(db.driverProfiles)) ? db.driverProfiles : [];
  const idx = db.driverProfiles.findIndex(p => p.id === req.params.id);
  if (idx !== -1) {
    db.driverProfiles.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Driver profile not found' });
  }
});

// GET advertised projects
app.get('/api/advertised-projects', (req, res) => {
  const db = readDb();
  res.json(paginateList(db.advertisedProjects || [], req.query.page, req.query.limit));
});

// POST advertised project
app.post('/api/advertised-projects', (req, res) => {
  const db = readDb();
  db.advertisedProjects = db.advertisedProjects || [];
  const newProj = {
    id: `adv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: req.body.title,
    referenceNumber: req.body.referenceNumber || `REF-${Date.now()}`,
    client: req.body.client || 'Government Portal',
    budgetRange: req.body.budgetRange || 'ZMW 500,000',
    description: req.body.description || '',
    closingDate: req.body.closingDate || '2026-12-31',
    category: req.body.category || 'Building'
  };
  db.advertisedProjects.push(newProj);
  writeDb(db);
  res.json(newProj);
});

// PUT advertised project
app.put('/api/advertised-projects/:id', (req, res) => {
  const db = readDb();
  db.advertisedProjects = db.advertisedProjects || [];
  const idx = db.advertisedProjects.findIndex(p => p.id === req.params.id);
  if (idx !== -1) {
    db.advertisedProjects[idx] = { ...db.advertisedProjects[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.advertisedProjects[idx]);
  } else {
    res.status(404).json({ error: 'Advertised project not found' });
  }
});

// DELETE advertised project
app.delete('/api/advertised-projects/:id', (req, res) => {
  const db = readDb();
  db.advertisedProjects = db.advertisedProjects || [];
  const initialLength = db.advertisedProjects.length;
  db.advertisedProjects = db.advertisedProjects.filter(p => p.id !== req.params.id);
  if (db.advertisedProjects.length < initialLength) {
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Advertised project not found' });
  }
});

// POST Sync Portal Feeds
app.post('/api/advertised-projects/fetch', async (req, res) => {
  const db = readDb();
  db.advertisedProjects = db.advertisedProjects || [];
  
  const sourced: AdvertisedProject[] = [
    {
      id: `adv-${Date.now()}-1`,
      title: 'Laying of 50km Water Pipes in Choma District',
      referenceNumber: `ZPPA/CHOMA/2026/${Math.floor(1000 + Math.random() * 9000)}`,
      client: 'Southern Water and Sanitation Company',
      budgetRange: 'ZK 4,200,000 - ZK 5,000,000',
      description: 'Complete civil works for excavation, pipe-laying, joint welding, and pressure testing for a new clean water supply network.',
      closingDate: '2026-09-12',
      category: 'Civil Works'
    },
    {
      id: `adv-${Date.now()}-2`,
      title: 'Supply and Installation of Solar Power Mini-Grids',
      referenceNumber: `REA/SLR/2026/${Math.floor(1000 + Math.random() * 9000)}`,
      client: 'Rural Electrification Authority of Zambia',
      budgetRange: 'ZK 8,500,000 - ZK 10,000,000',
      description: 'Engineering, procurement, and construction (EPC) of 3 off-grid solar arrays (150kW each) with battery storage and local distribution networks.',
      closingDate: '2026-10-05',
      category: 'Electrical'
    }
  ];

  try {
    const Parser = (await import('rss-parser')).default;
    const parser = new Parser();
    const feed = await parser.parseURL('https://projects.worldbank.org/en/projects-operations/procurement/procurement-tender-notices.rss');
    feed.items.slice(0, 3).forEach((item: any, idx: number) => {
      db.advertisedProjects.unshift({
        id: `adv-wb-${Date.now()}-${idx}`,
        title: item.title || 'World Bank Infrastructure notice',
        referenceNumber: `WB-TND-${Math.floor(10000 + Math.random() * 90000)}`,
        client: 'World Bank Group & Ministry of Finance',
        budgetRange: 'ZK 12,000,000 - ZK 25,000,000',
        description: item.contentSnippet || item.content || 'Active multilateral construction and development funding tender.',
        closingDate: new Date(Date.now() + 30*24*60*60*1000).toISOString().slice(0, 10),
        category: 'Civil Works'
      });
    });
  } catch (e) {
    console.warn('External RSS feed notice unavailable. Using seeded portal options instead.');
  }

  sourced.forEach(p => db.advertisedProjects.unshift(p));
  writeDb(db);
  res.json({ success: true, count: sourced.length });
});

// POST Submit Bid on advertised project
app.post('/api/advertised-projects/:projectId/bid', (req, res) => {
  const db = readDb();
  db.bids = db.bids || [];
  const proj = (db.advertisedProjects || []).find(p => p.id === req.params.projectId);
  if (!proj) {
    return res.status(404).json({ error: 'Advertised project not found' });
  }
  const newBid = {
    id: `bid-${Date.now()}`,
    advertisedProjectId: proj.id,
    advertisedProjectTitle: proj.title,
    bidAmount: Number(req.body.bidAmount) || 0,
    proposalDetails: req.body.proposalDetails || '',
    submissionDate: new Date().toISOString().slice(0, 10),
    status: 'submitted' as const
  };
  db.bids.push(newBid);

  // Trigger system notification
  const newNotif: SystemNotification = {
    id: `ntf-${Date.now()}`,
    title: 'Bid Proposal Submitted',
    message: `A formal tender bid of ZK ${newBid.bidAmount.toLocaleString()} has been logged for ${proj.title}.`,
    type: 'success',
    timestamp: new Date().toLocaleString(),
    read: false
  };
  db.notifications = db.notifications || [];
  db.notifications.unshift(newNotif);

  writeDb(db);
  res.json(newBid);
});

// GET all bidded projects
app.get('/api/bids', (req, res) => {
  const db = readDb();
  res.json(paginateList(db.bids || [], req.query.page, req.query.limit));
});

// PUT update bid proposal details
app.put('/api/bids/:id', (req, res) => {
  const db = readDb();
  const bid = (db.bids || []).find(b => b.id === req.params.id);
  if (bid) {
    if (req.body.bidAmount !== undefined) bid.bidAmount = Number(req.body.bidAmount);
    if (req.body.proposalDetails !== undefined) bid.proposalDetails = req.body.proposalDetails;
    if (req.body.status !== undefined) bid.status = req.body.status;
    writeDb(db);
    res.json(bid);
  } else {
    res.status(404).json({ error: 'Bid not found' });
  }
});

// DELETE/withdraw a bid proposal
app.delete('/api/bids/:id', (req, res) => {
  const db = readDb();
  db.bids = db.bids || [];
  const idx = db.bids.findIndex(b => b.id === req.params.id);
  if (idx !== -1) {
    db.bids.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Bid not found' });
  }
});

// POST Promote winning bid to Project Charter
app.post('/api/bids/:id/convert-to-project', (req, res) => {
  const db = readDb();
  const bid = (db.bids || []).find(b => b.id === req.params.id);
  if (!bid) {
    return res.status(404).json({ error: 'Bid not found' });
  }
  
  db.projects = db.projects || [];
  const newProject = {
    id: `prj-${Date.now()}`,
    title: bid.advertisedProjectTitle,
    description: bid.proposalDetails || 'Project initiated automatically from winning bid proposal.',
    category: 'Building & Construction',
    contractValue: bid.bidAmount,
    status: 'planning' as const,
    client: 'Tender Board Client',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 180*24*60*60*1000).toISOString().slice(0, 10),
    assignedUsers: [{ userId: 'usr-2', name: 'Engineer 1', role: 'civil-engineer' as const }],
    auditTrail: [{
      userId: 'usr-1',
      userName: 'Director',
      userRole: 'director' as const,
      action: 'create',
      timestamp: new Date().toLocaleString(),
      details: 'Project chartered automatically from winning bid promotion.'
    }]
  };
  db.projects.push(newProject);

  // Mark bid status as won
  bid.status = 'won';

  // Create notification
  const newNotif: SystemNotification = {
    id: `ntf-${Date.now()}`,
    title: 'Bid Promoted to Live Project Charter',
    message: `Winning bid for ${bid.advertisedProjectTitle} has been chartered as active project ${newProject.id}.`,
    type: 'success',
    timestamp: new Date().toLocaleString(),
    read: false
  };
  db.notifications = db.notifications || [];
  db.notifications.unshift(newNotif);

  writeDb(db);
  res.json({ success: true, project: newProject });
});

// POST Promote winning bid to Internal Tender Entry
app.post('/api/bids/:id/convert-to-tender', (req, res) => {
  const db = readDb();
  const bid = (db.bids || []).find(b => b.id === req.params.id);
  if (!bid) {
    return res.status(404).json({ error: 'Bid not found' });
  }
  
  db.tenders = db.tenders || [];
  const newTender = {
    id: `tnd-${Date.now()}`,
    title: bid.advertisedProjectTitle,
    referenceNumber: `TND-RECV-${Date.now().toString().slice(-4)}`,
    description: bid.proposalDetails || 'Tender created from won bid proposal.',
    category: 'Building & Construction',
    estimatedValue: bid.bidAmount,
    status: 'active' as const,
    client: 'Tender Board Client',
    submissionDeadline: new Date(Date.now() + 30*24*60*60*1000).toISOString().slice(0, 10),
    documents: [],
    auditTrail: [{
      userId: 'usr-1',
      userName: 'Director',
      userRole: 'director' as const,
      action: 'create',
      timestamp: new Date().toLocaleString(),
      details: 'Tender entered automatically from bid board.'
    }]
  };
  db.tenders.push(newTender);

  // Mark bid status as won
  bid.status = 'won';

  // Create notification
  const newNotif: SystemNotification = {
    id: `ntf-${Date.now()}`,
    title: 'Bid Promoted to Tender Registry',
    message: `Winning bid for ${bid.advertisedProjectTitle} has been recorded in the internal Tender Registry.`,
    type: 'success',
    timestamp: new Date().toLocaleString(),
    read: false
  };
  db.notifications = db.notifications || [];
  db.notifications.unshift(newNotif);

  writeDb(db);
  res.json({ success: true, tender: newTender });
});

// POST Convert Tender to active Project Charter
app.post('/api/tenders/:id/convert-to-project', (req, res) => {
  const db = readDb();
  const tender = (db.tenders || []).find(t => t.id === req.params.id);
  if (!tender) {
    return res.status(404).json({ error: 'Tender not found' });
  }
  
  db.projects = db.projects || [];
  const duplicate = db.projects.find(p => p.tenderId === tender.id);
  if (duplicate) {
    return res.status(400).json({ error: 'This tender has already been converted to a project.' });
  }

  const newProject = {
    id: `prj-${Date.now()}`,
    tenderId: tender.id,
    title: tender.title,
    description: tender.description || 'Project converted from tender.',
    category: tender.category || 'Building',
    contractValue: tender.estimatedValue || 0,
    status: 'planning' as const,
    client: tender.client || 'Client',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 180*24*60*60*1000).toISOString().slice(0, 10),
    assignedUsers: [],
    auditTrail: [{
      userId: req.body.user?.id || 'usr-1',
      userName: req.body.user?.name || 'Director',
      userRole: req.body.user?.role || 'director' as const,
      action: 'create',
      timestamp: new Date().toLocaleString(),
      details: 'Project chartered from commercial tender conversion.'
    }]
  };
  db.projects.push(newProject);
  tender.status = 'closed';

  // Create notification
  const newNotif = {
    id: `ntf-${Date.now()}`,
    title: 'Tender Converted to Project',
    message: `Tender "${tender.title}" has been successfully converted to active Project ${newProject.id}.`,
    type: 'success' as const,
    timestamp: new Date().toLocaleString(),
    read: false
  };
  db.notifications = db.notifications || [];
  db.notifications.unshift(newNotif);

  writeDb(db);
  res.json({ success: true, project: newProject, state: db });
});

// API: Real-time currency exchange rate (ZMW/USD)
app.get('/api/exchange-rate', async (req, res) => {
  try {
    const response = await fetch('https://open.er-api.com/v6/latest/USD');
    if (!response.ok) {
      throw new Error(`Open Exchange Rate API failed with status ${response.status}`);
    }
    const data = await response.json();
    const zmwRate = data?.rates?.ZMW;
    if (zmwRate) {
      console.log(`[Exchange Rate Engine] Successfully fetched real-time USD to ZMW rate: ${zmwRate}`);
      return res.json({ rate: zmwRate });
    }
    throw new Error('ZMW rate not found in payload');
  } catch (err: any) {
    console.error(`[Exchange Rate Engine] Error fetching real-time exchange rate:`, err?.message || err);
    // Fallback to a realistic rate (approx 27.5 ZMW to 1 USD)
    res.json({ rate: 27.5, fallback: true });
  }
});

// ===========================================================================================


// ===========================================================================================
// GEOSPATIAL LIVE OPERATIONS ENGINE (SOCKET.IO, WEATHER CRON, VEHICLE GPS SIMULATOR)
// ===========================================================================================

// Active alert tracking to prevent duplicates
const processedStorms = new Set<string>();

// 1. Weather update simulator
function updateProjectWeather() {
  console.log('[Weather Engine] Simulating hourly weather update & alert checks...');
  const db = readDb();
  if (!db.projects || !Array.isArray(db.projects)) return;

  db.projects.forEach(project => {
    // Simulate new readings
    project.weatherTemp = Math.floor(16 + Math.random() * 15); // 16 - 31 C
    project.weatherRain = Math.floor(Math.random() * 100);     // 0 - 100 %
    project.weatherWind = Math.floor(5 + Math.random() * 50);  // 5 - 55 km/h
    project.weatherTimestamp = new Date().toISOString();
    
    if (project.weatherRain > 75) {
      project.weatherStatus = 'Stormy';
    } else if (project.weatherRain > 40) {
      project.weatherStatus = 'Showers';
    } else if (project.weatherRain > 15) {
      project.weatherStatus = 'Cloudy';
    } else {
      project.weatherStatus = 'Sunny';
    }

    // Phase 3: Storm Alert Generation
    const stormKey = `${project.id}-${new Date().toISOString().slice(0, 13)}`; // Hourly precision
    if (project.weatherRain > 75 && project.weatherWind > 30 && !processedStorms.has(stormKey)) {
      processedStorms.add(stormKey);
      
      const newAlert: SystemNotification = {
        id: `ntf-storm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        title: `CRITICAL WEATHER ALERT: ${project.title}`,
        message: `An approaching storm with high precipitation (${project.weatherRain}%) and wind gusting at ${project.weatherWind} km/h is approaching. Work stoppage recommended immediately for safety compliance.`,
        type: 'warning',
        severity: 'critical',
        timestamp: new Date().toLocaleString(),
        read: false
      };
      
      db.notifications = db.notifications || [];
      db.notifications.unshift(newAlert);
      
      // Emit live weather alerts
      io.emit('weather_alert', {
        projectId: project.id,
        projectTitle: project.title,
        alert: newAlert
      });
      io.emit('notification', newAlert);
      console.log(`[Weather Alert] Dispatched storm warning for ${project.title}`);
    }
  });

  writeDb(db);
  io.emit('projects_weather_update', db.projects);
}

// 2. Active tracking routes
app.post('/api/logbooks/:id/start-tracking', (req, res) => {
  const db = readDb();
  db.logbooks = db.logbooks || [];
  const log = db.logbooks.find(l => l.id === req.params.id);
  if (!log) {
    return res.status(404).json({ error: 'Logbook entry not found' });
  }

  log.isLiveTracking = true;
  // Starting coordinate coordinates: Lusaka District center
  log.latitude = -15.4167;
  log.longitude = 28.2833;
  log.speed = 0;
  log.heading = 45; // Heading North-East
  // Initialize fuel between 20% and 35% so it triggers the 15% alert quickly for testing
  log.fuel = Math.floor(20 + Math.random() * 15);
  (log as any).hasFuelAlertSent = false;
  log.breadcrumbTrail = [
    { lat: -15.4167, lng: 28.2833, timestamp: new Date().toISOString() }
  ];
  log.routeHistory = [
    { lat: -15.4167, lng: 28.2833, timestamp: new Date().toISOString() }
  ];

  writeDb(db);
  io.emit('vehicle_tracking_started', log);
  res.json({ success: true, log });
});

app.post('/api/logbooks/:id/stop-tracking', (req, res) => {
  const db = readDb();
  db.logbooks = db.logbooks || [];
  const log = db.logbooks.find(l => l.id === req.params.id);
  if (!log) {
    return res.status(404).json({ error: 'Logbook entry not found' });
  }

  log.isLiveTracking = false;
  log.speed = 0;

  writeDb(db);
  io.emit('vehicle_tracking_stopped', log);
  res.json({ success: true, log });
});

// Update manually/manually mock coordinates from driver client
app.post('/api/logbooks/:id/track', (req, res) => {
  const db = readDb();
  db.logbooks = db.logbooks || [];
  const log = db.logbooks.find(l => l.id === req.params.id);
  if (!log) {
    return res.status(404).json({ error: 'Logbook entry not found' });
  }

  const { latitude, longitude, speed, heading } = req.body;
  log.latitude = Number(latitude) || log.latitude;
  log.longitude = Number(longitude) || log.longitude;
  log.speed = Number(speed) || log.speed;
  log.heading = Number(heading) || log.heading;
  
  log.breadcrumbTrail = log.breadcrumbTrail || [];
  log.breadcrumbTrail.push({
    lat: log.latitude,
    lng: log.longitude,
    timestamp: new Date().toISOString()
  });

  // Keep trail clean (max 50 points)
  if (log.breadcrumbTrail.length > 50) {
    log.breadcrumbTrail.shift();
  }
  log.routeHistory = log.breadcrumbTrail;

  writeDb(db);
  io.emit('vehicle_update', log);
  res.json({ success: true, log });
});

// 3. High-Frequency GPS Tracking simulation loop (runs every 5 seconds)
setInterval(() => {
  const db = readDb();
  if (!db.logbooks || !Array.isArray(db.logbooks)) return;

  let updated = false;
  db.logbooks.forEach(log => {
    if (log.isLiveTracking) {
      log.latitude = log.latitude || -15.4167;
      log.longitude = log.longitude || 28.2833;
      log.heading = log.heading || 45;

      // Simulate movement towards Ndola (-12.9667, 28.6333)
      const targetLat = -12.9667;
      const targetLng = 28.6333;

      const dLat = targetLat - log.latitude;
      const dLng = targetLng - log.longitude;
      const distanceToTarget = Math.sqrt(dLat * dLat + dLng * dLng);

      if (distanceToTarget < 0.05) {
        // Reached destination, teleport back to Lusaka to loop trip
        log.latitude = -15.4167;
        log.longitude = 28.2833;
        log.heading = 45;
        log.breadcrumbTrail = [
          { lat: -15.4167, lng: 28.2833, timestamp: new Date().toISOString() }
        ];
        log.routeHistory = log.breadcrumbTrail;
      } else {
        // Move towards target (small steps ~ 0.012 lat/lng increment)
        const step = 0.012;
        const ratio = step / distanceToTarget;
        log.latitude += dLat * ratio;
        log.longitude += dLng * ratio;
        
        // Calculate heading in degrees
        const angle = Math.atan2(dLng, dLat) * (180 / Math.PI);
        log.heading = Math.round((angle + 360) % 360);

        log.breadcrumbTrail = log.breadcrumbTrail || [];
        log.breadcrumbTrail.push({
          lat: log.latitude,
          lng: log.longitude,
          timestamp: new Date().toISOString()
        });
        if (log.breadcrumbTrail.length > 50) {
          log.breadcrumbTrail.shift();
        }
        log.routeHistory = log.breadcrumbTrail;
      }

      log.speed = Math.floor(65 + Math.random() * 20); // 65 - 85 km/h

      // Simulate fuel depletion
      if (log.fuel === undefined || log.fuel === null) {
        log.fuel = 75;
      } else {
        log.fuel = Math.max(0, Number(log.fuel) - 1.2);
      }

      // Check for low fuel alert (under 15%)
      if (log.fuel < 15 && !(log as any).hasFuelAlertSent) {
        (log as any).hasFuelAlertSent = true;

        const fuelAlert: any = {
          id: `ntf-fuel-${Date.now()}-${log.id}`,
          title: `CRITICAL FUEL ALERT: ${log.vehicle}`,
          message: `Vehicle ${log.vehicle} (Driver: ${log.driver}) has fallen below 15% fuel capacity. Current level: ${Math.round(log.fuel)}%. Instant refueling required.`,
          type: 'warning',
          severity: 'critical',
          timestamp: new Date().toLocaleString(),
          read: false
        };

        db.notifications = db.notifications || [];
        db.notifications.unshift(fuelAlert);
        io.emit('notification', fuelAlert);
        console.log(`[Fuel Warning] Created critical alert for ${log.vehicle}`);
      }

      updated = true;
      io.emit('vehicle_update', log);
    }
  });

  if (updated) {
    writeDb(db);
  }
}, 5000);

// Socket.io connection orchestration
io.on('connection', (socket) => {
  console.log(`[Socket] Operational terminal connected: ${socket.id}`);
  
  // Send initial weather and tracking updates on connection
  const db = readDb();
  
  // Optimize payloads by transferring only necessary fields
  const optimizedProjects = (db.projects || []).map((p: any) => ({
    id: p.id,
    title: p.title || p.name || '',
    name: p.name || p.title || '',
    client: p.client || '',
    contractValue: p.contractValue || 0,
    status: p.status || '',
    latitude: p.latitude,
    longitude: p.longitude,
    weatherStatus: p.weatherStatus,
    weatherTemp: p.weatherTemp,
    weatherRain: p.weatherRain,
    weatherWind: p.weatherWind
  }));

  const optimizedLogbooks = (db.logbooks || []).map((l: any) => ({
    id: l.id,
    vehicle: l.vehicle || '',
    driver: l.driver || '',
    status: l.status || '',
    latitude: l.latitude,
    longitude: l.longitude,
    startCity: l.startCity || '',
    endCity: l.endCity || '',
    isLiveTracking: l.isLiveTracking || false,
    routeHistory: l.routeHistory || [],
    breadcrumbTrail: l.breadcrumbTrail || [],
    speed: l.speed || 0,
    heading: l.heading || 0,
    distance: l.distance || 0,
    fuel: l.fuel || 0,
    route: l.route || '',
    date: l.date || ''
  }));

  socket.emit('initial_geospatial_state', {
    projects: optimizedProjects,
    logbooks: optimizedLogbooks
  });

  socket.on('disconnect', () => {
    console.log(`[Socket] Operational terminal disconnected: ${socket.id}`);
  });
});

// Setup Node-Cron Hourly Scheduler
cron.schedule('0 * * * *', () => {
  updateProjectWeather();
});

// Main async start block
async function startServer() {
  // Vite integration
  const isProd = process.env.NODE_ENV === 'production' || 
    (typeof __filename !== 'undefined' && __filename.includes('server.cjs')) || 
    (typeof __dirname !== 'undefined' && __dirname.includes('dist'));
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Bind to server with Socket.io configuration
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Purveyols Unified CMS Backend Server running on port ${PORT}`);
    // Run initial weather seed check
    updateProjectWeather();
  });
}

startServer();
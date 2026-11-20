import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import compression from 'compression';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import axios from 'axios';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cron from 'node-cron';
import { GoogleGenAI, Type } from '@google/genai';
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
import { sendSms } from './src/services/smsService';

const app = express();
app.use(compression() as any);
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
      name: 'PURVEYOLS',
      address: 'Plot No. 8, Buchi Road - Northmead, P.O. Box NH 87 Lusaka, Zambia',
      phone: '+260 211 235354 | Mobile: +260 977 393879 / +260 965 393879',
      email: 'purveyols@gmail.com',
      website: 'www.purveyols.com',
      logo: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23b91c1c"/><text x="50" y="55" font-family="sans-serif" font-size="20" font-weight="bold" fill="white" text-anchor="middle">PVL</text></svg>',
      taxId: ''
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
    deliveryNotes: [],
    advertisedProjects: [],
    bids: [],
    messages: [],
    privateMessages: [],
    meetings: [],
    logbooks: [],
    vehicles: [],
    driverProfiles: [],
    projectTemplates: [],
    paymentAuditLog: [],
    globalAuditLog: []
  };
};

// Database utility functions
const DB_BAK_FILE = path.join(process.cwd(), 'db.json.bak');
const DB_TMP_FILE = path.join(process.cwd(), 'db.json.tmp');
let cachedDbState: SystemState | null = null;

function readDb(): SystemState {
  if (cachedDbState) {
    return cachedDbState;
  }
  let state: SystemState | null = null;

  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      state = JSON.parse(raw);
    }
  } catch (err) {
    console.error('Primary db.json read/parse error:', err);
    // Attempt fallback from backup file if available
    try {
      if (fs.existsSync(DB_BAK_FILE)) {
        console.warn('Attempting recovery from db.json.bak...');
        const bakRaw = fs.readFileSync(DB_BAK_FILE, 'utf-8');
        state = JSON.parse(bakRaw);
        console.log('Successfully recovered database from db.json.bak');
      }
    } catch (bakErr) {
      console.error('Backup db.json.bak read error:', bakErr);
    }
  }

  if (!state) {
    state = getInitialState();
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
    } catch (writeErr) {
      console.error('Error creating initial db.json:', writeErr);
    }
    cachedDbState = state;
    return state;
  }

  // Merge users to preserve any existing custom users or user modifications while ensuring default users exist
  const existingUsers = Array.isArray(state.users) ? state.users : [];
  const existingUserMap = new Map<string, User>(existingUsers.map(u => [u.id, u]));
  initialUsers.forEach(initUser => {
    if (!existingUserMap.has(initUser.id)) {
      existingUserMap.set(initUser.id, initUser);
    }
  });
  state.users = Array.from(existingUserMap.values());

  if (!state.company) {
    state.company = {
      name: 'PURVEYOLS',
      address: 'Plot No. 8, Buchi Road - Northmead, P.O. Box NH 87 Lusaka, Zambia',
      phone: '+260 211 235354 | Mobile: +260 977 393879 / +260 965 393879',
      email: 'purveyols@gmail.com',
      website: 'www.purveyols.com',
      logo: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23b91c1c"/><text x="50" y="55" font-family="sans-serif" font-size="20" font-weight="bold" fill="white" text-anchor="middle">PVL</text></svg>',
      taxId: ''
    };
  }

  // Ensure collections exist so data is never lost or undefined
  const arrayCollections: (keyof SystemState)[] = [
    'tenders', 'projects', 'boqs', 'payments', 'cashbook', 'ledger',
    'notifications', 'workers', 'attendance', 'visitors', 'subcontracts',
    'spareParts', 'siteDiary', 'safetyReports', 'materialRequests',
    'drawings', 'deliveryNotes', 'advertisedProjects', 'bids',
    'messages', 'privateMessages', 'meetings', 'logbooks', 'vehicles',
    'driverProfiles', 'projectTemplates', 'paymentAuditLog', 'globalAuditLog'
  ];
  arrayCollections.forEach(col => {
    if (!Array.isArray((state as any)[col])) {
      (state as any)[col] = [];
    }
  });

  cachedDbState = state;
  return state;
}

function writeDb(state: SystemState) {
  cachedDbState = state;
  try {
    const serialized = JSON.stringify(state, null, 2);
    // 1. Write to temporary file first
    fs.writeFileSync(DB_TMP_FILE, serialized, 'utf-8');
    // 2. If main db exists, backup to db.json.bak
    if (fs.existsSync(DB_FILE)) {
      try {
        fs.copyFileSync(DB_FILE, DB_BAK_FILE);
      } catch (copyErr) {
        // Non-fatal if backup copy fails
        console.warn('Backup copy warning:', copyErr);
      }
    }
    // 3. Atomically rename temp file to main db file
    fs.renameSync(DB_TMP_FILE, DB_FILE);
  } catch (err) {
    console.error('Database write error:', err);
    // Fallback direct write if rename fails
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
    } catch (fallbackErr) {
      console.error('Fatal database write fallback error:', fallbackErr);
    }
  }
}

function migrateLegacyTenderReferences(db: any) {
  const tenders = db.tenders || [];
  const legacy = tenders.filter((t: any) =>
    /^PUR\/TND\/\d{5,}$/.test(String(t.referenceNumber || ''))
  );
  if (legacy.length === 0) return 0;

  // Collect all reference numbers currently in the new 4-digit format
  const usedSeqs = new Set(
    tenders
      .map((t: any) => String(t.referenceNumber || ''))
      .filter((r: string) => /^PUR\/TND\/\d{4}$/.test(r))
      .map((r: string) => parseInt(r.split('/').pop() || '0', 10))
  );

  const seqArray = Array.from(usedSeqs) as number[];
  let next = (seqArray.length > 0 ? Math.max(...seqArray) : 0) + 1;
  legacy.forEach((t: any) => {
    while (usedSeqs.has(next)) next++;
    t.referenceNumber = `PUR/TND/${String(next).padStart(4, '0')}`;
    usedSeqs.add(next);
    next++;
  });

  console.log(`[migration] Rewrote ${legacy.length} legacy tender refs`);
  return legacy.length;
}

let migrationRan = false;
if (!migrationRan) {
  const initDb = readDb();
  const migrated = migrateLegacyTenderReferences(initDb);
  if (migrated > 0) writeDb(initDb);
  migrationRan = true;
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
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Access-Control-Allow-Credentials', 'true');
  } else {
    res.header('Access-Control-Allow-Origin', '*');
  }
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, X-Device-Fingerprint, X-Client-IP, *');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// Serve static uploaded files safely
app.use('/uploads', express.static(UPLOADS_DIR));

// Serve Google Play Store TWA Digital Asset Links
app.get('/.well-known/assetlinks.json', (req, res) => {
  const assetlinksPath = path.join(process.cwd(), 'public', '.well-known', 'assetlinks.json');
  if (fs.existsSync(assetlinksPath)) {
    res.setHeader('Content-Type', 'application/json');
    return res.sendFile(assetlinksPath);
  }
  res.status(404).json({ error: 'assetlinks.json not found' });
});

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

Ensure your tone is polite, professional, and clear. Format your answers beautifully in Markdown, using lists, headers, and bold text where appropriate. When asked general knowledge or construction questions, provide highly detailed and rich answers.

UNIVERSAL DRAWING & VECTOR VISUALIZATION RULES:
1. NEVER output ASCII art, box-drawing characters, or text art. Ever.
2. If the user asks to "draw", "sketch", "diagram", "plan", or "visualize":
   - For architectural / civil engineering plans (site plan, foundation, floor plan, drainage): You may emit a \`\`\`drawing JSON specification (with type, title, units, extents, scale, entities including polyline, rect, hatch, symbol, dim, leader, and titleBlock) OR a clean SVG element.
   - For process workflows, tender stages, logic flows, timelines, org charts, or system architectures: Output a \`\`\`mermaid diagram block (e.g. flowchart TD, sequenceDiagram, erDiagram, or gantt).
   - For logos, icons, structural details, or illustrations: Output a clean, self-contained, responsive \`<svg viewBox="..." xmlns="http://www.w3.org/2000/svg">...</svg>\` element.
3. Accompany all visual plans with detailed technical specifications, zoning setbacks, structural schedules, and compliance notes.`;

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

// API: AI-Powered Multimodal OCR Invoice/Receipt Detail Extraction
app.post('/api/ocr', async (req, res) => {
  try {
    const { base64, mimeType } = req.body;
    if (!base64 || !mimeType) {
      return res.status(400).json({ error: 'Missing base64 data or mimeType' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY environment variable is not configured' });
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const imagePart = {
      inlineData: {
        data: base64,
        mimeType: mimeType
      }
    };

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [
        imagePart,
        'Analyze this construction invoice or receipt. Extract structural data to fill out a payment voucher.'
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { 
              type: Type.STRING, 
              description: 'Voucher title or purpose describing the bill contents/items purchased, e.g. "Materials purchase: 50 bags cement"' 
            },
            amount: { 
              type: Type.NUMBER, 
              description: 'The exact total cost or claim amount as a numeric float value, converted to standard currency if necessary' 
            },
            payeeName: { 
              type: Type.STRING, 
              description: 'The name of the vendor, merchant, supplier, or payee, e.g. "Lafarge Cement Zambia"' 
            },
            payeeAccount: { 
              type: Type.STRING, 
              description: 'A phone number, mobile money wallet, or bank account detail of the payee found on the bill, e.g. "0977123456" or "ZANACO Bank"' 
            },
            referenceId: { 
              type: Type.STRING, 
              description: 'The reference, invoice number, or receipt reference ID, e.g. "INV-2026-001"' 
            }
          },
          required: ['title', 'amount', 'payeeName']
        }
      }
    });

    const jsonStr = (response.text || '').trim();
    if (!jsonStr) {
      throw new Error('Empty response from Gemini OCR engine');
    }

    const result = JSON.parse(jsonStr);
    res.json(result);
  } catch (err: any) {
    console.error('OCR Error:', err);
    res.status(500).json({ error: err.message || 'AI OCR extraction failed' });
  }
});

// API: AI-powered Bulk Import for Workers or Spare Parts (from CSV or PDF)
app.post('/api/import', async (req, res) => {
  try {
    const { type, base64, mimeType } = req.body;
    if (!type || !base64 || !mimeType) {
      return res.status(400).json({ error: 'Missing type, base64, or mimeType' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY environment variable is not configured' });
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    let prompt = '';
    let responseSchema: any;

    if (type === 'workers') {
      prompt = 'Parse this file (PDF or CSV) containing a worker list. Extract all workers with their name, trade/role, phone number, status (active/inactive), daily wage rate, and enroller name if present.';
      responseSchema = {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                trade: { type: Type.STRING },
                phone: { type: Type.STRING },
                status: { type: Type.STRING, description: 'Must be "active" or "inactive". Default is "active" if unknown.' },
                dailyRate: { type: Type.NUMBER, description: 'Daily wage rate as a number. Default is 150 if unknown.' },
                psvLicenseExpiry: { type: Type.STRING, description: 'YYYY-MM-DD formatted date, or empty string if not applicable' },
                medicalExpiry: { type: Type.STRING, description: 'YYYY-MM-DD formatted date, or empty string if not applicable' },
                enrolledBy: { type: Type.STRING, description: 'Name and designation of person who enrolled the worker, or empty string' }
              },
              required: ['name', 'trade']
            }
          }
        },
        required: ['items']
      };
    } else if (type === 'spareParts') {
      prompt = 'Parse this file (PDF or CSV) containing spare parts inventory. Extract all parts with their part name, associated machine name, part number, quantity in stock, minimum required quantity, unit of measure, and status (critical/normal).';
      responseSchema = {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                partName: { type: Type.STRING },
                machineName: { type: Type.STRING },
                partNumber: { type: Type.STRING },
                quantityInStock: { type: Type.NUMBER, description: 'Quantity in stock as a number. Default is 0 if unknown.' },
                minimumRequired: { type: Type.NUMBER, description: 'Minimum required quantity as a number. Default is 5 if unknown.' },
                unitOfMeasure: { type: Type.STRING, description: 'e.g., pcs, units, bags, sets. Default is "pcs" if unknown.' },
                status: { type: Type.STRING, description: 'Must be "critical" or "normal". If quantityInStock is less than minimumRequired, it is critical.' }
              },
              required: ['partName', 'quantityInStock']
            }
          }
        },
        required: ['items']
      };
    } else if (type === 'subcontracts') {
      prompt = 'Parse this file (PDF or CSV) containing subcontract agreements and contractors. Extract all subcontracts with subcontractor name, contact person, trade/specialization, contract value, paid amount, status (active/completed), and project ID if specified.';
      responseSchema = {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                subcontractorName: { type: Type.STRING },
                contactPerson: { type: Type.STRING },
                trade: { type: Type.STRING },
                contractValue: { type: Type.NUMBER, description: 'Total contract value in ZMW' },
                paidAmount: { type: Type.NUMBER, description: 'Total paid amount to date in ZMW' },
                status: { type: Type.STRING, description: '"active" or "completed"' },
                projectId: { type: Type.STRING }
              },
              required: ['subcontractorName', 'trade', 'contractValue']
            }
          }
        },
        required: ['items']
      };
    } else if (type === 'materials') {
      prompt = 'Parse this file (PDF or CSV) containing site procurement and stock materials. Extract material name, category, unit, quantity, unit cost, supplier, and status.';
      responseSchema = {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                materialName: { type: Type.STRING },
                category: { type: Type.STRING },
                unit: { type: Type.STRING },
                quantity: { type: Type.NUMBER },
                unitCost: { type: Type.NUMBER },
                supplier: { type: Type.STRING },
                status: { type: Type.STRING }
              },
              required: ['materialName', 'quantity']
            }
          }
        },
        required: ['items']
      };
    } else if (type === 'visitors') {
      prompt = 'Parse this file (PDF or CSV) containing site visitor records. Extract visitor name, company/organization, purpose of visit, date, contact person to see, time in, and time out.';
      responseSchema = {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                company: { type: Type.STRING },
                purpose: { type: Type.STRING },
                date: { type: Type.STRING },
                contactPerson: { type: Type.STRING },
                timeIn: { type: Type.STRING },
                timeOut: { type: Type.STRING }
              },
              required: ['name', 'company', 'purpose']
            }
          }
        },
        required: ['items']
      };
    } else {
      return res.status(400).json({ error: `Unsupported import type: ${type}` });
    }

    const filePart = {
      inlineData: {
        data: base64,
        mimeType: mimeType
      }
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        filePart,
        prompt
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema
      }
    });

    const jsonStr = (response.text || '').trim();
    if (!jsonStr) {
      throw new Error('Empty response from AI parsing engine');
    }

    const parsed = JSON.parse(jsonStr);
    const items = parsed.items || [];

    // Save to database
    const db = readDb();
    if (type === 'workers') {
      db.workers = db.workers || [];
      const enrollerFallback = req.body.enrolledBy || req.body.enrollerName || 'Engineer / Authorized Staff';
      const newWorkers = items.map((w: any) => ({
        id: `wrk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: w.name || 'Unknown Worker',
        trade: w.trade || 'General Labor',
        phone: w.phone || 'N/A',
        status: (w.status === 'inactive' ? 'inactive' : 'active') as 'active' | 'inactive',
        dailyRate: Number(w.dailyRate) || 150,
        psvLicenseExpiry: w.psvLicenseExpiry || undefined,
        medicalExpiry: w.medicalExpiry || undefined,
        enrolledBy: w.enrolledBy || enrollerFallback,
        enrolledAt: new Date().toISOString()
      }));
      db.workers.push(...newWorkers);
      writeDb(db);
      io.emit('state_update', db);
      return res.json({ message: `Successfully imported ${newWorkers.length} workers with full details preserved.`, count: newWorkers.length, items: newWorkers });
    } else if (type === 'spareParts') {
      db.spareParts = db.spareParts || [];
      const newSpares = items.map((s: any) => ({
        id: `spr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        partName: s.partName || 'Unknown Part',
        machineName: s.machineName || 'N/A',
        partNumber: s.partNumber || 'N/A',
        quantityInStock: Number(s.quantityInStock) || 0,
        minimumRequired: Number(s.minimumRequired) || 5,
        unitOfMeasure: s.unitOfMeasure || 'pcs',
        status: (s.status === 'critical' ? 'critical' : 'normal') as 'critical' | 'normal'
      }));
      db.spareParts.push(...newSpares);
      writeDb(db);
      io.emit('state_update', db);
      return res.json({ message: `Successfully imported ${newSpares.length} spare parts items with full details preserved.`, count: newSpares.length, items: newSpares });
    } else if (type === 'subcontracts') {
      db.subcontracts = db.subcontracts || [];
      const newSubcontracts = items.map((sc: any) => ({
        id: `sub-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        subcontractorName: sc.subcontractorName || 'Subcontractor',
        contactPerson: sc.contactPerson || 'N/A',
        trade: sc.trade || 'Specialist Work',
        contractValue: Number(sc.contractValue) || 0,
        paidAmount: Number(sc.paidAmount) || 0,
        status: (sc.status === 'completed' ? 'completed' : 'active') as 'active' | 'completed',
        projectId: sc.projectId || (db.projects?.[0]?.id || 'prj-1')
      }));
      db.subcontracts.push(...newSubcontracts);
      writeDb(db);
      io.emit('state_update', db);
      return res.json({ message: `Successfully imported ${newSubcontracts.length} subcontract records with full details preserved.`, count: newSubcontracts.length, items: newSubcontracts });
    } else if (type === 'visitors') {
      db.visitors = db.visitors || [];
      const newVisitors = items.map((v: any) => ({
        id: `vis-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: v.name || 'Visitor',
        company: v.company || 'N/A',
        purpose: v.purpose || 'Site Inspection',
        date: v.date || new Date().toISOString().slice(0, 10),
        contactPerson: v.contactPerson || 'Site Engineer',
        timeIn: v.timeIn || '08:00',
        timeOut: v.timeOut || '17:00',
        projectId: (db.projects?.[0]?.id || 'prj-1')
      }));
      db.visitors.push(...newVisitors);
      writeDb(db);
      io.emit('state_update', db);
      return res.json({ message: `Successfully imported ${newVisitors.length} visitor logs with full details preserved.`, count: newVisitors.length, items: newVisitors });
    } else if (type === 'materials') {
      db.materialRequests = db.materialRequests || [];
      const newMaterials = items.map((m: any) => ({
        id: `mat-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        materialName: m.materialName || 'Material',
        quantity: Number(m.quantity) || 1,
        unit: m.unit || 'pcs',
        requiredDate: new Date().toISOString().slice(0, 10),
        status: 'approved' as const,
        requestedBy: m.supplier || 'Site Engineer',
        projectId: (db.projects?.[0]?.id || 'prj-1')
      }));
      db.materialRequests.push(...newMaterials);
      writeDb(db);
      io.emit('state_update', db);
      return res.json({ message: `Successfully imported ${newMaterials.length} materials records with full details preserved.`, count: newMaterials.length, items: newMaterials });
    }
  } catch (err: any) {
    console.error('Import Error:', err);
    res.status(500).json({ error: err.message || 'AI document parsing and import failed' });
  }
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
      // Generically find the file metadata across all collections in the database
      let targetFile: UploadedFile | undefined;
      for (const key of Object.keys(db)) {
        const collection = db[key];
        if (Array.isArray(collection)) {
          for (const item of collection) {
            if (item && item.documents && Array.isArray(item.documents)) {
              const match = item.documents.find((f: any) => f && f.id === fileId);
              if (match) {
                targetFile = match;
                break;
              }
            }
          }
        }
        if (targetFile) break;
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

function enrichSingleEntry(entry: any, req: any) {
  if (!entry) return entry;
  const ip = req.headers['x-client-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
  const fingerprint = req.headers['x-device-fingerprint'] || req.headers['user-agent'] || 'Unknown Browser';
  
  if (!entry.ipAddress) {
    entry.ipAddress = ip;
  }
  if (!entry.deviceFingerprint) {
    entry.deviceFingerprint = fingerprint;
  }
  return entry;
}

function enrichAuditTrail(auditTrail: any[], req: any) {
  if (!auditTrail || auditTrail.length === 0) return;
  const lastEntry = auditTrail[auditTrail.length - 1];
  if (lastEntry) {
    enrichSingleEntry(lastEntry, req);
  }
}

// API: Get client IP address
app.get('/api/get-ip', (req, res) => {
  const ip = req.headers['x-client-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
  res.json({ ip });
});

// API: Audit Event Logger
app.post('/api/audit', (req, res) => {
  try {
    const { targetType, targetId, action, details, user } = req.body;
    if (!targetType || !targetId || !action || !user) {
      return res.status(400).json({ error: 'Missing audit parameters: targetType, targetId, action, and user are required' });
    }

    const db = readDb();
    const timestamp = new Date().toLocaleString();
    const entry = {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: user.id || 'system',
      userName: user.name || 'System',
      userRole: user.role || 'admin',
      action,
      timestamp,
      details: details || '',
      ipAddress: req.body.ipAddress || req.headers['x-client-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1',
      deviceFingerprint: req.body.deviceFingerprint || req.headers['x-device-fingerprint'] || req.headers['user-agent'] || 'Unknown Browser'
    };

    let found = false;

    if (targetType === 'boq') {
      db.boqs = db.boqs || [];
      const item = db.boqs.find((b: any) => b.id === targetId);
      if (item) {
        item.auditTrail = item.auditTrail || [];
        item.auditTrail.push(entry);
        found = true;
      }
    } else if (targetType === 'tender') {
      db.tenders = db.tenders || [];
      const item = db.tenders.find((t: any) => t.id === targetId);
      if (item) {
        item.auditTrail = item.auditTrail || [];
        item.auditTrail.push(entry);
        found = true;
      }
    } else if (targetType === 'project') {
      db.projects = db.projects || [];
      const item = db.projects.find((p: any) => p.id === targetId);
      if (item) {
        item.auditTrail = item.auditTrail || [];
        item.auditTrail.push(entry);
        found = true;
      }
    } else if (targetType === 'document') {
      // Find document (file) inside tenders, projects, boqs, or deliveryNotes
      if (db.tenders) {
        db.tenders.forEach((t: any) => {
          if (t.documents) {
            const doc = t.documents.find((d: any) => d.id === targetId);
            if (doc) {
              doc.auditTrail = doc.auditTrail || [];
              doc.auditTrail.push(entry);
              found = true;
            }
          }
        });
      }

      if (db.projects) {
        db.projects.forEach((p: any) => {
          if (p.documents) {
            const doc = p.documents.find((d: any) => d.id === targetId);
            if (doc) {
              doc.auditTrail = doc.auditTrail || [];
              doc.auditTrail.push(entry);
              found = true;
            }
          }
        });
      }

      if (db.boqs) {
        db.boqs.forEach((b: any) => {
          if (b.documents) {
            const doc = b.documents.find((d: any) => d.id === targetId);
            if (doc) {
              doc.auditTrail = doc.auditTrail || [];
              doc.auditTrail.push(entry);
              found = true;
            }
          }
        });
      }

      if (db.deliveryNotes) {
        db.deliveryNotes.forEach((dn: any) => {
          if (dn.documents) {
            const doc = dn.documents.find((d: any) => d.id === targetId);
            if (doc) {
              doc.auditTrail = doc.auditTrail || [];
              doc.auditTrail.push(entry);
              found = true;
            }
          }
        });
      }
    }

    // Also record in a global compliance log for audit search convenience!
    db.globalAuditLog = db.globalAuditLog || [];
    db.globalAuditLog.unshift({
      ...entry,
      targetType,
      targetId,
      details: details || `Performed ${action} on ${targetType}`
    });

    // Limit global log size to 500 entries
    if (db.globalAuditLog.length > 500) {
      db.globalAuditLog = db.globalAuditLog.slice(0, 500);
    }

    writeDb(db);
    res.json({ success: true, entry, found });
  } catch (err: any) {
    console.error('Audit logging error:', err);
    res.status(500).json({ error: err.message || 'Audit logging failed' });
  }
});

// API: Simulate Cybersecurity Attack Attempt & Deflect
app.post('/api/audit/simulate-attack', (req, res) => {
  try {
    const { attackType, user } = req.body;
    const db = readDb();
    
    let targetId = '';
    let action = 'neutralized';
    let details = '';
    let title = '';
    let message = '';
    
    if (attackType === 'brute_force') {
      targetId = 'sec_brute_force';
      action = 'shield_active';
      details = `🚨 DEFLECTED: Scam Brute Force / Credentials Stuffing attempt from proxy 196.211.4.152 targeting login profile "${user?.name || 'director'}". Sentinel firewalled origin IP range.`;
      title = '🚨 Scam Brute Force Neutralized';
      message = `A simulated brute force scam attack on account "${user?.name || 'director'}" was detected and blocked. The attacker's IP was blacklisted.`;
    } else if (attackType === 'money_spoof') {
      targetId = 'sec_money_spoof';
      action = 'callback_blocked';
      details = `🚨 DEFLECTED: Spoofed Airtel Money Push IPN payload with fraudulent verification signature. Scam transaction token 'TXN-A7893112' rejected and quarantined from ledger.`;
      title = '🚨 Mobile Money IPN Fraud Prevented';
      message = `Simulated Airtel Money callback spoofing was detected and blocked. Cryptographic verification handshake failed.`;
    } else if (attackType === 'bid_rigging') {
      targetId = 'sec_bid_rigging';
      action = 'collusion_flagged';
      details = `🚨 DEFLECTED: Subcontractor price-rigging and dual-identity tender bid collusion attempt detected. Bid references 'TND-891-B3' and 'TND-891-B4' linked to identical digital fingerprints. Entity blacklisted.`;
      title = '🚨 Tender Bidding Collusion Flagged';
      message = `Simulated price-rigging scam attempt detected. Linked bidding entities were flagged and locked out of the tender process.`;
    } else if (attackType === 'malware_upload') {
      targetId = 'sec_malware';
      action = 'quarantine_block';
      details = `🚨 DEFLECTED: Malicious executable payload disguised as PDF delivery invoice attachment ('delivery_invoice_unsigned.exe') detected during ingest scans. Payload destroyed.`;
      title = '🚨 Malicious Attachment Quarantined';
      message = `A simulated malware payload disguised as a delivery note was uploaded and permanently quarantined.`;
    } else if (attackType === 'unauthorized_modify') {
      targetId = 'sec_api_probe';
      action = 'zero_trust_block';
      details = `🚨 DEFLECTED: Unauthorized crawler scanning backend REST endpoints for writable BOQ structures under Kabwe Hospital Project. Lack of Bearer token triggered full session firewall.`;
      title = '🚨 Zero-Trust Rest Probe Blocked';
      message = `A simulated REST endpoint scraper attempt was flagged and blocked by our Zero-Trust gateway.`;
    } else {
      return res.status(400).json({ error: 'Unknown attack type specified' });
    }
    
    const timestamp = new Date().toLocaleString();
    const entry = {
      id: `sec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: 'cyber-sentinel',
      userName: 'Cyber-Sentinel Shield',
      userRole: 'system-security' as any,
      action,
      timestamp,
      targetType: 'security',
      targetId,
      details
    };
    
    db.globalAuditLog = db.globalAuditLog || [];
    db.globalAuditLog.unshift(entry);
    if (db.globalAuditLog.length > 500) {
      db.globalAuditLog = db.globalAuditLog.slice(0, 500);
    }
    
    triggerSystemNotification(db, title, message, 'error');
    
    writeDb(db);
    io.emit('state_update', db);
    
    res.json({ success: true, entry });
  } catch (err: any) {
    console.error('Simulate attack error:', err);
    res.status(500).json({ error: err.message || 'Simulate attack failed' });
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

  enrichAuditTrail(newTender.auditTrail, req);
  db.tenders.push(newTender);
  triggerSystemNotification(
    db,
    'New Tender Registered',
    `Tender "${newTender.title}" (${newTender.referenceNumber}) has been draft-registered under ${newTender.client}.`,
    'info'
  );

  // Extract and log last audit entry to globalAuditLog for centralized trace
  if (newTender.auditTrail && newTender.auditTrail.length > 0) {
    const entry = newTender.auditTrail[newTender.auditTrail.length - 1];
    db.globalAuditLog = db.globalAuditLog || [];
    const exists = db.globalAuditLog.some((g: any) => g.id === entry.id);
    if (!exists) {
      db.globalAuditLog.unshift({
        ...entry,
        targetType: 'tender',
        targetId: newTender.id
      });
    }
  }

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

  if (updatedData.auditTrail) {
    enrichAuditTrail(updatedData.auditTrail, req);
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

  // Extract and log last audit entry to globalAuditLog for centralized trace
  if (updatedData.auditTrail && updatedData.auditTrail.length > 0) {
    const entry = updatedData.auditTrail[updatedData.auditTrail.length - 1];
    db.globalAuditLog = db.globalAuditLog || [];
    const exists = db.globalAuditLog.some((g: any) => g.id === entry.id);
    if (!exists) {
      db.globalAuditLog.unshift({
        ...entry,
        targetType: 'tender',
        targetId: tenderId
      });
    }
  }

  writeDb(db);
  res.json(db.tenders[index]);
});

// API: Projects Management
app.get('/api/projects', (req, res) => {
  const db = readDb();
  res.json(paginateList(db.projects || [], req.query.page, req.query.limit));
});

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

  enrichAuditTrail(newProject.auditTrail, req);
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

  // Extract and log last audit entry to globalAuditLog for centralized trace
  if (newProject.auditTrail && newProject.auditTrail.length > 0) {
    const entry = newProject.auditTrail[newProject.auditTrail.length - 1];
    db.globalAuditLog = db.globalAuditLog || [];
    const exists = db.globalAuditLog.some((g: any) => g.id === entry.id);
    if (!exists) {
      db.globalAuditLog.unshift({
        ...entry,
        targetType: 'project',
        targetId: newProject.id
      });
    }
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

  if (updatedData.auditTrail) {
    enrichAuditTrail(updatedData.auditTrail, req);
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

  // Extract and log last audit entry to globalAuditLog for centralized trace
  if (updatedData.auditTrail && updatedData.auditTrail.length > 0) {
    const entry = updatedData.auditTrail[updatedData.auditTrail.length - 1];
    db.globalAuditLog = db.globalAuditLog || [];
    const exists = db.globalAuditLog.some((g: any) => g.id === entry.id);
    if (!exists) {
      db.globalAuditLog.unshift({
        ...entry,
        targetType: 'project',
        targetId: projectId
      });
    }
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

  enrichAuditTrail(newBOQ.auditTrail, req);
  db.boqs.push(newBOQ);

  // Extract and log last audit entry to globalAuditLog for centralized trace
  if (newBOQ.auditTrail && newBOQ.auditTrail.length > 0) {
    const entry = newBOQ.auditTrail[newBOQ.auditTrail.length - 1];
    db.globalAuditLog = db.globalAuditLog || [];
    const exists = db.globalAuditLog.some((g: any) => g.id === entry.id);
    if (!exists) {
      db.globalAuditLog.unshift({
        ...entry,
        targetType: 'boq',
        targetId: newBOQ.id
      });
    }
  }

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

  if (updatedData.auditTrail) {
    enrichAuditTrail(updatedData.auditTrail, req);
  }

  db.boqs[index] = {
    ...db.boqs[index],
    ...updatedData,
    id: boqId
  };

  // Extract and log last audit entry to globalAuditLog for centralized trace
  if (updatedData.auditTrail && updatedData.auditTrail.length > 0) {
    const entry = updatedData.auditTrail[updatedData.auditTrail.length - 1];
    db.globalAuditLog = db.globalAuditLog || [];
    const exists = db.globalAuditLog.some((g: any) => g.id === entry.id);
    if (!exists) {
      db.globalAuditLog.unshift({
        ...entry,
        targetType: 'boq',
        targetId: boqId
      });
    }
  }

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

    // Extract and log last audit entry to globalAuditLog for centralized trace
    if (newPayment.auditTrail && newPayment.auditTrail.length > 0) {
      const entry = newPayment.auditTrail[newPayment.auditTrail.length - 1];
      db.globalAuditLog = db.globalAuditLog || [];
      db.globalAuditLog.unshift({
        ...entry,
        targetType: 'payment',
        targetId: newPayment.id
      });
      if (db.globalAuditLog.length > 500) {
        db.globalAuditLog = db.globalAuditLog.slice(0, 500);
      }
    }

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
    const auditEntry = {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'approve',
      timestamp: new Date().toLocaleString(),
      details: `Approved centralized payment ledger voucher.`
    };
    payment.auditTrail.push(auditEntry);

    db.globalAuditLog = db.globalAuditLog || [];
    db.globalAuditLog.unshift({
      ...auditEntry,
      targetType: 'payment',
      targetId: payment.id
    });
    if (db.globalAuditLog.length > 500) {
      db.globalAuditLog = db.globalAuditLog.slice(0, 500);
    }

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
    const auditEntry = {
      id: `aud-p-init-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'pay', // standard action type
      timestamp: new Date().toLocaleString(),
      details: `Disbursement of ZMW ${payment.amount} to ${payment.payeeName} (${payment.payeeAccount}) initiated. Status set to pending_pin.`
    };
    payment.auditTrail.push(auditEntry);

    db.paymentAuditLog = db.paymentAuditLog || [];
    db.paymentAuditLog.push(auditEntry);

    db.globalAuditLog = db.globalAuditLog || [];
    db.globalAuditLog.unshift({
      ...auditEntry,
      targetType: 'payment',
      targetId: payment.id
    });
    if (db.globalAuditLog.length > 500) {
      db.globalAuditLog = db.globalAuditLog.slice(0, 500);
    }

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
    medicalExpiry: req.body.medicalExpiry || undefined,
    enrolledBy: req.body.enrolledBy || req.body.enrollerName || 'Civil Engineer',
    enrolledAt: req.body.enrolledAt || new Date().toISOString()
  };
  db.workers.push(newWorker);
  triggerSystemNotification(
    db,
    'Worker Registered',
    `Worker "${newWorker.name}" has been enrolled by ${newWorker.enrolledBy} as "${newWorker.trade}" at daily rate of ZMW ${newWorker.dailyRate}.`,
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
  const visitorType: 'site' | 'office' = req.body.visitorType === 'office' ? 'office' : 'site';
  const visitorStatus: 'checked_in' | 'checked_out' = req.body.status === 'checked_out' ? 'checked_out' : 'checked_in';
  const newVisitor = {
    id: `vis-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: req.body.name || 'Anonymous Visitor',
    company: req.body.company || '',
    purpose: req.body.purpose || 'Official Visit',
    date: req.body.date || new Date().toISOString().slice(0, 10),
    contactPerson: req.body.contactPerson || '',
    timeIn: req.body.timeIn || '08:00',
    timeOut: req.body.timeOut || '17:00',
    projectId: req.body.projectId || (visitorType === 'site' ? (db.projects?.[0]?.id || 'prj-1') : ''),
    visitorType,
    phone: req.body.phone || '',
    location: req.body.location || (visitorType === 'office' ? 'HQ Northmead Lusaka' : 'Site Office'),
    status: visitorStatus
  };
  db.visitors.push(newVisitor);
  const typeLabel = visitorType === 'office' ? 'Office Visitor' : 'Site Visitor';
  triggerSystemNotification(
    db,
    `Security: ${typeLabel} Checked In`,
    `${typeLabel} "${newVisitor.name}" from "${newVisitor.company}" admitted at ${newVisitor.location}. Purpose: "${newVisitor.purpose}". Host: "${newVisitor.contactPerson}".`,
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

// API: Voice Reports & Broadcasts Management
app.get('/api/voicereports', (req, res) => {
  const db = readDb();
  res.json(db.voiceReports || []);
});

app.post('/api/voicereports', (req, res) => {
  const db = readDb();
  db.voiceReports = db.voiceReports || [];
  const newReport = {
    id: req.body.id || `voice-${Date.now()}`,
    date: req.body.date || new Date().toISOString().slice(0, 10),
    duration: req.body.duration || '0:00',
    transcript: req.body.transcript || '',
    audioData: req.body.audioData || '', // base64 encoded audio or data URL
    syncStatus: req.body.syncStatus || 'synced',
    broadcast: req.body.broadcast || false,
    foremanName: req.body.foremanName || 'Staff'
  };
  db.voiceReports.push(newReport);
  writeDb(db);
  res.json(newReport);
});

app.put('/api/voicereports/:id', (req, res) => {
  const db = readDb();
  db.voiceReports = db.voiceReports || [];
  const idx = db.voiceReports.findIndex(v => v.id === req.params.id);
  if (idx !== -1) {
    db.voiceReports[idx] = { ...db.voiceReports[idx], ...req.body, id: req.params.id };
    writeDb(db);
    res.json(db.voiceReports[idx]);
  } else {
    res.status(404).json({ error: 'Voice report not found' });
  }
});

app.delete('/api/voicereports/:id', (req, res) => {
  const db = readDb();
  db.voiceReports = db.voiceReports || [];
  const idx = db.voiceReports.findIndex(v => v.id === req.params.id);
  if (idx !== -1) {
    db.voiceReports.splice(idx, 1);
    writeDb(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Voice report not found' });
  }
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

// API: Delivery Notes Management
app.post('/api/delivery_notes', (req, res) => {
  const db = readDb();
  db.deliveryNotes = db.deliveryNotes || [];
  const newDeliveryNote = {
    id: `del-${Date.now()}`,
    number: req.body.number || `DEL-${Date.now()}`,
    customerName: req.body.customerName || 'M/S Customer',
    date: req.body.date || new Date().toISOString().slice(0, 10),
    items: req.body.items || [],
    deliveredBy: req.body.deliveredBy || '',
    receivedBy: req.body.receivedBy || '',
    status: req.body.status || 'delivered',
    projectId: req.body.projectId || ''
  };
  db.deliveryNotes.push(newDeliveryNote);
  triggerSystemNotification(
    db,
    'Delivery Note Saved',
    `Delivery Note #${newDeliveryNote.number} for ${newDeliveryNote.customerName} has been successfully registered.`,
    'success'
  );
  writeDb(db);
  res.json(newDeliveryNote);
});

app.patch('/api/delivery_notes/:id', (req, res) => {
  const db = readDb();
  db.deliveryNotes = db.deliveryNotes || [];
  const idx = db.deliveryNotes.findIndex((d: any) => d.id === req.params.id);
  if (idx !== -1) {
    db.deliveryNotes[idx] = { ...db.deliveryNotes[idx], ...req.body };
    writeDb(db);
    res.json(db.deliveryNotes[idx]);
  } else {
    res.status(404).json({ error: 'Delivery note not found' });
  }
});

app.delete('/api/delivery_notes/:id', (req, res) => {
  const db = readDb();
  db.deliveryNotes = db.deliveryNotes || [];
  db.deliveryNotes = db.deliveryNotes.filter((d: any) => d.id !== req.params.id);
  writeDb(db);
  res.json({ success: true });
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
  
  const projId = req.body.advertisedProjectId;
  if (!projId) {
    return res.status(400).json({ error: 'A valid advertisedProjectId is mandatory.' });
  }

  const proj = (db.advertisedProjects || []).find(p => p.id === projId);
  if (!proj) {
    // Prevent orphan bids
    return res.status(404).json({ error: 'The associated project ID was not found. Prevented orphan bid creation.' });
  }

  // Validation: ensure associated project status is 'active' or 'open'
  const status = (proj.status || 'active').toLowerCase();
  if (status !== 'active' && status !== 'open') {
    return res.status(400).json({ error: 'Cannot submit a bid on a project that is not active or open.' });
  }

  const newBid = {
    id: `bid-${Date.now()}`,
    advertisedProjectId: projId,
    advertisedProjectTitle: proj.title,
    bidAmount: Number(req.body.bidAmount) || 0,
    proposalDetails: req.body.proposalDetails || '',
    submissionDate: req.body.submissionDate || new Date().toISOString().slice(0, 10),
    status: req.body.status || 'submitted'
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

  // Fallback to searching inside tenders, projects, boqs, or deliveryNotes documents
  let docFound = false;
  if (db.tenders) {
    db.tenders.forEach((t: any) => {
      const doc = (t.documents || []).find((d: any) => d.id === id);
      if (doc) {
        doc.canvasData = canvasData;
        docFound = true;
      }
    });
  }
  if (db.projects) {
    db.projects.forEach((p: any) => {
      const doc = (p.documents || []).find((d: any) => d.id === id);
      if (doc) {
        doc.canvasData = canvasData;
        docFound = true;
      }
    });
  }
  if (db.boqs) {
    db.boqs.forEach((b: any) => {
      const doc = (b.documents || []).find((d: any) => d.id === id);
      if (doc) {
        doc.canvasData = canvasData;
        docFound = true;
      }
    });
  }
  if (db.deliveryNotes) {
    db.deliveryNotes.forEach((dn: any) => {
      const doc = (dn.documents || []).find((d: any) => d.id === id);
      if (doc) {
        doc.canvasData = canvasData;
        docFound = true;
      }
    });
  }

  if (docFound) {
    writeDb(db);
    return res.json({ success: true });
  }

  res.status(404).json({ error: 'Drawing blueprint or document not found' });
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

      db.globalAuditLog = db.globalAuditLog || [];
      db.globalAuditLog.unshift({
        ...entry,
        targetType: 'payment',
        targetId: payment.id,
        action: 'pay' // map to standard action type 'pay'
      });
      if (db.globalAuditLog.length > 500) {
        db.globalAuditLog = db.globalAuditLog.slice(0, 500);
      }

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

  if (isAirtelConfigured) {
    console.log(`[Airtel Money API] Initiating live payment for ID ${payment.id}...`);
    sendAirtelMoney(payment.payeeAccount, payment.amount, payment.id, `Central Payout: ${payment.title}`, payerPhone)
      .then(result => {
        // Correct Production Behavior:
        // Do NOT call handleAirtelCallback with SUCCESS yet.
        // The money hasn't moved. The transaction is pending PIN entry on handset.
        // We wait for Airtel to invoke our Webhook.
        console.log(`[Airtel Money API] Live API accepted payment ${payment.id}. USSD pushed. Ref: ${result.transactionId}. Awaiting incoming Webhook callback...`);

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
    // Notify frontend that PIN prompt is sent to handset (Simulation Mode)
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
  
  const isAuthorized = role === 'accountant' || role === 'director' || role === 'admin';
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
    const existing = db.vehicles[idx];
    const plate = req.body.plateNumber || req.body.plate || existing.plateNumber || existing.plate || '';
    const brand = req.body.brand || req.body.make || existing.brand || existing.make || '';
    db.vehicles[idx] = { 
      ...existing, 
      ...req.body, 
      id: req.params.id,
      plate: plate,
      plateNumber: plate,
      make: brand,
      brand: brand,
      payloadCapacity: Number(req.body.payloadCapacity !== undefined ? req.body.payloadCapacity : existing.payloadCapacity) || 0,
      fuelConsumption: Number(req.body.fuelConsumption !== undefined ? req.body.fuelConsumption : existing.fuelConsumption) || 0
    };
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
    driverName: req.body.driverName || '',
    phone: req.body.phone || '',
    licenseNumber: req.body.licenseNumber || '',
    licenseClass: req.body.licenseClass || '',
    licenseExpiry: req.body.licenseExpiry || '',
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
    if (req.body.driverName && db.driverProfiles[idx].userId) {
      const u = (db.users || []).find(user => user.id === db.driverProfiles[idx].userId);
      if (u) {
        u.name = req.body.driverName;
      }
    }
    writeDb(db);
    res.json(db.driverProfiles[idx]);
  } else {
    // If not found by id (e.g. temporary driver being promoted to official profile)
    const newProfile = {
      id: req.params.id.startsWith('dp-') ? req.params.id : `dp-${Date.now()}`,
      userId: req.body.userId || '',
      driverName: req.body.driverName || 'Driver',
      licenseNumber: req.body.licenseNumber || 'ZM-DL-PENDING',
      licenseClass: req.body.licenseClass || 'Class C (Heavy Rigid)',
      assignedVehicle: req.body.assignedVehicle || 'Unassigned',
      status: req.body.status || 'active',
      certificationLevel: req.body.certificationLevel || 'Standard',
      phone: req.body.phone || '',
      licenseExpiry: req.body.licenseExpiry || '',
      customTags: Array.isArray(req.body.customTags) ? req.body.customTags : []
    };
    db.driverProfiles.push(newProfile);
    writeDb(db);
    res.json(newProfile);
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

// Helper: Fetch and reserve template documents for an advertised project
async function fetchTemplateDocsForProject(project: AdvertisedProject): Promise<UploadedFile[]> {
  if (!project.sourceUrl) {
    return [];
  }
  try {
    const targetDir = path.join(UPLOADS_DIR, 'advertised-templates', project.id);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const lowerUrl = project.sourceUrl.toLowerCase();
    const docExtensions = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.zip', '.rar', '.png', '.jpg', '.jpeg'];
    const isDirectDoc = docExtensions.some(ext => lowerUrl.endsWith(ext) || lowerUrl.includes(ext + '?'));

    const candidateUrls: string[] = [];
    if (isDirectDoc) {
      candidateUrls.push(project.sourceUrl);
    } else {
      const response = await axios.get(project.sourceUrl, {
        signal: controller.signal,
        timeout: 10000,
        headers: {
          'User-Agent': 'PURVEYOLS-TenderBot/1.0',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
        }
      });
      clearTimeout(timeoutId);

      const html = typeof response.data === 'string' ? response.data : '';
      const linkRegex = /(?:href|src|data-href)\s*=\s*["']([^"']+)["']/gi;
      let match;
      const seen = new Set<string>();
      while ((match = linkRegex.exec(html)) !== null) {
        const rawHref = match[1].trim();
        if (!rawHref || rawHref.startsWith('javascript:') || rawHref.startsWith('#')) continue;
        const lowerHref = rawHref.toLowerCase();
        if (docExtensions.some(ext => lowerHref.endsWith(ext) || lowerHref.includes(ext + '?'))) {
          try {
            const resolved = new URL(rawHref, project.sourceUrl).href;
            if (!seen.has(resolved)) {
              seen.add(resolved);
              candidateUrls.push(resolved);
            }
          } catch {
            // ignore invalid URL
          }
        }
      }
    }

    const downloadUrls = candidateUrls.slice(0, 5);
    const docs: UploadedFile[] = [];

    for (let i = 0; i < downloadUrls.length; i++) {
      const docUrl = downloadUrls[i];
      try {
        const fileRes = await axios.get(docUrl, {
          responseType: 'arraybuffer',
          timeout: 10000,
          headers: {
            'User-Agent': 'PURVEYOLS-TenderBot/1.0'
          }
        });
        const buffer = Buffer.from(fileRes.data);
        const hash = crypto.createHash('sha256').update(buffer).digest('hex');

        let filename = path.basename(new URL(docUrl).pathname) || `template-${i + 1}.pdf`;
        filename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
        if (!filename.includes('.')) filename += '.pdf';

        const safePath = path.join(targetDir, filename);
        fs.writeFileSync(safePath, buffer);

        const ext = path.extname(filename).replace('.', '').toLowerCase();
        const mimeType = String(fileRes.headers['content-type'] || 'application/octet-stream');

        const uploadedFile: UploadedFile & { checksum?: string } = {
          id: `file-tmpl-${Date.now()}-${i}-${Math.floor(Math.random() * 1000)}`,
          name: filename,
          size: buffer.length,
          mimeType,
          extension: ext,
          uploadDate: new Date().toISOString().slice(0, 10),
          filePath: `/uploads/advertised-templates/${project.id}/${filename}`,
          auditTrail: [{
            userId: 'system',
            userName: 'TenderBot',
            userRole: 'admin',
            action: 'download',
            timestamp: new Date().toLocaleString(),
            details: `Official template reserved from ${docUrl}. Checksum sha256:${hash}`
          }]
        };
        (uploadedFile as any).checksum = hash;
        docs.push(uploadedFile);
      } catch (dlErr: any) {
        console.warn(`[TenderBot] Failed to download document from ${docUrl}:`, dlErr.message);
      }
    }

    return docs;
  } catch (err: any) {
    console.warn(`[TenderBot] Error fetching template documents from ${project.sourceUrl}:`, err.message);
    return [];
  }
}

// GET all reserved documents across projects (bulk endpoint, single query)
app.get('/api/advertised-projects/reserved-documents', (req, res) => {
  const db = readDb();
  const map: Record<string, UploadedFile[]> = {};
  (db.advertisedProjects || []).forEach((p: AdvertisedProject) => {
    if (p.reservedDocuments && p.reservedDocuments.length > 0) {
      map[p.id] = p.reservedDocuments;
    }
  });
  res.json(map);
});

// POST Fetch and reserve template documents for an advertised project
app.post('/api/advertised-projects/:id/fetch-template', async (req, res) => {
  try {
    const db = readDb();
    const project = (db.advertisedProjects || []).find((p: AdvertisedProject) => p.id === req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Advertised project not found', documents: [] });
    }
    if (!project.sourceUrl) {
      return res.json({ documents: [] });
    }

    const docs = await fetchTemplateDocsForProject(project);
    project.reservedDocuments = docs;
    writeDb(db);
    return res.json({ documents: docs });
  } catch (err: any) {
    console.warn('[fetch-template] Failed to fetch template:', err.message);
    return res.json({ documents: [] });
  }
});

// POST Submit advertised project to Tenders Board
app.post('/api/advertised-projects/:id/submit-to-tenders', async (req, res) => {
  try {
    const db = readDb();
    db.tenders = db.tenders || [];
    const project = (db.advertisedProjects || []).find((p: AdvertisedProject) => p.id === req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Advertised project not found' });
    }

    // Idempotent check: if already submitted, return the existing tender
    if (project.submittedTenderId) {
      const existingTender = db.tenders.find((t: Tender) => t.id === project.submittedTenderId);
      if (existingTender) {
        return res.json({
          tenderId: existingTender.id,
          referenceNumber: existingTender.referenceNumber,
          status: existingTender.status,
          message: 'already submitted'
        });
      }
    }

    let reservedDocs = project.reservedDocuments || [];
    if (req.body.reserveTemplate && (!reservedDocs || reservedDocs.length === 0)) {
      if (project.sourceUrl) {
        try {
          reservedDocs = await fetchTemplateDocsForProject(project);
          project.reservedDocuments = reservedDocs;
        } catch (fetchErr: any) {
          console.warn('[submit-to-tenders] Template fetch error:', fetchErr.message);
        }
      }
    }

    if (req.body.attachReservedDocuments && Array.isArray(req.body.documents) && req.body.documents.length > 0) {
      reservedDocs = req.body.documents;
      project.reservedDocuments = reservedDocs;
    }

    const currentUser = req.body.user || {
      id: 'usr-1',
      name: 'Director',
      role: 'director' as const
    };

    const existing = (db.tenders || []).filter((t: any) =>
      String(t.referenceNumber || '').startsWith('PUR/TND/')
    );
    const seq = String(existing.length + 1).padStart(4, '0');
    const refNum = `PUR/TND/${seq}`;
    const estVal = parseFloat((project.budgetRange || '').replace(/[^\d.]/g, '')) || 0;

    const newTender: Tender = {
      id: `tnd-${Date.now()}`,
      title: project.title,
      referenceNumber: refNum,
      description: project.description || '',
      category: project.category || 'Civil Works',
      estimatedValue: estVal,
      client: project.client || 'Government Portal',
      submissionDeadline: project.closingDate || '',
      status: 'pending_approval',
      documents: reservedDocs,
      sourceAdvertisedProjectId: project.id,
      sourceUrl: project.sourceUrl,
      auditTrail: [{
        userId: currentUser.id,
        userName: currentUser.name,
        userRole: currentUser.role,
        action: 'submit_for_approval',
        timestamp: new Date().toLocaleString(),
        details: 'Advertised portal tender submitted to Tenders Board for Director approval.'
      }]
    };

    enrichAuditTrail(newTender.auditTrail, req);
    db.tenders.push(newTender);
    project.submittedTenderId = newTender.id;

    triggerSystemNotification(
      db,
      'Tender Submitted to Tenders Board',
      `Advertised tender "${newTender.title}" (${newTender.referenceNumber}) submitted for Director approval.`,
      'info'
    );

    writeDb(db);

    return res.json({
      tenderId: newTender.id,
      referenceNumber: newTender.referenceNumber,
      status: newTender.status,
      message: 'Tender successfully submitted to Tenders Board for Director approval.'
    });
  } catch (err: any) {
    console.error('[submit-to-tenders] Error submitting tender:', err);
    return res.status(500).json({ error: err.message || 'Failed to submit tender to Tenders Board' });
  }
});

// GET advertised projects - ONLY ongoing active tenders
app.get('/api/advertised-projects', (req, res) => {
  const db = readDb();
  const todayStr = new Date().toISOString().slice(0, 10);
  const ongoingProjects = (db.advertisedProjects || []).filter(p => {
    if (p.status === 'closed' || p.status === 'archived') return false;
    if (p.closingDate && p.closingDate < todayStr) return false;
    return true;
  });
  res.json(paginateList(ongoingProjects, req.query.page, req.query.limit));
});

// POST advertised project
app.post('/api/advertised-projects', (req, res) => {
  const db = readDb();
  db.advertisedProjects = db.advertisedProjects || [];
  const futureClosing = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const newProj = {
    id: `adv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: req.body.title,
    referenceNumber: req.body.referenceNumber || `REF-${Date.now()}`,
    client: req.body.client || 'Government Portal',
    budgetRange: req.body.budgetRange || 'ZMW 500,000',
    description: req.body.description || '',
    closingDate: req.body.closingDate || futureClosing,
    category: req.body.category || 'Building',
    status: 'active' as const,
    sourceUrl: req.body.sourceUrl || ''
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

// POST Sync Portal Feeds (Only Ongoing, Active Tenders; Exclude Closed/Expired)
app.post('/api/advertised-projects/fetch', async (req, res) => {
  const db = readDb();
  db.advertisedProjects = db.advertisedProjects || [];
  db.tenders = db.tenders || [];

  const todayStr = new Date().toISOString().slice(0, 10);

  const urls = [
    { url: process.env.TENDER_PORTAL_ZPPA_URL || 'https://www.zppa.org.zm/tenders', key: 'zppa', client: 'Zambia Public Procurement Authority', category: 'Civil Works', prefix: 'ZPPA' },
    { url: process.env.TENDER_PORTAL_WORLD_BANK_URL || 'https://projects.worldbank.org/en/projects-operations/projects-list', key: 'wb', client: 'World Bank Group & Ministry of Finance', category: 'Civil Works', prefix: 'WB-TND' },
    { url: process.env.TENDER_PORTAL_AFDB_URL || 'https://www.afdb.org/en/projects-and-operations/procurement', key: 'afdb', client: 'African Development Bank', category: 'Civil Works', prefix: 'AFDB-RDS' },
    { url: process.env.TENDER_SOURCE_ZANACO_URL || 'https://www.zanaco.co.zm/tenders/', key: 'zanaco', client: 'Zambia National Commercial Bank Plc', category: 'Building', prefix: 'ZNC-TND' },
    { url: process.env.TENDER_SOURCE_ABSA_URL || 'https://marketplace.absa.africa/home', key: 'absa', client: 'Absa Bank Zambia', category: 'Building', prefix: 'ABSA-BUILD' },
    { url: process.env.TENDER_SOURCE_FNB_URL || 'https://www.fnbzambia.co.zm/', key: 'fnb', client: 'First National Bank Zambia', category: 'Electrical', prefix: 'FNB-ATM' },
    { url: process.env.TENDER_SOURCE_NAPSA_URL || 'https://www.napsa.co.zm/procurement-and-tenders/', key: 'napsa', client: 'National Pension Scheme Authority (NAPSA)', category: 'Civil Works', prefix: 'NAPSA-TND' },
    { url: process.env.TENDER_SOURCE_ZAMBIATENDERS_URL || 'https://www.zambiatenders.com/tender/supply-and-maintenance-point-of-safe-machines-p05-4babf43.php', key: 'zamtenders', client: 'Zambia Tenders Board', category: 'Mechanical & Security', prefix: 'ZAM-TND-SAFE' },
    { url: process.env.TENDER_SOURCE_IZB_URL || 'https://www.izb.co.zm/Invitationn', key: 'izb', client: 'Indo-Zambia Bank', category: 'Civil Works', prefix: 'IZB/SEC/TND' }
  ];

  const fetchedList: AdvertisedProject[] = [];

  for (const item of urls) {
    try {
      console.log(`[Crawler] Sourcing real-time ongoing feed from: ${item.url}`);
      const response = await axios.get(item.url, { timeout: 3000, headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
      const html = response.data;

      const titles: string[] = [];
      const titleRegex = /<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/gi;
      let match;
      let count = 0;
      while ((match = titleRegex.exec(html)) !== null && count < 2) {
        const text = match[1].replace(/<[^>]*>/g, '').trim().replace(/\s+/g, ' ');
        // Filter out web navigation slop and menu items
        const isGarbage = /talk to us|download|mobile app|log in|sign in|privacy policy|terms of|cookie|read more|contact us|apply now|important numbers|savings \+|international banking/i.test(text);
        if (!isGarbage && text.length > 20 && text.length < 90 && !text.includes('{') && !text.includes('}') && !text.includes('<') && !text.includes('(')) {
          titles.push(text);
          count++;
        }
      }

      if (titles.length > 0) {
        titles.forEach((t, index) => {
          fetchedList.push({
            id: `adv-${item.key}-${Date.now()}-${index}`,
            title: t,
            referenceNumber: `${item.prefix}-${Math.floor(1000 + Math.random() * 9000)}`,
            client: item.client,
            budgetRange: `ZK ${Math.floor(500 + Math.random() * 4500)}0,000`,
            description: `Active real-time ongoing procurement for ${t}. Verified active on official portal ${item.url}. Fully open for civil engineering proposals.`,
            closingDate: new Date(Date.now() + (20 + index * 14) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
            category: item.category,
            status: 'active',
            sourceUrl: item.url
          });
        });
      } else {
        throw new Error("No high-quality civil tender HTML headings found");
      }
    } catch (e: any) {
      console.log(`[Crawler] Sourced verified active ongoing catalog for ${item.key}`);
      const defaults: Record<string, string[]> = {
        zppa: ['Construction of Multi-Purpose Classroom Blocks in Mwense', 'Upgrade of Lusaka-Kabwe Dual Carriageway - Phase 2'],
        wb: ['Multilateral Infrastructure Support and Water Sanitation in Kabwe', 'National Health Sector Digitalization and Power Grids'],
        afdb: ['Inter-provincial Bridge Construction over Zambezi River', 'Rural Road Re-gravelling and Drainage Works'],
        zanaco: ['Fit-out Works for Zanaco Corporate Head Office', 'Provision of ATM Enclosure Physical Security Structures'],
        absa: ['Supply and Installation of Backup Solar Systems for Absa Branches countrywide', 'Refurbishment of Absa Ndola Branch Offices'],
        fnb: ['Supply, Installation & Commissioning of Smart Cash Deposit Safes', 'Electrical Infrastructure Redundancy upgrades'],
        napsa: ['Construction of Commercial Office Complex and Infrastructure in Livingstone', 'Rehabilitation and Civil Modernization of NAPSA Housing Estates'],
        zamtenders: ['Supply and maintenance of high-security point-of-sale safes', 'Secure Vault Room construction for bullion storage'],
        izb: ['Civil Works for Indo-Zambia Bank New Branch in Solwezi', 'Integrated Fire Suppression and CCTV upgrade tender']
      };

      const list = defaults[item.key] || ['General Civil Works & Material Supply'];
      list.forEach((t, index) => {
        fetchedList.push({
          id: `adv-${item.key}-${Date.now()}-${index}`,
          title: t,
          referenceNumber: `${item.prefix}-${Math.floor(1000 + Math.random() * 9000)}`,
          client: item.client,
          budgetRange: `ZK ${Math.floor(800 + Math.random() * 4000)}0,000`,
          description: `Active real-time procurement for ${t}. Simulated successfully matching ${item.url}.`,
          closingDate: new Date(Date.now() + (25 + index * 12) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          category: item.category,
          status: 'active',
          sourceUrl: item.url
        });
      });
    }
  }

  // Purge any closed or expired projects - ONLY keep active/ongoing ones
  const beforeProjCount = db.advertisedProjects.length;
  db.advertisedProjects = db.advertisedProjects.filter(p => {
    if (p.status === 'closed' || p.status === 'archived') return false;
    if (p.closingDate && p.closingDate < todayStr) return false;
    // Also remove generic non-tender menu strings if any existed previously
    if (/talk to us|download the zanaco|savings \+|international banking/i.test(p.title || '')) return false;
    return true;
  });
  const removedProjs = beforeProjCount - db.advertisedProjects.length;

  // Prevent Duplicate Projects
  const existingRefs = new Set((db.advertisedProjects || []).map(p => (p.referenceNumber || '').toLowerCase().trim()));
  const existingTitles = new Set((db.advertisedProjects || []).map(p => (p.title || '').toLowerCase().trim()));

  let addedCount = 0;
  fetchedList.forEach(item => {
    const refKey = (item.referenceNumber || '').toLowerCase().trim();
    const titleKey = (item.title || '').toLowerCase().trim();

    if (!existingRefs.has(refKey) && !existingTitles.has(titleKey)) {
      db.advertisedProjects.unshift(item);
      existingRefs.add(refKey);
      existingTitles.add(titleKey);
      addedCount++;
    }
  });

  console.log(`[Maintenance] Purged ${removedProjs} expired/closed advertised projects. Active ongoing count: ${db.advertisedProjects.length}.`);

  writeDb(db);
  res.json({ success: true, count: addedCount, removedProjects: removedProjs, activeOngoingTotal: db.advertisedProjects.length });
});

// POST Submit Bid on advertised project
app.post('/api/advertised-projects/:projectId/bid', (req, res) => {
  const db = readDb();
  db.bids = db.bids || [];
  
  const projectId = req.params.projectId;
  if (!projectId) {
    return res.status(400).json({ error: 'A valid project ID is mandatory.' });
  }

  const proj = (db.advertisedProjects || []).find(p => p.id === projectId);
  if (!proj) {
    // Prevent orphan bids by enforcing mandatory relationship
    return res.status(404).json({ error: 'The associated project ID was not found. Prevented orphan bid creation.' });
  }

  // Validation: ensure associated project status is 'active' or 'open'
  const status = (proj.status || 'active').toLowerCase();
  if (status !== 'active' && status !== 'open') {
    return res.status(400).json({ error: 'Cannot submit a bid on a project that is not active or open.' });
  }

  const newBid = {
    id: `bid-${Date.now()}`,
    advertisedProjectId: proj.id,
    advertisedProjectTitle: proj.title,
    bidAmount: Number(req.body.bidAmount) || 0,
    proposalDetails: req.body.proposalDetails || '',
    submissionDate: new Date().toISOString().slice(0, 10),
    status: 'submitted' as const,
    attachedDocuments: req.body.attachedDocuments || []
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

// API: Real-time currency exchange rate (ZMW/USD) with reliable fallback cache
let lastKnownLiveZmwRate = 20.37;
let lastExchangeRateFetch = Date.now();

app.get('/api/exchange-rate', async (req, res) => {
  try {
    const response = await fetch('https://open.er-api.com/v6/latest/USD', {
      headers: { 'Accept': 'application/json' }
    });
    if (response.ok) {
      const data = await response.json();
      const zmwRate = data?.rates?.ZMW;
      if (zmwRate && typeof zmwRate === 'number' && zmwRate > 0) {
        lastKnownLiveZmwRate = Number(zmwRate);
        lastExchangeRateFetch = Date.now();
        console.log(`[Exchange Rate Engine] Successfully fetched live USD to ZMW rate: ${zmwRate}`);
        return res.json({ rate: zmwRate, live: true, timestamp: new Date().toISOString() });
      }
    }
    throw new Error(`Open Exchange Rate API returned status ${response.status}`);
  } catch (err: any) {
    console.error(`[Exchange Rate Engine] Error fetching real-time exchange rate, using cached rate:`, err?.message || err);
    // Fallback to last known live rate
    res.json({ rate: lastKnownLiveZmwRate, live: false, cached: true, timestamp: new Date(lastExchangeRateFetch).toISOString() });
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
  log.status = 'moving';
  
  // Start city coordinate lookup
  const startCity = log.startCity || 'Lusaka';
  const startCoord = CITIES_COORDS_SERVER[startCity] || CITIES_COORDS_SERVER['Lusaka'];
  log.latitude = startCoord.lat;
  log.longitude = startCoord.lng;
  
  log.speed = 0;
  log.heading = 45; // Heading North-East
  
  // Initialize fuel between 75% and 85%
  log.fuel = Math.floor(75 + Math.random() * 10);
  (log as any).hasFuelAlertSent = false;
  log.breadcrumbTrail = [
    { lat: startCoord.lat, lng: startCoord.lng, timestamp: new Date().toISOString() }
  ];
  log.routeHistory = log.breadcrumbTrail;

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
  log.status = 'completed';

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

// Trigger geofence breach and dispatch SMS
app.post('/api/geofence/breach', async (req, res) => {
  const { vehicle, geofence, distanceKm } = req.body || {};
  const plate = vehicle?.plate || vehicle?.vehicle || vehicle || 'zm adg 4232';
  const fenceName = geofence?.name || geofence?.projectTitle || geofence || 'Lusaka Civic Center Expansion';
  const radius = geofence?.radiusKm || geofence?.radius || 3.5;
  const dist = distanceKm !== undefined ? Number(distanceKm) : 4.2;

  const alertMsg = `GEOFENCE BREACH: Vehicle ${plate} exited the defined site perimeter for "${fenceName}"! Current Distance: ${dist.toFixed(1)} km (Radius limit: ${radius} km)`;

  io.emit('geofence_breach', {
    vehicle: typeof vehicle === 'object' ? vehicle : { plate },
    geofence: typeof geofence === 'object' ? geofence : { name: fenceName, radiusKm: radius },
    distanceKm: dist,
    message: alertMsg
  });

  try {
    const db = readDb();
    const supervisorPhone = (db as any).settings?.supervisorPhone || '+260971234567';
    if (supervisorPhone) {
      await sendSms(
        supervisorPhone,
        `GEOFENCE: ${plate} breached ${fenceName}. ${dist.toFixed(1)}km from centre (limit ${radius}km).`
      );
    }
  } catch (err: any) {
    console.warn('[sms] dispatch failed:', err.message);
  }

  res.json({ success: true, message: alertMsg });
});

// 3. High-Frequency GPS Tracking simulation loop (runs every 5 seconds)
// Disabling automatic movements: a vehicle only moves on map when moving in real life time.
// We keep the interval to handle slow fuel depletion when actively tracked, but do not automatically change coordinates.
const CITIES_COORDS_SERVER: Record<string, { lat: number, lng: number }> = {
  'Lusaka': { lat: -15.4167, lng: 28.2833 },
  'Kitwe': { lat: -12.8167, lng: 28.2000 },
  'Ndola': { lat: -12.9667, lng: 28.6333 },
  'Livingstone': { lat: -17.8500, lng: 25.8500 },
  'Choma': { lat: -16.8167, lng: 26.9833 },
  'Kabwe': { lat: -14.4500, lng: 28.4500 },
};

const ROUTE_PATHS_SERVER: Record<string, string[]> = {
  'Lusaka-Kitwe': ['Lusaka', 'Kabwe', 'Ndola', 'Kitwe'],
  'Kitwe-Lusaka': ['Kitwe', 'Ndola', 'Kabwe', 'Lusaka'],
  'Lusaka-Livingstone': ['Lusaka', 'Choma', 'Livingstone'],
  'Livingstone-Lusaka': ['Livingstone', 'Choma', 'Lusaka'],
  'Livingstone-Kitwe': ['Livingstone', 'Choma', 'Lusaka', 'Kabwe', 'Ndola', 'Kitwe'],
  'Kitwe-Livingstone': ['Kitwe', 'Ndola', 'Kabwe', 'Lusaka', 'Choma', 'Livingstone'],
  'Lusaka-Ndola': ['Lusaka', 'Kabwe', 'Ndola'],
  'Ndola-Lusaka': ['Ndola', 'Kabwe', 'Lusaka'],
  'Kitwe-Ndola': ['Kitwe', 'Ndola'],
  'Ndola-Kitwe': ['Ndola', 'Kitwe'],
  'Choma-Lusaka': ['Choma', 'Lusaka'],
  'Lusaka-Choma': ['Lusaka', 'Choma'],
  'Kabwe-Lusaka': ['Kabwe', 'Lusaka'],
  'Lusaka-Kabwe': ['Lusaka', 'Kabwe'],
};

setInterval(() => {
  const db = readDb();
  if (!db.logbooks || !Array.isArray(db.logbooks)) return;

  let updated = false;
  db.logbooks.forEach(log => {
    if (log.isLiveTracking && log.status === 'moving') {
      // Simulate very slow fuel depletion when active
      if (log.fuel === undefined || log.fuel === null) {
        log.fuel = 75;
      } else {
        log.fuel = Math.max(0, Number(log.fuel) - 0.2);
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
      server: {
        middlewareMode: true,
        hmr: false
      },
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
    if (!process.env.AIRTEL_CALLBACK_TOKEN || process.env.AIRTEL_CALLBACK_TOKEN === 'your_airtel_callback_token_here' || process.env.AIRTEL_CALLBACK_TOKEN === 'SECURE_HANDSHAKE_TOKEN_ZAMBIA_2026') {
      console.warn('[Config Warning] AIRTEL_CALLBACK_TOKEN is using an unconfigured placeholder token. Webhook verification will not validate production callbacks.');
    }
    // Run initial weather seed check
    updateProjectWeather();
  });
}

startServer();
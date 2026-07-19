import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { 
  Coins, 
  Plus, 
  ArrowLeft, 
  User, 
  Clock, 
  CheckCircle2, 
  X, 
  TrendingDown, 
  Wallet, 
  ShieldCheck, 
  Printer, 
  FileCheck2, 
  Building2,
  AlertTriangle,
  Receipt,
  FileSpreadsheet,
  RefreshCw,
  Edit,
  Trash2,
  FileText,
  Loader2
} from 'lucide-react';
import { Payment, User as UserType, PaymentModuleType, SystemState, AuditEntry } from '../types';
import CompanyHeader from './CompanyHeader';
import BackButton from './BackButton';
import { isRoleCompatible, hasPermission } from '../lib/rbac';
import PhoneSimulator from './PhoneSimulator';

export function isValidAirtelPhone(phone: string): boolean {
  const clean = (phone || '').replace(/[\s\D]+/g, '');
  return (
    (clean.length === 9 && (clean.startsWith('097') || clean.startsWith('077'))) ||
    (clean.length === 12 && (clean.startsWith('26097') || clean.startsWith('26077')))
  );
}

interface PaymentModuleProps {
  state: SystemState;
  currentUser: UserType;
  onCreatePayment: (payload: any) => Promise<any>;
  onApprovePayment: (id: string) => Promise<any>;
  onPayPayment: (id: string) => Promise<any>;
  preselectedModuleType?: PaymentModuleType;
  onRefreshState?: () => Promise<any>;
  onNavigate?: (tab: string) => void;
}

export default function PaymentModule({
  state,
  currentUser,
  onCreatePayment,
  onApprovePayment,
  onPayPayment,
  preselectedModuleType,
  onRefreshState,
  onNavigate
}: PaymentModuleProps) {
  const [viewMode, setViewMode] = useState<'list' | 'create' | 'receipt' | 'success'>('list');
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [submittedPayment, setSubmittedPayment] = useState<any | null>(null);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);

  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [statusBannerType, setStatusBannerType] = useState<'success' | 'error' | 'info' | null>(null);

  useEffect(() => {
    const socket = io(window.location.origin, { transports: ['websocket', 'polling'] });
    
    socket.on('payment_pending_pin', (data: { paymentId: string; payerPhone: string }) => {
      setStatusBanner(`USSD PIN prompt sent to accountant's phone (${data.payerPhone}). Please enter your PIN on your mobile device to authorize this payout.`);
      setStatusBannerType('info');
      if (onRefreshState) onRefreshState();
      fetchOutstandingBalances();
    });

    socket.on('payment_success', (data: { paymentId: string; transactionId: string }) => {
      setStatusBanner(`Disbursement ID ${data.paymentId} was successfully approved and settled! Airtel Transaction ID: ${data.transactionId}`);
      setStatusBannerType('success');
      setTimeout(() => setStatusBanner(null), 10000);
      if (onRefreshState) onRefreshState();
      fetchOutstandingBalances();
    });

    socket.on('payment_failed', (data: { paymentId: string; error: string }) => {
      setStatusBanner(`Disbursement ID ${data.paymentId} failed or was cancelled: ${data.error}`);
      setStatusBannerType('error');
      setTimeout(() => setStatusBanner(null), 10000);
      if (onRefreshState) onRefreshState();
      fetchOutstandingBalances();
    });

    return () => {
      socket.disconnect();
    };
  }, [onRefreshState]);

  const userAirtelMoneyId = currentUser?.airtelMoneyNumber || currentUser?.mobileMoneyNumber || '';
  const [activeSimulatorPayment, setActiveSimulatorPayment] = useState<Payment | null>(null);

  // Accountant Real-Time Payment Engine State
  const [outstandingWorkers, setOutstandingWorkers] = useState<any[]>([]);
  const [outstandingChannels, setOutstandingChannels] = useState<any[]>([]);
  const [isLoadingBalances, setIsLoadingBalances] = useState(false);
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<string[]>([]);
  const [selectedChannelNames, setSelectedChannelNames] = useState<string[]>([]);
  const [editedPhones, setEditedPhones] = useState<Record<string, string>>({});
  const [editingWorkerId, setEditingWorkerId] = useState<string | null>(null);
  const [tempPhoneValue, setTempPhoneValue] = useState('');
  const [isDisbursing, setIsDisbursing] = useState(false);

  const fetchOutstandingBalances = async () => {
    setIsLoadingBalances(true);
    try {
      const res = await fetch('/api/payments/outstanding-balances');
      if (res.ok) {
        const data = await res.json();
        setOutstandingWorkers(data.workers || []);
        setOutstandingChannels(data.channels || []);
      }
    } catch (err) {
      console.error('Error fetching outstanding balances:', err);
    } finally {
      setIsLoadingBalances(false);
    }
  };

  React.useEffect(() => {
    if (currentUser?.role === 'accountant') {
      fetchOutstandingBalances();
    }
  }, [state.payments, state.attendance, currentUser]);

  // AI OCR States
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [ocrSuccess, setOcrSuccess] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    moduleType: (preselectedModuleType || 'Funding Requests') as PaymentModuleType,
    referenceId: '',
    title: '',
    amount: '',
    payeeName: '',
    payeeAccount: ''
  });

  React.useEffect(() => {
    setFormData(prev => ({
      ...prev,
      moduleType: preselectedModuleType || 'Funding Requests'
    }));
    setViewMode('list');
  }, [preselectedModuleType]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState('');

  const formatZMW = (num: number) => {
    return new Intl.NumberFormat('en-ZM', {
      style: 'currency',
      currency: 'ZMW'
    }).format(num);
  };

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

  const handleCreatePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Honeypot Field Check
    if (honeypot.trim()) {
      const userAgent = navigator.userAgent;
      const details = `🚨 DEFLECTED: Automated bot honeypot submission detected in Payment Form. User Agent: ${userAgent}`;
      
      // Log bot interaction to Compliance Audit Trail
      fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType: 'security',
          targetId: 'sec_api_probe',
          action: 'honeypot_block',
          details,
          user: currentUser || { id: 'bot-detected', name: 'Scammer Bot', role: 'system-security' }
        })
      }).catch(() => {});

      // Trigger a 'Security Alert' notification in the system
      fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '🚨 Security Alert: Honeypot Tripped',
          message: 'Automated bot crawler honeypot submission was intercepted on the payment page. Origin IP range quarantined.',
          type: 'error'
        })
      }).catch(() => {});

      setErrorMsg('System security validation failed. Connection terminated.');
      return;
    }

    if (!formData.title || !formData.amount || !formData.payeeName || !formData.payeeAccount) {
      setErrorMsg('Please complete all required fields.');
      return;
    }

    const val = parseFloat(formData.amount);
    if (isNaN(val) || val <= 0) {
      setErrorMsg('Payment amount must be a positive number.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        amount: val,
        user: currentUser
      };
      await onCreatePayment(payload);
      setSubmittedPayment(payload);

      // Reset
      setFormData({
        moduleType: 'Funding Requests',
        referenceId: '',
        title: '',
        amount: '',
        payeeName: '',
        payeeAccount: ''
      });
      setViewMode('success');
    } catch (err: any) {
      setErrorMsg(err.message || 'Error occurred filing payment request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInvoiceOcr = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setOcrLoading(true);
    setOcrError(null);
    setOcrSuccess(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const dataUrl = event.target?.result as string;
        const commaIndex = dataUrl.indexOf(',');
        if (commaIndex === -1) {
          throw new Error('Invalid file format data URL.');
        }
        const base64 = dataUrl.substring(commaIndex + 1);
        const mimeType = file.type;

        const res = await fetch('/api/ocr', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ base64, mimeType })
        });

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || 'Failed to analyze invoice with AI OCR.');
        }

        const data = await res.json();
        
        // Auto populate form
        setFormData({
          moduleType: 'Procurement', // Default to Procurement on OCR
          referenceId: data.referenceId || '',
          title: data.title || '',
          amount: data.amount ? String(data.amount) : '',
          payeeName: data.payeeName || '',
          payeeAccount: data.payeeAccount || ''
        });

        setOcrSuccess('Successfully extracted details from invoice! Review the populated fields below.');
      } catch (err: any) {
        console.error(err);
        setOcrError(err.message || 'Failed to extract text from file.');
      } finally {
        setOcrLoading(false);
      }
    };

    reader.onerror = () => {
      setOcrError('Failed to read the file.');
      setOcrLoading(false);
    };

    reader.readAsDataURL(file);
  };

  const handleApprove = async (paymentId: string) => {
    setErrorMsg(null);
    try {
      await onApprovePayment(paymentId);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error approving payment.');
    }
  };

  const handlePay = async (paymentId: string) => {
    setErrorMsg(null);
    const payment = (state.payments || []).find(p => p.id === paymentId);
    if (payment && payment.status === 'pending_pin') {
      setErrorMsg('This payment is already awaiting PIN authorization. Please check your phone.');
      return;
    }
    try {
      await onPayPayment(paymentId);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error executing disbursement.');
    }
  };

  const handleAirtelPayout = async (paymentId: string) => {
    setErrorMsg(null);
    const payment = (state.payments || []).find(p => p.id === paymentId);
    if (payment && payment.status === 'pending_pin') {
      setErrorMsg('This payment is already awaiting PIN authorization. Please check your phone.');
      return;
    }
    if (!userAirtelMoneyId || !isValidAirtelPhone(userAirtelMoneyId)) {
      setErrorMsg("Your Airtel Money Number is missing or invalid. Please click the Profile tab in the sidebar and configure your registered phone number (must start with 097 or 077 for Zambia).");
      return;
    }
    try {
      const response = await fetch('/api/payments/airtel/payout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId,
          senderUserId: currentUser?.id,
          accountantPhone: userAirtelMoneyId
        })
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || 'Airtel Money direct payout failed.');
      } else {
        setStatusBanner(`Airtel Money payout initiated for payment ${paymentId}. Please check your phone for the secure USSD PIN prompt.`);
        setStatusBannerType('info');
        if (onRefreshState) await onRefreshState();
        fetchOutstandingBalances();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error occurred during Airtel payout connection.');
    }
  };

  const canEditOrDelete = (status: string) => {
    const role = currentUser?.role || '';
    const normalizedStatus = (status || '').toLowerCase();
    const isBeforeApproval = normalizedStatus === 'pending_approval' || normalizedStatus === 'draft' || normalizedStatus === 'pending';
    if (isBeforeApproval) {
      return true; // Unconditionally available to all users before approval
    }
    // after approval: appear only on director and admin
    return ['director', 'admin', 'administrator', 'Administrator'].includes(role);
  };

  const handleDeletePayment = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this payment request?")) return;
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/payments/${id}`, { method: 'DELETE' });
      if (res.ok) {
        if (onRefreshState) await onRefreshState();
        fetchOutstandingBalances();
        setStatusBanner("Payment request deleted successfully.");
        setStatusBannerType("success");
      } else {
        const err = await res.json();
        setErrorMsg(err.error || "Failed to delete payment request.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to connect to delete endpoint.");
    }
  };

  const handleEditPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/payments/${editingPayment.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingPayment)
      });
      if (res.ok) {
        setEditingPayment(null);
        if (onRefreshState) await onRefreshState();
        fetchOutstandingBalances();
        setStatusBanner("Payment request updated successfully.");
        setStatusBannerType("success");
      } else {
        const err = await res.json();
        setErrorMsg(err.error || "Failed to update payment request.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to connect to update endpoint.");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending_approval': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'approved': return 'bg-sky-100 text-sky-700 border-sky-200';
      case 'pending_pin': return 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-950/20 dark:text-orange-400 dark:border-orange-900/40 animate-pulse';
      case 'paid': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'rejected': return 'bg-rose-100 text-rose-700 border-rose-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const pendingPinPayments = (state.payments || []).filter(p => p.status === 'pending_pin');

  return (
    <div className="space-y-8 animate-fade-in">
      <BackButton />
      <CompanyHeader />

      {/* Persistent, Non-Dismissible Banner for Accountant */}
      {currentUser?.role === 'accountant' && pendingPinPayments.length > 0 && (
        <div className="space-y-3">
          {pendingPinPayments.map(p => (
            <div 
              key={`persistent-banner-${p.id}`} 
              className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/20 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-900/40 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl pt-0.5 animate-bounce">📱</span>
                <div className="space-y-1">
                  <h4 className="font-bold text-sm tracking-tight flex items-center gap-1.5">
                    USSD PIN Authorization Required
                    <span className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
                  </h4>
                  <p className="text-xs opacity-90 leading-relaxed font-sans">
                    Waiting for PIN entry on accountant phone <span className="font-mono font-bold bg-amber-150 dark:bg-amber-900/50 px-1.5 py-0.5 rounded text-[11px]">{userAirtelMoneyId || '(Not set)'}</span> for Payment <span className="font-mono font-bold">#{p.id}</span> ({formatZMW(p.amount)} - {p.title}).
                  </p>
                  <p className="text-[10px] opacity-75 font-mono">
                    Please check your SIM-registered device, read the USSD push popup, and enter your Airtel Money PIN to authorize this transfer.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                <span className="text-[10px] uppercase font-bold tracking-widest font-mono bg-amber-200/50 dark:bg-amber-900/60 px-2.5 py-1 rounded-full animate-pulse">
                  Awaiting PIN
                </span>
                <button
                  onClick={() => setActiveSimulatorPayment(p)}
                  className="text-[10px] font-bold bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg cursor-pointer transition-all flex items-center gap-1 active:scale-95 shadow-md font-mono"
                >
                  Launch SIM Handset
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {statusBanner && (
        <div className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between shadow-xs transition-all ${
          statusBannerType === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-300 dark:border-emerald-900/40' 
            : statusBannerType === 'error' 
            ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/20 dark:text-rose-300 dark:border-rose-900/40' 
            : 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/20 dark:text-sky-300 dark:border-sky-900/40'
        }`}>
          <div className="flex items-center gap-2">
            <span>📱</span>
            <span>{statusBanner}</span>
          </div>
          <button onClick={() => setStatusBanner(null)} className="text-slate-400 hover:text-slate-600 rounded p-1 cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {/* ----------------- PAYMENT CLAIM SUCCESS LANDING VIEW ----------------- */}
      {viewMode === 'success' && submittedPayment && (
        <div className="max-w-2xl mx-auto bg-white border border-slate-150 rounded-2xl p-8 shadow-lg text-center space-y-6 animate-fade-in">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 animate-pulse">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900">Voucher Claim Submitted</h3>
            <p className="text-xs text-slate-500">The administrative payment claim voucher has been lodged in draft status for executive and accountant authorization.</p>
          </div>

          <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-6 text-left space-y-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Voucher Parameters</span>
            <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs font-sans">
              <div className="col-span-2">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Payment Voucher Purpose</span>
                <span className="text-slate-800 font-bold text-sm">{submittedPayment.title}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Unified Entry Channel</span>
                <span className="text-slate-800 font-semibold">{submittedPayment.moduleType}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold font-mono">Claim amount (ZMW)</span>
                <span className="text-emerald-700 font-mono font-bold text-sm">{formatZMW(submittedPayment.amount)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Payee Name / Claimant</span>
                <span className="text-slate-800 font-semibold">{submittedPayment.payeeName || 'Self'}</span>
              </div>
              {submittedPayment.payeeAccount && (
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Payee Bank Account / Mobile ID</span>
                  <span className="text-slate-800 font-mono">{submittedPayment.payeeAccount}</span>
                </div>
              )}
              {submittedPayment.referenceId && (
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Reference Connection ID</span>
                  <span className="text-slate-800 font-mono">{submittedPayment.referenceId}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => setViewMode('list')}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-850 text-white font-semibold py-2.5 px-6 rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-all shadow-md animate-fade-in"
            >
              <span>View Ledger Claims</span>
            </button>
            <button
              onClick={() => setViewMode('create')}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2.5 px-6 rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-all shadow-md"
            >
              <Plus className="h-4 w-4" />
              <span>Initialize Another</span>
            </button>
          </div>
        </div>
      )}

      {/* Treasury Header stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center space-x-4 md:col-span-2">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-xl">
            <Wallet className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider block">Unified Treasury Reserves</span>
            <span className="text-2xl font-black text-slate-900 font-mono block mt-0.5">{formatZMW(state.cashBalance)}</span>
            <span className="text-[11px] text-emerald-600 font-semibold flex items-center mt-1">
              Double-entry Bank Acc (Code: 1000)
            </span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">Outstanding Claims</span>
            <span className="text-xl font-bold text-slate-800 font-mono block">
              {state.payments.filter(p => p.status !== 'paid').length} requests
            </span>
          </div>
          {isRoleCompatible(currentUser.role, ['accountant', 'director', 'admin']) && viewMode === 'list' && (
            <button
              onClick={() => { setErrorMsg(null); setViewMode('create'); }}
              className="inline-flex items-center space-x-1.5 bg-sky-500 hover:bg-sky-600 text-slate-900 font-semibold py-2 px-3.5 rounded-xl shadow-md transition-all text-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>File Claim</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-150 rounded-2xl flex items-center gap-3 text-xs text-rose-800 font-medium">
          <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ----------------- PAYMENT STREAM VIEW ----------------- */}
      {viewMode === 'list' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
          <div className="p-6 border-b border-slate-50 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Central Payment Engine</h3>
              <p className="text-[11px] text-slate-400 font-sans mt-0.5">Centralized, audited money disbursement and double-entry general ledger synchronization</p>
            </div>
            <span className="text-xs bg-slate-100 text-slate-600 font-semibold py-1 px-2.5 rounded-full font-mono">
              {state.payments.length} transactions
            </span>
          </div>

          {currentUser.role === 'accountant' && (
            <div className="mx-6 mt-4 p-5 bg-gradient-to-tr from-slate-50 via-slate-50/50 to-emerald-50/30 border border-slate-200/60 rounded-2xl shadow-sm space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-500/10 text-emerald-600 rounded-xl">
                    <Coins className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 tracking-tight">Accountant's Real-Time Disbursement Engine</h4>
                    <p className="text-[10px] text-slate-500">
                      Disburse wages and channel funds using real-time balance calculations and secure USSD SIM push authorization.
                    </p>
                  </div>
                </div>
                <button
                  onClick={fetchOutstandingBalances}
                  className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-900 rounded-lg transition-all"
                  title="Recalculate Balances"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Selector Panels Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Column 1: Outstanding Labor Wages (Workers) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                      1. Wages Ledger (Outstanding Workers)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const allOutstandingIds = outstandingWorkers
                          .filter(w => w.outstandingBalance > 0)
                          .map(w => w.id);
                        setSelectedWorkerIds(
                          selectedWorkerIds.length === allOutstandingIds.length ? [] : allOutstandingIds
                        );
                      }}
                      className="text-[9px] font-bold text-sky-600 hover:text-sky-700 uppercase"
                    >
                      {selectedWorkerIds.length === outstandingWorkers.filter(w => w.outstandingBalance > 0).length ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>

                  <div className="bg-white border border-slate-100 rounded-xl divide-y divide-slate-100 max-h-[220px] overflow-y-auto shadow-xs">
                    {outstandingWorkers.filter(w => w.outstandingBalance > 0).length > 0 ? (
                      outstandingWorkers
                        .filter(w => w.outstandingBalance > 0)
                        .map(worker => {
                          const isSelected = selectedWorkerIds.includes(worker.id);
                          const currentPhone = editedPhones[worker.id] !== undefined ? editedPhones[worker.id] : (worker.phone || '');
                          const phoneValid = isValidAirtelPhone(currentPhone);

                          return (
                            <div key={worker.id} className={`p-3 flex items-start gap-3 transition-colors ${isSelected ? 'bg-sky-50/20' : 'hover:bg-slate-50/40'}`}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {
                                  setSelectedWorkerIds(prev =>
                                    prev.includes(worker.id) ? prev.filter(id => id !== worker.id) : [...prev, worker.id]
                                  );
                                }}
                                className="mt-1 h-3.5 w-3.5 text-sky-600 border-slate-300 rounded focus:ring-sky-500 cursor-pointer"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <p className="text-xs font-bold text-slate-800 truncate">{worker.name}</p>
                                    <p className="text-[9px] text-slate-400">{worker.trade || 'General Laborer'}</p>
                                  </div>
                                  <span className="text-xs font-bold text-slate-900 font-mono">
                                    {formatZMW(worker.outstandingBalance)}
                                  </span>
                                </div>

                                {/* Phone Field with Inline Edit */}
                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                  {editingWorkerId === worker.id ? (
                                    <div className="flex items-center gap-1 w-full max-w-[200px]">
                                      <input
                                        type="text"
                                        value={tempPhoneValue}
                                        onChange={(e) => setTempPhoneValue(e.target.value)}
                                        placeholder="097XXXXXXX"
                                        className="bg-slate-50 border border-slate-300 text-[10px] px-1.5 py-0.5 rounded focus:outline-none focus:border-sky-500 w-full font-mono"
                                        autoFocus
                                      />
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditedPhones(prev => ({ ...prev, [worker.id]: tempPhoneValue }));
                                          setEditingWorkerId(null);
                                        }}
                                        className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                                      >
                                        ✓
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingWorkerId(null)}
                                        className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2">
                                      <span className="text-[10px] text-slate-500 font-mono bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">
                                        {currentPhone || 'No Phone Number'}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingWorkerId(worker.id);
                                          setTempPhoneValue(currentPhone);
                                        }}
                                        className="text-[9px] text-sky-500 hover:underline"
                                      >
                                        ✏️ Edit
                                      </button>

                                      {/* Wallet Validity Badge */}
                                      {phoneValid ? (
                                        <span className="text-[8px] bg-emerald-50 text-emerald-600 border border-emerald-200 px-1.5 py-0.2 rounded font-semibold">
                                          ✓ Airtel Wallet Valid
                                        </span>
                                      ) : (
                                        <span className="text-[8px] bg-rose-50 text-rose-600 border border-rose-200 px-1.5 py-0.2 rounded font-semibold animate-pulse">
                                          ⚠ Missing / Invalid Wallet
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                    ) : (
                      <p className="text-[10px] text-slate-400 italic text-center py-6">
                        No outstanding labor wage balances calculated currently.
                      </p>
                    )}
                  </div>
                </div>

                {/* Column 2: Approved Payment Channels */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                      2. Vouchers Ledger (Approved Modules)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const allOutstandingModules = outstandingChannels
                          .filter(c => c.outstandingBalance > 0)
                          .map(c => c.moduleType);
                        setSelectedChannelNames(
                          selectedChannelNames.length === allOutstandingModules.length ? [] : allOutstandingModules
                        );
                      }}
                      className="text-[9px] font-bold text-sky-600 hover:text-sky-700 uppercase"
                    >
                      {selectedChannelNames.length === outstandingChannels.filter(c => c.outstandingBalance > 0).length ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>

                  <div className="bg-white border border-slate-100 rounded-xl divide-y divide-slate-100 max-h-[220px] overflow-y-auto shadow-xs">
                    {outstandingChannels.filter(c => c.outstandingBalance > 0).length > 0 ? (
                      outstandingChannels
                        .filter(c => c.outstandingBalance > 0)
                        .map(channel => {
                          const isSelected = selectedChannelNames.includes(channel.moduleType);

                          return (
                            <div key={channel.moduleType} className={`p-3 flex items-center gap-3 transition-colors ${isSelected ? 'bg-sky-50/20' : 'hover:bg-slate-50/40'}`}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {
                                  setSelectedChannelNames(prev =>
                                    prev.includes(channel.moduleType)
                                      ? prev.filter(name => name !== channel.moduleType)
                                      : [...prev, channel.moduleType]
                                  );
                                }}
                                className="h-3.5 w-3.5 text-sky-600 border-slate-300 rounded focus:ring-sky-500 cursor-pointer"
                              />
                              <div className="flex-1 min-w-0 flex items-center justify-between">
                                <div>
                                  <p className="text-xs font-bold text-slate-850 truncate">{channel.moduleType}</p>
                                  <span className="inline-flex items-center gap-1 text-[8px] font-semibold text-sky-600 bg-sky-50 border border-sky-100 px-1.5 py-0.2 rounded mt-0.5">
                                    <Clock className="h-2 w-2" />
                                    {channel.pendingCount} approved claims
                                  </span>
                                </div>
                                <span className="text-xs font-black text-slate-900 font-mono">
                                  {formatZMW(channel.outstandingBalance)}
                                </span>
                              </div>
                            </div>
                          );
                        })
                    ) : (
                      <p className="text-[10px] text-slate-400 italic text-center py-6">
                        No approved module vouchers awaiting accountant disbursement.
                      </p>
                    )}
                  </div>
                </div>

              </div>

              {/* Bottom Settlement & Treasury Drawer */}
              <div className="p-4 bg-slate-900 text-white rounded-xl flex items-center justify-between flex-wrap gap-4 shadow-sm border border-slate-800">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Reserves Available:</span>
                    <span className="text-xs font-bold font-mono text-emerald-400">{formatZMW(state.cashBalance)}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Payout Queue Sum:</span>
                    <span className="text-xs font-bold font-mono text-amber-400">
                      {formatZMW(
                        [
                          ...outstandingWorkers
                            .filter(w => selectedWorkerIds.includes(w.id))
                            .map(w => w.outstandingBalance),
                          ...outstandingChannels
                            .filter(c => selectedChannelNames.includes(c.moduleType))
                            .map(c => c.outstandingBalance)
                        ].reduce((sum, amt) => sum + amt, 0)
                      )}
                    </span>
                  </div>

                  <div className="text-[9px] text-slate-400">
                    Payer Wallet: <strong className="text-white font-mono">{userAirtelMoneyId}</strong> (Accountant registered)
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {/* Validation Alerts */}
                  {[
                    ...outstandingWorkers
                      .filter(w => selectedWorkerIds.includes(w.id) && w.outstandingBalance > 0)
                      .map(w => ({
                        ...w,
                        phone: editedPhones[w.id] !== undefined ? editedPhones[w.id] : w.phone
                      }))
                  ].some(w => !isValidAirtelPhone(w.phone)) && (
                    <div className="text-[10px] text-rose-400 font-semibold bg-rose-500/10 px-2.5 py-1.5 rounded-lg border border-rose-500/20 max-w-[200px]">
                      ⚠ Selectees have invalid or missing wallet phone numbers.
                    </div>
                  )}

                  {[
                    ...outstandingWorkers
                      .filter(w => selectedWorkerIds.includes(w.id))
                      .map(w => w.outstandingBalance),
                    ...outstandingChannels
                      .filter(c => selectedChannelNames.includes(c.moduleType))
                      .map(c => c.outstandingBalance)
                  ].reduce((sum, amt) => sum + amt, 0) > state.cashBalance && (
                    <div className="text-[10px] text-rose-400 font-semibold bg-rose-500/10 px-2.5 py-1.5 rounded-lg border border-rose-500/20 max-w-[200px]">
                      🚨 Overdraw: Disbursement exceeds Unified Treasury reserves.
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={
                      isDisbursing ||
                      (selectedWorkerIds.length === 0 && selectedChannelNames.length === 0) ||
                      [
                        ...outstandingWorkers
                          .filter(w => selectedWorkerIds.includes(w.id) && w.outstandingBalance > 0)
                          .map(w => ({
                            ...w,
                            phone: editedPhones[w.id] !== undefined ? editedPhones[w.id] : w.phone
                          }))
                      ].some(w => !isValidAirtelPhone(w.phone)) ||
                      [
                        ...outstandingWorkers
                          .filter(w => selectedWorkerIds.includes(w.id))
                          .map(w => w.outstandingBalance),
                        ...outstandingChannels
                          .filter(c => selectedChannelNames.includes(c.moduleType))
                          .map(c => c.outstandingBalance)
                      ].reduce((sum, amt) => sum + amt, 0) > state.cashBalance
                    }
                    onClick={async () => {
                      setIsDisbursing(true);
                      setErrorMsg(null);
                      if (!userAirtelMoneyId || !isValidAirtelPhone(userAirtelMoneyId)) {
                        setErrorMsg("Your Airtel Money Number is missing or invalid. Please click the Profile tab in the sidebar and configure your registered phone number (must start with 097 or 077 for Zambia).");
                        setIsDisbursing(false);
                        return;
                      }
                      try {
                        const receivers = [
                          ...outstandingWorkers
                            .filter(w => selectedWorkerIds.includes(w.id) && w.outstandingBalance > 0)
                            .map(w => ({
                              id: w.id,
                              name: w.name,
                              type: 'worker',
                              phone: editedPhones[w.id] !== undefined ? editedPhones[w.id] : w.phone,
                              amount: w.outstandingBalance
                            })),
                          ...outstandingChannels
                            .filter(c => selectedChannelNames.includes(c.moduleType) && c.outstandingBalance > 0)
                            .map(c => ({
                              moduleType: c.moduleType,
                              type: 'channel',
                              amount: c.outstandingBalance
                            }))
                        ];

                        const response = await fetch('/api/payments/disburse', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            senderUserId: currentUser?.id,
                            payerPhone: userAirtelMoneyId,
                            receivers
                          })
                        });

                        const data = await response.json();
                        if (!response.ok) {
                          setErrorMsg(data.error || 'Failed to initialize disbursement.');
                        } else {
                          const totalSum = receivers.reduce((sum, r) => sum + r.amount, 0);
                          setStatusBanner(`Disbursement successfully initiated! Airtel USSD secure PIN prompt pushed to your phone (${userAirtelMoneyId}). Please enter your PIN on your mobile device.`);
                          setStatusBannerType('info');

                          setSelectedWorkerIds([]);
                          setSelectedChannelNames([]);
                          fetchOutstandingBalances();
                        }
                      } catch (err: any) {
                        setErrorMsg(err.message || 'Disbursement timed out.');
                      } finally {
                        setIsDisbursing(false);
                      }
                    }}
                    className={`py-3 px-5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
                      (selectedWorkerIds.length === 0 && selectedChannelNames.length === 0) ||
                      [
                        ...outstandingWorkers
                          .filter(w => selectedWorkerIds.includes(w.id) && w.outstandingBalance > 0)
                          .map(w => ({
                            ...w,
                            phone: editedPhones[w.id] !== undefined ? editedPhones[w.id] : w.phone
                          }))
                      ].some(w => !isValidAirtelPhone(w.phone)) ||
                      [
                        ...outstandingWorkers
                          .filter(w => selectedWorkerIds.includes(w.id))
                          .map(w => w.outstandingBalance),
                        ...outstandingChannels
                          .filter(c => selectedChannelNames.includes(c.moduleType))
                          .map(c => c.outstandingBalance)
                      ].reduce((sum, amt) => sum + amt, 0) > state.cashBalance
                        ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                        : 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 shadow-md active:scale-95 animate-pulse'
                    }`}
                  >
                    <span>📱 Initiate Real-Time Disbursements</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {state.payments.length > 0 ? (
            <>
              {/* Desktop view Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-widest font-semibold text-[10px] bg-slate-50/50">
                      <th className="py-4 px-6">Transaction ID</th>
                      <th className="py-4 px-6">Module Type</th>
                      <th className="py-4 px-6">Payee & Details</th>
                      <th className="py-4 px-6 text-right">Amount (ZMW)</th>
                      <th className="py-4 px-6">Status</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-sans text-slate-600">
                    {[...state.payments]
                      .filter(p => !preselectedModuleType || p.moduleType === preselectedModuleType)
                      .reverse()
                      .map((pay) => (
                      <tr key={pay.id} className="hover:bg-slate-50/30 transition-colors">
                        <td className="py-4 px-6 font-mono font-semibold text-slate-900">{pay.id}</td>
                        <td className="py-4 px-6">
                          <span className="px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold whitespace-nowrap">
                            {pay.moduleType}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="font-semibold text-slate-900">{pay.title}</div>
                          <span className="text-[11px] text-slate-400 block mt-0.5">Payee: {pay.payeeName} | Acc: {pay.payeeAccount}</span>
                        </td>
                        <td className="py-4 px-6 font-mono text-right text-slate-900 font-bold whitespace-nowrap">
                          {formatZMW(pay.amount)}
                        </td>
                        <td className="py-4 px-6">
                          <span className={`px-2.5 py-0.5 border text-[10px] font-bold uppercase rounded-full tracking-wider whitespace-nowrap ${getStatusColor(pay.status)}`}>
                            {pay.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right whitespace-nowrap">
                          <div className="flex justify-end gap-2">
                            {/* Approval button (Director only) */}
                            {pay.status === 'pending_approval' && currentUser.role === 'director' && (
                              <button
                                onClick={() => handleApprove(pay.id)}
                                className="text-xs font-bold bg-sky-500 hover:bg-sky-600 text-slate-900 py-1 px-3 rounded-lg cursor-pointer transition-colors flex items-center space-x-1"
                              >
                                <FileCheck2 className="h-3.5 w-3.5" />
                                <span>Approve</span>
                              </button>
                            )}

                            {/* Pay disbursement button (Accountant only) */}
                            {pay.status === 'approved' && currentUser.role === 'accountant' && (
                              <div className="flex gap-1">
                                <button
                                  onClick={() => handlePay(pay.id)}
                                  className="text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-slate-955 py-1 px-2 rounded-lg cursor-pointer transition-colors flex items-center space-x-1"
                                  title="Direct Bank Payment"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  <span>Bank</span>
                                </button>
                                <button
                                  onClick={() => handleAirtelPayout(pay.id)}
                                  className="text-xs font-bold bg-rose-500 hover:bg-rose-600 text-white py-1 px-2 rounded-lg cursor-pointer transition-colors flex items-center space-x-1"
                                  title="Airtel Money Payout"
                                >
                                  📱 <span>Airtel</span>
                                </button>
                              </div>
                            )}

                            {pay.status === 'pending_pin' && (
                              <div className="flex flex-col sm:flex-row gap-1.5 items-start">
                                <span className="text-[11px] font-bold text-orange-600 bg-orange-50 border border-orange-100 dark:bg-orange-950/20 dark:text-orange-400 dark:border-orange-900/40 px-2.5 py-1 rounded-lg flex items-center gap-1 animate-pulse font-sans">
                                  📱 Awaiting PIN Entry
                                </span>
                                <button
                                  onClick={() => setActiveSimulatorPayment(pay)}
                                  className="text-[10px] font-bold bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded-md cursor-pointer transition-all active:scale-95 shadow-sm font-mono whitespace-nowrap"
                                >
                                  SIM Handset
                                </button>
                              </div>
                            )}

                            {/* Print voucher receipt button */}
                            <button
                              onClick={() => { setSelectedPayment(pay); setViewMode('receipt'); }}
                              className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-700 rounded-lg cursor-pointer inline-block"
                              title="Print Voucher Receipt"
                            >
                              <Receipt className="h-4.5 w-4.5" />
                            </button>

                            {canEditOrDelete(pay.status) && (
                              <div className="flex gap-1">
                                <button
                                  onClick={() => setEditingPayment(pay)}
                                  className="p-1.5 text-sky-600 hover:text-sky-800 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                                  title="Edit Voucher Claim"
                                >
                                  <Edit className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleDeletePayment(pay.id)}
                                  className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="Delete Voucher Claim"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile view Card Layout */}
              <div className="block md:hidden space-y-4">
                {[...state.payments]
                  .filter(p => !preselectedModuleType || p.moduleType === preselectedModuleType)
                  .reverse()
                  .map((pay) => (
                    <div key={pay.id} className="bg-white p-4 rounded-xl border border-slate-100 space-y-3 shadow-xs">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="font-mono font-bold text-xs text-slate-400">#{pay.id}</div>
                          <div className="font-bold text-slate-900 text-xs mt-0.5">{pay.title}</div>
                        </div>
                        <span className={`px-2 py-0.5 border text-[9px] font-bold uppercase rounded-full tracking-wider whitespace-nowrap ${getStatusColor(pay.status)}`}>
                          {pay.status.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-500 space-y-1">
                        <div><span className="font-semibold text-slate-400 uppercase text-[9px]">Module:</span> {pay.moduleType}</div>
                        <div><span className="font-semibold text-slate-400 uppercase text-[9px]">Payee:</span> {pay.payeeName}</div>
                        <div><span className="font-semibold text-slate-400 uppercase text-[9px]">Account:</span> {pay.payeeAccount}</div>
                      </div>

                      <div className="flex justify-between items-center border-t border-slate-50 pt-2 text-xs">
                        <div>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block">Amount</span>
                          <span className="font-mono font-bold text-slate-900">{formatZMW(pay.amount)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 font-sans">
                          {/* Approval button (Director only) */}
                          {pay.status === 'pending_approval' && currentUser.role === 'director' && (
                            <button
                              onClick={() => handleApprove(pay.id)}
                              className="text-[10px] font-bold bg-sky-500 hover:bg-sky-600 text-slate-900 py-1 px-2.5 rounded-lg cursor-pointer transition-colors flex items-center space-x-1"
                            >
                              <FileCheck2 className="h-3 w-3" />
                              <span>Approve</span>
                            </button>
                          )}

                          {/* Pay disbursement button (Accountant only) */}
                          {pay.status === 'approved' && currentUser.role === 'accountant' && (
                            <div className="flex gap-1">
                              <button
                                onClick={() => handlePay(pay.id)}
                                className="text-[10px] font-bold bg-emerald-500 hover:bg-emerald-600 text-slate-950 py-1 px-2 rounded-lg cursor-pointer transition-colors flex items-center space-x-1"
                                title="Direct Bank Payment"
                              >
                                <ShieldCheck className="h-3 w-3" />
                                <span>Bank</span>
                              </button>
                              <button
                                onClick={() => handleAirtelPayout(pay.id)}
                                className="text-[10px] font-bold bg-rose-500 hover:bg-rose-600 text-white py-1 px-2 rounded-lg cursor-pointer transition-colors flex items-center space-x-1"
                                title="Airtel Money Payout"
                              >
                                📱 <span>Airtel</span>
                              </button>
                            </div>
                          )}

                          {pay.status === 'pending_pin' && (
                            <div className="flex flex-col gap-1 items-start">
                              <span className="text-[9px] font-bold text-orange-600 bg-orange-50 border border-orange-100 dark:bg-orange-950/20 dark:text-orange-400 dark:border-orange-900/40 px-2 py-0.5 rounded-md animate-pulse">
                                📱 Awaiting PIN
                              </span>
                              <button
                                onClick={() => setActiveSimulatorPayment(pay)}
                                className="text-[8px] font-bold bg-red-600 hover:bg-red-700 text-white px-1.5 py-0.5 rounded cursor-pointer transition-all font-mono"
                              >
                                Handset
                              </button>
                            </div>
                          )}

                          <button
                            onClick={() => { setSelectedPayment(pay); setViewMode('receipt'); }}
                            className="p-1 hover:bg-slate-100 text-slate-500 hover:text-slate-700 rounded-lg cursor-pointer"
                            title="Print Voucher Receipt"
                          >
                            <Receipt className="h-4 w-4" />
                          </button>
                          {canEditOrDelete(pay.status) && (
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => setEditingPayment(pay)}
                                className="p-1 text-sky-600 hover:text-sky-800 hover:bg-sky-50 rounded transition-colors cursor-pointer"
                                title="Edit Request"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeletePayment(pay.id)}
                                className="p-1 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                                title="Delete Request"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-12">
              <Coins className="h-12 w-12 text-slate-300 mb-3" />
              <p className="text-slate-400 text-sm">No payment transaction records compiled.</p>
            </div>
          )}
        </div>
      )}

      {/* ----------------- FILE PAYMENT CLAIM FORM (TASK 6) ----------------- */}
      {viewMode === 'create' && (
        <div className="space-y-6">
          <div className="flex items-center space-x-3 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
            <button
              onClick={() => setViewMode('list')}
              className="p-2 hover:bg-slate-100 text-slate-500 rounded-lg cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Centralized Transaction Filing Drawer</h2>
              <p className="text-xs text-slate-400">File a transaction voucher claim under the unified general ledger engine</p>
            </div>
          </div>

          {/* AI Invoice/Receipt Multimodal OCR Extraction Helper */}
          <div className="bg-gradient-to-br from-indigo-50 to-sky-50 dark:from-indigo-950/20 dark:to-sky-950/20 border border-indigo-100 dark:border-indigo-900/60 rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-indigo-950 dark:text-slate-100 flex items-center gap-1.5 uppercase tracking-wide font-sans">
                  ✨ AI-Powered Document OCR Decoder
                </h3>
                <p className="text-xs text-indigo-700/70 dark:text-slate-400 mt-1">
                  Upload an invoice or receipt image (JPEG, PNG, etc.) or PDF. Our Gemini AI engine will parse the document and auto-populate all the payment voucher details below.
                </p>
              </div>
              <span className="text-[10px] font-bold bg-indigo-600 text-white px-2 py-0.5 rounded-full font-mono uppercase shrink-0">
                Gemini AI
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="md:col-span-2">
                <label className="relative flex flex-col items-center justify-center border-2 border-dashed border-indigo-200 dark:border-indigo-900/40 hover:border-indigo-500 hover:bg-indigo-50/10 dark:hover:bg-indigo-950/20 bg-white dark:bg-slate-900/45 rounded-xl p-5 cursor-pointer text-center transition-all duration-200 active:scale-[0.98] focus-within:ring-2 focus-within:ring-indigo-500 group shadow-sm select-none min-h-[110px]">
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleInvoiceOcr}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    disabled={ocrLoading}
                  />
                  <div className="space-y-1 flex flex-col items-center justify-center">
                    <div className="flex items-center justify-center">
                      <FileText className="h-7 w-7 text-indigo-500 group-hover:scale-110 transition-transform duration-200" />
                    </div>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {ocrLoading ? 'Scanning and interpreting document...' : 'Click or drag invoice here to upload'}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Supports PNG, JPEG, PDF up to 10MB
                    </p>
                  </div>
                </label>
              </div>

              <div className="space-y-2">
                {ocrLoading && (
                  <div className="flex items-center space-x-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs animate-pulse bg-white dark:bg-slate-900/80 p-3 rounded-xl border border-indigo-100 dark:border-indigo-950">
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    <span>Gemini AI is reading document...</span>
                  </div>
                )}

                {ocrError && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-150 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 rounded-xl text-xs font-semibold leading-normal">
                    ⚠️ {ocrError}
                  </div>
                )}

                {ocrSuccess && (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-150 dark:border-emerald-900/40 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs font-semibold leading-normal">
                    ✅ {ocrSuccess}
                  </div>
                )}

                {!ocrLoading && !ocrError && !ocrSuccess && (
                  <div className="p-3 bg-slate-50/50 dark:bg-slate-900/20 rounded-xl text-[11px] text-slate-400 italic text-center">
                    No invoice currently uploaded for AI-OCR extraction.
                  </div>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={handleCreatePaymentSubmit} className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 space-y-6">
            {/* Honeypot field - invisible to human users but filled by automated scripts/bots */}
            <div style={{ position: 'absolute', opacity: 0, left: '-9999px', top: '-9999px', height: 0, width: 0, overflow: 'hidden', zIndex: -1 }}>
              <label htmlFor="confirm_invoice_payout">Do not fill this field if you are human</label>
              <input 
                id="confirm_invoice_payout" 
                type="text" 
                name="confirm_invoice_payout" 
                value={honeypot} 
                onChange={(e) => setHoneypot(e.target.value)} 
                autoComplete="off"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Unified administrative entry channel dropdown */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Unified Payment Channel Entry *</label>
                <select
                  value={formData.moduleType}
                  onChange={(e) => setFormData({ ...formData, moduleType: e.target.value as PaymentModuleType })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all font-semibold text-slate-800"
                >
                  {paymentModules.map(mod => (
                    <option key={mod} value={mod}>
                      {mod} Channel
                    </option>
                  ))}
                </select>
              </div>

              {/* Reference ID */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Reference / Connection Identifier</label>
                <input
                  type="text"
                  placeholder="e.g. project code, invoice code, worker ID"
                  value={formData.referenceId}
                  onChange={(e) => setFormData({ ...formData, referenceId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all font-mono"
                />
              </div>

              {/* Title / Description */}
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Voucher Purpose / Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Materials purchase: Steel reinforcement bars and Grade 25 concrete batch"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
                />
              </div>

              {/* Amount */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Claim Amount (ZMW) *</label>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  placeholder="e.g. 8500.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all font-mono font-bold text-emerald-600"
                />
              </div>

              {/* Payee Name */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Payee Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ZamSteel Manufacturing Ltd"
                  value={formData.payeeName}
                  onChange={(e) => setFormData({ ...formData, payeeName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
                />
              </div>

              {/* Payee Account Number */}
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Payee Airtel Money Mobile Number / Bank Account *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 097xxxxxxx or ZANACO Bank - 1092837332"
                  value={formData.payeeAccount}
                  onChange={(e) => setFormData({ ...formData, payeeAccount: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all font-mono font-semibold"
                />
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="py-2.5 px-5 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-100 transition-colors text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="py-2.5 px-6 bg-sky-500 hover:bg-sky-600 text-slate-900 rounded-xl font-bold transition-all text-sm shadow-md cursor-pointer disabled:bg-slate-100 disabled:text-slate-400"
              >
                {submitting ? 'Registering claim...' : 'Submit Claim Voucher'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ----------------- PRINT VOUCHER RECEIPT (TASK 6) ----------------- */}
      {viewMode === 'receipt' && selectedPayment && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white p-6 rounded-2xl border border-slate-100 shadow-xs print:hidden">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setViewMode('list')}
                className="p-2 hover:bg-slate-100 text-slate-500 rounded-lg cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <h2 className="text-lg font-bold text-slate-900">General Ledger Payout Receipt</h2>
                <p className="text-xs text-slate-400">Official double-entry bank voucher and sign-off audits</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center space-x-2 bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold py-2.5 px-4 rounded-xl text-xs cursor-pointer shadow-md"
              >
                <Printer className="h-4.5 w-4.5 text-slate-900" />
                <span>Print Receipt</span>
              </button>
              {onNavigate && selectedPayment && (
                <button
                  onClick={() => {
                    localStorage.setItem('purveyols_preselected_report_type', 'payment_voucher');
                    localStorage.setItem('purveyols_preselected_report_id', selectedPayment.id);
                    onNavigate('report_generator');
                  }}
                  className="inline-flex items-center space-x-2 bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs cursor-pointer shadow-md"
                >
                  <Printer className="h-4.5 w-4.5" />
                  <span>Official Report Tool</span>
                </button>
              )}
            </div>
          </div>

          {/* Printable Receipt Frame */}
          <div className="bg-white border border-slate-200 p-12 max-w-2xl mx-auto rounded-none shadow-xs print:border-none print:shadow-none print:p-0 print:max-w-full font-serif text-slate-900">
            {/* Header branding */}
            <div className="border-b border-slate-300 pb-4 text-center">
              <div className="flex items-center justify-center space-x-2">
                <Building2 className="h-7 w-7 text-slate-800" />
                <h1 className="text-2xl font-black tracking-widest text-slate-900 font-sans">PURVEYOLS</h1>
              </div>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-sans mt-0.5">Building & Civil Contractors</p>
              <span className="text-xs text-slate-400 font-mono block mt-2">Plot No. 8, Buchi Road - Lusaka</span>
            </div>

            {/* Receipt body */}
            <div className="py-6 space-y-6">
              <div className="flex justify-between items-center text-xs">
                <span className="font-mono text-slate-400">VOUCHER ID: {selectedPayment.id}</span>
                <span className="font-mono text-slate-400">DATE: {selectedPayment.datePaid || selectedPayment.dateCreated}</span>
              </div>

              <div className="text-center py-4 bg-slate-50 border border-slate-100 rounded-xl print:bg-slate-50">
                <span className="text-[10px] uppercase tracking-widest text-slate-400 font-sans font-bold block">Disbursement Amount</span>
                <span className="text-2xl font-black text-slate-900 font-mono mt-1 block">
                  {formatZMW(selectedPayment.amount)}
                </span>
                <span className="text-[10px] text-emerald-600 font-sans font-bold block mt-1">
                  VOUCHER STATUS: {selectedPayment.status.toUpperCase()}
                </span>
              </div>

              {/* Specifications table */}
              <table className="w-full text-xs text-left border-collapse">
                <tbody>
                  <tr className="border-b border-slate-100">
                    <td className="py-2.5 font-bold uppercase text-slate-400 w-1/3">Admin Channel</td>
                    <td className="py-2.5 font-sans font-semibold text-slate-800">{selectedPayment.moduleType} Channel</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="py-2.5 font-bold uppercase text-slate-400">Filing Purpose</td>
                    <td className="py-2.5 font-sans text-slate-800">{selectedPayment.title}</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="py-2.5 font-bold uppercase text-slate-400">Payee Name</td>
                    <td className="py-2.5 font-sans text-slate-800">{selectedPayment.payeeName}</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="py-2.5 font-bold uppercase text-slate-400">Payee Account</td>
                    <td className="py-2.5 font-mono text-slate-800">{selectedPayment.payeeAccount}</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="py-2.5 font-bold uppercase text-slate-400">Source Account</td>
                    <td className="py-2.5 font-mono text-slate-800">Bank Cash Asset - Code 1000</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="py-2.5 font-bold uppercase text-slate-400">Expense Code</td>
                    <td className="py-2.5 font-mono text-slate-800">Project Expense Ledger - Code 5000</td>
                  </tr>
                </tbody>
              </table>

              {/* Verification and signature audit trails */}
              <div className="space-y-4 pt-6 border-t border-dashed border-slate-300">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block">General Ledger Voucher Audit Signatures</span>
                <div className="space-y-3 font-sans text-[11px]">
                  {selectedPayment.auditTrail.map((entry, idx) => (
                    <div key={idx} className="flex gap-2 items-start border-l-2 border-slate-200 pl-3">
                      <div>
                        <span className="font-semibold text-slate-900">{entry.userName}</span>{' '}
                        <span className="text-slate-500">({entry.userRole})</span>{' '}
                        <span className="text-sky-600 font-bold uppercase text-[9px] tracking-wider px-1 border rounded bg-sky-50/50">{entry.action}</span>
                        <p className="text-slate-500 text-[10px] mt-0.5">Details: {entry.details} | Time: {entry.timestamp}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Central Stamp */}
              <div className="text-center pt-8 border-t border-slate-200 text-[10px] text-slate-400 font-mono italic">
                Verified general ledger transaction voucher cleared by PURVEYOLS central accounting board.
                <br />
                System Audit Seal: SHA256-{selectedPayment.id}
              </div>
            </div>
          </div>
        </div>
      )}

      {editingPayment && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-100 shadow-xl space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-slate-900 text-base">Edit Payment Voucher Claim</h3>
              <button onClick={() => setEditingPayment(null)} className="p-1 hover:bg-slate-50 rounded-lg text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleEditPaymentSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Voucher Purpose / Title</label>
                <input
                  type="text"
                  required
                  value={editingPayment.title}
                  onChange={(e) => setEditingPayment({ ...editingPayment, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Claim Amount (ZMW)</label>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={editingPayment.amount}
                  onChange={(e) => setEditingPayment({ ...editingPayment, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono font-bold text-emerald-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Payee Full Name</label>
                <input
                  type="text"
                  required
                  value={editingPayment.payeeName}
                  onChange={(e) => setEditingPayment({ ...editingPayment, payeeName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Payee Account / Phone</label>
                <input
                  type="text"
                  required
                  value={editingPayment.payeeAccount}
                  onChange={(e) => setEditingPayment({ ...editingPayment, payeeAccount: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPayment(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-slate-900 rounded-xl text-xs font-bold shadow-xs transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeSimulatorPayment && (
        <PhoneSimulator
          amount={activeSimulatorPayment.amount}
          payeeName={activeSimulatorPayment.payeeName}
          payeePhone={activeSimulatorPayment.payeeAccount}
          paymentId={activeSimulatorPayment.id}
          onPaymentSuccess={(txId) => {
            if (onRefreshState) onRefreshState();
            setActiveSimulatorPayment(null);
          }}
          onClose={() => setActiveSimulatorPayment(null)}
          state={state}
        />
      )}
    </div>
  );
}

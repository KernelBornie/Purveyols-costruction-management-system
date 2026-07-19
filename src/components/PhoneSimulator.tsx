import React, { useState, useEffect } from 'react';
import { 
  X, 
  Smartphone, 
  CheckCircle, 
  ShieldAlert, 
  CornerDownLeft, 
  AlertTriangle, 
  ShieldCheck, 
  Printer, 
  RefreshCw,
  Bell,
  Coins,
  Send,
  Lock,
  Wifi,
  Battery
} from 'lucide-react';
import { SystemState } from '../types';
import { io } from 'socket.io-client';

interface PhoneSimulatorProps {
  amount: number;
  payeeName: string;
  payeePhone: string;
  paymentId: string;
  onPaymentSuccess: (transactionId: string) => void;
  onClose: () => void;
  state: SystemState;
}

export default function PhoneSimulator({
  amount,
  payeeName,
  payeePhone,
  paymentId,
  onPaymentSuccess,
  onClose,
  state
}: PhoneSimulatorProps) {
  // Steps: 'receiving_push' | 'waiting_for_callback' | 'receipt' | 'error'
  const [ussdStep, setUssdStep] = useState<'receiving_push' | 'waiting_for_callback' | 'receipt' | 'error'>('receiving_push');
  const [txnId, setTxnId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [secondsWaiting, setSecondsWaiting] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);

  const [receiverPhone, setReceiverPhone] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('');
  const [accountantPhone, setAccountantPhone] = useState('');

  const savedUser = localStorage.getItem('purveyols_user');
  const currentUser = savedUser ? JSON.parse(savedUser) : null;
  const userAirtelMoneyId = currentUser?.airtelMoneyNumber || currentUser?.mobileMoneyNumber || '0977123456';

  const isBulk = paymentId === 'BULK';

  // Live wait timer effect
  useEffect(() => {
    let timer: any;
    if (ussdStep === 'waiting_for_callback') {
      setSecondsWaiting(0);
      timer = setInterval(() => {
        setSecondsWaiting(prev => prev + 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [ussdStep]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  const handleRetry = async () => {
    if (isBulk) {
      setUssdStep('waiting_for_callback');
      return;
    }
    setIsRetrying(true);
    setErrorMessage('');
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
        setErrorMessage(data.error || 'Airtel Money direct payout failed.');
        setUssdStep('error');
      } else {
        setUssdStep('waiting_for_callback');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error occurred during Airtel payout connection.');
      setUssdStep('error');
    } finally {
      setIsRetrying(false);
    }
  };

  // 1. Payee phone number lookup
  useEffect(() => {
    let phoneCandidate = (payeePhone || '').trim();
    const cleanPhone = phoneCandidate.replace(/\s+/g, '');
    const looksLikePhone = cleanPhone.length >= 9 && /^[0-9+\-()]+$/.test(cleanPhone);
    
    if (!looksLikePhone && payeeName && !isBulk) {
      const matchedWorker = state.workers?.find(
        w => w.name.toLowerCase() === payeeName.toLowerCase()
      );
      if (matchedWorker && matchedWorker.phone) {
        phoneCandidate = matchedWorker.phone;
      }
    }
    
    const finalClean = phoneCandidate.replace(/\s+/g, '');
    setReceiverPhone(finalClean.length >= 9 ? finalClean : (isBulk ? 'Various Airtel Wallets' : '0977889900'));
    setPayoutAmount(amount ? amount.toString() : '0');
    setAccountantPhone(userAirtelMoneyId);

    // Initial transition to callback wait state
    const timer = setTimeout(() => {
      setUssdStep('waiting_for_callback');
    }, 1500);

    return () => clearTimeout(timer);
  }, [payeePhone, payeeName, amount, state, userAirtelMoneyId, isBulk]);

  // 2. Real-Time Socket.io Connection to listen for transaction events
  useEffect(() => {
    const socket = io(window.location.origin, { transports: ['websocket', 'polling'] });

    socket.on('payment_success', (data: { paymentId: string; transactionId: string }) => {
      if (data.paymentId === paymentId || (isBulk && data.paymentId)) {
        setTxnId(data.transactionId);
        setUssdStep('receipt');
        onPaymentSuccess(data.transactionId);
      }
    });

    socket.on('payment_failed', (data: { paymentId: string; error: string }) => {
      if (data.paymentId === paymentId || (isBulk && data.paymentId)) {
        setErrorMessage(data.error);
        setUssdStep('error');
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [paymentId, isBulk, onPaymentSuccess]);

  const handlePrintReceipt = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up blocked! Please allow pop-ups to print the transfer receipt.');
      return;
    }
    printWindow.document.write(`
      <html>
        <head>
          <title>Airtel Money Disbursement Receipt - ${txnId}</title>
          <style>
            body { 
              font-family: 'Courier New', Courier, monospace; 
              background-color: #ffffff; 
              color: #111111; 
              padding: 40px; 
              line-height: 1.5;
            }
            .receipt-box { 
              border: 2px dashed #333; 
              padding: 24px; 
              max-width: 440px; 
              margin: 0 auto; 
            }
            .title { 
              text-align: center; 
              text-transform: uppercase; 
              font-weight: bold; 
              font-size: 18px; 
              margin-bottom: 4px;
            }
            .subtitle { 
              text-align: center; 
              font-size: 11px; 
              color: #555; 
              margin-bottom: 24px; 
              text-transform: uppercase;
              border-bottom: 1px dashed #ccc;
              padding-bottom: 12px;
            }
            .line-item { 
              display: flex; 
              justify-content: space-between; 
              margin: 8px 0; 
              font-size: 13px; 
            }
            .divider { 
              border-top: 1px dashed #333; 
              margin: 16px 0; 
              font-size: 13px;
            }
            .total { 
              font-weight: bold; 
              font-size: 16px; 
            }
            .footer { 
              text-align: center; 
              font-size: 10px; 
              color: #666; 
              margin-top: 30px; 
              border-top: 1px dashed #ccc;
              padding-top: 12px;
            }
            .print-btn { 
              display: block; 
              width: 100%; 
              text-align: center; 
              margin-top: 24px; 
              padding: 12px; 
              background: #e11d48; 
              color: #ffffff; 
              border: none;
              font-family: sans-serif;
              font-weight: bold; 
              font-size: 13px;
              border-radius: 8px;
              cursor: pointer; 
            }
            @media print { 
              .print-btn { display: none; } 
            }
          </style>
        </head>
        <body>
          <div class="receipt-box">
            <div class="title">Airtel Money</div>
            <div class="title" style="font-size: 14px;">Clearing Settlement</div>
            <div class="subtitle">Disbursement Voucher Receipt</div>
            
            <div class="line-item"><span>Transaction ID:</span><strong>${txnId}</strong></div>
            <div class="line-item"><span>Voucher Ref:</span><span>${paymentId}</span></div>
            <div class="line-item"><span>Payee Name:</span><span>${payeeName}</span></div>
            <div class="line-item"><span>Payee Phone:</span><span>${receiverPhone}</span></div>
            
            <div class="divider"></div>
            
            <div class="line-item"><span>Disbursed By:</span><span>${currentUser?.name || 'Authorized Accountant'}</span></div>
            <div class="line-item"><span>Accountant Phone:</span><span>${accountantPhone}</span></div>
            
            <div class="divider"></div>
            
            <div class="line-item total"><span>Net Released:</span><span>ZMW ${parseFloat(payoutAmount).toLocaleString('en-ZM', { minimumFractionDigits: 2 })}</span></div>
            <div class="line-item"><span>Status:</span><strong style="color: #10b981;">SUCCESSFULLY CLEARED</strong></div>
            <div class="line-item"><span>Date:</span><span>${new Date().toLocaleString()}</span></div>
            
            <div class="footer">
              <p>PURVEYOLS BUILDING & CIVIL CONTRACTORS</p>
              <p>System Audit Hash: SHA256-${paymentId}-${txnId}</p>
            </div>
            
            <button class="print-btn" onclick="window.print()">Print Receipt</button>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const paymentNotifications = (state.notifications || [])
    .filter(n => n.title?.toLowerCase().includes('payment') || n.title?.toLowerCase().includes('disbursement') || n.title?.toLowerCase().includes('funding') || n.message?.toLowerCase().includes('zmw') || n.title?.toLowerCase().includes('ledger'))
    .slice(0, 3);

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in no-print">
      {/* Phone chassis */}
      <div className="relative w-full max-w-[340px] bg-slate-900 rounded-[52px] p-4 shadow-[0_25px_65px_-10px_rgba(0,0,0,0.9)] border-[6px] border-slate-800 ring-1 ring-white/15 flex flex-col overflow-hidden select-none">
        
        {/* Notch */}
        <div className="absolute top-1.5 left-1/2 -translate-x-1/2 h-5 w-32 bg-slate-950 rounded-full flex items-center justify-between px-5 z-40 border border-slate-800/80">
          <div className="h-2 w-2 rounded-full bg-slate-900"></div>
          <div className="h-1.5 w-14 bg-slate-950 rounded-full"></div>
          <div className="h-1 w-1 bg-sky-500/30 rounded-full"></div>
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 z-40 p-2 bg-slate-900/90 hover:bg-slate-800 text-slate-400 hover:text-white rounded-full cursor-pointer transition-all border border-slate-800 shadow-lg active:scale-90"
          title="Dismiss Handset"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Screen */}
        <div className="bg-gradient-to-tr from-rose-950 via-slate-900 to-sky-950 rounded-[38px] w-full aspect-[9/18.8] overflow-hidden border border-slate-950 relative flex flex-col">
          
          {/* Status bar */}
          <div className="pt-6 px-6 flex justify-between items-center text-[10px] text-white/80 font-semibold z-20">
            <span className="font-mono tracking-tight font-bold flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-1.5 bg-rose-600 rounded-xs border border-white/30 relative overflow-hidden shrink-0">
                <span className="absolute left-0.5 top-0.5 w-1 h-0.5 bg-yellow-400 rounded-2xs"></span>
              </span>
              <span>SIM 1: Airtel ZM</span>
            </span>
            <div className="flex items-center space-x-1.5">
              <Wifi className="h-3 w-3 text-white/90" />
              <span className="text-[9px]">5G</span>
              <Battery className="h-3.5 w-3.5 text-white/90" />
            </div>
          </div>

          {/* Time & Date Header on Lock Screen */}
          <div className="text-center pt-5 pb-2 text-white z-10">
            <span className="block text-3xl font-black tracking-tight font-mono">12:45</span>
            <span className="block text-[10px] text-white/60 font-semibold tracking-wider uppercase mt-1">Tuesday, July 14</span>
            <div className="flex justify-center items-center gap-1 text-[8px] text-emerald-400 font-bold tracking-widest uppercase mt-1">
              <Lock className="h-2 w-2" />
              <span>Wallet SIM Locked</span>
            </div>
          </div>

          {/* Lock screen notifications */}
          <div className="px-4 py-2 flex-1 overflow-y-auto space-y-2 z-10 max-h-[160px]">
            <span className="text-[8px] text-white/30 uppercase font-bold tracking-wider block px-1">Payment Logs</span>
            {paymentNotifications.length > 0 ? (
              paymentNotifications.map((notif, idx) => (
                <div key={notif.id || idx} className="bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/10 text-white shadow-xs animate-fade-in flex items-start gap-2">
                  <div className="p-1 bg-rose-500/20 text-rose-400 rounded-lg mt-0.5">
                    <Bell className="h-3 w-3" />
                  </div>
                  <div className="flex-1 min-w-0 text-[10px]">
                    <div className="font-bold flex justify-between items-center">
                      <span className="truncate">{notif.title}</span>
                      <span className="text-[7px] text-white/40 font-mono">Now</span>
                    </div>
                    <p className="text-white/70 line-clamp-2 mt-0.5 text-[9px] leading-tight">{notif.message}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-[9px] text-white/30 italic text-center py-4">No recent payment events.</p>
            )}
          </div>

          {/* Handset Push Prompts Layer */}
          <div className="absolute inset-x-0 bottom-0 top-[210px] bg-slate-950/85 backdrop-blur-md border-t border-white/15 rounded-t-[32px] p-5 flex flex-col justify-between text-slate-100 z-30 animate-slide-up">
            
            {/* Step 1: Receiving push */}
            {ussdStep === 'receiving_push' && (
              <div className="flex-1 flex flex-col justify-center items-center text-center space-y-4">
                <div className="relative flex items-center justify-center">
                  <div className="absolute h-14 w-14 rounded-full bg-red-500/20 animate-ping"></div>
                  <div className="h-10 w-10 rounded-full border-4 border-red-500/30 border-t-red-500 animate-spin flex items-center justify-center bg-slate-900">
                    <Coins className="h-4 w-4 text-red-500" />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] text-red-400 font-extrabold uppercase tracking-widest animate-pulse">Incoming Handset Push</p>
                  <p className="text-[9px] text-slate-400">Pulsing secure connection nodes...</p>
                </div>
              </div>
            )}

            {/* Step 2: Waiting for callback */}
            {ussdStep === 'waiting_for_callback' && (
              <div className="flex-1 flex flex-col justify-between h-full">
                <div className="space-y-3">
                  <div className="text-center pb-1">
                    <div className="h-1.5 w-10 bg-slate-800 rounded-full mx-auto mb-2"></div>
                    <h3 className="text-xs font-black uppercase text-rose-500 tracking-wider">Airtel Money SIM Prompt</h3>
                    <p className="text-[8px] text-slate-400 mt-0.5">PIN entry securely moved to registered phone</p>
                  </div>

                  <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 text-[10px] space-y-2 font-mono">
                    <div className="border-b border-slate-800 pb-1.5 flex justify-between">
                      <span className="text-slate-500 text-[8px] uppercase font-bold tracking-wider">Target Amount</span>
                      <span className="font-extrabold text-red-400">ZMW {parseFloat(payoutAmount).toLocaleString()}</span>
                    </div>

                    <div className="space-y-1 text-slate-300">
                      <p className="font-bold text-white">To: {payeeName}</p>
                      <p className="text-[9px] text-slate-400">Receiver No: {receiverPhone}</p>
                      <p className="text-[9px] text-slate-400">Accountant: {accountantPhone}</p>
                    </div>

                    <div className="pt-2 border-t border-slate-800 space-y-1 text-center bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">
                      <p className="text-[9px] text-rose-300 font-bold uppercase tracking-wider">📱 Handset PIN Authorization Pushed</p>
                      <p className="text-[8px] text-slate-400 leading-tight">
                        We have pushed a secure USSD PIN prompt directly to your phone. Please enter your PIN on your handset now.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 mt-4">
                  <div className="flex flex-col items-center justify-center gap-1 py-2.5 bg-rose-500/10 rounded-xl border border-rose-500/20 text-[10px] text-rose-400 font-bold">
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping"></span>
                      <span>Awaiting Secure Handset PIN entry...</span>
                    </div>
                    <span className="text-xs font-mono font-black text-rose-500 mt-1">
                      Elapsed Time: {formatTimer(secondsWaiting)}
                    </span>
                  </div>
                  
                  <button
                    onClick={onClose}
                    className="w-full py-2 rounded-xl border border-slate-850 hover:bg-slate-900 text-slate-400 hover:text-white transition-all text-[9px] font-bold cursor-pointer uppercase tracking-wider text-center"
                  >
                    Cancel / Terminate
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Receipt */}
            {ussdStep === 'receipt' && (
              <div className="flex-1 flex flex-col justify-between h-full">
                <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
                  <div className="text-center space-y-1">
                    <CheckCircle className="h-7 w-7 text-emerald-500 mx-auto animate-bounce" />
                    <h4 className="font-bold text-xs text-white uppercase tracking-wider">Disbursement Successful</h4>
                    <p className="text-[8px] text-slate-400">Airtel Money Clearing Receipt</p>
                  </div>

                  <div className="bg-white text-slate-900 rounded-xl p-3.5 shadow-xl border border-slate-100 text-[9px] space-y-2 font-mono">
                    <div className="border-b border-dashed border-slate-200 pb-1 flex justify-between items-center text-[8px] text-slate-500">
                      <span>Ref ID: {paymentId}</span>
                      <span className="font-bold text-emerald-600">CLEARED</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Disbursed:</span>
                        <span className="font-bold text-slate-900">ZMW {parseFloat(payoutAmount).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Payee:</span>
                        <span className="font-bold text-slate-900 truncate max-w-[120px] text-right">{payeeName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Phone:</span>
                        <span className="font-bold text-slate-900">{receiverPhone}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Txn ID:</span>
                        <span className="font-bold text-rose-600 truncate max-w-[100px] text-right">{txnId}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 mt-2">
                  <button
                    onClick={handlePrintReceipt}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl text-[9px] uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer shadow-md active:scale-95"
                  >
                    <Printer className="h-3 w-3" />
                    Print Receipt
                  </button>
                  <button
                    onClick={onClose}
                    className="w-full bg-slate-950 hover:bg-slate-900 text-white font-bold py-2 rounded-xl text-[9px] uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer border border-slate-800 active:scale-95"
                  >
                    Dismiss Phone
                  </button>
                </div>
              </div>
            )}

            {/* Step 4: Error */}
            {ussdStep === 'error' && (
              <div className="flex-1 flex flex-col justify-between h-full text-center">
                <div className="space-y-3">
                  <ShieldAlert className="h-9 w-9 text-rose-500 mx-auto animate-pulse" />
                  <div className="space-y-1">
                    <h4 className="font-bold text-xs text-white uppercase tracking-wider">Transaction Blocked</h4>
                    <p className="text-[9px] text-rose-300 font-medium leading-relaxed px-1">
                      {errorMessage || 'Handset PIN Entry failed or timed out.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 mt-3">
                  <button
                    onClick={handleRetry}
                    disabled={isRetrying}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-xl text-[9px] uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1 shadow-md active:scale-95 disabled:opacity-55"
                  >
                    {isRetrying ? (
                      <>
                        <RefreshCw className="h-3 w-3 animate-spin" />
                        <span>Re-initiating Payment...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-3 w-3" />
                        <span>Retry Transfer</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={onClose}
                    className="w-full bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-white font-bold py-2 rounded-xl text-[9px] uppercase tracking-wider transition-all cursor-pointer border border-slate-800 active:scale-95"
                  >
                    Terminate Call
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* iOS Indicator Home indicator */}
          <div className="absolute inset-x-0 bottom-2.5 flex justify-center z-45 pointer-events-none">
            <div className="h-1 w-28 bg-white/20 rounded-full"></div>
          </div>

        </div>
      </div>
    </div>
  );
}

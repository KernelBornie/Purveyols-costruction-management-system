import { Payment } from '../types';

export interface DisburseReceiver {
  id?: string;
  name?: string;
  type: 'worker' | 'channel';
  phone?: string;
  amount: number;
  moduleType?: string;
}

/**
 * Initiates real-time bulk or single disbursements (wages/modules) via Airtel Money Open API
 */
export async function disbursePayments(
  senderUserId: string,
  payerPhone: string,
  receivers: DisburseReceiver[]
): Promise<{ success: boolean; payments?: Payment[]; error?: string }> {
  try {
    const response = await fetch('/api/payments/disburse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senderUserId, payerPhone, receivers })
    });
    const data = await response.json();
    if (!response.ok) {
      return { success: false, error: data.error || 'Failed to initialize disbursement' };
    }
    return { success: true, payments: data.payments };
  } catch (err: any) {
    return { success: false, error: err.message || 'Disbursement request timed out' };
  }
}

/**
 * Pushes a secure USSD PIN prompt to the accountant's device for a specific payment voucher
 */
export async function pushUssdPaymentPrompt(params: {
  paymentId: string;
  senderUserId: string;
  accountantPhone: string;
  pin: string;
  receiverPhoneOverride?: string;
  amountOverride?: number;
  moduleType?: string;
  payeeName?: string;
}): Promise<{ success: boolean; payment?: Payment; error?: string }> {
  try {
    const response = await fetch('/api/payments/airtel/payout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    const data = await response.json();
    if (!response.ok || data.status === 'failed') {
      return { success: false, error: data.error || data.message || 'USSD push failed' };
    }
    return { success: true, payment: data.payment };
  } catch (err: any) {
    return { success: false, error: err.message || 'USSD request timed out' };
  }
}

/**
 * Fetches outstanding balances for laborers and module payment channels
 */
export async function getOutstandingBalances(): Promise<{
  workers: any[];
  channels: any[];
}> {
  const res = await fetch('/api/payments/outstanding-balances');
  if (!res.ok) {
    throw new Error('Failed to fetch outstanding ledger balances');
  }
  return res.json();
}

export async function sendSms(to: string, message: string): Promise<void> {
  const key      = process.env.AFRICASTALKING_API_KEY;
  const username = process.env.AFRICASTALKING_USERNAME;
  if (!key || !username) {
    console.warn("[sms] Africa's Talking credentials missing — skipping");
    return;
  }
  try {
    const res = await fetch('https://api.africastalking.com/version1/messaging', {
      method: 'POST',
      headers: {
        'apiKey': key,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: new URLSearchParams({ username, to, message })
    });
    console.log(`[sms] dispatch success to ${to} (status: ${res.status})`);
  } catch (err: any) {
    console.warn('[sms] dispatch failed:', err.message);
  }
}

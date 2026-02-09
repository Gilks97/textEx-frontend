export interface CoopbankTransaction {
  sender_name: string;
  amount: number;
  recipient: string;
  account: string;
  date: string;
  time: string;
  mpesa_ref: string;
}

export function parseCoopbankMessage(message: string): CoopbankTransaction | null {
  try {
    // 1. Extract Name
    const senderMatch = message.match(/Dear\s+(.*?),\s+you\s+have\s+sent/i);
    const sender_name = senderMatch ? senderMatch[1].trim() : 'Coop Customer';

    // 2. Extract Amount
    const amountMatch = message.match(/Ksh\.?\s*([\d,.]+)/i);
    const amount = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) : 0;

    // 3. Extract Recipient & 4. Extract Account
    const detailsMatch = message.match(/to\s+([\s\S]*?)\s+on/i);
    
    let recipient = '';
    let account = '';

    if (detailsMatch) {
      const fullDetails = detailsMatch[1].trim(); 
      const parts = fullDetails.split(/\s+/);
      if (parts.length > 1) {
        account = parts.pop() || ''; 
        recipient = parts.join(' ').replace(/\n/g, ' ').trim();
      }
    }

    // 5. Extract Date & Fix for Django (MM/DD/YYYY -> YYYY-MM-DD)
    const dateMatch = message.match(/on\s+(\d{2}\/\d{2}\/\d{4})/i);
    let date = '';
    if (dateMatch) {
      const rawDate = dateMatch[1];
      const [m, d, y] = rawDate.split('/');
      // Line modified: Ensures YYYY-MM-DD format regardless of input
      date = `${y}-${m}-${d}`; 
    }

    // 6. Extract Time
    const timeMatch = message.match(/at\s+(\d{2}:\d{2}:\d{2})/i);
    const time = timeMatch ? timeMatch[1] : '';

    // 7. Extract MPESA Ref
    const mpesaRefMatch = message.match(/MPESA\s+Ref\.?\s*([A-Z0-9]+)/i);
    const mpesa_ref = mpesaRefMatch ? mpesaRefMatch[1] : '';

    // Validation: Only return if we have the critical bits
    // Added recipient and account check to prevent sending blank data (400 errors)
    if (!mpesa_ref || amount === 0 || !recipient || !account) {
      console.log("Validation Failed:", { mpesa_ref, amount, recipient, account });
      return null;
    }

    return { sender_name, amount, recipient, account, date, time, mpesa_ref };
  } catch (err) {
    // debugging
    console.error("Parsing logic error:", err);
    return null;
  }
}
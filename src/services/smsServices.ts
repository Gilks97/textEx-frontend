import { PermissionsAndroid, Platform } from 'react-native';
import SmsListener from 'react-native-android-sms-listener';
import SmsAndroid from 'react-native-get-sms-android';
import { parseCoopbankMessage, CoopbankTransaction } from './parser';
import { sendTransaction } from './api';

// Request SMS permissions
export async function requestSmsPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  const permissions = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.READ_SMS,
    PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
    PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
  ]);

  return (
    permissions[PermissionsAndroid.PERMISSIONS.READ_SMS] === PermissionsAndroid.RESULTS.GRANTED &&
    permissions[PermissionsAndroid.PERMISSIONS.RECEIVE_SMS] === PermissionsAndroid.RESULTS.GRANTED
  );
}

// Listen to incoming SMS
export function listenIncomingSms(callback: (msg: string) => void) {
  const subscription = SmsListener.addListener((msg: any) => {
    const body = msg.body || msg.messageBody || (typeof msg === 'string' ? msg : '');
    if (body) {
      callback(body);
    }
  });

  return subscription;
}

// Extract old messages from inbox
export async function extractOldMessages(): Promise<CoopbankTransaction[]> {
  return new Promise((resolve, reject) => {
    const filter = {
      box: 'inbox',
      address: 'CoopBank',
      indexFrom: 0,
      maxCount: 70, 
    };

    SmsAndroid.list(
      JSON.stringify(filter),
      (fail: any) => reject(fail),
      async (count: number, smsList: string) => {
        try {
          const messages = JSON.parse(smsList);
          const transactions: CoopbankTransaction[] = [];

          for (const msg of messages) {
            console.log(`Checking msg from: ${msg.address}`);

            const sender = msg.address.toUpperCase();
            // Line modified: Added 'CO-OP' check to handle variations in bank sender ID
            const isBank = sender.includes('COOP') || sender.includes('BANK') || sender.includes('CO-OP');

            if (isBank) {
              const parsed = parseCoopbankMessage(msg.body);
              if (parsed) {
                transactions.push(parsed);
                try {
                  await sendTransaction(parsed);
                } catch (err) {
                  // Line modified: Added error logging for debugging network failures during extraction
                  console.error("Failed to send a specific transaction:", err);
                }
              }
            }
          }
          resolve(transactions);
        } catch (e) {
          reject(e);
        }
      }
    );
  });
}
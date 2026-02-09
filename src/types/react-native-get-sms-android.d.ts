declare module 'react-native-get-sms-android' {
  // Adding 'export' tells ESLint these are intended for use elsewhere
  export interface SmsFilter {
    box: 'inbox' | 'sent';
    indexFrom?: number;
    maxCount?: number;
  }

  export interface SmsMessage {
    _id: number;
    address: string;
    body: string;
    date: number;
    type: number;
  }

  export type ListCallback = (count: number, smsList: string) => void;
  export type FailCallback = (error: any) => void;

  const SmsAndroid: {
    list(
      filter: string,
      failCallback: FailCallback,
      successCallback: ListCallback
    ): void;
  };

  export default SmsAndroid;
}
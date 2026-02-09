declare module 'react-native-android-sms-listener' {
  export type SmsMessage = {
    originatingAddress: string;
    body: string;
    date: number;
  };

  export type Subscription = {
    remove: () => void;
  };

  const SmsListener: {
    addListener: (callback: (message: SmsMessage) => void) => Subscription;
  };

  export default SmsListener;
}

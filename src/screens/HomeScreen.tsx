import React, { useEffect, useState, useRef } from 'react'; // Line modified: Added useRef to persist listener across renders
import { View, Text, Alert, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { requestSmsPermission, listenIncomingSms, extractOldMessages } from '../services/smsServices';
import { parseCoopbankMessage } from '../services/parser';
import { sendTransaction } from '../services/api';

const HomeScreen = () => {
  const [loading, setLoading] = useState(false);
  // Line added: New state to track if the listener is currently active
  const [isListening, setIsListening] = useState(false);
  // Line added: Ref to store the subscription object so it does not get garbage collected
  const subscriptionRef = useRef<any>(null);

  useEffect(() => {
    requestSmsPermission().then(granted => {
      if (!granted) Alert.alert('Permission Denied', 'Cannot read SMS messages.');
    });

    // Line added: Cleanup logic to remove the listener when the component unmounts
    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
      }
    };
  }, []);

  const handleStartRealtime = () => {
    // Line added: Prevent multiple listeners from being created simultaneously
    if (isListening) {
      Alert.alert("Already Active", "The SMS listener is already running.");
      return;
    }

    Alert.alert("Listener Started", "Watching for new Coopbank SMS...");
    // Line added: Mark listener as active in state
    setIsListening(true);

    // Line modified: Assigning the listener to subscriptionRef.current to keep it alive
    subscriptionRef.current = listenIncomingSms(async msg => {
      // Line added: Log incoming message to console for real-time debugging
      console.log("Real-time SMS received:", msg);
      
      const transaction = parseCoopbankMessage(msg);
      if (transaction) {
        Alert.alert('New Transaction', `Sent Ksh. ${transaction.amount} to ${transaction.recipient}`);
        try { 
          await sendTransaction(transaction); 
          // Line added: Log success to confirm the database was reached
          console.log("Real-time sync successful for:", transaction.mpesa_ref);
        } catch (err) { 
          // Line modified: Added err to console log for better troubleshooting
          console.error("Real-time sync failed:", err); 
        }
      } else {
        // Line added: Log if a message was received but failed the parsing logic
        console.log("Message received but did not match Coopbank format.");
      }
    });
  };

  const handleExtractOldMessages = async () => {
      const granted = await requestSmsPermission();
      if (!granted) return Alert.alert('Permission Denied', 'Cannot read SMS messages.');

      setLoading(true);
      try {
        const transactions = await extractOldMessages();
        Alert.alert('Done', `${transactions.length} transactions processed.`);
      } catch (err) { 
        console.error("Extraction error:", err);
        Alert.alert('Error', 'Extraction failed.');
      } finally {
        setLoading(false);
      }
    };

  const handleTestBackend = async () => {
    // Note: Ensure this IP matches your computer's current IP on the local network
    const url = "http://192.168.137.33:8000/api/ping/";
    console.log("Attempting to connect to:", url);

    try {
      const res = await fetch(url);
      console.log("Response Status:", res.status);

      if (res.ok) {
        const data = await res.json();
        Alert.alert("Backend OK", JSON.stringify(data));
      } else {
        const errorText = await res.text();
        console.log("Error Body:", errorText.substring(0, 100));
        Alert.alert("Backend Error", `Server returned ${res.status}`);
      }
    } catch (err) {
      console.error("Network Error:", err);
      Alert.alert("Network Error", "Check if Django is running on 0.0.0.0");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>TextEx SMS Extractor</Text>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#2e7d32" />
          <Text style={styles.loadingText}>Syncing with Django...</Text>
        </View>
      ) : (
        <View style={styles.buttonGroup}>
          
          <Pressable 
            onPress={handleExtractOldMessages}
            style={({ pressed }) => [
              styles.buttonBase,
              styles.btnGreen,
              pressed && styles.buttonPressed
            ]}
          >
            <Text style={styles.buttonText}>Extract Old Messages</Text>
          </Pressable>
          
          <Pressable 
            onPress={handleStartRealtime}
            style={({ pressed }) => [
              styles.buttonBase,
              // Line modified: UI feedback to show blue if active, gray if running
              isListening ? { backgroundColor: '#757575' } : styles.btnBlue,
              pressed && styles.buttonPressed
            ]}
          >
            <Text style={styles.buttonText}>
              {isListening ? "Listener Active" : "Start Real-time Listener"}
            </Text>
          </Pressable>

          <Pressable 
            onPress={handleTestBackend}
            style={({ pressed }) => [
              styles.buttonBase,
              styles.btnPurple,
              pressed && styles.buttonPressed
            ]}
          >
            <Text style={styles.buttonText}>Test Backend Connection</Text>
          </Pressable>

        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 26,
    marginBottom: 40,
    fontWeight: 'bold',
    color: '#333',
  },
  buttonGroup: {
    width: '100%',
  },
  buttonBase: {
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    marginBottom: 20,
  },
  btnGreen: {
    backgroundColor: '#2e7d32',
  },
  btnBlue: {
    backgroundColor: '#0288d1',
  },
  btnPurple: {
    backgroundColor: '#7b1fa2',
  },
  buttonPressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.8,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  loaderContainer: {
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#444',
  },
});

export default HomeScreen;
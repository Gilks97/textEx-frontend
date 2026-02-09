import axios from 'axios';
import { CoopbankTransaction } from './parser';

// Replace with your Django backend IP
const BASE_URL = 'http://192.168.137.33:8000/api';

export async function sendTransaction(transaction: CoopbankTransaction) {
  try {
    const response = await axios.post(`${BASE_URL}/transactions/`, transaction, {
      headers: { 'Content-Type': 'application/json' },
    });
    console.log('Success! Data saved to DB:', response.data);
    return response.data;
  } catch (err) {
    console.error('Connection failed. Is Django running on 0.0.0.0?', err);
    throw err;
  }
}

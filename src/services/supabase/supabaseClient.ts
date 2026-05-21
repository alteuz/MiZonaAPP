import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Supabase configuration keys are missing. Verify EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.'
  );
}

import { Platform } from 'react-native';

const memoryStorage: Record<string, string> = {};

// Custom storage adapter using expo-secure-store for React Native, with memory fallback for Web/Node environments
const expoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
      try {
        return await SecureStore.getItemAsync(key);
      } catch (error) {
        console.error(`Error reading from SecureStore for key ${key}:`, error);
        return null;
      }
    }
    return memoryStorage[key] || null;
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
      try {
        await SecureStore.setItemAsync(key, value);
        return;
      } catch (error) {
        console.error(`Error writing to SecureStore for key ${key}:`, error);
      }
    }
    memoryStorage[key] = value;
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
      try {
        await SecureStore.deleteItemAsync(key);
        return;
      } catch (error) {
        console.error(`Error deleting from SecureStore for key ${key}:`, error);
      }
    }
    delete memoryStorage[key];
  },
};

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '', {
  auth: {
    storage: expoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // Prevents issues in mobile environment
  },
});
export default supabase;

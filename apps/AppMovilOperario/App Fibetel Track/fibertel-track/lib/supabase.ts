import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://kbmopsthoofpfvilswwp.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtibW9wc3Rob29mcGZ2aWxzd3dwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk1MjU1MTMsImV4cCI6MjA4NTEwMTUxM30.50ehYvkzcL0IcuK4HfwGHxXHoq_--rkQobJMkcQvejY';

console.log('Supabase Config Check:', {
  url: supabaseUrl ? 'Defined' : 'Missing',
  keyLength: supabaseAnonKey ? supabaseAnonKey.length : 0
});

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

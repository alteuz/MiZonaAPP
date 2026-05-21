import { SupabaseAuthService, SupabaseDatabaseService } from './supabase/supabaseAdapter';
import { MockAuthService, MockDatabaseService } from './mock/mockAdapter';
import { ExpoNotificationService } from './notification/expoNotificationAdapter';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const isDemoMode =
  !supabaseUrl ||
  supabaseUrl.includes('placeholder-project-id') ||
  !supabaseAnonKey ||
  supabaseAnonKey.includes('placeholder-anon-key-here');

if (isDemoMode) {
  console.info('⚠️ MiZona: Usando servicios de simulación (MOCK MODE).');
}

export const authService = isDemoMode ? new MockAuthService() : new SupabaseAuthService();
export const databaseService = isDemoMode ? new MockDatabaseService() : new SupabaseDatabaseService();
export const notificationService = new ExpoNotificationService();


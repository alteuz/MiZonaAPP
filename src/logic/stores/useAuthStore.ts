import { create } from 'zustand';
import { User } from '@/types';
import { authService } from '@/services';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  
  initialize: () => Promise<void>;
  signUp: (email: string, password: string, screenName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => {
  let unsubscribeListener: (() => void) | null = null;

  return {
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,

    initialize: async () => {
      set({ isLoading: true, error: null });
      try {
        const session = await authService.getCurrentSession();
        if (session) {
          set({
            user: session.user,
            accessToken: session.accessToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } else {
          set({ isLoading: false });
        }

        // Cleanup previous listener
        if (unsubscribeListener) {
          unsubscribeListener();
        }

        // Setup listener for subsequent state changes (realtime sign-ins, sign-outs)
        unsubscribeListener = authService.onAuthStateChange((session) => {
          if (session) {
            set({
              user: session.user,
              accessToken: session.accessToken,
              isAuthenticated: true,
            });
          } else {
            set({
              user: null,
              accessToken: null,
              isAuthenticated: false,
            });
          }
        });
      } catch (error: any) {
        set({
          error: error.message || 'Error al iniciar sesión persistente.',
          isLoading: false,
        });
      }
    },

    signUp: async (email, password, screenName) => {
      set({ isLoading: true, error: null });
      try {
        const session = await authService.signUp(email, password, screenName);
        set({
          user: session.user,
          accessToken: session.accessToken,
          isAuthenticated: true,
          isLoading: false,
        });
      } catch (error: any) {
        set({
          error: error.message || 'Error en el registro.',
          isLoading: false,
        });
        throw error;
      }
    },

    signIn: async (email, password) => {
      set({ isLoading: true, error: null });
      try {
        const session = await authService.signIn(email, password);
        set({
          user: session.user,
          accessToken: session.accessToken,
          isAuthenticated: true,
          isLoading: false,
        });
      } catch (error: any) {
        set({
          error: error.message || 'Error al iniciar sesión.',
          isLoading: false,
        });
        throw error;
      }
    },

    signInWithGoogle: async () => {
      set({ isLoading: true, error: null });
      try {
        const session = await authService.signInWithGoogle();
        set({
          user: session.user,
          accessToken: session.accessToken,
          isAuthenticated: true,
          isLoading: false,
        });
      } catch (error: any) {
        set({
          error: error.message || 'Error al iniciar sesión con Google.',
          isLoading: false,
        });
        throw error;
      }
    },

    signOut: async () => {
      set({ isLoading: true, error: null });
      try {
        await authService.signOut();
        set({
          user: null,
          accessToken: null,
          isAuthenticated: false,
          isLoading: false,
        });
      } catch (error: any) {
        set({
          error: error.message || 'Error al cerrar sesión.',
          isLoading: false,
        });
        throw error;
      }
    },

    clearError: () => set({ error: null }),
  };
});
export default useAuthStore;

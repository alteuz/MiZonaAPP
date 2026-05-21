import { useAuthStore } from '../stores/useAuthStore';
import { loginSchema, registerSchema } from '@/types';

export function useAuth() {
  const {
    user,
    isAuthenticated,
    isLoading,
    error,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
    clearError,
  } = useAuthStore();

  const handleLogin = async (email: string, password: string) => {
    // Client-side validation at the border
    const result = loginSchema.safeParse({ email, password });
        if (!result.success) {
      throw new Error(result.error.issues[0].message);
    }
    await signIn(email, password);
  };

  const handleRegister = async (email: string, password: string, screenName: string) => {
    // Client-side validation at the border
    const result = registerSchema.safeParse({ email, password, screenName });
    if (!result.success) {
      throw new Error(result.error.issues[0].message);
    }
    await signUp(email, password, screenName);
  };

  return {
    user,
    isAuthenticated,
    isLoading,
    error,
    login: handleLogin,
    register: handleRegister,
    loginWithGoogle: signInWithGoogle,
    logout: signOut,
    clearError,
  };
}
export default useAuth;

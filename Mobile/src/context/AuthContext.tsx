import {
  createContext,
  useState,
  useEffect,
  useContext,
  useCallback,
  ReactNode,
} from "react";
import { useRouter, useSegments } from "expo-router";
import {
  getAccount,
  logout as apiLogout,
  toUser,
} from "@/api/auth";
import { registerUnauthorizedHandler } from "@/api/axiosClient";
import {
  clearAuthStorage,
  getStoredAccessToken,
  getStoredUser,
  setStoredAccessToken,
  setStoredUser,
} from "@/lib/auth-token";
import type { User } from "@/types/auth";

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
}

export interface AuthContextValue {
  auth: AuthState;
  token: string | null;
  setAuth: (auth: AuthState) => void;
  setSession: (user: User, accessToken?: string) => Promise<void>;
  refreshSession: () => Promise<void>;
  isLoading: boolean;
  isAppLoading: boolean;
  logout: () => Promise<void>;
}

const defaultAuth: AuthState = {
  isAuthenticated: false,
  user: null,
};

export const AuthContext = createContext<AuthContextValue>({
  auth: defaultAuth,
  token: null,
  setAuth: () => {},
  setSession: async () => {},
  refreshSession: async () => {},
  isLoading: true,
  isAppLoading: true,
  logout: async () => {},
});


export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuthState] = useState<AuthState>(defaultAuth);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const segments = useSegments();

  const setAuth = useCallback((nextAuth: AuthState) => {
    setAuthState(nextAuth);
    if (nextAuth.isAuthenticated && nextAuth.user) {
      void setStoredUser(nextAuth.user);
    } else if (!nextAuth.isAuthenticated) {
      setToken(null);
      void clearAuthStorage();
    }
  }, []);

  const setSession = useCallback(async (user: User, accessToken?: string) => {
    if (accessToken) {
      await setStoredAccessToken(accessToken);
      setToken(accessToken);
    } else {
      const storedToken = await getStoredAccessToken();
      setToken(storedToken);
    }
    await setStoredUser(user);
    setAuthState({ isAuthenticated: true, user });
  }, []);

  const restoreSession = useCallback(async () => {
    try {
      const storedToken = await getStoredAccessToken();

      if (!storedToken) {
        await clearAuthStorage();
        setToken(null);
        setAuthState(defaultAuth);
        return;
      }

      setToken(storedToken);

      const cachedUser = await getStoredUser<User>();
      if (cachedUser) {
        setAuthState({ isAuthenticated: true, user: cachedUser });
      }

      const res = await getAccount();
      if (res.ok) {
        const latestToken = (await getStoredAccessToken()) || storedToken;
        const user = toUser(res.data);
        await setStoredUser(user);
        setToken(latestToken);
        setAuthState({ isAuthenticated: true, user });
      } else if (res.error.code === "NETWORK_ERROR" && cachedUser) {
        // Keep cached session when offline so user state survives temporary network loss
        setAuthState({ isAuthenticated: true, user: cachedUser });
      } else {
        await clearAuthStorage();
        setToken(null);
        setAuthState(defaultAuth);
      }
    } catch (error) {
      console.error("Restore auth session failed:", error);
      await clearAuthStorage();
      setToken(null);
      setAuthState(defaultAuth);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    const unsubscribe = registerUnauthorizedHandler(async () => {
      await clearAuthStorage();
      setToken(null);
      setAuthState(defaultAuth);

      // Navigate back to root if currently inside a nested route
      if (segments.length > 0) {
        router.replace("/");
      }
    });

    return unsubscribe;
  }, [router, segments]);

  const logout = useCallback(async () => {
    await apiLogout();
    setToken(null);
    setAuthState(defaultAuth);
    if (segments.length > 0) {
      router.replace("/");
    }
  }, [router, segments]);

  return (
    <AuthContext.Provider
      value={{
        auth,
        token,
        setAuth,
        setSession,
        refreshSession: restoreSession,
        isLoading,
        isAppLoading: isLoading,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const AuthWrapper = AuthProvider;

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

import {
  createContext,
  useState,
  useEffect,
  useContext,
  useCallback,
  ReactNode,
} from "react";
import {
  useRootNavigationState,
  useRouter,
  useSegments,
  type Href,
} from "expo-router";
import {
  getAccount,
  logout as apiLogout,
  toUser,
} from "@/api/auth";
import { registerUnauthorizedHandler } from "@/api/axiosClient";
import {
  ADMIN_HOME_ROUTE,
  CUSTOMER_HOME_ROUTE,
  LOGIN_ROUTE,
  isActiveAdminUser,
} from "@/lib/auth-redirect";
import {
  clearAuthStorage,
  getStoredAccessToken,
  getStoredUser,
  setStoredAccessToken,
  setStoredUser,
} from "@/lib/auth-token";
import type { User } from "@/types/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "phonestore_compare_items_v1";
const COLLAPSE_KEY = "phonestore_compare_collapsed_v1";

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
  setAuth: () => { },
  setSession: async () => { },
  refreshSession: async () => { },
  isLoading: true,
  isAppLoading: true,
  logout: async () => { },
});


export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuthState] = useState<AuthState>(defaultAuth);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const segments = useSegments();
  const rootNavigationState = useRootNavigationState();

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

      router.replace(LOGIN_ROUTE);
    });

    return unsubscribe;
  }, [router]);

  useEffect(() => {
    if (!rootNavigationState?.key) return;

    const currentGroup = segments[0] as string | undefined;
    const isAdmin = auth.isAuthenticated && isActiveAdminUser(auth.user);

    if (currentGroup === "(admin)") {
      if (!isLoading && !auth.isAuthenticated) {
        router.replace(LOGIN_ROUTE);
      } else if (auth.isAuthenticated && !isAdmin) {
        router.replace(CUSTOMER_HOME_ROUTE);
      }
      return;
    }

    const currentScreen = segments[1] as string | undefined;

    const isChatRoute =
      currentGroup === "(tabs)" && currentScreen === "chat";


    if (isAdmin && (currentGroup === "(tabs)" || !currentGroup) && !isChatRoute) {
      router.replace(ADMIN_HOME_ROUTE as Href);
    }
  }, [
    auth.isAuthenticated,
    auth.user,
    isLoading,
    rootNavigationState?.key,
    router,
    segments,
  ]);


  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } catch (error) {
      console.error("Logout API failed:", error);
    } finally {
      await clearAuthStorage();
      
      await AsyncStorage.removeItem(STORAGE_KEY);
      await AsyncStorage.removeItem(COLLAPSE_KEY);
      
      setToken(null);
      setAuthState(defaultAuth);

      const currentGroup = segments[0] as string | undefined;

      if (currentGroup === "(admin)") {
        router.replace(LOGIN_ROUTE);
      } else {
        router.replace("/");
      }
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

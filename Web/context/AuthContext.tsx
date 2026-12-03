"use client";

import {
  createContext,
  useState,
  useEffect,
  useContext,
  useCallback,
  ReactNode,
} from "react";
import { getAccount, logout as apiLogout, removeAccessToken, setAccessToken, toUser } from "@/api/auth";
import { ACCESS_TOKEN_COOKIE_NAME, getStoredAccessToken } from "@/lib/auth-token";
import type { User } from "@/types/auth";

// ============================================================================
// Types
// ============================================================================

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
}

export interface AuthContextValue {
  auth: AuthState;
  setAuth: (auth: AuthState) => void;
  isAppLoading: boolean;
  logout: () => Promise<void>;
}

// ============================================================================
// Context
// ============================================================================

const defaultAuth: AuthState = {
  isAuthenticated: false,
  user: null,
};

export const AuthContext = createContext<AuthContextValue>({
  auth: defaultAuth,
  setAuth: () => {},
  isAppLoading: true,
  logout: async () => {},
});

// ============================================================================
// AuthWrapper – bọc toàn bộ app trong layout.tsx
// ============================================================================

export function AuthWrapper({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(defaultAuth);
  const [isAppLoading, setIsAppLoading] = useState(true);

  useEffect(() => {
    const fetchAccount = async () => {
      // Dùng helper chung để đọc cả 2 key và đồng bộ cookie cho SSR/Proxy
      const token = getStoredAccessToken();

      if (!token) {
        setIsAppLoading(false);
        return;
      }

      try {
        const res = await getAccount();

        if (res.ok && res.data) {
          const latestToken = getStoredAccessToken() || token;
          if (!document.cookie.includes(`${ACCESS_TOKEN_COOKIE_NAME}=`)) {
            setAccessToken(latestToken);
          }
          const user = toUser(res.data);
          setAuth({ isAuthenticated: true, user });
        } else {
          // Token không hợp lệ hoặc hết hạn → xóa
          removeAccessToken();
        }
      } catch (error) {
        console.error("Fetch account failed:", error);
        removeAccessToken();
      } finally {
        setIsAppLoading(false);
      }
    };

    fetchAccount();
  }, []);

  const logout = useCallback(async () => {
    await apiLogout(); // gọi API logout + xóa token
    setAuth(defaultAuth); // reset context ngay lập tức
  }, []);

  return (
    <AuthContext.Provider value={{ auth, setAuth, isAppLoading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

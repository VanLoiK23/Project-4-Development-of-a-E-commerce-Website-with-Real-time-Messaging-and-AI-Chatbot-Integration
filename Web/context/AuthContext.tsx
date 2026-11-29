"use client";

import {
  createContext,
  useState,
  useEffect,
  useContext,
  useCallback,
  ReactNode,
} from "react";
import { getAccount, logout as apiLogout, removeAccessToken, toUser } from "@/api/auth";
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
      // Dùng cả 2 key để tương thích (Axios interceptor đọc "access_token")
      const token =
        localStorage.getItem("phone_shop_access_token") ||
        localStorage.getItem("access_token");

      if (!token) {
        setIsAppLoading(false);
        return;
      }

      try {
        const res = await getAccount();

        if (res.ok && res.data) {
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

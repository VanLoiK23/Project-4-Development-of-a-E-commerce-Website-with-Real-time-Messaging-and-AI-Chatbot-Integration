import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { CartResponse } from "@/types/cart";
import {
  getCartApi,
  addItemToCartApi,
  updateCartItemQuantityApi,
  removeCartItemApi,
  clearCartApi,
  getCartCountApi,
} from "@/api/cart";
import { useAuth } from "@/context/AuthContext";

export interface CartActionResult {
  ok: boolean;
  message?: string;
  cart?: CartResponse;
}

export interface CartContextValue {
  cart: CartResponse | null;
  cartCount: number;
  isLoading: boolean;
  isUpdating: boolean;
  addToCart: (maPhienBanSp: number, soluong?: number) => Promise<CartActionResult>;
  updateQuantity: (cartItemId: number, soluong: number) => Promise<CartActionResult>;
  removeItem: (cartItemId: number) => Promise<CartActionResult>;
  clearCart: () => Promise<CartActionResult>;
  refreshCart: () => Promise<CartResponse | null>;
  refreshCount: () => Promise<void>;
}

const CartContext = createContext<CartContextValue>({
  cart: null,
  cartCount: 0,
  isLoading: false,
  isUpdating: false,
  addToCart: async () => ({ ok: false, message: "CartContext not initialized" }),
  updateQuantity: async () => ({ ok: false, message: "CartContext not initialized" }),
  removeItem: async () => ({ ok: false, message: "CartContext not initialized" }),
  clearCart: async () => ({ ok: false, message: "CartContext not initialized" }),
  refreshCart: async () => null,
  refreshCount: async () => { },
});

export function CartProvider({ children }: { children: ReactNode }) {
  const { auth, isAppLoading } = useAuth();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [cartCount, setCartCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);

  const refreshCount = useCallback(async () => {
    if (!auth.isAuthenticated) {
      setCartCount(0);
      return;
    }
    const res = await getCartCountApi();
    if (res.ok && res.data) {
      setCartCount(res.data.count ?? 0);
    }
  }, [auth.isAuthenticated, auth.user?.id]);

  const refreshCart = useCallback(async (): Promise<CartResponse | null> => {
    if (!auth.isAuthenticated) {
      setCart(null);
      setCartCount(0);
      return null;
    }
    setIsLoading(true);
    try {
      const res = await getCartApi();
      if (res.ok && res.data) {
        setCart(res.data);
        setCartCount(res.data.totalItems ?? 0);
        return res.data;
      }
      setCart(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [auth.isAuthenticated, auth.user?.id]);

  useEffect(() => {
    if (isAppLoading) return;

    if (auth.isAuthenticated) {
      void refreshCount();
    } else {
      setCart(null);
      setCartCount(0);
    }
  }, [auth.isAuthenticated, auth.user?.id, isAppLoading, refreshCount]);

  const addToCart = useCallback(
    async (maPhienBanSp: number, soluong = 1): Promise<CartActionResult> => {
      if (!auth.isAuthenticated) {
        return {
          ok: false,
          message: "Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.",
        };
      }

      setIsUpdating(true);
      try {
        const res = await addItemToCartApi({ maPhienBanSp, soluong });
        if (res.ok) {
          setCart(res.data);
          setCartCount(res.data.totalItems ?? 0);
          return {
            ok: true,
            message: "Đã thêm sản phẩm vào giỏ hàng!",
            cart: res.data,
          };
        }
        return {
          ok: false,
          message: res.error || "Thêm vào giỏ hàng thất bại.",
        };
      } finally {
        setIsUpdating(false);
      }
    },
    [auth.isAuthenticated, auth.user?.id]
  );

  const updateQuantity = useCallback(
    async (cartItemId: number, soluong: number): Promise<CartActionResult> => {
      if (!auth.isAuthenticated) {
        return { ok: false, message: "Vui lòng đăng nhập." };
      }

      setIsUpdating(true);
      try {
        const res = await updateCartItemQuantityApi(cartItemId, soluong);
        if (res.ok) {
          setCart(res.data);
          setCartCount(res.data.totalItems ?? 0);
          return { ok: true, cart: res.data };
        }
        return { ok: false, message: res.error || "Cập nhật số lượng thất bại." };
      } finally {
        setIsUpdating(false);
      }
    },
    [auth.isAuthenticated, auth.user?.id]
  );

  const removeItem = useCallback(
    async (cartItemId: number): Promise<CartActionResult> => {
      if (!auth.isAuthenticated) {
        return { ok: false, message: "Vui lòng đăng nhập." };
      }

      setIsUpdating(true);
      try {
        const res = await removeCartItemApi(cartItemId);
        if (res.ok) {
          setCart(res.data);
          setCartCount(res.data.totalItems ?? 0);
          return {
            ok: true,
            message: "Đã xóa sản phẩm khỏi giỏ hàng.",
            cart: res.data,
          };
        }
        return { ok: false, message: res.error || "Xóa sản phẩm thất bại." };
      } finally {
        setIsUpdating(false);
      }
    },
    [auth.isAuthenticated, auth.user?.id]
  );

  const clearCart = useCallback(async (): Promise<CartActionResult> => {
    if (!auth.isAuthenticated) {
      return { ok: false, message: "Vui lòng đăng nhập." };
    }

    setIsUpdating(true);
    try {
      const res = await clearCartApi();
      if (res.ok) {
        setCart(res.data);
        setCartCount(0);
        return {
          ok: true,
          message: "Đã dọn sạch giỏ hàng.",
          cart: res.data,
        };
      }
      return { ok: false, message: res.error || "Dọn sạch giỏ hàng thất bại." };
    } finally {
      setIsUpdating(false);
    }
  }, [auth.isAuthenticated, auth.user?.id]);

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        isLoading,
        isUpdating,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart,
        refreshCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  return useContext(CartContext);
}

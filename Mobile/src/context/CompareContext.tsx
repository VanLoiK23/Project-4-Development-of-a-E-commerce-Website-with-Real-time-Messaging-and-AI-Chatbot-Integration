import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Product } from "@/types/product";

export interface CompareItem {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  image: string;
  price: number;
  storageLabel: string;
  colorName: string;
  variantId?: string | number;
  absaOverall: {
    score: number;
    sentiment: string;
  };
}

const STORAGE_KEY = "phonestore_compare_items_v1";
const COLLAPSE_KEY = "phonestore_compare_collapsed_v1";
export const MAX_COMPARE = 3;

export interface CompareContextValue {
  items: CompareItem[];
  isCollapsed: boolean;
  errorMessage: string | null;
  addToCompare: (
    product: Product,
    storageLabel?: string,
    colorName?: string,
    variantId?: string | number
  ) => boolean;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
  setCompareList: (newItems: CompareItem[]) => void;
  toggleCollapse: () => void;
  setCollapsed: (collapsed: boolean) => void;
  isInCompare: (productId: string) => boolean;
  maxCompare: number;
}

const CompareContext = createContext<CompareContextValue | null>(null);

async function persistItems(nextItems: CompareItem[]): Promise<void> {
  try {
    if (nextItems.length === 0) {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } else {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
    }
  } catch {
  }
}

async function persistCollapsed(collapsed: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(COLLAPSE_KEY, String(collapsed));
  } catch {
  }
}

export function CompareProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CompareItem[]>([]);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasMutatedRef = useRef(false);

  useEffect(() => {
    let isMounted = true;

    async function hydrate() {
      try {
        const [rawItems, rawCollapsed] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY),
          AsyncStorage.getItem(COLLAPSE_KEY),
        ]);

        if (!isMounted || hasMutatedRef.current) return;

        if (rawItems) {
          const parsed = JSON.parse(rawItems);
          if (Array.isArray(parsed)) {
            setItems(parsed.slice(0, MAX_COMPARE));
          }
        }
        if (rawCollapsed !== null) {
          setIsCollapsed(rawCollapsed === "true");
        }
      } catch {
      }
    }

    void hydrate();
    return () => {
      isMounted = false;
    };
  }, []);

  const addToCompare = useCallback(
    (
      product: Product,
      storageLabel?: string,
      colorName?: string,
      variantId?: string | number
    ): boolean => {
      hasMutatedRef.current = true;
      setErrorMessage(null);

      const exists = items.some((item) => item.productId === product.id);
      if (exists) {
        const updated = items.filter((item) => item.productId !== product.id);
        setItems(updated);
        void persistItems(updated);
        return false;
      }

      if (items.length >= MAX_COMPARE) {
        const message = `Chỉ có thể so sánh tối đa ${MAX_COMPARE} sản phẩm. Hãy xóa bớt 1 máy trong thanh so sánh.`;
        setErrorMessage(message);
        Alert.alert("Thông báo", message);
        return false;
      }

      const activeVariant =
        product.variants.find((v) => v.storageLabel === storageLabel) ||
        product.variants[0];
      const activeColor =
        activeVariant?.colors.find((c) => c.name === colorName) ||
        activeVariant?.colors[0];

      const resolvedVariantId =
        variantId ??
        activeColor?.maPhienBanSp ??
        activeVariant?.maPhienBanSp ??
        activeVariant?.id;

      const newItem: CompareItem = {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        image: product.image,
        price: activeVariant ? activeVariant.price : product.price,
        storageLabel: activeVariant ? activeVariant.storageLabel : "256 GB",
        colorName: activeColor ? activeColor.name : "Tiêu chuẩn",
        variantId: resolvedVariantId,
        absaOverall: product.absaOverall,
      };

      const updated = [...items, newItem];
      setItems(updated);
      setIsCollapsed(false);
      void persistItems(updated);
      void persistCollapsed(false);
      return true;
    },
    [items]
  );

  const removeFromCompare = useCallback((productId: string) => {
    hasMutatedRef.current = true;
    setErrorMessage(null);
    setItems((prev) => {
      const updated = prev.filter((item) => item.productId !== productId);
      void persistItems(updated);
      return updated;
    });
  }, []);

  const clearCompare = useCallback(() => {
    hasMutatedRef.current = true;
    setErrorMessage(null);
    setItems([]);
    setIsCollapsed(false);
    void persistItems([]);
    void persistCollapsed(false);
  }, []);

  const setCompareList = useCallback((newItems: CompareItem[]) => {
    hasMutatedRef.current = true;
    setErrorMessage(null);
    const clamped = newItems.slice(0, MAX_COMPARE);
    setItems(clamped);
    void persistItems(clamped);
  }, []);

  const toggleCollapse = useCallback(() => {
    hasMutatedRef.current = true;
    setIsCollapsed((prev) => {
      const next = !prev;
      void persistCollapsed(next);
      return next;
    });
  }, []);

  const setCollapsed = useCallback((collapsed: boolean) => {
    hasMutatedRef.current = true;
    setIsCollapsed(collapsed);
    void persistCollapsed(collapsed);
  }, []);

  const isInCompare = useCallback(
    (productId: string) => items.some((item) => item.productId === productId),
    [items]
  );

  const value = useMemo<CompareContextValue>(
    () => ({
      items,
      isCollapsed,
      errorMessage,
      addToCompare,
      removeFromCompare,
      clearCompare,
      setCompareList,
      toggleCollapse,
      setCollapsed,
      isInCompare,
      maxCompare: MAX_COMPARE,
    }),
    [
      items,
      isCollapsed,
      errorMessage,
      addToCompare,
      removeFromCompare,
      clearCompare,
      setCompareList,
      toggleCollapse,
      setCollapsed,
      isInCompare,
    ]
  );

  return (
    <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
  );
}

export function useCompare(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error("useCompare must be used within a CompareProvider");
  }
  return ctx;
}

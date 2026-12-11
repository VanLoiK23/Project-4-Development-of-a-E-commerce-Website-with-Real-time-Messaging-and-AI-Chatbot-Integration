import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "phonestore_favorites_v1";

let cachedFavs: string[] = [];
let hasHydrated = false;
let hasMutated = false;
let hydrationPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
    }
  });
}

async function hydrateFavorites(): Promise<void> {
  if (hasHydrated) return;
  if (!hydrationPromise) {
    hydrationPromise = (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!hasMutated && raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            cachedFavs = parsed.filter((id): id is string => typeof id === "string");
          }
        }
      } catch {
      } finally {
        hasHydrated = true;
        notifyListeners();
      }
    })();
  }
  await hydrationPromise;
}

async function persistFavorites(next: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
  }
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>(cachedFavs);

  useEffect(() => {
    const sync = () => setFavorites(cachedFavs);
    listeners.add(sync);
    void hydrateFavorites();

    return () => {
      listeners.delete(sync);
    };
  }, []);

  const toggleFavorite = useCallback((productId: string): boolean => {
    hasMutated = true;
    const exists = cachedFavs.includes(productId);
    const nextSaved = !exists;
    cachedFavs = exists
      ? cachedFavs.filter((id) => id !== productId)
      : [...cachedFavs, productId];

    notifyListeners();
    void persistFavorites(cachedFavs);
    return nextSaved;
  }, []);

  const isFavorite = useCallback(
    (productId: string) => favorites.includes(productId),
    [favorites]
  );

  return {
    favorites,
    isFavorite,
    toggleFavorite,
  };
}

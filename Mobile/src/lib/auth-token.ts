import AsyncStorage from "@react-native-async-storage/async-storage";

const ACCESS_TOKEN_KEY = "phone_shop_access_token";
const LEGACY_ACCESS_TOKEN_KEY = "access_token";
const USER_STORAGE_KEY = "phone_shop_user";

export async function getStoredAccessToken(): Promise<string | null> {
  try {
    const token = await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
    if (token) return token;

    return await AsyncStorage.getItem(LEGACY_ACCESS_TOKEN_KEY);
  } catch (error) {
    console.warn("Cannot read access token from AsyncStorage:", error);
    return null;
  }
}

export async function setStoredAccessToken(token: string): Promise<void> {
  try {
    await AsyncStorage.multiSet([
      [ACCESS_TOKEN_KEY, token],
      [LEGACY_ACCESS_TOKEN_KEY, token],
    ]);
  } catch (error) {
    console.warn("Cannot save access token to AsyncStorage:", error);
  }
}

export async function removeStoredAccessToken(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([ACCESS_TOKEN_KEY, LEGACY_ACCESS_TOKEN_KEY]);
  } catch (error) {
    console.warn("Cannot remove access token from AsyncStorage:", error);
  }
}

export async function getStoredUser<T>(): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn("Cannot read user from AsyncStorage:", error);
    return null;
  }
}

export async function setStoredUser<T>(user: T): Promise<void> {
  try {
    await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch (error) {
    console.warn("Cannot save user to AsyncStorage:", error);
  }
}

export async function removeStoredUser(): Promise<void> {
  try {
    await AsyncStorage.removeItem(USER_STORAGE_KEY);
  } catch (error) {
    console.warn("Cannot remove user from AsyncStorage:", error);
  }
}

export async function clearAuthStorage(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([
      ACCESS_TOKEN_KEY,
      LEGACY_ACCESS_TOKEN_KEY,
      USER_STORAGE_KEY,
    ]);
  } catch (error) {
    console.warn("Cannot clear auth storage:", error);
  }
}

import AsyncStorage from "@react-native-async-storage/async-storage";
import type { RegisterRequest } from "@/types/auth";

const PENDING_VERIFY_EMAIL_KEY = "phone_shop_pending_verify_email";
const PENDING_REGISTER_DATA_KEY = "phone_shop_pending_register_data";

export interface PendingRegistration {
  email: string;
  registerData: RegisterRequest | null;
}

export async function savePendingRegistration(
  email: string,
  registerData?: RegisterRequest
): Promise<void> {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const pairs: [string, string][] = [
      [PENDING_VERIFY_EMAIL_KEY, normalizedEmail],
    ];
    if (registerData) {
      pairs.push([PENDING_REGISTER_DATA_KEY, JSON.stringify(registerData)]);
    }
    await AsyncStorage.multiSet(pairs);
  } catch (error) {
    console.warn("Cannot save pending registration data:", error);
  }
}

export async function getPendingRegistration(): Promise<PendingRegistration> {
  try {
    const [[, email], [, rawData]] = await AsyncStorage.multiGet([
      PENDING_VERIFY_EMAIL_KEY,
      PENDING_REGISTER_DATA_KEY,
    ]);
    let registerData: RegisterRequest | null = null;
    if (rawData) {
      registerData = JSON.parse(rawData) as RegisterRequest;
    }
    return {
      email: email ?? "",
      registerData,
    };
  } catch (error) {
    console.warn("Cannot read pending registration data:", error);
    return { email: "", registerData: null };
  }
}

export async function clearPendingRegistration(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([
      PENDING_VERIFY_EMAIL_KEY,
      PENDING_REGISTER_DATA_KEY,
    ]);
  } catch (error) {
    console.warn("Cannot clear pending registration data:", error);
  }
}

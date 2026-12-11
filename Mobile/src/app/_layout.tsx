import "../global.css";

import { useEffect } from "react";
import { DefaultTheme, ThemeProvider, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthWrapper } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { CompareProvider } from "@/context/CompareContext";
import { ChatProvider } from "@/context/ChatContext";
import { usePushNotifications } from "@/hooks/usePushNotifications";

SplashScreen.preventAutoHideAsync();

function PushNotificationInit() {
  usePushNotifications();
  return null;
}

export default function RootLayout() {
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <SafeAreaProvider>
      <AuthWrapper>
        <PushNotificationInit />
        <ChatProvider>
          <CartProvider>
            <CompareProvider>
              <ThemeProvider value={DefaultTheme}>
                <StatusBar style="light" />
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                  <Stack.Screen name="(admin)" options={{ headerShown: false }} />
                  <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                  <Stack.Screen
                    name="products/compare"
                    options={{ headerShown: false }}
                  />
                  <Stack.Screen
                    name="checkout"
                    options={{ headerShown: false }}
                  />
                  <Stack.Screen
                    name="order-confirmation"
                    options={{ headerShown: false }}
                  />
                  <Stack.Screen
                    name="payment/gateway"
                    options={{ headerShown: false }}
                  />
                  <Stack.Screen
                    name="payment/result"
                    options={{ headerShown: false }}
                  />
                  <Stack.Screen
                    name="orders/index"
                    options={{ headerShown: false }}
                  />
                  <Stack.Screen
                    name="orders/[id]"
                    options={{ headerShown: false }}
                  />
                </Stack>
              </ThemeProvider>
            </CompareProvider>
          </CartProvider>
        </ChatProvider>
      </AuthWrapper>
    </SafeAreaProvider>
  );
}

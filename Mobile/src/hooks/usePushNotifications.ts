import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import axiosClient from "@/api/axiosClient";

// Ép hệ điều hành LUÔN hiển thị banner + phát âm thanh kể cả khi app đang mở
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

export async function getDeviceExpoPushToken(): Promise<string | null> {
    if (!Device.isDevice) return null;

    if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("order-updates", {
            name: "Cập nhật đơn hàng",
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: "#1E1E24",
            sound: "order-status.mp3", // Đổi thành "default" nếu dùng chuông mặc định
        });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== "granted") return null;

    const projectId =
        Constants?.expoConfig?.extra?.eas?.projectId ??
        Constants?.easConfig?.projectId;

    const tokenData = await Notifications.getExpoPushTokenAsync(
        projectId ? { projectId } : undefined
    );
    return tokenData.data;
}

export function usePushNotifications() {
    const { auth } = useAuth();
    const router = useRouter();
    const responseListener = useRef<Notifications.EventSubscription | null>(null);
    const lastSyncedTokenRef = useRef<string | null>(null);

    const isLoggedIn = Boolean(auth.isAuthenticated);
    const userId = auth.user?.id;
    const role = auth.user?.role?.toLowerCase();

    // gửi thông tin thiết bị khi khách hàng đăng nhập
    useEffect(() => {
        if (!isLoggedIn || !userId) {
            lastSyncedTokenRef.current = null;
            return;
        }

        void (async () => {
            try {
                const pushToken = await getDeviceExpoPushToken();
                if (!pushToken || lastSyncedTokenRef.current === pushToken) return;

                await axiosClient.post("auth/push-token", { pushToken });
                lastSyncedTokenRef.current = pushToken;
            } catch (error) {
                console.error("[PushNotify] Không thể lưu token lên server:", error);
            }
        })();
    }, [isLoggedIn, userId]);

    // Xử lý khi người dùng bấm vào thông báo
    useEffect(() => {
        responseListener.current =
            Notifications.addNotificationResponseReceivedListener((response) => {
                const data = response.notification.request.content.data as {
                    type?: string;
                    orderId?: string | number;
                    clientId?: string;
                    clientName?: string;
                };

                // Bấm vào thông báo đơn hàng -> mở trang chi tiết đơn hàng của khách
                if (data?.type === "order" && data.orderId) {
                    router.push(`/orders/${data.orderId}`);
                    return;
                }

            });

        return () => {
            responseListener.current?.remove();
        };
    }, [role, router]);
}
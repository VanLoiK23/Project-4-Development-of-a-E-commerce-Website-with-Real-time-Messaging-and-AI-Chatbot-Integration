import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView, type WebViewProps } from "react-native-webview";
import {
  AlertCircle,
  ExternalLink,
  Lock,
  RefreshCw,
  ShoppingBag,
  X,
} from "lucide-react-native";
import { readPendingOrderSnapshot } from "@/lib/checkout-storage";
import {
  extractAndroidIntentFallbackUrl,
  extractExpectedReturnUrl,
  extractUrlHostLabel,
  extractUrlQueryParams,
  inferGatewayDisplayName,
  isHttpOrHttpsUrl,
  isInternalWebViewUrl,
  isPaymentResultUrl,
} from "@/lib/payment-webview";
import type { PendingOrderSnapshot } from "@/types/checkout";

type ShouldStartLoadHandler = NonNullable<
  WebViewProps["onShouldStartLoadWithRequest"]
>;
type NavigationStateChangeHandler = NonNullable<
  WebViewProps["onNavigationStateChange"]
>;
type WebViewErrorHandler = NonNullable<WebViewProps["onError"]>;

function firstParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] || "";
  return typeof val === "string" ? val : "";
}

export function PaymentGatewayWebView() {
  const router = useRouter();
  const routeParams = useLocalSearchParams<Record<string, string | string[]>>();

  const paramPaymentUrl = firstParam(routeParams.paymentUrl);
  const paramCodeCart = firstParam(routeParams.codeCart);
  const paramMethod = firstParam(routeParams.method);

  const [snapshot, setSnapshot] = useState<PendingOrderSnapshot | null>(null);
  const [snapshotLoaded, setSnapshotLoaded] = useState(
    Boolean(paramPaymentUrl)
  );

  const [isLoading, setIsLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [canGoBack, setCanGoBack] = useState(false);
  const [webViewError, setWebViewError] = useState<string | null>(null);
  const [deepLinkNotice, setDeepLinkNotice] = useState<string | null>(null);
  const [overrideUri, setOverrideUri] = useState<string | null>(null);

  const webViewRef = useRef<WebView<object>>(null);
  const hasNavigatedRef = useRef(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const stored = await readPendingOrderSnapshot();
      if (!active) return;
      setSnapshot(stored);
      setSnapshotLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const resolvedPaymentUrl =
    overrideUri || paramPaymentUrl || snapshot?.paymentUrl || "";
  const resolvedCodeCart = paramCodeCart || snapshot?.codeCart || "";
  const resolvedMethod = paramMethod || snapshot?.paymentMethod || "";

  const expectedReturnUrl = useMemo(
    () => extractExpectedReturnUrl(paramPaymentUrl || snapshot?.paymentUrl),
    [paramPaymentUrl, snapshot?.paymentUrl]
  );

  const gatewayTitle = useMemo(
    () => inferGatewayDisplayName(resolvedMethod, resolvedPaymentUrl),
    [resolvedMethod, resolvedPaymentUrl]
  );

  const gatewayHost = useMemo(
    () => extractUrlHostLabel(resolvedPaymentUrl),
    [resolvedPaymentUrl]
  );

  const navigateToResult = useCallback(
    (extraParams?: Record<string, string>) => {
      if (hasNavigatedRef.current) return;
      hasNavigatedRef.current = true;

      const mergedParams: Record<string, string> = {
        ...(extraParams || {}),
      };

      const finalCodeCart =
        mergedParams.codeCart ||
        mergedParams.vnp_TxnRef ||
        mergedParams.orderId ||
        resolvedCodeCart;

      if (finalCodeCart) {
        mergedParams.codeCart = finalCodeCart;
      }

      if (!mergedParams.method && resolvedMethod) {
        mergedParams.method = resolvedMethod;
      }

      router.replace({
        pathname: "/payment/result" as never,
        params: mergedParams,
      });
    },
    [resolvedCodeCart, resolvedMethod, router]
  );

  const handleReturnUrlIntercept = useCallback(
    (url: string) => {
      const queryParams = extractUrlQueryParams(url);
      navigateToResult(queryParams);
    },
    [navigateToResult]
  );

  const handleCloseGateway = useCallback(() => {
    navigateToResult();
  }, [navigateToResult]);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      handleCloseGateway();
      return true;
    });
    return () => sub.remove();
  }, [canGoBack, handleCloseGateway]);

  const handleExternalScheme = useCallback(async (url: string) => {
    setDeepLinkNotice(null);
    try {
      await Linking.openURL(url);
    } catch {
      if (url.toLowerCase().startsWith("intent://")) {
        const fallbackUrl = extractAndroidIntentFallbackUrl(url);
        if (fallbackUrl) {
          setOverrideUri(fallbackUrl);
          return;
        }
      }
      setDeepLinkNotice(
        "Không thể mở ứng dụng ví/ngân hàng trên thiết bị. Bạn có thể tiếp tục thanh toán bằng thẻ ATM hoặc mã QR ngay trên trang này."
      );
    }
  }, []);

  const handleShouldStartLoadWithRequest = useCallback<ShouldStartLoadHandler>(
    (request) => {
      const targetUrl = (request?.url || "").trim();
      if (!targetUrl) return false;

      if (isInternalWebViewUrl(targetUrl)) {
        return true;
      }

      if (isPaymentResultUrl(targetUrl, expectedReturnUrl)) {
        handleReturnUrlIntercept(targetUrl);
        return false;
      }

      if (!isHttpOrHttpsUrl(targetUrl)) {
        void handleExternalScheme(targetUrl);
        return false;
      }

      return true;
    },
    [expectedReturnUrl, handleExternalScheme, handleReturnUrlIntercept]
  );

  const handleNavigationStateChange = useCallback<NavigationStateChangeHandler>(
    (navState) => {
      setCanGoBack(Boolean(navState.canGoBack));
      const targetUrl = (navState?.url || "").trim();
      if (targetUrl && isPaymentResultUrl(targetUrl, expectedReturnUrl)) {
        webViewRef.current?.stopLoading();
        handleReturnUrlIntercept(targetUrl);
      }
    },
    [expectedReturnUrl, handleReturnUrlIntercept]
  );

  const handleWebViewError = useCallback<WebViewErrorHandler>(
    (syntheticEvent) => {
      const { url, description } = syntheticEvent.nativeEvent;
      if (url && isPaymentResultUrl(url, expectedReturnUrl)) {
        handleReturnUrlIntercept(url);
        return;
      }
      setIsLoading(false);
      setWebViewError(
        description || "Không thể tải trang cổng thanh toán. Vui lòng thử lại."
      );
    },
    [expectedReturnUrl, handleReturnUrlIntercept]
  );

  const handleReload = () => {
    setWebViewError(null);
    setDeepLinkNotice(null);
    setIsLoading(true);
    setLoadProgress(0.1);
    webViewRef.current?.reload();
  };

  if (!snapshotLoaded) {
    return (
      <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-canvas">
        <View className="flex-1 items-center justify-center gap-3 px-4">
          <ActivityIndicator size="large" color="#0284C7" />
          <Text className="text-sm text-ink-2">
            Đang chuẩn bị cổng thanh toán...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!resolvedPaymentUrl) {
    return (
      <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-canvas">
        <View className="bg-brand px-4 py-3 flex-row items-center justify-between">
          <Pressable
            onPress={() =>
              resolvedCodeCart
                ? handleCloseGateway()
                : router.replace("/checkout" as never)
            }
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Đóng"
            className="flex-row items-center gap-2 py-1 pr-3 active:opacity-75"
          >
            <X size={20} color="#FFFFFF" strokeWidth={2.2} />
            <Text className="text-base font-bold text-ink-inverse">
              Cổng thanh toán
            </Text>
          </Pressable>
        </View>

        <View className="flex-1 items-center justify-center px-4">
          <View className="w-full max-w-[440px] rounded-2xl border border-line bg-surface p-6 items-center gap-4">
            <View className="w-14 h-14 rounded-full bg-checkout-error-soft items-center justify-center">
              <AlertCircle size={28} color="#DC2626" />
            </View>
            <Text className="text-lg font-bold text-ink text-center">
              Không tìm thấy đường dẫn thanh toán
            </Text>
            <Text className="text-sm text-ink-2 text-center leading-5">
              Phiên giao dịch có thể đã hết hạn hoặc thiếu đường dẫn từ cổng
              thanh toán.
            </Text>
            <View className="w-full gap-2.5 pt-1">
              {resolvedCodeCart ? (
                <Pressable
                  onPress={handleCloseGateway}
                  accessibilityRole="button"
                  className="min-h-[44px] rounded-xl bg-tech px-5 py-2.5 items-center justify-center active:bg-tech-hover"
                >
                  <Text className="text-sm font-bold text-ink-inverse">
                    Kiểm tra trạng thái đơn hàng
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => router.replace("/checkout" as never)}
                accessibilityRole="button"
                className="min-h-[44px] rounded-xl border border-line bg-surface px-5 py-2.5 flex-row items-center justify-center gap-2 active:bg-surface-subtle"
              >
                <ShoppingBag size={16} color="#1E1E24" />
                <Text className="text-sm font-semibold text-ink">
                  Quay lại trang thanh toán
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-canvas">
      <View className="bg-brand px-3 py-2.5 flex-row items-center justify-between gap-2">
        <Pressable
          onPress={handleCloseGateway}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Đóng cổng thanh toán"
          className="w-9 h-9 rounded-lg items-center justify-center active:bg-brand-hover"
        >
          <X size={20} color="#FFFFFF" strokeWidth={2.2} />
        </Pressable>

        <View className="flex-1 items-center min-w-0 px-1">
          <Text
            numberOfLines={1}
            className="text-sm font-bold text-ink-inverse"
          >
            {gatewayTitle}
          </Text>
          <View className="flex-row items-center gap-1 mt-0.5">
            <Lock size={11} color="#9CA3AF" strokeWidth={2} />
            <Text
              numberOfLines={1}
              className="text-[11px] text-ink-muted font-mono"
            >
              {resolvedCodeCart || gatewayHost || "Kết nối bảo mật"}
            </Text>
          </View>
        </View>

        {Platform.OS !== "web" ? (
          <Pressable
            onPress={handleReload}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Tải lại trang thanh toán"
            className="w-9 h-9 rounded-lg items-center justify-center active:bg-brand-hover"
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <RefreshCw size={17} color="#FFFFFF" strokeWidth={2} />
            )}
          </Pressable>
        ) : (
          <View className="w-9 h-9" />
        )}
      </View>

      {isLoading ? (
        <View className="h-[3px] w-full bg-surface-subtle overflow-hidden">
          <View
            className="h-full bg-tech"
            style={{
              width: `${Math.min(100, Math.max(10, Math.round(loadProgress * 100)))}%`,
            }}
          />
        </View>
      ) : null}

      {deepLinkNotice ? (
        <View className="bg-warn-soft border-b border-warn/30 px-4 py-2.5 flex-row items-start justify-between gap-3">
          <Text className="flex-1 text-xs text-warn leading-4">
            {deepLinkNotice}
          </Text>
          <Pressable
            onPress={() => setDeepLinkNotice(null)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Đóng thông báo"
          >
            <X size={15} color="#B45309" />
          </Pressable>
        </View>
      ) : null}

      {Platform.OS === "web" ? (
        <View className="flex-1 items-center justify-center px-4">
          <View className="w-full max-w-[420px] rounded-2xl border border-line bg-surface p-6 items-center gap-4">
            <Text className="text-base font-bold text-ink text-center">
              Tiếp tục thanh toán trên trình duyệt
            </Text>
            <Text className="text-sm text-ink-2 text-center leading-5">
              WebView tích hợp chỉ hỗ trợ trên iOS và Android. Vui lòng mở cổng
              thanh toán trong tab trình duyệt hoặc kiểm tra kết quả đơn hàng.
            </Text>
            <View className="w-full gap-2.5">
              <Pressable
                onPress={() => void Linking.openURL(resolvedPaymentUrl)}
                accessibilityRole="button"
                className="min-h-[44px] rounded-xl bg-tech px-4 py-2.5 flex-row items-center justify-center gap-2 active:bg-tech-hover"
              >
                <ExternalLink size={16} color="#FFFFFF" />
                <Text className="text-sm font-bold text-ink-inverse">
                  Mở cổng thanh toán
                </Text>
              </Pressable>
              <Pressable
                onPress={handleCloseGateway}
                accessibilityRole="button"
                className="min-h-[44px] rounded-xl border border-line bg-surface px-4 py-2.5 items-center justify-center active:bg-surface-subtle"
              >
                <Text className="text-sm font-semibold text-ink">
                  Kiểm tra kết quả thanh toán
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : webViewError ? (
        <View className="flex-1 items-center justify-center px-4">
          <View className="w-full max-w-[420px] rounded-2xl border border-line bg-surface p-6 items-center gap-4">
            <View className="w-14 h-14 rounded-full bg-checkout-error-soft items-center justify-center">
              <AlertCircle size={28} color="#DC2626" />
            </View>
            <Text className="text-lg font-bold text-ink text-center">
              Không thể kết nối cổng thanh toán
            </Text>
            <Text className="text-sm text-ink-2 text-center leading-5">
              {webViewError}
            </Text>
            <View className="w-full gap-2.5 pt-1">
              <Pressable
                onPress={handleReload}
                accessibilityRole="button"
                className="min-h-[44px] rounded-xl bg-tech px-4 py-2.5 flex-row items-center justify-center gap-2 active:bg-tech-hover"
              >
                <RefreshCw size={16} color="#FFFFFF" />
                <Text className="text-sm font-bold text-ink-inverse">
                  Thử tải lại
                </Text>
              </Pressable>
              <Pressable
                onPress={handleCloseGateway}
                accessibilityRole="button"
                className="min-h-[44px] rounded-xl border border-line bg-surface px-4 py-2.5 items-center justify-center active:bg-surface-subtle"
              >
                <Text className="text-sm font-semibold text-ink">
                  Về trang kiểm tra kết quả
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : (
        <View className="flex-1 bg-surface">
          <WebView<object>
            ref={webViewRef}
            source={{ uri: resolvedPaymentUrl }}
            originWhitelist={["*"]}
            setSupportMultipleWindows={false}
            javaScriptEnabled
            domStorageEnabled
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            startInLoadingState
            renderLoading={() => (
              <View className="absolute inset-0 items-center justify-center bg-canvas/85 gap-2.5">
                <ActivityIndicator size="large" color="#0284C7" />
                <Text className="text-sm font-medium text-ink-2">
                  Đang kết nối tới {gatewayTitle}...
                </Text>
              </View>
            )}
            onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
            onNavigationStateChange={handleNavigationStateChange}
            onLoadStart={() => {
              setIsLoading(true);
              setWebViewError(null);
            }}
            onLoadProgress={({ nativeEvent }) => {
              setLoadProgress(nativeEvent.progress);
            }}
            onLoadEnd={() => {
              setIsLoading(false);
              setLoadProgress(1);
            }}
            onError={handleWebViewError}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import {
  CheckCircle2,
  ImagePlus,
  Package,
  Smartphone,
  Star,
  Trash2,
  X,
} from "lucide-react-native";
import { AuthAlert } from "@/components/auth";
import { Skeleton } from "@/components/ui/Skeleton";
import { getCustomerOrderDetailApi } from "@/api/customer-orders";
import {
  fetchExistingCustomerCommentApi,
  saveCustomerCommentApi,
} from "@/api/customer-comments";
import { resolveMediaUrl } from "@/lib/media";
import {
  formatVariantLabel,
  type CustomerCommentResponse,
  type CustomerOrderItem,
  type NativeUploadFile,
} from "@/types/customer-order";
import { cn } from "@/lib/utils";

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB matching backend multipart config

export interface OrderReviewModalProps {
  visible: boolean;
  orderId: number | null;
  orderCode?: string | null;
  initialItems?: CustomerOrderItem[];
  initialVariantId?: number | null;
  onClose: () => void;
  onSuccess: (result: {
    orderId: number;
    variantId: number;
    isEdit: boolean;
    comment: CustomerCommentResponse;
  }) => void;
}

function clampHalfStar(value: number): number {
  const rounded = Math.round(value * 2) / 2;
  return Math.min(5, Math.max(0.5, rounded));
}

function getRatingLabel(rate: number): string {
  if (rate >= 4.5) return "Tuyệt vời";
  if (rate >= 3.5) return "Hài lòng";
  if (rate >= 2.5) return "Bình thường";
  if (rate >= 1.5) return "Không hài lòng";
  return "Rất tệ";
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ProductThumb({ thumbnail }: { thumbnail?: string | null }) {
  const [imgError, setImgError] = useState(false);
  const uri = resolveMediaUrl(thumbnail, "/images/phones");

  if (uri && !imgError) {
    return (
      <Image
        source={{ uri }}
        resizeMode="contain"
        className="w-full h-full"
        onError={() => setImgError(true)}
      />
    );
  }

  return <Smartphone size={20} color="#8E9099" strokeWidth={1.6} />;
}

export function OrderReviewModal({
  visible,
  orderId,
  orderCode,
  initialItems,
  initialVariantId,
  onClose,
  onSuccess,
}: OrderReviewModalProps) {
  if (!visible || orderId === null) return null;

  return (
    <OrderReviewModalContent
      key={`${orderId}-${initialVariantId ?? "auto"}`}
      orderId={orderId}
      orderCode={orderCode}
      initialItems={initialItems}
      initialVariantId={initialVariantId}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

interface OrderReviewModalContentProps {
  orderId: number;
  orderCode?: string | null;
  initialItems?: CustomerOrderItem[];
  initialVariantId?: number | null;
  onClose: () => void;
  onSuccess: (result: {
    orderId: number;
    variantId: number;
    isEdit: boolean;
    comment: CustomerCommentResponse;
  }) => void;
}

function OrderReviewModalContent({
  orderId,
  orderCode,
  initialItems,
  initialVariantId,
  onClose,
  onSuccess,
}: OrderReviewModalContentProps) {
  const hasInitialItems = Boolean(initialItems && initialItems.length > 0);
  const initialSelectedVariant = useMemo(() => {
    if (!initialItems || initialItems.length === 0) return null;
    const match =
      initialItems.find((it) => it.variantId === initialVariantId) ||
      initialItems.find((it) => it.variantId !== null);
    return match?.variantId ?? null;
  }, [initialItems, initialVariantId]);

  const [items, setItems] = useState<CustomerOrderItem[]>(initialItems || []);
  const [resolvedOrderCode, setResolvedOrderCode] = useState<string>(
    orderCode || ""
  );
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    initialSelectedVariant
  );
  const [isDeliveredOrder, setIsDeliveredOrder] = useState<boolean>(true);

  const [isLoadingOrder, setIsLoadingOrder] = useState(!hasInitialItems);
  const [loadedVariantKey, setLoadedVariantKey] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [rate, setRate] = useState<number>(5);
  const [content, setContent] = useState<string>("");
  const [img, setImg] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<NativeUploadFile | null>(
    null
  );
  const [imagePreviewError, setImagePreviewError] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const selectedItem = useMemo(
    () => items.find((item) => item.variantId === selectedVariantId) ?? null,
    [items, selectedVariantId]
  );

  const currentVariantKey =
    selectedVariantId !== null ? `${orderId}-${selectedVariantId}` : "";
  const isLoadingExist =
    isDeliveredOrder &&
    Boolean(currentVariantKey) &&
    loadedVariantKey !== currentVariantKey;

  // Load order detail if opened from Order Card without items
  useEffect(() => {
    if (hasInitialItems) return;

    let cancelled = false;
    async function fetchItems() {
      const res = await getCustomerOrderDetailApi(orderId);
      if (cancelled) return;

      if (!res.ok) {
        setError(res.error);
        setItems([]);
        setSelectedVariantId(null);
      } else {
        setResolvedOrderCode(res.data.codeCart);
        if (res.data.status !== 4) {
          setIsDeliveredOrder(false);
          setError(
            "Chỉ có thể đánh giá sản phẩm sau khi đơn hàng đã giao thành công."
          );
          setItems([]);
          setSelectedVariantId(null);
        } else {
          setIsDeliveredOrder(true);
          const orderItems = res.data.items || [];
          setItems(orderItems);
          const target =
            orderItems.find((it) => it.variantId === initialVariantId) ||
            orderItems.find((it) => it.variantId !== null);
          setSelectedVariantId(target?.variantId ?? null);
        }
      }
      setIsLoadingOrder(false);
    }

    void fetchItems();

    return () => {
      cancelled = true;
    };
  }, [hasInitialItems, orderId, initialVariantId]);

  // Always check GET /api/customer/comments/exist when (orderId, selectedVariantId) changes
  useEffect(() => {
    if (!isDeliveredOrder || selectedVariantId === null) return;

    let cancelled = false;
    const targetKey = `${orderId}-${selectedVariantId}`;

    async function fetchExisting() {
      const res = await fetchExistingCustomerCommentApi(
        orderId,
        selectedVariantId!
      );
      if (cancelled) return;

      if (!res.ok) {
        setIsEditing(false);
        setRate(5);
        setContent("");
        setImg("");
        setError(res.error);
      } else if (res.data) {
        setIsEditing(true);
        setRate(clampHalfStar(Number(res.data.rate ?? 5)));
        setContent(res.data.content ?? "");
        setImg(res.data.img ?? "");
        setError(null);
      } else {
        setIsEditing(false);
        setRate(5);
        setContent("");
        setImg("");
        setError(null);
      }
      setSelectedFile(null);
      setFileError(null);
      setImagePreviewError(false);
      setLoadedVariantKey(targetKey);
    }

    void fetchExisting();

    return () => {
      cancelled = true;
    };
  }, [isDeliveredOrder, orderId, selectedVariantId]);

  const activePreviewSrc = useMemo(() => {
    if (selectedFile?.uri) return selectedFile.uri;
    const trimmed = img.trim();
    if (!trimmed) return "";
    return resolveMediaUrl(trimmed, "/images");
  }, [selectedFile, img]);

  const handleSelectVariant = (variantId: number | null) => {
    if (variantId === null || variantId === selectedVariantId) return;
    setError(null);
    setFileError(null);
    setSelectedFile(null);
    setSelectedVariantId(variantId);
  };

  const handlePickImage = async () => {
    if (isSubmitting) return;
    setFileError(null);
    setError(null);

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          "Cần quyền truy cập thư viện ảnh",
          "Vui lòng cấp quyền truy cập thư viện ảnh để đính kèm ảnh đánh giá."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.85,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      if (!asset?.uri) return;

      if (
        typeof asset.fileSize === "number" &&
        asset.fileSize > MAX_IMAGE_SIZE_BYTES
      ) {
        setFileError("Kích thước ảnh không được vượt quá 10MB.");
        return;
      }

      const fileName =
        asset.fileName ||
        asset.uri.split("/").pop() ||
        `review-${Date.now()}.jpg`;
      const mimeType = asset.mimeType || "image/jpeg";

      if (!mimeType.startsWith("image/")) {
        setFileError("Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WEBP).");
        return;
      }

      setSelectedFile({
        uri: asset.uri,
        name: fileName,
        type: mimeType,
        fileSize: asset.fileSize,
      });
      setImagePreviewError(false);
    } catch {
      setFileError("Không thể mở thư viện ảnh. Vui lòng thử lại.");
    }
  };

  const handleRemoveImage = () => {
    if (selectedFile) {
      setSelectedFile(null);
      setFileError(null);
      setImagePreviewError(false);
      return;
    }
    setImg("");
    setImagePreviewError(false);
  };

  const handleSubmit = async () => {
    if (isSubmitting || selectedVariantId === null || !isDeliveredOrder) return;

    const trimmedImg = img.trim();
    if (!selectedFile && trimmedImg.length > 255) {
      setError("Đường dẫn hình ảnh không được vượt quá 255 ký tự.");
      return;
    }

    if (rate < 0.5 || rate > 5) {
      setError("Vui lòng chọn số sao từ 0.5 đến 5.0.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const res = await saveCustomerCommentApi({
      orderId,
      maphienbansp: selectedVariantId,
      rate,
      content: content.trim(),
      img: trimmedImg,
      file: selectedFile,
    });

    setIsSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    onSuccess({
      orderId,
      variantId: selectedVariantId,
      isEdit: isEditing,
      comment: res.data,
    });
  };

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <KeyboardAvoidingView
        className="flex-1 justify-end bg-black/50"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable
          className="flex-1"
          onPress={() => {
            if (!isSubmitting) onClose();
          }}
        />

        <View className="max-h-[92%] rounded-t-3xl border-t border-line bg-surface overflow-hidden">
          {/* Header */}
          <View className="flex-row items-start justify-between gap-3 border-b border-line px-5 py-4">
            <View className="flex-1">
              <Text className="text-base font-bold text-ink">
                {isEditing
                  ? "Chỉnh sửa đánh giá sản phẩm"
                  : "Đánh giá sản phẩm"}
              </Text>
              {resolvedOrderCode ? (
                <Text className="mt-0.5 text-xs text-ink-2">
                  Đơn hàng:{" "}
                  <Text className="font-mono font-semibold text-ink">
                    {resolvedOrderCode}
                  </Text>
                </Text>
              ) : null}
            </View>

            <Pressable
              onPress={onClose}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityLabel="Đóng hộp thoại đánh giá"
              className="w-8 h-8 rounded-full border border-line bg-surface-subtle items-center justify-center active:opacity-75"
            >
              <X size={16} color="#5A5D68" strokeWidth={2} />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, gap: 18 }}
          >
            {isLoadingOrder ? (
              <View className="gap-4">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-28 w-full rounded-xl" />
              </View>
            ) : (
              <>
                {/* Product selector when order has multiple items */}
                {items.length > 1 ? (
                  <View className="gap-2">
                    <Text className="text-xs font-bold uppercase tracking-wider text-ink-2">
                      Chọn sản phẩm cần đánh giá
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 8 }}
                    >
                      {items.map((item, idx) => {
                        if (item.variantId === null) return null;
                        const active = item.variantId === selectedVariantId;
                        return (
                          <Pressable
                            key={`${item.variantId}-${idx}`}
                            onPress={() => handleSelectVariant(item.variantId)}
                            className={cn(
                              "flex-row items-center gap-2 rounded-xl border px-3 py-2 max-w-[230px]",
                              active
                                ? "border-brand bg-brand"
                                : "border-line bg-canvas"
                            )}
                          >
                            <View className="w-8 h-8 rounded-md bg-white items-center justify-center overflow-hidden p-0.5">
                              <ProductThumb thumbnail={item.thumbnail} />
                            </View>
                            <View className="flex-1 min-w-0">
                              <Text
                                numberOfLines={1}
                                className={cn(
                                  "text-xs font-semibold",
                                  active ? "text-ink-inverse" : "text-ink"
                                )}
                              >
                                {item.productName || "Sản phẩm"}
                              </Text>
                              <Text
                                numberOfLines={1}
                                className={cn(
                                  "text-[11px]",
                                  active ? "text-white/80" : "text-ink-3"
                                )}
                              >
                                {formatVariantLabel(item) ||
                                  `Phiên bản #${item.variantId}`}
                              </Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>
                ) : null}

                {/* Selected Product Card */}
                {selectedItem ? (
                  <View className="flex-row items-center gap-3 rounded-xl border border-line bg-canvas p-3">
                    <View className="w-14 h-14 rounded-lg border border-line bg-surface items-center justify-center overflow-hidden p-1">
                      <ProductThumb thumbnail={selectedItem.thumbnail} />
                    </View>
                    <View className="flex-1 min-w-0">
                      <Text
                        numberOfLines={2}
                        className="text-sm font-semibold text-ink"
                      >
                        {selectedItem.productName || "Sản phẩm"}
                      </Text>
                      <Text className="mt-0.5 text-xs text-ink-2">
                        {formatVariantLabel(selectedItem) ||
                          "Phiên bản tiêu chuẩn"}
                      </Text>
                    </View>
                    {isEditing && !isLoadingExist ? (
                      <View className="flex-row items-center gap-1 rounded-full bg-success-soft px-2.5 py-1">
                        <CheckCircle2 size={12} color="#15803D" />
                        <Text className="text-[11px] font-semibold text-success">
                          Đã đánh giá
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : isDeliveredOrder ? (
                  <View className="flex-row items-center gap-2 rounded-xl border border-line bg-canvas p-4">
                    <Package size={18} color="#5A5D68" />
                    <Text className="text-sm text-ink-2">
                      Không tìm thấy thông tin sản phẩm để đánh giá.
                    </Text>
                  </View>
                ) : null}

                {error ? (
                  <AuthAlert variant="danger" title="Thông báo">
                    {error}
                  </AuthAlert>
                ) : null}

                {isDeliveredOrder && selectedVariantId !== null ? (
                  isLoadingExist ? (
                    <View className="gap-3 py-2">
                      <View className="flex-row items-center gap-2">
                        <ActivityIndicator size="small" color="#1E1E24" />
                        <Text className="text-xs text-ink-2">
                          Đang kiểm tra đánh giá trước đó...
                        </Text>
                      </View>
                      <Skeleton className="h-12 w-full rounded-lg" />
                      <Skeleton className="h-24 w-full rounded-lg" />
                    </View>
                  ) : (
                    <>
                      {/* Half-Star Rating Picker */}
                      <View className="gap-2.5">
                        <View className="flex-row flex-wrap items-center justify-between gap-2">
                          <Text className="text-sm font-semibold text-ink">
                            Mức độ hài lòng (hỗ trợ nửa sao)
                          </Text>
                          <View className="flex-row items-center gap-2">
                            <View className="rounded-md bg-ai-soft px-2.5 py-1 border border-ai/30">
                              <Text className="text-xs font-bold text-ai-ink">
                                {rate.toFixed(1)} / 5.0 sao
                              </Text>
                            </View>
                            <Text className="text-xs font-medium text-ink-2">
                              {getRatingLabel(rate)}
                            </Text>
                          </View>
                        </View>

                        <View className="flex-row flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas px-3.5 py-3">
                          <View className="flex-row items-center gap-1">
                            {[1, 2, 3, 4, 5].map((starIndex) => {
                              const leftValue = starIndex - 0.5;
                              const rightValue = starIndex;
                              const isFull = rate >= starIndex;
                              const isHalf = !isFull && rate >= leftValue;

                              return (
                                <View
                                  key={starIndex}
                                  style={{ width: 34, height: 34 }}
                                  className="relative"
                                >
                                  <Star
                                    size={34}
                                    color="#D8DCE2"
                                    fill="#FFFFFF"
                                    strokeWidth={1.6}
                                  />

                                  {isFull || isHalf ? (
                                    <View
                                      pointerEvents="none"
                                      style={{
                                        position: "absolute",
                                        top: 0,
                                        left: 0,
                                        bottom: 0,
                                        width: isFull ? 34 : 17,
                                        overflow: "hidden",
                                      }}
                                    >
                                      <Star
                                        size={34}
                                        color="#F59E0B"
                                        fill="#F59E0B"
                                        strokeWidth={1.6}
                                      />
                                    </View>
                                  ) : null}

                                  <Pressable
                                    onPress={() => setRate(leftValue)}
                                    accessibilityRole="radio"
                                    accessibilityState={{
                                      checked: rate === leftValue,
                                    }}
                                    accessibilityLabel={`Chọn ${leftValue} sao`}
                                    style={{
                                      position: "absolute",
                                      top: 0,
                                      bottom: 0,
                                      left: 0,
                                      width: "50%",
                                    }}
                                  />
                                  <Pressable
                                    onPress={() => setRate(rightValue)}
                                    accessibilityRole="radio"
                                    accessibilityState={{
                                      checked: rate === rightValue,
                                    }}
                                    accessibilityLabel={`Chọn ${rightValue} sao`}
                                    style={{
                                      position: "absolute",
                                      top: 0,
                                      bottom: 0,
                                      right: 0,
                                      width: "50%",
                                    }}
                                  />
                                </View>
                              );
                            })}
                          </View>

                          <View className="flex-row items-center gap-1.5">
                            <Pressable
                              onPress={() =>
                                setRate((prev) => clampHalfStar(prev - 0.5))
                              }
                              disabled={rate <= 0.5}
                              accessibilityRole="button"
                              accessibilityLabel="Giảm 0.5 sao"
                              className={cn(
                                "h-8 rounded-lg border border-line bg-surface px-2.5 items-center justify-center",
                                rate <= 0.5 ? "opacity-40" : "active:bg-surface-subtle"
                              )}
                            >
                              <Text className="text-xs font-bold text-ink">
                                -0.5
                              </Text>
                            </Pressable>
                            <Pressable
                              onPress={() =>
                                setRate((prev) => clampHalfStar(prev + 0.5))
                              }
                              disabled={rate >= 5}
                              accessibilityRole="button"
                              accessibilityLabel="Tăng 0.5 sao"
                              className={cn(
                                "h-8 rounded-lg border border-line bg-surface px-2.5 items-center justify-center",
                                rate >= 5 ? "opacity-40" : "active:bg-surface-subtle"
                              )}
                            >
                              <Text className="text-xs font-bold text-ink">
                                +0.5
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      </View>

                      {/* Review Content */}
                      <View className="gap-1.5">
                        <Text className="text-sm font-semibold text-ink">
                          Nhận xét chi tiết
                        </Text>
                        <TextInput
                          multiline
                          numberOfLines={4}
                          value={content}
                          onChangeText={setContent}
                          editable={!isSubmitting}
                          placeholder="Chia sẻ trải nghiệm thực tế của bạn về hiệu năng, pin, camera, màn hình..."
                          placeholderTextColor="#8E9099"
                          maxLength={2000}
                          textAlignVertical="top"
                          className="min-h-[104px] rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink"
                        />
                        <Text className="text-right text-[11px] text-ink-3">
                          {content.length}/2000 ký tự
                        </Text>
                      </View>

                      {/* Image Attachment */}
                      <View className="gap-2">
                        <Text className="text-sm font-semibold text-ink">
                          Hình ảnh đính kèm (tùy chọn)
                        </Text>

                        <View className="flex-row items-center gap-2">
                          <View className="flex-1 relative justify-center">
                            <TextInput
                              value={img}
                              onChangeText={(text) => {
                                setImg(text);
                                setImagePreviewError(false);
                              }}
                              editable={!isSubmitting}
                              placeholder="Đường dẫn ảnh hoặc chọn từ máy"
                              placeholderTextColor="#8E9099"
                              maxLength={255}
                              autoCapitalize="none"
                              autoCorrect={false}
                              className="h-11 rounded-xl border border-line bg-surface pl-3 pr-9 text-sm text-ink"
                            />
                            {img ? (
                              <Pressable
                                onPress={() => {
                                  setImg("");
                                  setImagePreviewError(false);
                                }}
                                accessibilityLabel="Xóa đường dẫn ảnh"
                                className="absolute right-2.5 p-1"
                              >
                                <X size={15} color="#6B6E78" />
                              </Pressable>
                            ) : null}
                          </View>

                          <Pressable
                            onPress={() => void handlePickImage()}
                            disabled={isSubmitting}
                            accessibilityRole="button"
                            className="h-11 flex-row items-center gap-1.5 rounded-xl border border-line bg-surface-subtle px-3.5 active:opacity-80"
                          >
                            <ImagePlus size={16} color="#1E1E24" />
                            <Text className="text-xs font-semibold text-ink">
                              {selectedFile ? "Đổi ảnh" : "Chọn ảnh"}
                            </Text>
                          </Pressable>
                        </View>

                        {isEditing && img.trim() && !selectedFile ? (
                          <Text className="text-xs text-ink-2">
                            Nếu không chọn ảnh mới, đánh giá sẽ giữ nguyên ảnh
                            hiện tại.
                          </Text>
                        ) : null}

                        {fileError ? (
                          <Text className="text-xs text-danger">
                            {fileError}
                          </Text>
                        ) : null}

                        {activePreviewSrc ? (
                          <View className="mt-1 flex-row items-start gap-3 rounded-xl border border-line bg-canvas p-3">
                            <View className="w-20 h-20 rounded-lg border border-line bg-surface items-center justify-center overflow-hidden">
                              {imagePreviewError ? (
                                <Text className="px-2 text-center text-[11px] text-ink-3">
                                  Không tải được ảnh
                                </Text>
                              ) : (
                                <Image
                                  source={{ uri: activePreviewSrc }}
                                  resizeMode="cover"
                                  className="w-full h-full"
                                  onError={() => setImagePreviewError(true)}
                                />
                              )}
                            </View>

                            <View className="flex-1 min-w-0 gap-1.5">
                              {selectedFile ? (
                                <>
                                  <View className="flex-row flex-wrap items-center gap-1.5">
                                    <View className="rounded-full bg-info-soft px-2 py-0.5">
                                      <Text className="text-[11px] font-semibold text-info">
                                        Ảnh mới sẽ tải lên
                                      </Text>
                                    </View>
                                    {selectedFile.fileSize ? (
                                      <Text className="text-[11px] text-ink-3">
                                        {formatFileSize(selectedFile.fileSize)}
                                      </Text>
                                    ) : null}
                                  </View>
                                  <Text
                                    numberOfLines={1}
                                    className="text-xs font-medium text-ink"
                                  >
                                    {selectedFile.name}
                                  </Text>
                                </>
                              ) : (
                                <>
                                  <View className="self-start rounded-full bg-surface-subtle px-2 py-0.5">
                                    <Text className="text-[11px] font-medium text-ink-2">
                                      {isEditing
                                        ? "Ảnh hiện tại"
                                        : "Xem trước ảnh"}
                                    </Text>
                                  </View>
                                  <Text
                                    numberOfLines={1}
                                    className="text-xs font-medium text-ink"
                                  >
                                    {img.trim()}
                                  </Text>
                                </>
                              )}

                              <Pressable
                                onPress={handleRemoveImage}
                                disabled={isSubmitting}
                                accessibilityRole="button"
                                className="self-start flex-row items-center gap-1 rounded-lg px-2 py-1 bg-danger-soft active:opacity-80"
                              >
                                <Trash2 size={13} color="#B91C1C" />
                                <Text className="text-xs font-semibold text-danger">
                                  {selectedFile ? "Hủy chọn ảnh mới" : "Xóa ảnh"}
                                </Text>
                              </Pressable>
                            </View>
                          </View>
                        ) : null}
                      </View>
                    </>
                  )
                ) : null}
              </>
            )}

            {/* Footer Actions */}
            <View className="flex-row gap-3 border-t border-line pt-4">
              <Pressable
                onPress={onClose}
                disabled={isSubmitting}
                accessibilityRole="button"
                className="flex-1 min-h-[46px] rounded-xl border border-line bg-surface-subtle items-center justify-center active:opacity-80"
              >
                <Text className="text-sm font-semibold text-ink">Hủy</Text>
              </Pressable>

              <Pressable
                onPress={() => void handleSubmit()}
                disabled={
                  isSubmitting ||
                  isLoadingOrder ||
                  isLoadingExist ||
                  !isDeliveredOrder ||
                  selectedVariantId === null
                }
                accessibilityRole="button"
                className={cn(
                  "flex-1 min-h-[46px] rounded-xl bg-brand items-center justify-center flex-row gap-2",
                  isSubmitting ||
                    isLoadingOrder ||
                    isLoadingExist ||
                    !isDeliveredOrder ||
                    selectedVariantId === null
                    ? "opacity-50"
                    : "active:bg-brand-hover"
                )}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : null}
                <Text className="text-sm font-bold text-ink-inverse">
                  {isSubmitting
                    ? "Đang gửi..."
                    : isEditing
                      ? "Cập nhật đánh giá"
                      : "Gửi đánh giá"}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

import axiosClient from "@/api/axiosClient";

export interface ChatbotRequest {
  query: string;
}

export interface ChatbotResponse {
  answer: string;
  context?: string | null;
}

export interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  isError?: boolean;
}

export const CHATBOT_MAX_QUERY_LENGTH = 2000;
export const CHATBOT_TIMEOUT_MS = 90_000;

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: "welcome-1",
    role: "assistant",
    text: "Xin chào! Tôi có thể giúp bạn tìm điện thoại phù hợp.",
  },
  {
    id: "welcome-2",
    role: "assistant",
    text: "Bạn muốn tìm máy theo ngân sách, thương hiệu hay nhu cầu sử dụng?",
  },
];

export const SUGGESTED_PROMPTS: string[] = [
  "Gợi ý điện thoại tầm trung giá rẻ",
  "Máy nào bán chạy nhất hiện nay?",
  "Điện thoại được đánh giá cao nhất",
  "Điện thoại có giá bán cao nhất"
];

function extractChatbotErrorMessage(error: unknown): string {
  const defaultConnectionError =
    "Không kết nối được với trợ lý AI. Vui lòng kiểm tra máy chủ AI rồi thử lại.";

  if (error instanceof Error) {
    if (error.message && error.message !== "Failed to fetch" && error.message !== "Network Error") {
      return error.message;
    }
    return defaultConnectionError;
  }

  if (typeof error === "object" && error !== null) {
    const errObj = error as Record<string, unknown>;

    if (typeof errObj.detail === "string" && errObj.detail.trim()) {
      return errObj.detail.trim();
    }

    if (typeof errObj.message === "string" && errObj.message.trim()) {
      const code = typeof errObj.code === "string" ? errObj.code : "";
      if (code === "ECONNABORTED" || errObj.message.toLowerCase().includes("timeout")) {
        return "Trợ lý AI phản hồi quá lâu. Vui lòng thử lại sau giây lát.";
      }
      if (
        code === "ERR_NETWORK" ||
        errObj.message === "Network Error" ||
        errObj.message === "Failed to fetch"
      ) {
        return defaultConnectionError;
      }
      return errObj.message.trim();
    }

    if (typeof errObj.message === "object" && errObj.message !== null) {
      const firstValidationMsg = Object.values(
        errObj.message as Record<string, unknown>,
      ).find((value) => typeof value === "string" && value.trim().length > 0);

      if (typeof firstValidationMsg === "string") {
        return firstValidationMsg.trim();
      }
    }
  }

  return defaultConnectionError;
}

export async function askChatbot(query: string): Promise<ChatbotResponse> {
  const trimmedQuery = query.trim();

  if (!trimmedQuery) {
    throw new Error("Vui lòng nhập câu hỏi.");
  }

  if (trimmedQuery.length > CHATBOT_MAX_QUERY_LENGTH) {
    throw new Error(
      `Câu hỏi không được vượt quá ${CHATBOT_MAX_QUERY_LENGTH} ký tự.`,
    );
  }

  try {
    const response = await axiosClient.post<ChatbotResponse>(
      "chatbot/chat",
      { query: trimmedQuery } satisfies ChatbotRequest,
      { timeout: CHATBOT_TIMEOUT_MS },
    );

    const answer = response.data?.answer;
    if (typeof answer !== "string" || !answer.trim()) {
      throw new Error("Máy chủ AI trả về câu trả lời không hợp lệ.");
    }

    return {
      answer: answer.trim(),
      context: response.data?.context ?? null,
    };
  } catch (error) {
    throw new Error(extractChatbotErrorMessage(error));
  }
}

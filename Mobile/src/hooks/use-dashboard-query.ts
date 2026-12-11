import { useCallback, useEffect, useRef, useState } from "react";
import type { DashboardApiResponse } from "@/types/admin-dashboard";

export interface DashboardQueryState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Hook gọi 1 endpoint dashboard với:
 *  - chống race-condition (bỏ qua kết quả của request cũ),
 *  - loading/error riêng cho từng khối,
 *  - `deps` thay đổi hoặc `refreshSignal` tăng sẽ tải lại.
 */
export function useDashboardQuery<T>(
  fetcher: () => Promise<DashboardApiResponse<T>>,
  deps: readonly unknown[],
  options: { enabled?: boolean; refreshSignal?: number } = {}
): DashboardQueryState<T> {
  const { enabled = true, refreshSignal = 0 } = options;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [tick, setTick] = useState(0);
  const seqRef = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    if (!enabled) return;
    const seq = ++seqRef.current;
    setLoading(true);

    (async () => {
      let res: DashboardApiResponse<T>;
      try {
        res = await fetcherRef.current();
      } catch (e) {
        res = {
          ok: false,
          error: e instanceof Error && e.message ? e.message : "Đã có lỗi xảy ra.",
        };
      }
      if (seq !== seqRef.current) return;
      if (res.ok) {
        setData(res.data);
        setError(null);
      } else {
        setError(res.error);
      }
      setLoading(false);
    })();

    return () => {
      if (seqRef.current === seq) seqRef.current += 1;
    };
  }, [enabled, refreshSignal, tick, ...deps]);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  return { data, loading, error, reload };
}

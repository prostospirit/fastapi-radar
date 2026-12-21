import { useEffect, useMemo, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { apiClient, ExceptionDetail } from "@/api/client";
import { Badge } from "@/components/ui/badge";
import { RefreshIntervalSelect } from "@/components/RefreshIntervalSelect";
import { AlertCircle, Clock, ChevronRight } from "lucide-react";
import { format } from "@/lib/date";
import { useDetailDrawer } from "@/context/DetailDrawerContext";
import { useRefreshInterval } from "@/hooks/useRefreshInterval";
import { useT } from "@/i18n";

const PAGE_SIZE = 50;

export function ExceptionsList() {
  const { openDetail } = useDetailDrawer();
  const { refreshInterval, setRefreshInterval, refetchInterval } =
    useRefreshInterval();
  const t = useT();
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ["exceptions"],
    queryFn: ({ pageParam }) =>
      apiClient.getExceptions({
        limit: PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      if (lastPage.length < PAGE_SIZE) return undefined;
      return lastPageParam + lastPage.length;
    },
    refetchInterval,
  });

  const exceptions = useMemo(() => {
    const seen = new Set<number>();
    const items: ExceptionDetail[] = [];
    for (const page of data?.pages ?? []) {
      for (const exception of page) {
        if (seen.has(exception.id)) continue;
        seen.add(exception.id);
        items.push(exception);
      }
    }
    return items;
  }, [data]);

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: "240px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, exceptions.length]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <RefreshIntervalSelect
          value={refreshInterval}
          onValueChange={setRefreshInterval}
        />
      </div>
      {isLoading ? (
        <div className="text-center py-8">{t("common.loading")}</div>
      ) : (
        <div className="space-y-2">
          {exceptions.map((exception: ExceptionDetail) => (
            <div
              key={exception.id}
              className="p-4 border border-destructive/50 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
              onClick={() => openDetail("request", exception.request_id)}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="h-4 w-4 text-destructive" />
                    <Badge variant="destructive">
                      {exception.exception_type}
                    </Badge>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
                {exception.exception_value && (
                  <p className="text-sm">{exception.exception_value}</p>
                )}
                <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>{format(exception.created_at)}</span>
                </div>
                <details className="text-xs">
                  <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                    {t("exceptions.traceback")}
                  </summary>
                  <pre className="mt-2 p-2 bg-muted rounded overflow-x-auto max-h-40 text-destructive">
                    {exception.traceback}
                  </pre>
                </details>
              </div>
            </div>
          ))}
          {exceptions.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              {t("exceptions.noExceptions")}
            </div>
          )}
          <div ref={loadMoreRef} className="h-4" />
          {isFetchingNextPage && (
            <div className="text-center py-4 text-sm text-muted-foreground">
              {t("exceptions.loadingMore")}
            </div>
          )}
          {!hasNextPage && exceptions.length > 0 && !isFetchingNextPage && (
            <div className="text-center py-4 text-sm text-muted-foreground">
              {t("exceptions.endOfList")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

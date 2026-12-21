import { useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { apiClient, TraceSummary } from "@/api/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDetailDrawer } from "@/context/DetailDrawerContext";
import { formatDistanceToNow } from "date-fns";
import {
  Search,
  RefreshCw,
  Clock,
  Activity,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
import { useT } from "@/i18n";

interface TracesListProps {
  className?: string;
}

const PAGE_SIZE = 50;

function formatDuration(ms: number | null): string {
  if (!ms) return "N/A";
  if (ms < 1000) return `${ms.toFixed(0)}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
  return `${(ms / 60000).toFixed(2)}m`;
}

function getStatusIcon(status: string) {
  switch (status.toLowerCase()) {
    case "ok":
    case "success":
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    case "error":
    case "failure":
      return <AlertTriangle className="h-4 w-4 text-red-500" />;
    default:
      return <Activity className="h-4 w-4 text-blue-500" />;
  }
}

function getStatusVariant(
  status: string,
): "default" | "secondary" | "destructive" | "outline" {
  switch (status.toLowerCase()) {
    case "ok":
    case "success":
      return "default";
    case "error":
    case "failure":
      return "destructive";
    default:
      return "secondary";
  }
}

export function TracesList({ className }: TracesListProps) {
  const { openDetail } = useDetailDrawer();
  const t = useT();
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const [filters, setFilters] = useState({
    search: "",
    status: "all",
    service: "",
    hours: 24,
    minDuration: 0,
  });

  const {
    data,
    isLoading,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["traces", filters],
    queryFn: ({ pageParam }) =>
      apiClient.getTraces({
        limit: PAGE_SIZE,
        offset: pageParam,
        status: filters.status === "all" ? undefined : filters.status,
        service_name: filters.service || undefined,
        min_duration_ms: filters.minDuration || undefined,
        hours: filters.hours,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      if (lastPage.length < PAGE_SIZE) return undefined;
      return lastPageParam + lastPage.length;
    },
    refetchInterval: 30000,
  });

  const traces = useMemo(() => {
    const seen = new Set<string>();
    const items: TraceSummary[] = [];
    for (const page of data?.pages ?? []) {
      for (const trace of page) {
        if (seen.has(trace.trace_id)) continue;
        seen.add(trace.trace_id);
        items.push(trace);
      }
    }
    return items;
  }, [data]);

  const handleTraceClick = (trace: TraceSummary) => {
    openDetail("trace", trace.trace_id);
  };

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
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, traces.length, filters]);

  if (error) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {t("traceslist.failToLoadTraces")}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {t("traceslist.anError")}
            </p>
            <Button onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              {t("traceslist.tryAgain")}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={className}>
      {/* 过滤器 */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={t('traceslist.search')}
                  value={filters.search}
                  onChange={(e) =>
                    setFilters({ ...filters, search: e.target.value })
                  }
                  className="pl-9"
                />
              </div>
            </div>

            <Select
              value={filters.status}
              onValueChange={(value) =>
                setFilters({ ...filters, status: value })
              }
            >
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder={t("traceslist.all")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("traceslist.all")}</SelectItem>
                <SelectItem value="ok">{t("traceslist.success")}</SelectItem>
                <SelectItem value="error">{t("traceslist.error")}</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filters.hours.toString()}
              onValueChange={(value) =>
                setFilters({ ...filters, hours: parseInt(value) })
              }
            >
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">{t("traceslist.lastHour")}</SelectItem>
                <SelectItem value="6">{t("traceslist.last6Hours")}</SelectItem>
                <SelectItem value="24">{t("traceslist.last24Hours")}</SelectItem>
                <SelectItem value="168">{t("traceslist.lastWeek")}</SelectItem>
              </SelectContent>
            </Select>

            <Button onClick={() => refetch()} size="sm" variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              {t("traceslist.refresh")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 追踪列表 */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6">
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-16 bg-muted rounded" />
                  </div>
                ))}
              </div>
            </div>
          ) : traces.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>{t("traceslist.noTraces")}</p>
            </div>
          ) : (
            <div className="divide-y">
              {traces.map((trace) => (
                <div
                  key={trace.trace_id}
                  className="p-4 hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() => handleTraceClick(trace)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {getStatusIcon(trace.status)}
                        <h3 className="font-medium truncate">
                          {trace.operation_name || "Unknown Operation"}
                        </h3>
                        <Badge
                          variant={getStatusVariant(trace.status)}
                          className="text-xs"
                        >
                          {trace.status}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>Service: {trace.service_name || "Unknown"}</span>
                        <span>Spans: {trace.span_count}</span>
                        <span>
                          Duration: {formatDuration(trace.duration_ms)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>
                          {formatDistanceToNow(new Date(trace.start_time), {
                            addSuffix: true,
                          })}
                        </span>
                        <span className="text-muted-foreground/60">•</span>
                        <span>{trace.trace_id.slice(0, 8)}...</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div ref={loadMoreRef} className="h-4" />
          {isFetchingNextPage && (
            <div className="p-4 text-center text-sm text-muted-foreground">
              {t("traceslist.loadingMore")}
            </div>
          )}
          {!hasNextPage && traces.length > 0 && !isFetchingNextPage && (
            <div className="p-4 border-t text-center text-sm text-muted-foreground">
              {t("traceslist.endOfList")}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

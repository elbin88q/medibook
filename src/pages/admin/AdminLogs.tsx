import { useMemo, useState } from "react";
import { Search, RefreshCw, Download, ChevronLeft, ChevronRight, AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { useAdminLogs } from "../../hooks";
import { QueryError, QueryLoading } from "../../components/QueryState";

type LogLevel = "all" | "info" | "success" | "warning" | "error";

type LogRow = {
  id: number;
  level: string;
  action: string;
  actor: string;
  ip?: string;
  created_at?: string;
  details?: string;
};

const LEVEL_CONFIG = {
  info: { icon: Info, color: "text-primary", bg: "bg-blue-50", border: "border-blue-200", label: "Info" },
  success: { icon: CheckCircle2, color: "text-green-700", bg: "bg-green-50", border: "border-green-200", label: "Success" },
  warning: { icon: AlertTriangle, color: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200", label: "Warning" },
  error: { icon: XCircle, color: "text-destructive", bg: "bg-red-50", border: "border-red-200", label: "Error" },
} as const;

function levelConfig(level: string) {
  return LEVEL_CONFIG[level as keyof typeof LEVEL_CONFIG] ?? LEVEL_CONFIG.info;
}

export default function AdminLogs() {
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<LogLevel>("all");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const perPage = 10;

  const { data, isLoading, isError, refetch } = useAdminLogs(levelFilter);
  const logs = (data?.data ?? []) as LogRow[];
  const counts = data?.counts ?? { info: 0, success: 0, warning: 0, error: 0 };

  const filtered = useMemo(
    () =>
      logs.filter((log) => {
        if (!search) return true;
        const q = search.toLowerCase();
        return log.action.toLowerCase().includes(q) || log.actor.toLowerCase().includes(q);
      }),
    [logs, search]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  if (isLoading) return <QueryLoading rows={6} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">System Logs</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Platform activity and system event log</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="flex items-center gap-2 text-sm font-medium border border-border px-3 py-2 rounded-lg hover:bg-muted transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {(Object.entries(LEVEL_CONFIG) as [keyof typeof LEVEL_CONFIG, (typeof LEVEL_CONFIG)["info"]][]).map(
          ([key, cfg]) => {
            const Icon = cfg.icon;
            const count = counts[key] ?? 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setLevelFilter(key);
                  setPage(1);
                }}
                className={`border rounded-xl p-4 text-left transition-all ${
                  levelFilter === key ? `${cfg.bg} ${cfg.border}` : "bg-card border-border hover:border-muted-foreground/30"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Icon className={`w-4 h-4 ${cfg.color}`} />
                  <span className={`text-xl font-bold ${cfg.color}`}>{count}</span>
                </div>
                <p className="text-xs text-muted-foreground font-medium">{cfg.label}</p>
              </button>
            );
          }
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2 flex-1 min-w-48">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search logs..."
            className="bg-transparent text-sm outline-none placeholder:text-muted-foreground flex-1"
          />
        </div>
        <div className="flex gap-1 bg-muted rounded-lg p-1">
          {(["all", "info", "success", "warning", "error"] as LogLevel[]).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                setLevelFilter(lvl);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-all ${
                levelFilter === lvl ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        {paginated.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-12">No log entries found.</p>
        ) : (
          <div className="divide-y divide-border">
            {paginated.map((log) => {
              const cfg = levelConfig(log.level);
              const Icon = cfg.icon;
              const isExpanded = expanded === log.id;
              return (
                <button
                  key={log.id}
                  type="button"
                  onClick={() => setExpanded(isExpanded ? null : log.id)}
                  className="w-full text-left hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-start gap-4 px-5 py-3.5">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${cfg.bg}`}>
                      <Icon className={`w-3.5 h-3.5 ${cfg.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <p className="text-sm font-medium text-foreground">{log.action}</p>
                        <span className="text-xs text-muted-foreground whitespace-nowrap font-mono">
                          {log.created_at}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Actor: <span className="font-medium text-foreground">{log.actor}</span>
                        {log.ip && log.ip !== "—" && (
                          <>
                            {" "}
                            · IP: <span className="font-mono">{log.ip}</span>
                          </>
                        )}
                      </p>
                      {isExpanded && log.details && (
                        <div
                          className={`mt-2 text-xs p-3 rounded-lg border ${cfg.bg} ${cfg.border} ${cfg.color} leading-relaxed text-left`}
                        >
                          {log.details}
                        </div>
                      )}
                    </div>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full border shrink-0 ${cfg.bg} ${cfg.color} ${cfg.border}`}
                    >
                      {cfg.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between px-5 py-4 border-t border-border">
          <p className="text-sm text-muted-foreground">
            Showing {filtered.length === 0 ? 0 : (page - 1) * perPage + 1}–
            {Math.min(page * perPage, filtered.length)} of {filtered.length} events
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

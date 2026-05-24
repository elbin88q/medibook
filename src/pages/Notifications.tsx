import { useEffect, useRef, useState } from "react";
import { Calendar, MessageSquare, Pill, CheckCircle2, Bell, BellOff, Trash2, Check } from "lucide-react";
import { useNotifications } from "../hooks";
import { QueryError, QueryLoading } from "../components/QueryState";

type NotifType = "all" | "appointments" | "messages" | "prescriptions";

type NotificationRow = {
  id: number;
  type: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  priority: string;
};

const TABS: { key: NotifType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "appointments", label: "Appointments" },
  { key: "messages", label: "Telehealth" },
  { key: "prescriptions", label: "Prescriptions" },
];

const PRIORITY_COLOR: Record<string, string> = {
  high: "bg-red-500",
  normal: "bg-primary",
  low: "bg-muted-foreground",
};

const TYPE_ICONS: Record<string, typeof Calendar> = {
  appointments: Calendar,
  messages: MessageSquare,
  prescriptions: Pill,
};

export default function Notifications() {
  const [activeTab, setActiveTab] = useState<NotifType>("all");
  const { data, isLoading, isError, refetch, markRead, markAllRead } = useNotifications(activeTab);
  const markedOnVisit = useRef(false);

  const notifications = (data?.data ?? []) as NotificationRow[];

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (markedOnVisit.current) return;
    markedOnVisit.current = true;
    markAllRead.mutate();
  }, [markAllRead.mutate]);

  function handleMarkRead(id: number) {
    markRead.mutate(id);
  }

  if (isLoading) return <QueryLoading rows={6} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <div className="max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Notifications</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}` : "All caught up!"}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted rounded-xl p-1 mb-6">
        {TABS.map((tab) => {
          const count = tab.key === "all"
            ? notifications.filter((n) => !n.read).length
            : notifications.filter((n) => n.type === tab.key && !n.read).length;

          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab.key
                  ? "bg-white text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
              {count > 0 && (
                <span className="text-xs bg-primary text-white w-4 h-4 rounded-full flex items-center justify-center leading-none">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Notification list */}
      <div className="space-y-2">
        {notifications.length === 0 ? (
          <div className="text-center py-16">
            <BellOff className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground font-medium">No notifications here</p>
            <p className="text-sm text-muted-foreground mt-1">We'll let you know when something comes up.</p>
          </div>
        ) : (
          notifications.map((notif) => {
            const Icon = TYPE_ICONS[notif.type] ?? Bell;
            return (
            <div
              key={notif.id}
              className={`
                relative bg-card border rounded-xl p-4 transition-all
                ${!notif.read
                  ? "border-primary/20 bg-blue-50/30 shadow-sm"
                  : "border-border hover:border-border/80"
                }
              `}
            >
              <div className="flex gap-3">
                {/* Icon */}
                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${!notif.read ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                  <Icon className="w-4 h-4" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <h3 className={`text-sm font-semibold ${!notif.read ? "text-foreground" : "text-muted-foreground"}`}>
                        {notif.title}
                      </h3>
                      {!notif.read && (
                        <span className={`w-2 h-2 rounded-full shrink-0 ${PRIORITY_COLOR[notif.priority] ?? PRIORITY_COLOR.normal}`} />
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">{notif.time}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{notif.message}</p>

                  {/* Actions */}
                  <div className="flex items-center gap-3 mt-2.5">
                    {!notif.read && (
                      <button
                        onClick={() => handleMarkRead(notif.id)}
                        className="text-xs text-primary font-medium hover:underline flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
          })
        )}
      </div>
    </div>
  );
}

import type { MessageRow } from "../hooks";

export function messageTimestamp(msg: MessageRow): number {
  if (msg.sentAt) {
    const t = new Date(msg.sentAt).getTime();
    if (!Number.isNaN(t)) return t;
  }
  if (msg.id > 0) return msg.id;
  return msg.id;
}

/** Oldest at top, newest at bottom (standard chat). */
export function sortMessagesChronological(rows: MessageRow[]): MessageRow[] {
  return [...rows].sort((a, b) => messageTimestamp(a) - messageTimestamp(b));
}

export function sortConversationsNewestFirst<
  T extends { lastMessageAt?: string },
>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const ta = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
    const tb = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
    return tb - ta;
  });
}

export function localDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatChatDateLabel(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00`);
  const today = new Date();
  const todayKey = localDateKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = localDateKey(yesterday);

  if (dateKey === todayKey) return "Today";
  if (dateKey === yesterdayKey) return "Yesterday";
  return d.toLocaleDateString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: d.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
  });
}

export type MessageListItem =
  | { kind: "separator"; key: string; label: string }
  | { kind: "message"; key: string; msg: MessageRow };

export function buildMessageListItems(messages: MessageRow[]): MessageListItem[] {
  const sorted = sortMessagesChronological(messages);
  const items: MessageListItem[] = [];
  let lastDateKey = "";

  for (const msg of sorted) {
    const dateKey = msg.dateKey ?? msg.sentAt?.slice(0, 10) ?? "";
    if (dateKey && dateKey !== lastDateKey) {
      items.push({
        kind: "separator",
        key: `sep-${dateKey}`,
        label: msg.dateLabel ?? formatChatDateLabel(dateKey),
      });
      lastDateKey = dateKey;
    }
    items.push({
      kind: "message",
      key: msg.id < 0 ? `pending-${msg.id}` : `msg-${msg.id}`,
      msg,
    });
  }

  return items;
}

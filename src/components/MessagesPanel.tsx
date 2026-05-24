import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Search, Send, ChevronLeft, Circle, MoreVertical, Video, Loader2 } from "lucide-react";
import {
  useConversations,
  useConversationMessages,
  useSendMessage,
  type ConversationSummary,
  type MessageRow,
} from "../hooks";
import { useQueryClient } from "@tanstack/react-query";
import { QueryError, QueryLoading } from "./QueryState";
import PersonAvatar from "./PersonAvatar";
import { useAuth } from "../context/AuthContext";
import {
  buildMessageListItems,
  sortConversationsNewestFirst,
  sortMessagesChronological,
} from "../lib/chatFormat";

export default function MessagesPanel({
  showInviteForm = false,
  panelTitle = "Telehealth",
  className = "",
}: {
  showInviteForm?: boolean;
  panelTitle?: string;
  className?: string;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: convData, isLoading, isError, refetch } = useConversations();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [showList, setShowList] = useState(true);
  const [invite, setInvite] = useState({ platform: "Zoom", link: "", note: "" });
  const scrollRef = useRef<HTMLDivElement>(null);
  const smoothScrollNext = useRef(false);
  const prevMessageCount = useRef(0);

  const canSendInvite =
    showInviteForm && (user?.role === "admin" || user?.role === "doctor");

  const conversations = useMemo(
    () => sortConversationsNewestFirst(convData?.data ?? []),
    [convData?.data]
  );
  const activeConv =
    activeId != null ? conversations.find((c) => c.id === activeId) : undefined;

  useEffect(() => {
    if (conversations.length > 0 && activeId === null) {
      setActiveId(conversations[0].id);
    }
  }, [conversations.length, activeId]);

  useEffect(() => {
    if (activeId != null && !conversations.some((c) => c.id === activeId)) {
      setActiveId(conversations[0]?.id ?? null);
    }
  }, [conversations, activeId]);

  const {
    data: msgData,
    isFetching: messagesFetching,
  } = useConversationMessages(activeConv?.id ?? null);
  const sendMsg = useSendMessage();

  const messages = useMemo(
    () => sortMessagesChronological(msgData?.data ?? []),
    [msgData?.data]
  );

  const messageItems = useMemo(
    () => buildMessageListItems(messages),
    [messages]
  );

  useEffect(() => {
    if (activeConv?.id == null) return;
    qc.setQueryData<{ data: ConversationSummary[] }>(["conversations"], (old) => {
      if (!old?.data) return old;
      return {
        data: old.data.map((c) =>
          c.id === activeConv.id ? { ...c, unread: 0 } : c
        ),
      };
    });
    qc.invalidateQueries({ queryKey: ["telehealth-unread"] });
  }, [activeConv?.id, qc]);

  const scrollToBottom = useCallback((smooth: boolean) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  useLayoutEffect(() => {
    if (!activeConv?.id || messagesFetching) return;
    const count = messages.length;
    const grew = count > prevMessageCount.current;
    prevMessageCount.current = count;
    const smooth = grew && smoothScrollNext.current;
    if (smooth) smoothScrollNext.current = false;
    requestAnimationFrame(() => scrollToBottom(smooth));
  }, [messages, activeConv?.id, messagesFetching, scrollToBottom]);

  const filtered = conversations.filter(
    (c) => !search || c.name.toLowerCase().includes(search.toLowerCase())
  );

  async function sendText() {
    if (!message.trim() || !activeConv || sendMsg.isPending) return;
    const text = message.trim();
    setMessage("");
    smoothScrollNext.current = true;
    await sendMsg.mutateAsync({
      conversation_id: activeConv.id,
      text,
      type: "text",
    });
  }

  async function sendInvite() {
    if (!activeConv || !invite.link.trim() || sendMsg.isPending) return;
    smoothScrollNext.current = true;
    await sendMsg.mutateAsync({
      conversation_id: activeConv.id,
      type: "invite",
      text: `Video session: ${invite.platform}`,
      metadata: { ...invite, datetime: new Date().toISOString() },
    });
    setInvite({ platform: "Zoom", link: "", note: "" });
  }

  if (isLoading) return <QueryLoading rows={4} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <div className={`flex h-full min-h-[420px] max-h-[calc(100dvh-9rem)] bg-card border border-border rounded-xl shadow-sm overflow-hidden ${className}`}>
      <div
        className={`w-full sm:w-72 xl:w-80 border-r border-border flex flex-col shrink-0 transition-opacity duration-200 ${
          !showList ? "hidden sm:flex" : "flex"
        }`}
      >
        <div className="px-4 py-4 border-b border-border">
          <h2 className="font-semibold text-foreground mb-3">{panelTitle}</h2>
          <div className="flex items-center gap-2 bg-muted rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="bg-transparent text-sm outline-none flex-1"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-border scroll-smooth">
          {filtered.map((conv) => (
            <button
              key={conv.id}
              type="button"
              onClick={() => {
                setActiveId(conv.id);
                setShowList(false);
                prevMessageCount.current = 0;
              }}
              className={`w-full flex items-start gap-3 px-4 py-3.5 hover:bg-muted/50 text-left transition-colors duration-150 ${
                activeConv?.id === conv.id ? "bg-muted/60" : ""
              }`}
            >
              <ConvAvatar conv={conv} />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between gap-2">
                  <p className="text-sm font-semibold truncate">{conv.name}</p>
                  {conv.time ? (
                    <p className="text-xs text-muted-foreground shrink-0">{conv.time}</p>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground truncate">{conv.lastMessage}</p>
                {conv.dateLabel ? (
                  <p className="text-[10px] text-muted-foreground/80 mt-0.5">{conv.dateLabel}</p>
                ) : null}
              </div>
              {conv.unread > 0 && (
                <span className="w-5 h-5 bg-primary text-white text-xs rounded-full flex items-center justify-center shrink-0 animate-pulse">
                  {conv.unread}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`flex-1 flex flex-col min-w-0 transition-opacity duration-200 ${
          showList ? "hidden sm:flex" : "flex"
        }`}
      >
        {activeConv ? (
          <>
            <div className="flex items-center gap-3 px-5 py-3.5 border-b border-border shrink-0 bg-white">
              <button
                type="button"
                onClick={() => setShowList(true)}
                className="sm:hidden p-1.5 rounded-lg hover:bg-muted transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <ConvAvatar conv={activeConv} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{activeConv.name}</p>
                <div className="flex items-center gap-1">
                  <Circle className="w-2 h-2 text-green-500 fill-green-500 shrink-0" />
                  <p className="text-xs text-muted-foreground truncate">{activeConv.role}</p>
                </div>
              </div>
              {messagesFetching && !sendMsg.isPending && (
                <Loader2 className="w-4 h-4 text-muted-foreground animate-spin shrink-0" />
              )}
              <MoreVertical className="w-4 h-4 text-muted-foreground shrink-0" />
            </div>

            {canSendInvite && (
              <div className="px-4 py-3 border-b border-border bg-muted/30 flex flex-wrap gap-2 items-end">
                <select
                  value={invite.platform}
                  onChange={(e) => setInvite((i) => ({ ...i, platform: e.target.value }))}
                  className="text-sm border border-border rounded-lg px-2 py-1.5"
                >
                  {["Zoom", "Teams", "Google Meet"].map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
                <input
                  placeholder="Meeting URL"
                  value={invite.link}
                  onChange={(e) => setInvite((i) => ({ ...i, link: e.target.value }))}
                  className="flex-1 min-w-[120px] text-sm border border-border rounded-lg px-2 py-1.5"
                />
                <button
                  type="button"
                  onClick={sendInvite}
                  disabled={!invite.link.trim() || sendMsg.isPending}
                  className="text-sm bg-primary text-white px-3 py-1.5 rounded-lg flex items-center gap-1 disabled:opacity-40 transition-opacity"
                >
                  <Video className="w-3.5 h-3.5" /> Send video link
                </button>
              </div>
            )}

            <div
              key={activeConv.id}
              ref={scrollRef}
              className="flex-1 overflow-y-auto overflow-x-hidden p-5 space-y-3 scroll-smooth"
            >
              {messages.length === 0 && !messagesFetching && (
                <p className="text-center text-sm text-muted-foreground py-8 animate-in fade-in duration-300">
                  No messages yet. Say hello.
                </p>
              )}
              {messageItems.map((item) =>
                item.kind === "separator" ? (
                  <div
                    key={item.key}
                    className="flex items-center gap-3 py-2"
                  >
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-[11px] font-medium text-muted-foreground shrink-0">
                      {item.label}
                    </span>
                    <div className="flex-1 h-px bg-border" />
                  </div>
                ) : (
                  <MessageBubble
                    key={item.key}
                    msg={item.msg}
                    conv={activeConv}
                    isSelf={item.msg.from === "self"}
                  />
                )
              )}
            </div>

            <div className="px-4 py-3.5 border-t border-border bg-white shrink-0">
              <div className="flex gap-2 items-end">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendText();
                    }
                  }}
                  placeholder="Type a message..."
                  rows={1}
                  disabled={sendMsg.isPending}
                  className="flex-1 text-sm border border-border rounded-xl px-4 py-2.5 outline-none resize-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60 transition-shadow"
                />
                <button
                  type="button"
                  onClick={sendText}
                  disabled={!message.trim() || sendMsg.isPending}
                  className="w-10 h-10 bg-primary text-white rounded-xl flex items-center justify-center disabled:opacity-40 transition-transform active:scale-95"
                >
                  {sendMsg.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
            Select a conversation
          </div>
        )}
      </div>
    </div>
  );
}

function ConvAvatar({ conv }: { conv: ConversationSummary }) {
  return (
    <PersonAvatar name={conv.name} seed={conv.initials || conv.name} size="sm" />
  );
}

function MessageBubble({
  msg,
  conv,
  isSelf,
}: {
  msg: MessageRow;
  conv: ConversationSummary;
  isSelf: boolean;
}) {
  const isInvite = msg.type === "invite";
  const isPending = msg.id < 0;

  return (
    <div
      className={`flex gap-2 items-end ${isSelf ? "justify-end" : "justify-start"}`}
    >
      {!isSelf && <ConvAvatar conv={conv} />}
      <div
        className={`max-w-[70%] rounded-2xl px-4 py-2.5 transition-shadow ${
          isSelf
            ? "bg-primary text-white rounded-br-sm"
            : "bg-muted text-foreground rounded-bl-sm"
        } ${isPending ? "opacity-80" : ""}`}
      >
        {isInvite && msg.metadata ? (
          <div className="text-sm space-y-1">
            <p className="font-semibold">{(msg.metadata as { platform?: string }).platform} Session</p>
            <a
              href={(msg.metadata as { link?: string }).link}
              className="underline text-xs break-all"
              target="_blank"
              rel="noreferrer"
            >
              {(msg.metadata as { link?: string }).link}
            </a>
          </div>
        ) : (
          <p className="text-sm whitespace-pre-wrap break-words">{msg.text}</p>
        )}
        <p className={`text-xs mt-1 ${isSelf ? "text-white/60" : "text-muted-foreground"}`}>
          {isPending ? "Sending…" : msg.time}
        </p>
      </div>
    </div>
  );
}

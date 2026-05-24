import { io, Socket } from "socket.io-client";

const REALTIME_URL = import.meta.env.VITE_REALTIME_URL || "http://localhost:5001";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(REALTIME_URL, { transports: ["websocket", "polling"] });
  }
  return socket;
}

export function connectRealtime(userId: number, token: string) {
  const s = getSocket();
  s.emit("authenticate", { user_id: userId, token });
  return s;
}

export function joinConversation(conversationId: number) {
  getSocket().emit("join_conversation", { conversation_id: conversationId });
}

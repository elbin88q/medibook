"""MediBook GP — Flask realtime service (WebSockets + broadcast relay)."""
import os
from datetime import datetime

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO, emit, join_room

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "medibook-realtime-dev")
CORS(app, origins=[os.environ.get("FRONTEND_URL", "http://localhost:5173")])
socketio = SocketIO(app, cors_allowed_origins="*", async_mode="threading")

connected_users: dict[str, str] = {}


@app.route("/health")
def health():
    return jsonify({"status": "ok", "service": "medibook-realtime"})


@app.route("/broadcast", methods=["POST"])
def broadcast():
    """Called by Laravel when a message is saved."""
    payload = request.get_json(force=True, silent=True) or {}
    event = payload.get("event", "new_message")
    conversation_id = payload.get("conversation_id")
    message = payload.get("message", {})
    if conversation_id:
        socketio.emit(event, message, room=f"conversation_{conversation_id}")
    return jsonify({"ok": True})


@socketio.on("connect")
def on_connect():
    emit("connected", {"at": datetime.utcnow().isoformat()})


@socketio.on("authenticate")
def on_authenticate(data):
    user_id = str(data.get("user_id", ""))
    token = data.get("token", "")
    if user_id and token:
        connected_users[request.sid] = user_id
        join_room(f"user_{user_id}")
        emit("authenticated", {"user_id": user_id})


@socketio.on("join_conversation")
def on_join(data):
    cid = data.get("conversation_id")
    if cid:
        join_room(f"conversation_{cid}")
        emit("joined", {"conversation_id": cid})


@socketio.on("send_message")
def on_send(data):
    cid = data.get("conversation_id")
    if cid:
        emit("new_message", data, room=f"conversation_{cid}", include_self=True)


@socketio.on("disconnect")
def on_disconnect():
    connected_users.pop(request.sid, None)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    socketio.run(app, host="0.0.0.0", port=port, debug=True)

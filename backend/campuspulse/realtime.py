"""Socket.IO: authenticated connections, one private room per user plus an admin room."""
from flask_socketio import SocketIO, join_room

from .auth import user_from_token

socketio = SocketIO()
ADMIN_ROOM = "admins"


def user_room(user_id: int) -> str:
    return f"user:{user_id}"


@socketio.on("connect")
def handle_connect(auth=None):
    token = auth.get("token") if isinstance(auth, dict) else None
    user = user_from_token(token) if isinstance(token, str) else None
    if user is None:
        return False  # reject the connection
    # Rooms are chosen by the server; clients cannot ask to join a room.
    join_room(user_room(user["id"]))
    if user["role"] == "admin":
        join_room(ADMIN_ROOM)
    return None


def emit_to_user(user_id: int, event: str, payload: dict) -> None:
    socketio.emit(event, payload, to=user_room(user_id))


def emit_to_admins(event: str, payload: dict) -> None:
    socketio.emit(event, payload, to=ADMIN_ROOM)

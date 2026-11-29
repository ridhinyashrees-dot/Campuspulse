"""CampusPulse development server:  python app.py"""
from campuspulse import create_app
from campuspulse.realtime import socketio

app = create_app()

if __name__ == "__main__":
    host, port = app.config["HOST"], app.config["PORT"]
    print(f"CampusPulse API running on http://{host}:{port}  (Ctrl+C to stop)")
    # Werkzeug is fine for local development; see README before deploying.
    socketio.run(app, host=host, port=port, allow_unsafe_werkzeug=True)

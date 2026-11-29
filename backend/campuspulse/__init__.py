import logging

from flask import Flask, jsonify
from werkzeug.exceptions import HTTPException

from .auth import LoginThrottle
from .config import load_config
from .db import close_db, init_schema
from .errors import ApiError
from .realtime import socketio


def create_app(overrides: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.update(load_config())
    app.config.update(overrides or {})

    if len(app.config["SECRET_KEY"] or "") < 32:
        raise RuntimeError(
            "SECRET_KEY is missing or shorter than 32 characters. "
            "Run 'python setup_env.py' inside the backend folder.")

    init_schema(app.config["DATABASE_PATH"])  # creates the database automatically
    app.teardown_appcontext(close_db)
    app.extensions["login_throttle"] = LoginThrottle()

    from .routes import admin_routes, auth_routes, complaint_routes, notification_routes
    for module in (auth_routes, complaint_routes, notification_routes, admin_routes):
        app.register_blueprint(module.bp)

    # Threading mode + simple-websocket works on Windows without eventlet/gevent.
    socketio.init_app(app, async_mode="threading",
                      cors_allowed_origins=app.config["CORS_ORIGINS"])

    @app.errorhandler(ApiError)
    def api_error(error):
        return jsonify(error=error.message, fields=error.fields), error.status

    @app.errorhandler(HTTPException)
    def http_error(error):
        message = ("Upload is too large (16 MB maximum per request)."
                   if error.code == 413 else error.description)
        return jsonify(error=message, fields={}), error.code

    @app.errorhandler(OverflowError)
    def overflow(_error):
        return jsonify(error="Resource not found.", fields={}), 404

    @app.errorhandler(Exception)
    def unexpected(error):
        logging.getLogger(__name__).exception("Unhandled error", exc_info=error)
        return jsonify(error="Something went wrong on the server.", fields={}), 500

    @app.after_request
    def security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers.setdefault("Cache-Control", "no-store")
        return response

    return app

"""
DriveWave LOOP - Flask + SQLite3 백엔드 서버
실행: python3 app.py  →  http://127.0.0.1:5055
관리자 페이지: http://127.0.0.1:5055/admin (기본 비밀번호: 환경변수 ADMIN_KEY 또는 'drivewave-admin')
"""

import os
from flask import Flask, jsonify, request, send_from_directory
import database as db

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ADMIN_KEY = os.environ.get("ADMIN_KEY", "drivewave-admin")

app = Flask(__name__)
db.init_db()


def is_valid_admin(req) -> bool:
    key = req.headers.get("X-Admin-Key", "").strip()
    return bool(key) and key == ADMIN_KEY


# ---------------------------------------------------------------------------
# 정적 프론트엔드 서빙 (index.html, style.css, app.js, admin.html)
# ---------------------------------------------------------------------------
@app.get("/")
def serve_index():
    return send_from_directory(BASE_DIR, "index.html")


@app.get("/admin")
def serve_admin():
    return send_from_directory(BASE_DIR, "admin.html")


@app.get("/style.css")
def serve_css():
    return send_from_directory(BASE_DIR, "style.css")


@app.get("/app.js")
def serve_js():
    return send_from_directory(BASE_DIR, "app.js")


# ---------------------------------------------------------------------------
# REST API
# ---------------------------------------------------------------------------
@app.get("/api/health")
def api_health():
    return jsonify({"status": "ok", "db": "sqlite3"})


@app.get("/api/bootstrap")
def api_bootstrap():
    return jsonify(
        {
            "officialCourses": db.fetch_all_official_courses(),
            "feedPosts": db.fetch_all_feed_posts(),
        }
    )


@app.post("/api/feed")
def api_create_feed():
    data = request.get_json(silent=True) or {}
    author = str(data.get("author", "")).strip()[:16]
    title = str(data.get("title", "")).strip()[:60]
    review = str(data.get("review", "")).strip()[:200]
    condition_tag = str(data.get("conditionTag", "✨ 노면 좋음")).strip()[:30]
    waypoints = data.get("waypoints") or []

    if not author or not title or not review or not isinstance(waypoints, list) or len(waypoints) == 0:
        return jsonify({"error": "필수 항목(닉네임, 코스명, 후기, 경유지)이 누락되었습니다."}), 400

    cleaned_wps = []
    for wp in waypoints[:6]:
        try:
            cleaned_wps.append(
                {
                    "name": str(wp.get("name", "")).strip()[:40],
                    "lat": float(wp.get("lat")),
                    "lng": float(wp.get("lng")),
                    "desc": str(wp.get("desc", "")).strip()[:80],
                }
            )
        except (TypeError, ValueError):
            continue

    if not cleaned_wps:
        return jsonify({"error": "유효한 경유지 좌표가 없습니다."}), 400

    post = db.create_feed_post(
        {
            "author": author,
            "deletePin": str(data.get("deletePin", "")).strip()[:8],
            "conditionTag": condition_tag,
            "title": title,
            "theme": str(data.get("theme", "sea")),
            "durationMin": max(5, min(300, int(data.get("durationMin", 40)))),
            "distanceKm": max(1, min(500, int(data.get("distanceKm", 30)))),
            "beginnerFriendly": bool(data.get("beginnerFriendly", True)),
            "lowSignals": bool(data.get("lowSignals", True)),
            "review": review,
            "waypoints": cleaned_wps,
        }
    )
    return jsonify(post), 201


@app.post("/api/courses/<item_id>/like")
def api_toggle_like(item_id: str):
    data = request.get_json(silent=True) or {}
    action = data.get("action", "like")
    delta = -1 if action == "unlike" else 1
    likes = db.update_like(item_id, delta)
    if likes is None:
        return jsonify({"error": "코스를 찾을 수 없습니다."}), 404
    return jsonify({"id": item_id, "likes": likes})


@app.post("/api/feed/<post_id>/comments")
def api_create_comment(post_id: str):
    data = request.get_json(silent=True) or {}
    author = str(data.get("author", "")).strip()[:14]
    text = str(data.get("text", "")).strip()[:120]
    if not author or not text:
        return jsonify({"error": "닉네임과 댓글 내용을 입력해 주세요."}), 400

    comment = db.create_comment(post_id, author, text)
    if comment is None:
        return jsonify({"error": "대상 게시글을 찾을 수 없습니다."}), 404
    return jsonify(comment), 201


@app.delete("/api/feed/<post_id>")
def api_delete_feed(post_id: str):
    admin = is_valid_admin(request)
    data = request.get_json(silent=True) or {}
    pin = str(data.get("pin", "")).strip()

    result = db.delete_feed_post(post_id, pin=pin, is_admin=admin)
    if result == "not_found":
        return jsonify({"error": "게시글을 찾을 수 없습니다."}), 404
    if result == "forbidden":
        return jsonify({"error": "비밀번호가 일치하지 않습니다."}), 403
    return jsonify({"deleted": True, "id": post_id})


# ---------------------------------------------------------------------------
# 관리자 전용 API (부적절한 글/댓글 비공개 및 삭제 관리)
# ---------------------------------------------------------------------------
@app.post("/api/admin/verify")
def api_admin_verify():
    if not is_valid_admin(request):
        return jsonify({"ok": False, "error": "관리자 비밀번호가 틀렸습니다."}), 403
    return jsonify({"ok": True})


@app.get("/api/admin/posts")
def api_admin_posts():
    if not is_valid_admin(request):
        return jsonify({"error": "관리자 권한이 필요합니다."}), 403
    return jsonify({"feedPosts": db.fetch_all_feed_posts(include_hidden=True)})


@app.patch("/api/admin/feed/<post_id>/visibility")
def api_admin_toggle_post_visibility(post_id: str):
    if not is_valid_admin(request):
        return jsonify({"error": "관리자 권한이 필요합니다."}), 403
    data = request.get_json(silent=True) or {}
    hidden = bool(data.get("hidden", True))
    ok = db.set_feed_post_hidden(post_id, hidden)
    if not ok:
        return jsonify({"error": "게시글을 찾을 수 없습니다."}), 404
    return jsonify({"id": post_id, "isHidden": hidden})


@app.patch("/api/admin/comments/<comment_id>/visibility")
def api_admin_toggle_comment_visibility(comment_id: str):
    if not is_valid_admin(request):
        return jsonify({"error": "관리자 권한이 필요합니다."}), 403
    data = request.get_json(silent=True) or {}
    hidden = bool(data.get("hidden", True))
    ok = db.set_comment_hidden(comment_id, hidden)
    if not ok:
        return jsonify({"error": "댓글을 찾을 수 없습니다."}), 404
    return jsonify({"id": comment_id, "isHidden": hidden})


@app.delete("/api/admin/comments/<comment_id>")
def api_admin_delete_comment(comment_id: str):
    if not is_valid_admin(request):
        return jsonify({"error": "관리자 권한이 필요합니다."}), 403
    ok = db.delete_comment(comment_id)
    if not ok:
        return jsonify({"error": "댓글을 찾을 수 없습니다."}), 404
    return jsonify({"deleted": True, "id": comment_id})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5055"))
    app.run(host="127.0.0.1", port=port, debug=True)

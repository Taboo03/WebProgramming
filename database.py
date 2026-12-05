"""
DriveWave LOOP - SQLite3 데이터베이스 레이어
- 공식 추천 코스(official_courses), 유저 공유 피드(feed_posts), 댓글(feed_comments) 관리
- 추후 PostgreSQL/Supabase로 옮길 때 이 파일만 교체하면 되도록 분리 설계
"""

import hashlib
import json
import os
import sqlite3
import time
from typing import Any, Dict, List, Optional

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("DRIVEWAVE_DB_PATH", os.path.join(BASE_DIR, "drivewave.db"))


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def hash_pin(pin: str) -> str:
    cleaned = (pin or "").strip()
    if not cleaned:
        return ""
    return hashlib.sha256(f"drivewave_salt::{cleaned}".encode("utf-8")).hexdigest()


def format_relative_time(ts_ms: int) -> str:
    diff_sec = max(0, int((time.time() * 1000 - ts_ms) / 1000))
    if diff_sec < 60:
        return "방금 전"
    if diff_sec < 3600:
        return f"{diff_sec // 60}분 전"
    if diff_sec < 86400:
        return f"{diff_sec // 3600}시간 전"
    days = diff_sec // 86400
    if days == 1:
        return "어제"
    return f"{days}일 전"


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS official_courses (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                theme TEXT NOT NULL,
                theme_label TEXT NOT NULL,
                duration_min INTEGER NOT NULL,
                distance_km INTEGER NOT NULL,
                beginner_friendly INTEGER NOT NULL DEFAULT 1,
                low_signals INTEGER NOT NULL DEFAULT 1,
                likes INTEGER NOT NULL DEFAULT 0,
                gradient TEXT NOT NULL,
                summary TEXT NOT NULL,
                specs_json TEXT NOT NULL,
                waypoints_json TEXT NOT NULL,
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS feed_posts (
                id TEXT PRIMARY KEY,
                author TEXT NOT NULL,
                delete_pin_hash TEXT NOT NULL DEFAULT '',
                condition_tag TEXT NOT NULL,
                title TEXT NOT NULL,
                theme TEXT NOT NULL,
                theme_label TEXT NOT NULL,
                duration_min INTEGER NOT NULL,
                distance_km INTEGER NOT NULL,
                beginner_friendly INTEGER NOT NULL DEFAULT 1,
                low_signals INTEGER NOT NULL DEFAULT 1,
                likes INTEGER NOT NULL DEFAULT 1,
                review TEXT NOT NULL,
                waypoints_json TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                is_hidden INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS feed_comments (
                id TEXT PRIMARY KEY,
                post_id TEXT NOT NULL,
                author TEXT NOT NULL,
                text TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                is_hidden INTEGER NOT NULL DEFAULT 0,
                FOREIGN KEY (post_id) REFERENCES feed_posts(id) ON DELETE CASCADE
            );
            """
        )

        # 기존 DB 자동 마이그레이션 (is_hidden 컬럼이 없으면 안전하게 추가)
        _ensure_column(conn, "feed_posts", "is_hidden", "INTEGER NOT NULL DEFAULT 0")
        _ensure_column(conn, "feed_comments", "is_hidden", "INTEGER NOT NULL DEFAULT 0")

        # 최초 1회 시드 데이터 삽입
        count_official = conn.execute("SELECT COUNT(*) FROM official_courses").fetchone()[0]
        if count_official == 0:
            _seed_official_courses(conn)

        count_feed = conn.execute("SELECT COUNT(*) FROM feed_posts").fetchone()[0]
        if count_feed == 0:
            _seed_feed_posts(conn)


def _ensure_column(conn: sqlite3.Connection, table: str, column: str, definition: str) -> None:
    cols = [row[1] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()]
    if column not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")


def _seed_official_courses(conn: sqlite3.Connection) -> None:
    now_ms = int(time.time() * 1000)
    courses = [
        (
            "topmeori-loop",
            "무안 톱머리해변-청계만 해안선 순환 루프",
            "sea",
            "#바다·노을 🌊",
            42,
            34,
            1,
            1,
            0,
            "linear-gradient(135deg, #0369a1 0%, #0284c7 55%, #0ea5e9 100%)",
            "목포대에서 청계오거리를 지나 톱머리 해안도로를 따라 바다 옆을 시원하게 달린 뒤 학교로 복귀하는 최단 해안 루프",
            json.dumps(["⏱️ 45분 이하", "🔰 초보 추천", "🌅 노을 명소", "🚦 신호 적음"], ensure_ascii=False),
            json.dumps(
                [
                    {"name": "청계오거리", "lat": 34.9130, "lng": 126.4170, "desc": "학교 정문 나와 1번 국도·해안 방면 진입"},
                    {"name": "무안 톱머리해수욕장", "lat": 34.9785, "lng": 126.3762, "desc": "바다 바로 옆으로 뻗은 시원한 해안선 주행"},
                    {"name": "무안 조금나루해변", "lat": 34.9982, "lng": 126.3480, "desc": "노을 뷰포인트 통과 후 청계 방면 복귀"},
                ],
                ensure_ascii=False,
            ),
            now_ms - 400000,
        ),
        (
            "mokpo-bridge-loop",
            "목포 평화광장-유달산-목포대교 심야 야경 루프",
            "night",
            "#야경·밤바리 🌉",
            52,
            46,
            0,
            0,
            0,
            "linear-gradient(135deg, #1e1b4b 0%, #312e81 55%, #1d4ed8 100%)",
            "목포대생 부동의 1위 밤바리 코스! 평화광장 바닷길과 유달산 일주도로를 지나 조명 켜진 목포대교를 건너 복귀하는 야경 루프",
            json.dumps(["🌙 야경 최상", "💡 가로등 밝음", "⛰️ 와인딩 포함"], ensure_ascii=False),
            json.dumps(
                [
                    {"name": "목포 평화광장 바닷길", "lat": 34.7955, "lng": 126.4312, "desc": "바다 분수 야경 보며 해안도로 통과"},
                    {"name": "목포 유달산 일주도로", "lat": 34.7895, "lng": 126.3780, "desc": "목포 도심과 바다가 내려다보이는 야경 산복도로"},
                    {"name": "목포대교", "lat": 34.7820, "lng": 126.3550, "desc": "주탑 조명 켜진 해상교량 횡단 후 국도1호선 복귀"},
                ],
                ensure_ascii=False,
            ),
            now_ms - 300000,
        ),
        (
            "1004-bridge-loop",
            "신안 천사대교 해상 질주 & 압해도 순환 루프",
            "sea",
            "#바다·대교 🛣️",
            75,
            65,
            1,
            1,
            0,
            "linear-gradient(135deg, #064e3b 0%, #047857 55%, #0284c7 100%)",
            "압해도를 거쳐 국내 4위 길이(7.2km) 천사대교 위를 시원하게 달리고 암태도에서 회차해 복귀하는 압도적 개방감의 루프",
            json.dumps(["🌊 바다 한가운데", "🔰 초보 추천", "🚦 신호 적음"], ensure_ascii=False),
            json.dumps(
                [
                    {"name": "신안 압해대교", "lat": 34.8465, "lng": 126.3780, "desc": "신안 방면 시원하게 뚫린 4차선 도로 진입"},
                    {"name": "신안 천사대교", "lat": 34.8640, "lng": 126.1750, "desc": "양옆이 바다인 7.2km 해상교량 하이라이트"},
                    {"name": "암태도 오도선착장", "lat": 34.8490, "lng": 126.1520, "desc": "선착장 로터리 회차 후 천사대교 재도하 및 복귀"},
                ],
                ensure_ascii=False,
            ),
            now_ms - 200000,
        ),
        (
            "yeongam-f1-loop",
            "영암호 방조제 & F1 서킷 둑길 무신호 직선 루프",
            "straight",
            "#무신호·직선 🏎️",
            44,
            48,
            1,
            1,
            0,
            "linear-gradient(135deg, #78350f 0%, #b45309 55%, #dc2626 100%)",
            "신호등과 과속방지턱에 지쳤을 때 추천! 남악을 지나 영암 F1 서킷 앞길과 영암호 방조제 직선 도로를 달리는 크루징 코스",
            json.dumps(["⏱️ 45분 이하", "🛣️ 직선 주로", "🚦 신호 거의 없음", "🔰 초보 추천"], ensure_ascii=False),
            json.dumps(
                [
                    {"name": "남악신도시 카페·DT 거리", "lat": 34.8152, "lng": 126.4632, "desc": "남악 통과 후 영암 방면으로 빠르게 진출"},
                    {"name": "영암 F1 국제자동차경주장", "lat": 34.7380, "lng": 126.4150, "desc": "넓고 한산한 직선 아스팔트 구간"},
                    {"name": "영암방조제 둑길", "lat": 34.7490, "lng": 126.3620, "desc": "바다와 호수 사이 둑길 횡단 후 청계 복귀"},
                ],
                ensure_ascii=False,
            ),
            now_ms - 100000,
        ),
    ]

    conn.executemany(
        """
        INSERT INTO official_courses (
            id, title, theme, theme_label, duration_min, distance_km,
            beginner_friendly, low_signals, likes, gradient, summary,
            specs_json, waypoints_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        courses,
    )


def _seed_feed_posts(conn: sqlite3.Connection) -> None:
    now_ms = int(time.time() * 1000)
    hour_ms = 3600 * 1000
    posts = [
        (
            "feed-baekryeon",
            "컴공22",
            hash_pin("1234"),
            "🔰 초보 무난",
            "목포대-회산백련지 30분 컷 힐링 밤바리",
            "night",
            "#야경·힐링 🌙",
            28,
            22,
            1,
            1,
            0,
            "시험 기간에 30분만 딱 바람 쐬고 오기 최고예요. 학교에서 10km도 안 떨어져 있어서 부담 없고 차도 거의 없습니다!",
            json.dumps(
                [{"name": "무안 회산백련지", "lat": 34.9389, "lng": 126.5295, "desc": "한적한 호수 외곽도로 순환"}],
                ensure_ascii=False,
            ),
            now_ms - 2 * hour_ms,
        ),
        (
            "feed-topmeori-sunset",
            "경영23",
            hash_pin("1234"),
            "🌅 노을 맛집",
            "톱머리 노을 보고 황토갯벌랜드 찍고 오는 서해안 루프",
            "sea",
            "#바다·노을 🌊",
            55,
            44,
            1,
            1,
            0,
            "기본 톱머리 코스에서 황토갯벌랜드까지 살짝 더 올라갔다 왔는데 해질녘 바다 색감이 미쳤어요. 노면도 깔끔합니다.",
            json.dumps(
                [
                    {"name": "무안 톱머리해수욕장", "lat": 34.9785, "lng": 126.3762, "desc": "서해 노을 감상 구간"},
                    {"name": "무안 황토갯벌랜드", "lat": 35.0398, "lng": 126.3645, "desc": "해제 반도 탁 트인 해안도로"},
                ],
                ensure_ascii=False,
            ),
            now_ms - 5 * hour_ms,
        ),
        (
            "feed-namak-peace",
            "전자21",
            hash_pin("1234"),
            "🌙 야경 최고",
            "남악 DT 커피 픽업 ➔ 평화광장 ➔ 갓바위 야경 루프",
            "night",
            "#야경·카페 ☕",
            45,
            36,
            1,
            0,
            0,
            "남악에서 드라이브스루로 아아 하나 픽업해서 평화광장-갓바위 돌고 오면 진짜 완벽한 저녁 루틴입니다.",
            json.dumps(
                [
                    {"name": "남악신도시 카페·DT 거리", "lat": 34.8152, "lng": 126.4632, "desc": "드라이브스루 커피 픽업"},
                    {"name": "목포 평화광장 바닷길", "lat": 34.7955, "lng": 126.4312, "desc": "바다 분수 야경"},
                    {"name": "목포 갓바위 해상보행교", "lat": 34.7928, "lng": 126.4192, "desc": "갓바위 조명 감상 후 복귀"},
                ],
                ensure_ascii=False,
            ),
            now_ms - 24 * hour_ms,
        ),
        (
            "feed-f1-cruising",
            "자동차20",
            hash_pin("1234"),
            "🚧 공사·단속 주의",
            "영암 F1 서킷 앞길 + 영암방조제 무신호 크루징",
            "straight",
            "#무신호·직선 🏎️",
            48,
            49,
            1,
            1,
            0,
            "신호등 스트레스 없이 쭉 달리기 좋은데 방조제 직선 구간 단속 카메라만 조심하세요!",
            json.dumps(
                [
                    {"name": "영암 F1 국제자동차경주장", "lat": 34.7380, "lng": 126.4150, "desc": "넓은 직선 주로"},
                    {"name": "영암방조제 둑길", "lat": 34.7490, "lng": 126.3620, "desc": "바다·호수 직선 횡단"},
                ],
                ensure_ascii=False,
            ),
            now_ms - 48 * hour_ms,
        ),
        (
            "feed-1004-ocean",
            "해양20",
            hash_pin("1234"),
            "🌫️ 안개 주의",
            "압해대교-천사대교 바다 한가운데 왕복 드라이브",
            "sea",
            "#바다·대교 🌊",
            78,
            68,
            1,
            1,
            0,
            "거리는 좀 있지만 날씨 맑은 날 천사대교 건너면 스트레스 다 풀립니다. 해무 낀 날엔 속도 줄이세요!",
            json.dumps(
                [
                    {"name": "신안 압해대교", "lat": 34.8465, "lng": 126.3780, "desc": "신안 방면 진입"},
                    {"name": "신안 천사대교", "lat": 34.8640, "lng": 126.1750, "desc": "7.2km 해상교량 질주"},
                    {"name": "암태도 오도선착장", "lat": 34.8490, "lng": 126.1520, "desc": "로터리 회차 후 복귀"},
                ],
                ensure_ascii=False,
            ),
            now_ms - 72 * hour_ms,
        ),
    ]

    conn.executemany(
        """
        INSERT INTO feed_posts (
            id, author, delete_pin_hash, condition_tag, title, theme, theme_label,
            duration_min, distance_km, beginner_friendly, low_signals, likes,
            review, waypoints_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        posts,
    )

    comments = [
        ("c1", "feed-baekryeon", "기계21", "진짜 30분 컷이라 야식 먹고 돌기 딱 좋네요!", now_ms - hour_ms),
        ("c2", "feed-topmeori-sunset", "간호22", "이번 주말에 이 코스로 가봐야겠어요 🙌", now_ms - 3 * hour_ms),
    ]
    conn.executemany(
        "INSERT INTO feed_comments (id, post_id, author, text, created_at) VALUES (?, ?, ?, ?, ?)",
        comments,
    )


def fetch_all_official_courses() -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM official_courses ORDER BY created_at ASC").fetchall()
    return [
        {
            "id": r["id"],
            "title": r["title"],
            "theme": r["theme"],
            "themeLabel": r["theme_label"],
            "durationMin": r["duration_min"],
            "distanceKm": r["distance_km"],
            "beginnerFriendly": bool(r["beginner_friendly"]),
            "lowSignals": bool(r["low_signals"]),
            "likes": r["likes"],
            "gradient": r["gradient"],
            "summary": r["summary"],
            "specs": json.loads(r["specs_json"]),
            "waypoints": json.loads(r["waypoints_json"]),
            "createdAt": r["created_at"],
        }
        for r in rows
    ]


def fetch_all_feed_posts(include_hidden: bool = False) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        if include_hidden:
            posts = conn.execute("SELECT * FROM feed_posts ORDER BY created_at DESC").fetchall()
            comments = conn.execute("SELECT * FROM feed_comments ORDER BY created_at ASC").fetchall()
        else:
            posts = conn.execute("SELECT * FROM feed_posts WHERE is_hidden = 0 ORDER BY created_at DESC").fetchall()
            comments = conn.execute("SELECT * FROM feed_comments WHERE is_hidden = 0 ORDER BY created_at ASC").fetchall()

    comments_by_post: Dict[str, List[Dict[str, Any]]] = {}
    for c in comments:
        comments_by_post.setdefault(c["post_id"], []).append(
            {
                "id": c["id"],
                "postId": c["post_id"],
                "author": c["author"],
                "text": c["text"],
                "isHidden": bool(c["is_hidden"]),
                "createdAt": c["created_at"],
                "createdAtLabel": format_relative_time(c["created_at"]),
            }
        )

    return [
        {
            "id": p["id"],
            "author": p["author"],
            "hasDeletePin": bool(p["delete_pin_hash"]),
            "isHidden": bool(p["is_hidden"]),
            "conditionTag": p["condition_tag"],
            "title": p["title"],
            "theme": p["theme"],
            "themeLabel": p["theme_label"],
            "durationMin": p["duration_min"],
            "distanceKm": p["distance_km"],
            "beginnerFriendly": bool(p["beginner_friendly"]),
            "lowSignals": bool(p["low_signals"]),
            "likes": p["likes"],
            "review": p["review"],
            "waypoints": json.loads(p["waypoints_json"]),
            "createdAt": p["created_at"],
            "createdAtLabel": format_relative_time(p["created_at"]),
            "comments": comments_by_post.get(p["id"], []),
        }
        for p in posts
    ]


def create_feed_post(payload: Dict[str, Any]) -> Dict[str, Any]:
    now_ms = int(time.time() * 1000)
    post_id = f"feed_{now_ms}"
    theme = payload.get("theme", "sea")
    theme_labels = {
        "sea": "#전망·자연",
        "night": "#야경·교량",
        "dt": "#드라이브스루",
        "straight": "#직선·여유",
    }
    theme_label = theme_labels.get(theme, "#유저추천")
    pin_hash = hash_pin(payload.get("deletePin", ""))

    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO feed_posts (
                id, author, delete_pin_hash, condition_tag, title, theme, theme_label,
                duration_min, distance_km, beginner_friendly, low_signals, likes,
                review, waypoints_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                post_id,
                payload["author"],
                pin_hash,
                payload["conditionTag"],
                payload["title"],
                theme,
                theme_label,
                int(payload["durationMin"]),
                int(payload["distanceKm"]),
                1 if payload.get("beginnerFriendly") else 0,
                1 if payload.get("lowSignals") else 0,
                1,
                payload["review"],
                json.dumps(payload["waypoints"], ensure_ascii=False),
                now_ms,
            ),
        )

    return {
        "id": post_id,
        "author": payload["author"],
        "hasDeletePin": bool(pin_hash),
        "conditionTag": payload["conditionTag"],
        "title": payload["title"],
        "theme": theme,
        "themeLabel": theme_label,
        "durationMin": int(payload["durationMin"]),
        "distanceKm": int(payload["distanceKm"]),
        "beginnerFriendly": bool(payload.get("beginnerFriendly")),
        "lowSignals": bool(payload.get("lowSignals")),
        "likes": 1,
        "review": payload["review"],
        "waypoints": payload["waypoints"],
        "createdAt": now_ms,
        "createdAtLabel": "방금 전",
        "comments": [],
    }


def update_like(item_id: str, delta: int) -> Optional[int]:
    with get_conn() as conn:
        for table in ("official_courses", "feed_posts"):
            row = conn.execute(f"SELECT likes FROM {table} WHERE id = ?", (item_id,)).fetchone()
            if row is not None:
                new_likes = max(0, row["likes"] + delta)
                conn.execute(f"UPDATE {table} SET likes = ? WHERE id = ?", (new_likes, item_id))
                return new_likes
    return None


def create_comment(post_id: str, author: str, text: str) -> Optional[Dict[str, Any]]:
    now_ms = int(time.time() * 1000)
    comment_id = f"c_{now_ms}"
    with get_conn() as conn:
        exists = conn.execute("SELECT 1 FROM feed_posts WHERE id = ?", (post_id,)).fetchone()
        if not exists:
            return None
        conn.execute(
            "INSERT INTO feed_comments (id, post_id, author, text, created_at) VALUES (?, ?, ?, ?, ?)",
            (comment_id, post_id, author, text, now_ms),
        )
    return {
        "id": comment_id,
        "postId": post_id,
        "author": author,
        "text": text,
        "createdAt": now_ms,
        "createdAtLabel": "방금 전",
    }


def delete_feed_post(post_id: str, pin: str = "", is_admin: bool = False) -> str:
    """
    Returns: 'deleted' | 'not_found' | 'forbidden'
    """
    with get_conn() as conn:
        row = conn.execute("SELECT delete_pin_hash FROM feed_posts WHERE id = ?", (post_id,)).fetchone()
        if row is None:
            return "not_found"
        if not is_admin:
            stored_hash = row["delete_pin_hash"]
            if not stored_hash or hash_pin(pin) != stored_hash:
                return "forbidden"
        conn.execute("DELETE FROM feed_posts WHERE id = ?", (post_id,))
        return "deleted"


def delete_comment(comment_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM feed_comments WHERE id = ?", (comment_id,))
        return cur.rowcount > 0


def set_feed_post_hidden(post_id: str, hidden: bool) -> bool:
    with get_conn() as conn:
        cur = conn.execute(
            "UPDATE feed_posts SET is_hidden = ? WHERE id = ?",
            (1 if hidden else 0, post_id),
        )
        return cur.rowcount > 0


def set_comment_hidden(comment_id: str, hidden: bool) -> bool:
    with get_conn() as conn:
        cur = conn.execute(
            "UPDATE feed_comments SET is_hidden = ? WHERE id = ?",
            (1 if hidden else 0, comment_id),
        )
        return cur.rowcount > 0

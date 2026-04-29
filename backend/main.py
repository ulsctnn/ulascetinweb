import os
import secrets
from datetime import datetime, timezone
from pathlib import Path
from typing import List

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from fastapi.staticfiles import StaticFiles

from .database import get_conn, init_db
from .schemas import (
    ContactCreate,
    ContactCreateResponse,
    ContactOut,
    StatusResponse,
)


def _to_utc(value) -> datetime:
    """Normalize a SQLite timestamp string (or datetime) to a tz-aware UTC datetime.

    Accepts both legacy 'YYYY-MM-DD HH:MM:SS' and the current
    'YYYY-MM-DDTHH:MM:SSZ' format. SQLite's datetime() is always UTC, so any
    naive value is interpreted as UTC.
    """
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    s = str(value).strip().replace(" ", "T")
    if s.endswith("Z"):
        s = s[:-1] + "+00:00"
    dt = datetime.fromisoformat(s)
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "admin")

app = FastAPI(title="Ulaş Çetin — Portfolio API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBasic()


@app.on_event("startup")
def _startup() -> None:
    init_db()


def require_admin(creds: HTTPBasicCredentials = Depends(security)) -> str:
    user_ok = secrets.compare_digest(creds.username, ADMIN_USERNAME)
    pass_ok = secrets.compare_digest(creds.password, ADMIN_PASSWORD)
    if not (user_ok and pass_ok):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Basic"},
        )
    return creds.username


# -------- Public API --------

@app.post("/api/contact", response_model=ContactCreateResponse)
def submit_contact(payload: ContactCreate) -> ContactCreateResponse:
    with get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO contact_messages (name, email, subject, message)
            VALUES (?, ?, ?, ?)
            """,
            (payload.name.strip(), payload.email, (payload.subject or "").strip() or None, payload.message.strip()),
        )
        conn.commit()
        return ContactCreateResponse(ok=True, id=cur.lastrowid)


@app.get("/api/health")
def health() -> dict:
    return {"ok": True}


# -------- Admin API --------

@app.get("/api/admin/messages", response_model=List[ContactOut])
def list_messages(_: str = Depends(require_admin)) -> List[ContactOut]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, name, email, subject, message, created_at, is_read "
            "FROM contact_messages ORDER BY id DESC"
        ).fetchall()
        return [
            ContactOut(
                id=row["id"],
                name=row["name"],
                email=row["email"],
                subject=row["subject"],
                message=row["message"],
                created_at=_to_utc(row["created_at"]),
                is_read=bool(row["is_read"]),
            )
            for row in rows
        ]


@app.post("/api/admin/messages/{message_id}/read", response_model=StatusResponse)
def mark_read(message_id: int, _: str = Depends(require_admin)) -> StatusResponse:
    with get_conn() as conn:
        cur = conn.execute(
            "UPDATE contact_messages SET is_read = 1 WHERE id = ?", (message_id,)
        )
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Message not found")
        return StatusResponse(ok=True)


@app.delete("/api/admin/messages/{message_id}", response_model=StatusResponse)
def delete_message(message_id: int, _: str = Depends(require_admin)) -> StatusResponse:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM contact_messages WHERE id = ?", (message_id,))
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Message not found")
        return StatusResponse(ok=True)


# -------- Static frontend --------

if FRONTEND_DIR.exists():
    app.mount("/css", StaticFiles(directory=FRONTEND_DIR / "css"), name="css")
    app.mount("/js", StaticFiles(directory=FRONTEND_DIR / "js"), name="js")

    assets_dir = FRONTEND_DIR / "assets"
    assets_dir.mkdir(exist_ok=True)
    app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/", include_in_schema=False)
    def serve_index() -> FileResponse:
        return FileResponse(FRONTEND_DIR / "index.html")

    @app.get("/admin", include_in_schema=False)
    def serve_admin() -> FileResponse:
        return FileResponse(FRONTEND_DIR / "admin.html")

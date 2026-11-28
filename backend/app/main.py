from pathlib import Path
from uuid import UUID

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine
from . import models  # noqa: F401
from .services import get_state

Base.metadata.create_all(bind=engine)
app = FastAPI(title="VuoroFlow")


def db_session():
    with SessionLocal() as db:
        yield db


def demo_session(x_demo_session: str | None = Header(default=None)):
    try:
        if not x_demo_session or len(x_demo_session) > 36:
            raise ValueError
        return str(UUID(x_demo_session))
    except ValueError:
        raise HTTPException(status_code=422, detail="Virheellinen demosession tunniste.")


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/demo")
def demo(session_id: str = Depends(demo_session), db: Session = Depends(db_session)):
    return get_state(db, session_id)


dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if dist.exists():
    app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

    @app.get("/{path:path}")
    def frontend(path: str):
        return FileResponse(dist / "index.html")

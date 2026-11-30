from pathlib import Path
from uuid import UUID

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine
from . import models  # noqa: F401
from .services import assign_standby, assign_task, candidate_list, check_standby, escalate_task, get_state, mark_absent, mutate

Base.metadata.create_all(bind=engine)
app = FastAPI(title="VuoroFlow")


@app.exception_handler(RequestValidationError)
def validation_error(_: Request, __: RequestValidationError):
    return JSONResponse(status_code=422, content={"detail": "Pyynnön tiedot ovat virheelliset."})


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


class EmployeeInput(BaseModel):
    employee_id: str = Field(min_length=2, max_length=20)


class EscalationInput(BaseModel):
    note: str = Field(min_length=3, max_length=200)


@app.post("/api/demo/absences")
def absence(body: EmployeeInput, session_id: str = Depends(demo_session), db: Session = Depends(db_session)):
    return mutate(db, session_id, lambda state: mark_absent(state, body.employee_id))


@app.get("/api/demo/tasks/{task_id}/candidates")
def candidates(task_id: str, session_id: str = Depends(demo_session), db: Session = Depends(db_session)):
    return candidate_list(get_state(db, session_id), task_id)


@app.post("/api/demo/tasks/{task_id}/assign")
def assignment(task_id: str, body: EmployeeInput, session_id: str = Depends(demo_session), db: Session = Depends(db_session)):
    return mutate(db, session_id, lambda state: assign_task(state, task_id, body.employee_id))


@app.post("/api/demo/tasks/{task_id}/escalate")
def escalation(task_id: str, body: EscalationInput, session_id: str = Depends(demo_session), db: Session = Depends(db_session)):
    return mutate(db, session_id, lambda state: escalate_task(state, task_id, body.note))


@app.post("/api/demo/tasks/{task_id}/standby/check")
def standby_check(task_id: str, session_id: str = Depends(demo_session), db: Session = Depends(db_session)):
    return mutate(db, session_id, lambda state: check_standby(state, task_id))


@app.post("/api/demo/tasks/{task_id}/standby/assign")
def standby_assignment(task_id: str, body: EmployeeInput, session_id: str = Depends(demo_session), db: Session = Depends(db_session)):
    return mutate(db, session_id, lambda state: assign_standby(state, task_id, body.employee_id))


@app.post("/api/demo/reset")
def reset(session_id: str = Depends(demo_session), db: Session = Depends(db_session)):
    from .seed import initial_state
    return mutate(db, session_id, lambda _: initial_state())


dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if dist.exists():
    app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

    @app.get("/{path:path}")
    def frontend(path: str):
        return FileResponse(dist / "index.html")

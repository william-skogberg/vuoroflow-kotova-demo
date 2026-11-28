import json

from sqlalchemy.exc import IntegrityError

from .models import DemoSession
from .seed import initial_state


def stats(state):
    tasks = state["tasks"]
    assigned = sum(bool(task["assigned_to"]) and not task["escalated"] for task in tasks)
    escalated = sum(task["escalated"] for task in tasks)
    total = len(tasks)
    return {"total": total, "assigned": assigned, "open": total - assigned - escalated,
            "escalated": escalated, "coverage": round(100 * assigned / total) if total else 100,
            "present": sum(not employee["absent"] for employee in state["employees"])}


def get_state(db, session_id):
    record = db.get(DemoSession, session_id)
    if record is None:
        record = DemoSession(id=session_id, state_json=json.dumps(initial_state(), ensure_ascii=False))
        db.add(record)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            record = db.get(DemoSession, session_id)
    state = json.loads(record.state_json)
    return {**state, "stats": stats(state)}

import json
from copy import deepcopy
from uuid import uuid4

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import DemoSession
from app.seed import initial_state
from app.services import assign_standby, assign_task, check_standby, escalate_task, mark_absent, normalize_state, stats


def headers():
    return {"X-Demo-Session": str(uuid4())}


def escalated_state():
    state = mark_absent(initial_state(), "e1")
    state = assign_task(state, "t1", "e2")
    return escalate_task(state, "t2", "Sopivaa sijaista ei löydy.")


def test_full_standby_resolution_is_explicit_session_scoped_and_resettable():
    client = TestClient(app)
    first, other = headers(), headers()
    client.get("/api/demo", headers=other)
    assert client.post("/api/demo/tasks/t2/standby/check", headers=first).status_code == 409
    assert client.post("/api/demo/tasks/t2/standby/assign", headers=first, json={"employee_id": "e7"}).status_code == 409
    client.post("/api/demo/absences", headers=first, json={"employee_id": "e1"})
    assert client.get("/api/demo/tasks/t2/candidates", headers=first).json()["eligible"] == []
    assert client.post("/api/demo/tasks/t2/assign", headers=first, json={"employee_id": "e7"}).status_code == 409
    client.post("/api/demo/tasks/t1/assign", headers=first, json={"employee_id": "e2"})
    escalated = client.post("/api/demo/tasks/t2/escalate", headers=first, json={"note": "Sopivaa sijaista ei löydy."})
    assert escalated.json()["stats"]["coverage"] == 86
    assert escalated.json()["standby"]["status"] == "unchecked"
    assert client.post("/api/demo/tasks/t2/standby/assign", headers=first, json={"employee_id": "e7"}).status_code == 409
    checked = client.post("/api/demo/tasks/t2/standby/check", headers=first)
    assert checked.status_code == 200
    assert checked.json()["standby"] == {"employee_id": "e7", "status": "available"}
    assert checked.json()["stats"]["coverage"] == 86
    assert "_standby_available" not in checked.json()
    assert checked.json()["events"][-1]["title"] == "Varahenkilön saatavuus tarkistettu"
    assert client.get("/api/demo", headers=first).json()["standby"]["status"] == "available"
    assert client.post("/api/demo/tasks/t2/standby/check", headers=first).status_code == 409
    assert client.post("/api/demo/tasks/t2/assign", headers=first, json={"employee_id": "e7"}).status_code == 409
    assert client.post("/api/demo/tasks/t2/standby/assign", headers=first, json={"employee_id": "e2"}).status_code == 409
    resolved = client.post("/api/demo/tasks/t2/standby/assign", headers=first, json={"employee_id": "e7"})
    assert resolved.status_code == 200
    assert resolved.json()["stats"]["coverage"] == 100
    assert resolved.json()["stats"]["assigned"] == 7
    assert resolved.json()["stats"]["escalated"] == 0
    assert resolved.json()["stats"]["open"] == 0
    task = next(task for task in resolved.json()["tasks"] if task["id"] == "t2")
    assert task["assigned_to"] == "e7" and not task["escalated"]
    assert resolved.json()["events"][-1]["title"] == "Varahenkilö vahvistettu: Sara Lehto"
    assert client.get("/api/demo", headers=first).json()["tasks"] == resolved.json()["tasks"]
    assert client.post("/api/demo/tasks/t2/standby/assign", headers=first, json={"employee_id": "e7"}).status_code == 409
    assert client.get("/api/demo", headers=other).json()["stats"]["coverage"] == 100
    reset = client.post("/api/demo/reset", headers=first).json()
    assert reset["standby"]["status"] == "unchecked"
    assert reset["stats"]["coverage"] == 100 and len(reset["events"]) == 1


def test_unavailable_standby_stays_escalated_and_uncovered():
    client, session = TestClient(app), headers()
    client.post("/api/demo/absences", headers=session, json={"employee_id": "e1"})
    client.post("/api/demo/tasks/t1/assign", headers=session, json={"employee_id": "e2"})
    client.post("/api/demo/tasks/t2/escalate", headers=session, json={"note": "Sopivaa sijaista ei löydy."})
    with SessionLocal() as db:
        record = db.get(DemoSession, session["X-Demo-Session"])
        state = json.loads(record.state_json)
        state["_standby_available"] = False
        record.state_json = json.dumps(state, ensure_ascii=False)
        db.commit()
    checked = client.post("/api/demo/tasks/t2/standby/check", headers=session)
    assert checked.json()["standby"]["status"] == "unavailable"
    assert checked.json()["stats"]["coverage"] == 86
    assert client.post("/api/demo/tasks/t2/standby/assign", headers=session, json={"employee_id": "e7"}).status_code == 409
    persisted = client.get("/api/demo", headers=session).json()
    assert persisted["stats"]["escalated"] == 1
    assert next(task for task in persisted["tasks"] if task["id"] == "t2")["assigned_to"] is None
    assert len(persisted["events"]) == 5


@pytest.mark.parametrize("mutation", [
    lambda state: state["employees"][-1].update(absent=True),
    lambda state: state["employees"][-1].update(skills=[]),
    lambda state: state["employees"][-1].update(shift_end="13:00"),
    lambda state: state["tasks"][2].update(start="12:50", end="13:10", assigned_to="e7"),
    lambda state: state.update(_standby_available=False),
])
def test_assignment_rechecks_absence_skill_shift_conflict_and_availability(mutation):
    state = check_standby(escalated_state(), "t2")
    mutation(state)
    with pytest.raises(HTTPException) as exc:
        assign_standby(state, "t2", "e7")
    assert exc.value.status_code == 409
    assert stats(state)["coverage"] == 86


def test_check_rejects_ineligible_staff_and_invalid_task_status():
    state = escalated_state()
    state["employees"][-1]["skills"] = []
    checked = check_standby(state, "t2")
    assert checked["standby"]["status"] == "unavailable"
    assert checked["tasks"][1]["escalated"]
    with pytest.raises(HTTPException) as exc:
        check_standby(initial_state(), "t2")
    assert exc.value.status_code == 409
    with pytest.raises(HTTPException) as exc:
        check_standby(escalated_state(), "missing")
    assert exc.value.status_code == 404


def test_old_session_state_gets_standby_without_losing_progress():
    old = escalated_state()
    old["employees"] = [employee for employee in old["employees"] if employee["id"] != "e7"]
    old.pop("standby")
    old.pop("_standby_available")
    upgraded = normalize_state(deepcopy(old))
    assert upgraded["standby"]["status"] == "unchecked"
    assert upgraded["employees"][-1]["name"] == "Sara Lehto"
    assert upgraded["tasks"][1]["escalated"]
    assert stats(upgraded)["coverage"] == 86

    session = headers()
    with SessionLocal() as db:
        db.add(DemoSession(id=session["X-Demo-Session"], state_json=json.dumps(old, ensure_ascii=False)))
        db.commit()
    client = TestClient(app)
    loaded = client.get("/api/demo", headers=session).json()
    assert loaded["standby"]["status"] == "unchecked"
    assert loaded["stats"]["coverage"] == 86
    assert client.post("/api/demo/tasks/t2/standby/check", headers=session).json()["standby"]["status"] == "available"

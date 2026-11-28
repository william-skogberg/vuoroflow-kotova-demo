from uuid import uuid4
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from fastapi.testclient import TestClient

from app.main import app
from app.seed import initial_state
from app.services import candidate_list, evaluate_candidate, mark_absent, minutes, travel_buffer


def session():
    return {"X-Demo-Session": str(uuid4())}


def test_domain_rules_match_reference():
    state = mark_absent(initial_state(), "e1")
    assert [task["id"] for task in state["tasks"] if task["assigned_to"] is None] == ["t1", "t2"]
    assert [entry["employee"]["id"] for entry in candidate_list(state, "t1")["eligible"]] == ["e2", "e3"]
    assert candidate_list(state, "t2")["eligible"] == []
    assert minutes("08:30") == 510
    assert travel_buffer("Pasila", "Pasila") == 10
    assert travel_buffer("Pasila", "Kallio") == 20
    e2 = next(employee for employee in state["employees"] if employee["id"] == "e2")
    conflicting = {**state["tasks"][0], "start": "10:30", "end": "10:45", "zone": "Kallio"}
    assert evaluate_candidate(state, conflicting, e2)[0] is False


def test_full_api_journey_and_isolation():
    client = TestClient(app)
    a, b = session(), session()
    assert client.get("/api/demo", headers=a).json()["stats"]["coverage"] == 100
    assert client.get("/api/demo", headers=b).json()["stats"]["coverage"] == 100

    absent = client.post("/api/demo/absences", headers=a, json={"employee_id": "e1"})
    assert absent.status_code == 200
    assert absent.json()["stats"]["coverage"] == 71
    assert absent.json()["stats"]["open"] == 2
    assert len(absent.json()["events"]) == 2
    duplicate = client.post("/api/demo/absences", headers=a, json={"employee_id": "e1"})
    assert duplicate.status_code == 409
    assert len(client.get("/api/demo", headers=a).json()["events"]) == 2

    kide = client.get("/api/demo/tasks/t1/candidates", headers=a)
    puro = client.get("/api/demo/tasks/t2/candidates", headers=a)
    assert [item["employee"]["id"] for item in kide.json()["eligible"]] == ["e2", "e3"]
    assert puro.json()["eligible"] == []

    for task_id, employee_id in [("t1", "e4"), ("t1", "e1"), ("t2", "e2")]:
        response = client.post(f"/api/demo/tasks/{task_id}/assign", headers=a, json={"employee_id": employee_id})
        assert response.status_code == 409
    assert client.get("/api/demo", headers=a).json()["stats"]["open"] == 2

    assigned = client.post("/api/demo/tasks/t1/assign", headers=a, json={"employee_id": "e2"})
    assert assigned.status_code == 200
    assert assigned.json()["stats"]["coverage"] == 86
    assert client.post("/api/demo/tasks/t1/assign", headers=a, json={"employee_id": "e3"}).status_code == 409
    assert next(task for task in client.get("/api/demo", headers=a).json()["tasks"] if task["id"] == "t1")["assigned_to"] == "e2"

    escalated = client.post("/api/demo/tasks/t2/escalate", headers=a, json={"note": "Sijaista ei löydy."})
    assert escalated.status_code == 200
    assert escalated.json()["stats"] == {"total": 7, "assigned": 6, "open": 0, "escalated": 1, "coverage": 86, "present": 5}
    assert client.post("/api/demo/tasks/t2/escalate", headers=a, json={"note": "Uudelleen."}).status_code == 409
    assert client.post("/api/demo/tasks/t2/assign", headers=a, json={"employee_id": "e2"}).status_code == 409
    assert len(client.get("/api/demo", headers=a).json()["events"]) == 4

    assert client.get("/api/demo", headers=b).json()["stats"]["coverage"] == 100
    assert client.post("/api/demo/reset", headers=a).json()["stats"]["coverage"] == 100
    assert len(client.get("/api/demo", headers=a).json()["events"]) == 1
    assert client.get("/api/demo", headers=b).json()["stats"]["coverage"] == 100


def test_missing_resources_and_malformed_input():
    client, headers = TestClient(app), session()
    assert client.get("/api/demo/tasks/nope/candidates", headers=headers).status_code == 404
    assert client.post("/api/demo/absences", headers=headers, json={"employee_id": "nope"}).status_code == 404
    invalid = client.post("/api/demo/tasks/t1/escalate", headers=headers, json={"note": "ok"})
    assert invalid.status_code == 422
    assert invalid.json()["detail"] == "Pyynnön tiedot ovat virheelliset."


def test_simultaneous_assignment_has_one_winner():
    headers = session()
    client = TestClient(app)
    assert client.post("/api/demo/absences", headers=headers, json={"employee_id": "e1"}).status_code == 200
    barrier = Barrier(2)

    def assign(employee_id):
        barrier.wait()
        return TestClient(app).post("/api/demo/tasks/t1/assign", headers=headers, json={"employee_id": employee_id}).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(assign, ["e2", "e3"]))
    assert sorted(results) == [200, 409]
    state = client.get("/api/demo", headers=headers).json()
    assert state["stats"]["coverage"] == 86
    assert len(state["events"]) == 3

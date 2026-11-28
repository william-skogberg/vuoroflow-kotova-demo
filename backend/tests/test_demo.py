from uuid import uuid4

from fastapi.testclient import TestClient

from app.main import app


def test_seed_and_session_isolation():
    client = TestClient(app)
    first, second = str(uuid4()), str(uuid4())
    a = client.get("/api/demo", headers={"X-Demo-Session": first})
    b = client.get("/api/demo", headers={"X-Demo-Session": second})
    assert a.status_code == b.status_code == 200
    assert a.json()["stats"] == {"total": 7, "assigned": 7, "open": 0, "escalated": 0, "coverage": 100, "present": 6}
    assert [task["id"] for task in a.json()["tasks"]] == [f"t{i}" for i in range(1, 8)]
    assert a.json()["date"] == "2026-11-30"
    assert b.json() == a.json()


def test_invalid_session_is_finnish_error():
    response = TestClient(app).get("/api/demo", headers={"X-Demo-Session": "oops"})
    assert response.status_code == 422
    assert "Virheellinen" in response.json()["detail"]

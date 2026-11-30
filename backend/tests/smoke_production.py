"""Check the one-origin production routes after the frontend build."""

from pathlib import Path

from fastapi.testclient import TestClient

from app.main import app


dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
assert (dist / "index.html").is_file(), "Frontend production build is missing"

client = TestClient(app)
assert client.get("/api/health").json() == {"status": "ok"}
assert client.get("/").status_code == 200

assets = list((dist / "assets").glob("*.js"))
assert assets, "Frontend JavaScript bundle is missing"
assert client.get(f"/assets/{assets[0].name}").status_code == 200

# VuoroFlow implementation plan

## Architecture

React loads a browser UUID from localStorage and sends it as `X-Demo-Session` on every API request. FastAPI validates the identifier, then reads or seeds a session-scoped SQLite record through SQLAlchemy. The backend computes KPIs and later owns all assignment rules. Vite proxies `/api` in development; the production container serves the built UI and API from one origin.

## Slices

1. **Working scaffold:** deterministic employees and visits, session isolation, `GET /api/demo`, Finnish dashboard fetching the API, initial API tests. Pass: 7/7 visits and 100% coverage; distinct IDs have separate rows; frontend builds.
2. **Transactional workflow:** absence, candidate evaluation, validated assignment, escalation and reset. Pass: 71% after absence, 86% after Mika, Puro escalated and uncovered; invalid and duplicate mutations tested.
3. **Supervisor UI:** responsive list, detail panel, candidate reasons, action feedback, filters and event history. Pass: keyboard and mobile checks, no untranslated user-facing copy.
4. **Delivery:** Playwright flow, CI, Docker, Finnish quickstart and deployment notes. Pass: backend tests, frontend build and browser journey; one-origin container responds to UI and API.

The fixture is fictional and fixed to 2026-11-30. Travel buffers are simplified assumptions: 10 minutes within one zone and 20 minutes across zones.

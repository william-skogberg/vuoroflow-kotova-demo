# VuoroFlow — Kotova Full-Stack Recruitment Demo

**Status:** implementation specification (not an already built or deployed full-stack application)  
**Target:** a polished browser-accessible Finnish-language demo and public source repository  
**Exercise:** *Minidemo siivousvuorojen toiminnanohjaukseen*  
**Scenario date:** Monday, **2026-11-30** (fixed and repeatable)

## 1. Problem, user and intended outcome

A cleaning-company supervisor must react to a last-minute employee absence. They need to know which visits are uncovered, find a suitable replacement without making an invalid assignment, and escalate any visit that cannot be covered safely.

**One complete user journey:**

1. Open the day's dashboard: 7 cleaning visits are assigned to 6 fictional employees.
2. Click **Simuloi sairauspoissaolo** for **Aino Laine**. Two visits become unassigned.
3. Select **Kide-toimisto, 08:00–10:00**; see qualified replacement candidates and the reasons other employees are unavailable.
4. Assign **Mika Korpi**. The visit becomes assigned and the coverage metric updates.
5. Select **Puro-laboratorio, 13:00–14:30**; no available employee has the required specialist skill.
6. Click **Eskaloi työnjohdolle**. The visit stays uncovered and becomes marked as escalated with a visible audit event.
7. After escalation, explicitly check the qualified standby employee Sara Lehto's availability. This is a deterministic backend demo simulation, with no real notification or integration. Until the check, Sara is not an ordinary replacement candidate.
8. If Sara is available, the supervisor confirms her assignment to Puro-laboratorio. The server revalidates skill, availability, shift, travel-buffer conflicts and escalated task state, then clears the escalation. The final state is **7/7 = 100% coverage**; the prior **6/7 = 86%** escalated state remains a valid intermediate result.
9. Refresh the browser: the demo session retains its state. Click **Palauta demo** to reset this session to its initial state.

All UI copy, validation messages and public documentation intended for Kotova should be in **Finnish**; internal code comments, tests and architecture docs may be in English.

## 2. MVP requirements (P0: all mandatory)

- **Functional, responsive dashboard:** today's visits, status badges, employee assignments, filters, 4 useful KPIs (total, assigned coverage, open, escalated) and clear event history.
- **Real frontend ↔ API ↔ database flow:** state is retrieved from and mutated through the backend. Do not fake the workflow in React with local-only state.
- **Absence flow:** marking a worker absent releases only that worker's assigned visits and writes an audit event; a repeated absence must not create duplicate events.
- **Candidate selection:** deterministic explanation of eligible and ineligible employees. Enforce the same checks on the backend when assigning; the UI must not bypass validation.
- **Assignment flow:** select a valid replacement, persist the change and update KPI values and event history. Reject invalid, already-assigned or escalated tasks.
- **Exception handling:** when a visit has no suitable replacement, allow explicit escalation. An escalated visit remains uncovered; never count it as covered.
- **Demo isolation:** each new browser must receive a separate anonymous demo session. Different visitors should not overwrite each other's progress. Store a random UUID in the browser (e.g., localStorage) and send it to the API in an `X-Demo-Session` header. It is a *non-secret demo identifier*, not authentication. Auto-seed unknown sessions. Reset affects only the current session.
- **Demo-only data:** all employees, clients and locations fictional. No real personal details, credentials, client information, APIs, email or company system connections.
- **Finnish UX:** informative loading states, Finnish toast/errors, safe disabled states, keyboard accessibility, mobile layout and legible contrast.
- **Easy local startup:** documented steps, checked-in example env configuration, reproducible sample data, and one straightforward way to run frontend + API locally.
- **Automated checks:** unit and API integration tests plus one browser E2E covering the full sequence.
- **Deployability:** one public demo URL serving the frontend and functioning API; one public GitHub repo URL with the full code and clear README. Avoid committing secrets.

## 3. Suggested technology and project structure

- Frontend: **React + TypeScript + Vite**.
- Styling: **Tailwind CSS** and optionally shadcn/ui components. Prefer polished, accessible, consistent components over many dependencies.
- Backend: **Python + FastAPI**, Pydantic request/response schemas and service-layer business logic.
- Database: **SQLAlchemy** with **SQLite** locally. Support `DATABASE_URL` so PostgreSQL can be used for deployments requiring durable persistence. Use demo-session-scoped tables for employees, tasks and events, or a clearly documented JSON state record per session if faster and adequately tested. No cloud database connection is required for local demo.
- Testing: **pytest** for backend + integration; **Vitest** for any nontrivial frontend logic; **Playwright** for browser end-to-end.
- Delivery: Docker multi-stage build recommended to build the React frontend and serve compiled assets through FastAPI from one origin, with API at `/api/*`. During development Vite can proxy `/api` to FastAPI.
- CI: GitHub Actions checks for frontend build/typecheck, backend tests, and (if practical in CI) Playwright smoke test.

Suggested tree (adapt if there is a simpler maintainable organization):

```text
vuoroflow/
├── AGENTS.md
├── PROJECT_SPEC.md
├── README.md
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── database.py
│   │   ├── seed.py
│   │   ├── services.py
│   │   └── routes.py
│   └── tests/
├── e2e/
├── .github/workflows/ci.yml
├── Dockerfile
├── .env.example
└── reference-original/       # Reference only: old static demo, NOT production code
```

## 4. Data and scenario — preserve these observable results

The previous browser-only demo is provided under `reference-original/`. Read `src/data.mjs`, `src/logic.mjs` and `tests/logic.test.mjs` before implementing. Reuse the *scenario and tested rules*, not the old approach of maintaining all business logic in the client. The older HTML/CSS and `design-reference.png` are **inspiration**, not implementation or an approval to simply embed a static page.

Baseline fixture:

- 6 fictional workers, 7 fictional cleaning visits, all initially assigned: **7/7 = 100% coverage**.
- Absence of `e1` (Aino Laine) opens `t1` and `t2`: **5/7 = 71% coverage**, 2 open.
- `t1`: Kide-toimisto, Pasila, 08:00–10:00, requires `perus`. `e2` (Mika Korpi) and `e3` (Veera Saarinen) are suitable in the baseline absence state.
- `t2`: Puro-laboratorio, Kallio, 13:00–14:30, requires `erikois`. **No suitable replacement** in the baseline absence state.
- Assign `t1` to `e2`: **6/7 = 86% coverage**, 1 open.
- Escalate `t2`: still **6/7 = 86% coverage**, 0 open, 1 escalated (not 'all visits covered').
- The seventh fictional worker, Sara Lehto, is an unassigned standby employee trained in `erikois`, with a shift covering `t2`. She is excluded from ordinary candidate search and assignment until the explicit standby workflow. Checking her availability is a backend simulation, and the supervisor must separately confirm the assignment.
- Confirm Sara for escalated `t2`: **7/7 = 100% coverage**, 0 open, 0 escalated. If she is unavailable or any validation fails, `t2` stays escalated and uncovered.

Do not add randomness that makes the main demo scenario unpredictable. A visually compelling progress indicator may guide the evaluator through the steps, but the normal dashboard should remain usable.

## 5. Eligibility and exception rules

Apply rules on the **server**, in this order, with reasons visible to the supervisor:

1. Employee exists, visit exists, and employee is not absent.
2. Employee possesses the visit's required skill (`perus` or `erikois`).
3. Visit fits inside employee's shift window.
4. No overlap with other assigned visits, including a **simplified travel buffer of 10 min for the same zone and 20 min between zones**. These are fictional assumptions, not real routing data.
5. Rank eligible candidates deterministically using same-zone convenience and estimated existing workload; expose an explanation instead of implying AI or optimal global routing.

Business invariants:

- Reject assignment of an already assigned, escalated or nonexistent visit.
- Reject unauthorized skill, overlap, travel-time or shift violations even if a client directly invokes the API.
- Reject a second absence for the same employee without duplicate state changes.
- Avoid double assignment under simultaneous requests: mutation must check current state and commit atomically (use transaction and appropriate serialization/version checks).
- Escalation must be explicitly triggered, auditable, idempotent or safely conflict-handled, and remain visibly unresolved.
- A standby availability check and confirmed escalated-task assignment are separate, auditable, session-scoped transactions. An unsuccessful check or assignment never improves coverage.
- KPI 'coverage' always means **assigned / total**, rounded to a whole percentage.

## 6. Example API contract

Adjust precise routes if necessary, but document the actual API and keep client/server aligned.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | service readiness |
| GET | `/api/demo` | load or auto-seed this anonymous session; return workers, visits, events, KPIs |
| POST | `/api/demo/absences` | `{ "employee_id": "e1" }`: mark absence and unassign relevant visits |
| GET | `/api/demo/tasks/{task_id}/candidates` | ranked eligible candidates plus ineligible and reasons |
| POST | `/api/demo/tasks/{task_id}/assign` | `{ "employee_id": "e2" }`: validate, save, emit event |
| POST | `/api/demo/tasks/{task_id}/escalate` | `{ "note": "Sijaista ei löydy" }`: escalate uncovered visit |
| POST | `/api/demo/reset` | re-seed **only** current anonymous demo session |

Use `404` for missing resources, `409` for invalid state transitions, `422` for malformed input, and understandable Finnish error bodies. All responses must be JSON except the built frontend. In development, set up proxying; in deployment, serve UI and API from one origin.

Session IDs are demo-scoped identifiers, not security tokens; do not claim this creates real authentication. Unknown/invalid IDs must not crash the demo. Bound input size and session growth where sensible.

## 7. Visual design / interaction

- Audience: a busy supervisor looking for the next action, not a technical developer.
- Visual tone: **premium Scandinavian SaaS**, light background, warm-neutral panels, dark navy text, restrained teal/green accents, amber warning and red escalation. Clean spacing, subtle shadows, modern typography.
- Desktop: sidebar or compact top navigation; primary action and overview at top; task list/timeline and candidate details as clear primary content; small activity feed.
- Mobile: no clipped content, keyboard-operable controls, stacked task details and accessible dialogs.
- Make the demo walkthrough discoverable, e.g., a 3-step scenario card. Never force users to follow only one route if they want to inspect data.
- Give a specific reason for unavailable replacements instead of a bare 'unavailable' label.
- Don't pretend travel buffers are live GPS or that the ranking is AI-based.
- Avoid marketing-style screenshots pretending to be product results. Use actual UI screenshots after building.

## 8. Acceptance tests and definition of done

**Backend:**

- [ ] Initial state: 7 assigned / 7 total; 100% coverage.
- [ ] Absence `e1`: only `t1` and `t2` become open; 71% coverage.
- [ ] Candidate list for `t1` includes `e2`,`e3`; `t2` has no eligible candidates.
- [ ] Assign `e2` to `t1`: 86% coverage; event saved; refresh keeps assignment.
- [ ] Escalate `t2`: 1 escalated; coverage remains 86%; clear unresolved label.
- [ ] Invalid assignment (wrong skill, overlap, absent employee, already covered) yields 409 without state change.
- [ ] Repeated absence/escalation cannot duplicate events.
- [ ] Reset returns baseline for current session only.
- [ ] Two different demo session IDs stay isolated.
- [ ] Date and simplified travel assumptions are correct and documented.

**Frontend:**

- [ ] Browser E2E passes: reset → absence → assign → escalate → refresh → reset.
- [ ] No fatal console errors / broken network requests.
- [ ] Desktop and mobile usability checked through Playwright MCP or screenshots.
- [ ] Buttons have meaningful disabled/loading states; failures are visible.
- [ ] UI copy is Finnish; no broken placeholder content.

**Delivery:**

- [ ] `README.md` has short Finnish problem statement, architecture, trade-offs, test evidence, known limitations and exact start commands.
- [ ] Git history shows sensible implementation steps; CI passes; no secrets committed.
- [ ] Deployed site is manually verified from a clean browser/session; API works.
- [ ] Final submission includes demo URL, repository URL and concise Finnish explanation.

## 9. Constraints and deliberate non-goals

**Do not build in MVP:** real scheduling integration, SMS/email notifications, payroll, maps, geocoding, user management or login, an LLM integration, real personnel data, advanced legal shift rules, complex routing, drag-and-drop calendar, multiple dates or multiple tenants beyond demo-session isolation. Avoid overbuilding.

**Hosting trade-off:** Render's default app filesystem is ephemeral. Plain SQLite written in a web-service container may reset when the instance restarts or redeploys. Since this is a fictional, resettable demo, that can be acceptable *only if documented*, with a fresh anonymous session seeded automatically. If reliable persistence across service restarts is a hard requirement, use a configured PostgreSQL database or persistent disk instead. Do not represent ephemeral SQLite as durable production storage.

Prefer a complete end-to-end vertical slice over unfinished optional features. Do not promise the recruiter that the app includes functionality which is only mocked.

## 10. Implementation order & safe Git practice

1. Establish repo, architecture and commands; get backend seed + `/api/demo` responding; make frontend boot against it. Commit e.g. `chore: scaffold fullstack VuoroFlow demo`.
2. Add absence + candidates + assignment + escalation domain rules with unit/API tests. Commit e.g. `feat: implement absence and replacement workflow`.
3. Build/finish polished Finnish dashboard, state views, error UX and mobile layout. Commit e.g. `feat: build responsive supervisor dashboard`.
4. Add reset/session isolation, Playwright flow, CI, Docker/deployment configuration and docs. Commit e.g. `test: cover full scenario and prepare deployment`.
5. Review diff, run full checks, push to a **new repo only** (if authenticated), then deploy when hosting is configured. Do not force-push, overwrite existing projects or commit secrets.

Aim for small understandable commits; each major feature should compile/run before moving forward.

## 11. Submission description template (Finnish; fill after verification)

> Toteutin VuoroFlow-minidemon siivousyrityksen äkillisten poissaolojen hallintaan. Työnjohtaja näkee vapautuneet työtehtävät, saa perustellut sijaisvaihtoehdot ja voi käsitellä tilanteen, jossa sopivaa sijaista ei löydy, eskaloimalla tehtävän. Käyttöliittymä on toteutettu Reactilla ja TypeScriptillä, taustapalvelu FastAPIlla, ja demotilanne tallennetaan tietokantaan erillisinä testisessioina. Testasin keskeiset toimintasäännöt automaattisesti sekä käyttöpolun selaimessa. Kaikki tiedot ovat kuvitteellisia eikä järjestelmään ole kytketty oikeita yrityspalveluita. [Täydennä todelliset testitulokset ja tunnetut rajoitukset.]

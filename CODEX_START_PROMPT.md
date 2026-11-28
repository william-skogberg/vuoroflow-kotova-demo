# Copy/paste this message into a NEW Codex conversation opened in the VuoroFlow folder

We are building **VuoroFlow**, my Kotova recruitment full-stack demo. Please take ownership of implementing it as a polished, working project, but build and verify it in small safe slices.

**First read in full:** `PROJECT_SPEC.md`, `AGENTS.md`, `reference-original/src/data.mjs`, `reference-original/src/logic.mjs`, and `reference-original/tests/logic.test.mjs`. Review `reference-original/design-reference.png` if image viewing is available. The reference is a previously working **static demo**; port its fictional scenario and tested constraints, but create a real new full-stack implementation.

## Goal

Build a professional Finnish-language responsive cleaning shift supervisor dashboard (React + TypeScript + Vite, FastAPI, SQLAlchemy + SQLite locally), with real API persistence, a demo-session-isolated state, and the following verified workflow:

1. 7 assigned visits on load;
2. Aino Laine's simulated sickness frees two visits;
3. the backend recommends eligible replacements for Kide-toimisto;
4. assign Mika Korpi and persist the decision;
5. Puro-laboratorio has no suitable replacement due to special skill constraints;
6. escalate it visibly while keeping coverage at 86%;
7. refresh and reset work and don't affect other demo visitors.

Backend owns all validation and event history. All data is fictional; no company integrations, emails, login, billing or LLM required. Prioritize excellent UI/UX and reliability over optional features. Use Playwright MCP to validate user experience when available.

## How to proceed

A. Inspect repository contents and report any missing prerequisites. Preserve source files already in this folder.

B. Write a brief implementation plan into `IMPLEMENTATION_PLAN.md` with 4–5 concrete vertical slices and measurable acceptance criteria.

C. Begin immediately with the first working vertical slice (scaffold frontend and backend, deterministic seed data, anonymous demo session isolation, `GET /api/demo`, a basic Finnish dashboard that fetches real API data, and an initial backend test). Make it compile and run before continuing.

D. Implement the absence → candidate search → validated assignment → escalation → reset workflow. Keep backend service rules independently testable, include integration tests, and ensure every change persists to the database for that demo session.

E. Polish the responsive dashboard and interaction states, add the Playwright E2E test covering the full happy/exception path, add CI, a reproducible local quickstart and a single-origin Docker deployment configuration. Don't add unnecessary features.

F. After each meaningful slice, run relevant verification and create a clear Git commit. If the folder has no Git repo, run `git init` and create a new `main` branch. If `gh` is authenticated and a **new** public repository named `vuoroflow-kotova-demo` is available, create it and push commits. If not, stop at local commits and show the exact safe commands; never reuse or overwrite an existing repository.

G. Do not perform paid cloud provisioning or claim a live demo URL without actually deploying and verifying it. Prepare deployment configuration and tell me what is required to go live.

**Quality bar:** no fake functionality, no mock API results pretending to persist, no secrets committed, no critical console errors, meaningful Finnish error feedback, robust 409 conflicts, demo-state separation between two browsers, tested backend rules, sensible Git history. Verify the acceptance checklist from `PROJECT_SPEC.md` and be explicit about any failures or incomplete items.

Use available globally installed Codex agents/skills efficiently rather than spawning everything. At the end, report: files and modules created, features implemented, test commands and actual results, Git commits/remote state, run instructions, screenshot(s) if possible, and remaining blockers. Start now with plan + first vertical slice; continue with further slices if environment/time allows, without skipping verification.

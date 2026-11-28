# Instructions for Codex agents working on VuoroFlow

1. Treat `PROJECT_SPEC.md` as the source of truth; the Kotova exercise values usefulness, function, clarity, technical quality and a working exception flow more than volume of features.
2. Treat `reference-original/` as **read-only input**: old static demo (fictional scenario, rules, sample UI). Never deploy it in place of a functioning React + FastAPI solution or import its mutable localStorage state as the backend source of truth.
3. Work incrementally. Before coding, inspect project state and briefly outline the upcoming slice. After each slice, run relevant checks, fix failures, summarize observed evidence, then make a meaningful Git commit.
4. Use the available global Codex agents/skills when genuinely useful: architecture, frontend/UI, backend, security review, testing. Use Playwright MCP for browser verification if configured. Do not invoke unnecessary agents for ceremony.
5. Strict demo safety: no real employee/client data, no business system integrations, no API keys unless genuinely needed; never commit `.env`, secrets, tokens or database files.
6. All visible product text and end-user errors must be Finnish. Code comments may be English. Keep the demo date fixed at 2026-11-30 for deterministic tests.
7. Make backend business rules authoritative and transactional. Every mutation is session-scoped and tested; never silently fabricate successful API operations.
8. The user is on Windows/PowerShell; document Windows-friendly commands as the primary local quickstart, with portable alternatives if helpful.
9. Do not alter the user's Project Atlas, Codex Engineering Studio, global Codex config, or any existing Git repo. Work only inside this new VuoroFlow folder and its new dedicated remote, if created.
10. A new GitHub remote may be created and pushed only if GitHub CLI/auth is available and the repository name is free. Do not force-push. Do not claim a GitHub push, test, deployment, or URL succeeded unless tool output confirms it.
11. Do not deploy to a cloud host requiring payment, secret access or user authorization without making the required choice explicit. Set up deployment configuration first, then report what account-side steps remain.
12. If blocked by missing tools or permissions, finish the locally verifiable portion and provide exact instructions to unblock; never falsely claim completion.

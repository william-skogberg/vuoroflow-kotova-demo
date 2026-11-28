# VuoroFlow — starta projektet i din Codex Engineering Studio

Den här mappen innehåller **specifikation och startinstruktioner**, inte en redan färdig fullstack-app.

## Börja så här (Windows)

1. Packa upp `VuoroFlow-Codex-Starter.zip` till en **ny** projektmapp, t.ex. `C:\Users\willi\Desktop\projekt\vuoroflow-kotova-demo`.
2. Öppna **den nya mappen** i Codex-appen/Engineering Studio, inte `project-atlas` och inte `codex-engineering-studio`.
3. Starta en **ny Codex-konversation** i projektet.
4. Öppna `CODEX_START_PROMPT.md`, kopiera texten under rubriken och klistra in i Codex.
5. Be Codex rapportera varje Git-commit och att köra backendtest, frontendbuild och Playwright innan den säger att projektet är färdigt.
6. När koden fungerar lokalt och Codex har skapat en ny GitHub-repo kan ni konfigurera en deployment och kontrollera länken i privat fönster. Konton eller autentisering kan behövas för GitHub/hosting.

## Innehåll

- `PROJECT_SPEC.md`: detaljerad kravbild och acceptanskriterier.
- `AGENTS.md`: regler för Codex-agenter och verktyg.
- `CODEX_START_PROMPT.md`: prompt att klistra in i Codex.
- `reference-original/`: originaldemon (HTML/CSS/JS), exempelscenario och befintliga tester **endast som referens**.

## Särskilt att tänka på

Den tidigare statiska demon lagrade allt i webbläsarens `localStorage`. Den nya appen ska använda riktig backend och serverlagring, utan riktig kund- eller personaldata. En vanlig Render-instans har normalt ett tillfälligt filsystem; om ni använder SQLite på den instansen kan demotillstånd försvinna efter omstart. Dokumentera detta eller välj en databas med beständig lagring.

Gör **inga ändringar** i Project Atlas eller Codex Engineering Studios egen kod. VuoroFlow ska vara ett självständigt repo.

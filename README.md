# VuoroFlow

VuoroFlow on kuvitteellinen työnjohdon demo siivouskäyntien poikkeustilanteiden käsittelyyn. Demo on lukittu päivään 30.11.2026. Kaikki työntekijät ja kohteet ovat keksittyjä.

## Arkkitehtuuri

React-käyttöliittymä hakee tiedot FastAPI-palvelusta. Selain lähettää satunnaisen demosession tunnisteen `X-Demo-Session`-otsakkeessa. Palvelin tallentaa jokaisen session tilanteen SQLAlchemylla SQLite-tietokantaan. Tunniste erottaa demokävijöiden tilanteet, mutta ei ole käyttäjätunnistus. Kehityksessä Vite ohjaa `/api`-pyynnöt FastAPIlle.

## Käynnistys Windowsissa

Edellytykset: Python 3.12+, Node.js 20+ ja npm.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
$env:PYTHONPATH = "backend"
uvicorn app.main:app --reload --port 8000
```

Avaa toinen PowerShell-ikkuna projektin juuressa:

```powershell
cd frontend
npm install
npm run dev
```

Avaa selaimessa `http://127.0.0.1:5173`. Käyttöliittymä ja API ovat kehityksessä eri paikallisissa porteissa; Viten välityspalvelin hoitaa API-pyynnöt. Paikallinen SQLite-tiedosto syntyy automaattisesti eikä kuulu Git-versiohallintaan.

## Tarkistukset

```powershell
$env:PYTHONPATH = "backend"
python -m pytest backend\tests -q
cd frontend
npm run build
```

## Toteutuksen tila

Ensimmäinen vaihe sisältää deterministisen alkutilanteen, erilliset demosessiot, `/api/demo`-rajapinnan ja APIsta latautuvan suomenkielisen näkymän. Poissaolo-, sijaisvalinta-, eskalointi- ja palautustoiminnot lisätään seuraavissa vaiheissa.

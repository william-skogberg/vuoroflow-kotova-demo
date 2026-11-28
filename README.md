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

Työnjohto voi merkitä Ainon poissaolon, nähdä perustellut sijaisvaihtoehdot, vahvistaa Mikan Kide-toimistoon ja eskaloida Puro-laboratorion. Eskaloitu käynti pysyy miehittämättömänä. Tapahtumaloki ja tilanne tallentuvat nykyiseen demosessioon. Palautus koskee vain kyseistä sessiota.

## Rajapinta ja säännöt

| Menetelmä | Polku | Toiminto |
| --- | --- | --- |
| GET | `/api/health` | Palvelun tila |
| GET | `/api/demo` | Päivän tilanne ja tunnusluvut |
| POST | `/api/demo/absences` | `{"employee_id":"e1"}` |
| GET | `/api/demo/tasks/{id}/candidates` | Kelvolliset ja muut työntekijät perusteluineen |
| POST | `/api/demo/tasks/{id}/assign` | `{"employee_id":"e2"}` |
| POST | `/api/demo/tasks/{id}/escalate` | `{"note":"Sijaista ei löydy."}` |
| POST | `/api/demo/reset` | Palauta nykyinen demosessio |

Kaikki demopyynnöt lähettävät `X-Demo-Session`-otsakkeessa selaimen luoman UUID:n. Palvelin tarkistaa osaamisen, työvuoron ja päällekkäiset käynnit ennen sijoitusta. Siirtymävaraus on saman alueen sisällä 10 minuuttia ja alueiden välillä 20 minuuttia. Sijaiset järjestetään saman alueen ja nykyisen työmäärän mukaan; tämä on deterministinen demoarvio, ei optimointi tai reaaliaikainen reittilaskenta. Virheellinen tilasiirtymä palauttaa 409, puuttuva kohde 404 ja virheellinen syöte 422.

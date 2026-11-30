# VuoroFlow

VuoroFlow on kuvitteellinen työnjohdon demo siivouskäyntien poikkeustilanteiden käsittelyyn. Demo on lukittu päivään 30.11.2026. Kaikki työntekijät ja kohteet ovat keksittyjä.

**Kokeile demoa:** [vuoroflow-kotova-demo.onrender.com](https://vuoroflow-kotova-demo.onrender.com)

Tämän haaran varahenkilöpolku julkaistaan vasta katselmoinnin jälkeen; julkinen demo voi vielä näyttää aiemman version.

## Kokeile työnjohdon tilannetta

1. Ilmoita Aino Laineen poissaolo. Kide-toimiston ja Puro-laboratorion käynnit jäävät ilman tekijää.
2. Vertaa Kide-toimiston sijaisvaihtoehtoja ja vahvista Mika Korpi. Järjestys perustuu osaamiseen, aikatauluun ja alueeseen; työnjohto tekee päätöksen.
3. Tarkista Puro-laboratorio. Erikoisosaavaa sijaista ei ole saatavilla, joten eskaloi käynti työnjohdolle.
4. Eskaloinnin jälkeen kattavuus on 86 %: Puro odottaa yhä ratkaisua. Valitse **Tarkista varahenkilö**. Saatavuuden tarkistus on palvelimen demosimulaatio, ei oikea yhteydenotto.
5. Tarkista erikoissiivoukseen pätevän Sara Lehdon tiedot ja vahvista sijoitus. Lopputulos on 7/7 miehitettyä käyntiä ja 100 % kattavuus. **Palauta demo** aloittaa saman polun uudelleen.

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

Jos Windowsin sovellusten valvonta estää virtuaaliympäristön Pythonin tai SQLAlchemyn natiivimoduulin, käytä projektin juuresta tätä paikallista vaihtoehtoa:

```powershell
$env:UV_CACHE_DIR = Join-Path (Get-Location) '.uv-cache'
$pythonExe = (uv python find 3.12).Trim()
uv pip install --python $pythonExe --target .python-packages -r backend\requirements.txt
$env:PYTHONPATH = "$(Join-Path (Get-Location) '.python-packages');$(Join-Path (Get-Location) 'backend')"
$env:DISABLE_SQLALCHEMY_CEXT_RUNTIME = '1'
& $pythonExe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Tämä kiertotapa koskee vain paikallista Windows-ympäristöä; Docker ja CI käyttävät tavallista Python-asennusta.

## Tarkistukset

```powershell
$env:PYTHONPATH = "backend"
python -m pytest backend\tests -q
cd frontend
npm run build
```

## Toteutuksen tila

Työnjohto voi ilmoittaa Ainon poissaolon, nähdä heti vapautuneet käynnit, vertailla perusteltuja sijaisvaihtoehtoja, vahvistaa Mikan Kide-toimistoon ja eskaloida Puro-laboratorion. Eskaloinnin 86 %:n tilanne näkyy ennen erillistä varahenkilön saatavuustarkistusta. Sara Lehto on kuvitteellinen, erikoissiivoukseen pätevä varahenkilö. Tarkistus on palvelimen demosimulaatio ilman viestiä tai ulkoista integraatiota; työnjohto vahvistaa sijoituksen erikseen. Hyväksytty sijoitus nostaa kattavuuden 100 %:iin. Opastus, tapahtumaloki ja tilanne säilyvät nykyisessä demosessiossa myös sivun päivityksen jälkeen. Palautus koskee vain kyseistä sessiota.

## Rajapinta ja säännöt

| Menetelmä | Polku | Toiminto |
| --- | --- | --- |
| GET | `/api/health` | Palvelun tila |
| GET | `/api/demo` | Päivän tilanne ja tunnusluvut |
| POST | `/api/demo/absences` | `{"employee_id":"e1"}` |
| GET | `/api/demo/tasks/{id}/candidates` | Kelvolliset ja muut työntekijät perusteluineen |
| POST | `/api/demo/tasks/{id}/assign` | `{"employee_id":"e2"}` |
| POST | `/api/demo/tasks/{id}/escalate` | `{"note":"Sijaista ei löydy."}` |
| POST | `/api/demo/tasks/{id}/standby/check` | Simuloi varahenkilön saatavuustarkistus nykyisessä sessiossa |
| POST | `/api/demo/tasks/{id}/standby/assign` | `{"employee_id":"e7"}`: vahvista tarkistettu varahenkilö eskaloituun käyntiin |
| POST | `/api/demo/reset` | Palauta nykyinen demosessio |

Kaikki demopyynnöt lähettävät `X-Demo-Session`-otsakkeessa selaimen luoman UUID:n. Palvelin tarkistaa osaamisen, työvuoron ja päällekkäiset käynnit ennen sijoitusta. Siirtymävaraus on saman alueen sisällä 10 minuuttia ja alueiden välillä 20 minuuttia. Sijaiset järjestetään saman alueen ja nykyisen työmäärän mukaan; tämä on deterministinen demoarvio, ei optimointi tai reaaliaikainen reittilaskenta. Virheellinen tilasiirtymä palauttaa 409, puuttuva kohde 404 ja virheellinen syöte 422.

## Testaus ja käyttöönotto

Selainpolku suoritetaan käynnissä olevaa palvelua vasten tai Playwright käynnistää palvelun itse:

```powershell
cd frontend
npx playwright install chromium
npm run test:e2e
```

Docker rakentaa käyttöliittymän ja palvelee sen samasta osoitteesta kuin API:

```powershell
docker build -t vuoroflow .
docker run --rm -p 8000:8000 vuoroflow
```

Avaa `http://127.0.0.1:8000`. Ilman pysyvää levyä säiliön SQLite-tiedosto on väliaikainen: tilanne voi palautua palvelun uudelleenkäynnistyksessä. Pysyvään tallennukseen tarvitaan pysyvä levy tai PostgreSQL-yhteys (`DATABASE_URL=postgresql+psycopg://...`).

### Julkinen demo ja Renderin tallennus

Julkinen demo toimii Render Free -palvelussa. Sen SQLite-tiedosto on säiliön väliaikaisessa tallennustilassa: selainpäivitys säilyttää tilanteen saman palvelininstanssin aikana, mutta [palvelun lepotila, uudelleenkäynnistys tai uusi julkaisu hävittää paikalliset muutokset](https://render.com/docs/free). Maksuton palvelu siirtyy lepotilaan 15 minuutin käyttämättömyyden jälkeen, joten ensimmäinen avaus voi kestää tavallista kauemmin. Demo luo kadonneen tilanteen tilalle automaattisesti uuden alkutilan. Älä käytä tätä tallennusta pysyvyyttä vaativaan tuotantokäyttöön.

Projektin [render.yaml](render.yaml) kuvaa erillisen **maksullisen** Starter-palvelun ja pysyvän 1 Gt:n levyn vaihtoehdon; se ei kuvaa julkisen Free-demon nykyistä tallennusta. [Pysyvä levy edellyttää maksullista palvelua](https://render.com/docs/disks). PostgreSQL on toinen mahdollinen pysyvä tallennusvaihtoehto.

Jos otat maksullisen pysyvän vaihtoehdon käyttöön:

1. Varmista, että julkaistavan GitHub-haaran Tarkistukset-työnkulku on vihreä.
2. Kirjaudu Renderiin, yhdistä GitHub-tili ja valitse **New → Blueprint**.
3. Valitse `william-skogberg/vuoroflow-kotova-demo` ja tarkista `render.yaml`-esityksen Starter-palvelun sekä levyn hinta ennen hyväksymistä. Tämä vaihe luo maksullisen infrastruktuurin.
4. Käynnistä käyttöönotto. Render rakentaa Dockerfilen projektin juuresta. `DATABASE_URL` osoittaa liitetylle levylle; `PORT` tulee Renderiltä. Erillistä API-osoitetta, CORS-asetusta tai salaisuutta ei tarvita tähän kuvitteelliseen demoon.
5. Tarkista Renderin antamasta HTTPS-osoitteesta `/api/health` ja käyttöliittymä. Tee poissaolo → sijaisen vahvistus → eskalointi, päivitä sivu ja tarkista tilan säilyminen. Testaa myös palvelun uudelleenkäynnistyksen jälkeen.

Selaimen UUID erottaa demosessiot, mutta **ei ole tunnistautumista**. Älä syötä palveluun oikeita henkilötietoja. Sessioille ei ole automaattista vanhenemista; pitkäaikaisessa julkisessa käytössä tietokannan kasvua pitää seurata ja vanhat demosessiot siivota hallitusti.

Automaattinen CI ajaa Python-testit, käyttöliittymän buildin ja Playwright-selainpolun. Uuden polun todelliset käyttöliittymäkuvat ovat [86 %:n eskaloitu tilanne](screenshots/standby-desktop-escalated.png), [100 %:n lopputulos työpöydällä](screenshots/standby-desktop-resolved.png) ja [100 %:n lopputulos mobiilissa](screenshots/standby-mobile-resolved.png).

# VuoroFlow

**Selainpohjainen minidemo siivousyrityksen päivittäiseen työnjohtoon.**

[**Avaa toimiva demo**](https://vuoroflow-kotova-demo.onrender.com) · [Testit GitHub Actionsissa](https://github.com/william-skogberg/vuoroflow-kotova-demo/actions)

VuoroFlow auttaa työnjohtajaa reagoimaan äkilliseen poissaoloon, löytämään sopivan sijaisen ja ratkaisemaan tilanteen, jossa tehtävään tarvitaan erityisosaamista. Käyttöliittymä on suomeksi, ja kaikki työntekijät sekä siivouskohteet ovat kuvitteellisia.

## Kokeile demoa

Ohjattu esimerkkitilanne etenee viidessä vaiheessa:

1. **Ilmoita poissaolo.** Aino Laine sairastuu, jolloin kaksi siivouskäyntiä jää ilman tekijää. Kattavuus laskee 100 % → 71 %.
2. **Valitse sijainen.** Järjestelmä näyttää kelvolliset työntekijät perusteluineen. Vahvista Mika Korpi Kide-toimistoon. Kattavuus nousee 86 %:iin.
3. **Käsittele poikkeama.** Puro-laboratorion erikoissiivoukseen ei löydy sopivaa työntekijää normaalista työvuorosta. Eskaloi käynti työnjohdolle.
4. **Tarkista varahenkilö.** Järjestelmä simuloi erikoissiivoukseen perehdytetyn Sara Lehdon saatavuuden tarkistuksen. Tilanne pysyy 86 %:ssa, kunnes työnjohtaja vahvistaa sijoituksen.
5. **Vahvista ratkaisu.** Palvelin tarkistaa sijoituksen ehdot ja päivittää tilanteen: **7/7 käyntiä miehitetty, 100 % kattavuus**.

Valitse **Palauta demo**, jos haluat aloittaa alusta. Toiminnot tallentuvat omaan demosessioon, joten sivun päivittäminen ei normaalisti keskeytä etenemistä.

## Miten se toimii?

- **React + TypeScript + Vite:** responsiivinen työnjohdon näkymä, ohjattu työnkulku ja selkeät tilailmoitukset.
- **Python + FastAPI:** sijaisvalinnan säännöt, tilamuutosten validointi ja tapahtumaloki.
- **SQLAlchemy + SQLite:** selainkohtaiset, toisistaan erilliset demosessiot.
- **Docker + Render:** käyttöliittymä ja API samassa julkisessa verkkopalvelussa.
- **Pytest + Playwright + GitHub Actions:** automaattiset rajapinta-, käyttöliittymä- ja työnkulun tarkistukset.

Sopivuuden arvioinnissa huomioidaan osaaminen, työvuoro, päällekkäiset käynnit ja yksinkertaistetut siirtymäajat. Suositukset perustuvat määriteltyihin sääntöihin; kyseessä ei ole tekoälyoptimointi. Varahenkilön saatavuustarkistus on **demosimulaatio**, eikä sovellus lähetä oikeita viestejä tai käytä yritysjärjestelmiä.

## Käynnistä paikallisesti

Tarvitset **Python 3.12+**, **Node.js 20+** ja npm:n.

**1. Backend (PowerShell projektin juuresta)**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
$env:PYTHONPATH = "backend"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

**2. Frontend (toisessa terminaalissa)**

```powershell
cd frontend
npm ci
npm run dev
```

Avaa [http://127.0.0.1:5173](http://127.0.0.1:5173). Vite välittää API-pyynnöt paikalliselle FastAPI-palvelulle.

Vaihtoehtoisesti voit ajaa koko sovelluksen Dockerilla:

```bash
docker build -t vuoroflow .
docker run --rm -p 8000:8000 vuoroflow
```

Tällöin osoite on [http://127.0.0.1:8000](http://127.0.0.1:8000).

## Testaus

```powershell
$env:PYTHONPATH = "backend"
.\.venv\Scripts\python.exe -m pytest backend\tests -q
cd frontend
npm run build
npx playwright install chromium
npm run test:e2e
```

GitHub Actions ajaa testit ja tuotantobuildin jokaisen pushin ja pull requestin yhteydessä.

## Demon rajaukset

- Julkinen demo käyttää **Render Free** -palvelua. Ensimmäinen avaus voi kestää palvelun lepotilan vuoksi.
- SQLite-tiedot eivät säily palvelun uudelleenkäynnistyksen tai uuden julkaisun yli. Tällöin demo alkaa uudesta alkutilasta.
- Demosession tunniste ei ole käyttäjätunnistus. Älä syötä sovellukseen oikeita henkilötietoja.
- Kohteet, henkilöt ja saatavuustiedot ovat esimerkkitietoja, eikä sovellusta ole tarkoitettu tuotantokäyttöön.

## Kuvakaappaukset

[Poikkeama: 86 % kattavuus](screenshots/standby-desktop-escalated.png) · [Ratkaistu tilanne: 100 %](screenshots/standby-desktop-resolved.png) · [Mobiilinäkymä](screenshots/standby-mobile-resolved.png)

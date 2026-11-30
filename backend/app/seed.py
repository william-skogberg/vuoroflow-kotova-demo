from copy import deepcopy

DEMO_DATE = "2026-11-30"

EMPLOYEES = [
    ("e1", "Aino Laine", "07:00", "15:00", ["perus", "erikois"]),
    ("e2", "Mika Korpi", "07:00", "15:00", ["perus"]),
    ("e3", "Veera Saarinen", "07:00", "15:00", ["perus"]),
    ("e4", "Ella Nieminen", "07:00", "15:00", ["perus"]),
    ("e5", "Oskari Lehto", "07:00", "15:00", ["perus"]),
    ("e6", "Nora Salmi", "09:00", "17:00", ["perus"]),
    ("e7", "Sara Lehto", "12:00", "17:00", ["erikois"]),
]

TASKS = [
    ("t1", "Kide-toimisto", "Pasila", "08:00", "10:00", "perus", "Korkea", "e1", "Aamusiivous: yhteiset tilat ja työpisteet."),
    ("t2", "Puro-laboratorio", "Kallio", "13:00", "14:30", "erikois", "Korkea", "e1", "Erikoissiivous, johon vaaditaan erillinen perehdytys."),
    ("t3", "Tähkä-päiväkoti", "Pasila", "10:45", "12:15", "perus", "Normaali", "e2", "Yleisten tilojen päiväsiivous."),
    ("t4", "Niemi-showroom", "Keskusta", "11:30", "13:00", "perus", "Normaali", "e3", "Näyttelytilan ylläpitosiivous."),
    ("t5", "Tammi-tila", "Pasila", "08:00", "10:00", "perus", "Normaali", "e4", "Toimiston aamusiivous."),
    ("t6", "Virta-keskus", "Sörnäinen", "07:30", "09:30", "perus", "Normaali", "e5", "Aula- ja neuvottelutilojen siivous."),
    ("t7", "Ruutu-toimisto", "Kallio", "12:30", "14:00", "perus", "Normaali", "e6", "Iltapäivän ylläpitosiivous."),
]


def initial_state():
    return deepcopy({
        "date": DEMO_DATE,
        "employees": [dict(id=i, name=n, shift_start=s, shift_end=e, skills=k, absent=False, standby=i == "e7") for i, n, s, e, k in EMPLOYEES],
        "tasks": [dict(id=i, site=n, zone=z, start=s, end=e, required_skill=k, priority=p, assigned_to=a, escalated=False, description=d) for i, n, z, s, e, k, p, a, d in TASKS],
        "events": [dict(id="event-initial", time="06:40", kind="info", title="Päivän suunnitelma julkaistu", detail="7 siivouskäyntiä ja 6 työntekijää.")],
        "standby": {"employee_id": "e7", "status": "unchecked"},
        "_standby_available": True,
    })

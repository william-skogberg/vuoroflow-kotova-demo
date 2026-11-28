import json
from copy import deepcopy

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from .models import DemoSession
from .seed import initial_state


def stats(state):
    tasks = state["tasks"]
    assigned = sum(bool(task["assigned_to"]) and not task["escalated"] for task in tasks)
    escalated = sum(task["escalated"] for task in tasks)
    total = len(tasks)
    return {"total": total, "assigned": assigned, "open": total - assigned - escalated,
            "escalated": escalated, "coverage": round(100 * assigned / total) if total else 100,
            "present": sum(not employee["absent"] for employee in state["employees"])}


def get_state(db, session_id):
    record = db.get(DemoSession, session_id)
    if record is None:
        record = DemoSession(id=session_id, state_json=json.dumps(initial_state(), ensure_ascii=False))
        db.add(record)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            record = db.get(DemoSession, session_id)
    state = json.loads(record.state_json)
    return {**state, "stats": stats(state)}


def minutes(value):
    hour, minute = map(int, value.split(":"))
    if not 0 <= hour <= 23 or not 0 <= minute <= 59:
        raise ValueError("Virheellinen kellonaika.")
    return hour * 60 + minute


def travel_buffer(zone_a, zone_b):
    return 10 if zone_a == zone_b else 20


def evaluate_candidate(state, task, employee):
    if employee["absent"]:
        return False, "Työntekijä on poissa.", None
    if task["required_skill"] not in employee["skills"]:
        return False, "Vaadittu erikoisosaaminen puuttuu.", None
    start, end = minutes(task["start"]), minutes(task["end"])
    if start < minutes(employee["shift_start"]) or end > minutes(employee["shift_end"]):
        return False, "Työ ei mahdu työvuoroon.", None
    current = [other for other in state["tasks"] if other["id"] != task["id"] and other["assigned_to"] == employee["id"]]
    for other in current:
        buffer = travel_buffer(other["zone"], task["zone"])
        if start < minutes(other["end"]) + buffer and minutes(other["start"]) < end + buffer:
            return False, "Aikatauluristiriita tai siirtymäaika ei riitä.", None
    workload = sum(minutes(other["end"]) - minutes(other["start"]) for other in current)
    same_zone = any(other["zone"] == task["zone"] for other in current)
    score = round(100 + (30 if same_zone else 0) - workload / 20)
    return True, "Sama alue kuin toisessa kohteessa." if same_zone else "Vapaa ja osaaminen riittää.", score


def candidate_list(state, task_id):
    task = next((item for item in state["tasks"] if item["id"] == task_id), None)
    if task is None:
        raise HTTPException(404, "Työtä ei löydy.")
    if task["assigned_to"] or task["escalated"]:
        raise HTTPException(409, "Työ ei ole avoin.")
    eligible, unavailable = [], []
    for employee in state["employees"]:
        valid, reason, score = evaluate_candidate(state, task, employee)
        item = {"employee": employee, "reason": reason, "score": score}
        (eligible if valid else unavailable).append(item)
    eligible.sort(key=lambda item: (-item["score"], item["employee"]["name"]))
    return {"eligible": eligible, "unavailable": unavailable}


def append_event(state, time, kind, title, detail):
    state["events"].append({"id": f"event-{len(state['events']) + 1}", "time": time, "kind": kind, "title": title, "detail": detail})


def mark_absent(state, employee_id):
    state = deepcopy(state)
    employee = next((item for item in state["employees"] if item["id"] == employee_id), None)
    if employee is None:
        raise HTTPException(404, "Työntekijää ei löydy.")
    if employee["absent"]:
        raise HTTPException(409, "Poissaolo on jo merkitty.")
    employee["absent"] = True
    affected = [task for task in state["tasks"] if task["assigned_to"] == employee_id]
    for task in affected:
        task["assigned_to"] = None
    append_event(state, "06:55", "warning", f"{employee['name']}: sairauspoissaolo", f"{len(affected)} työtehtävää vapautui uudelleenjärjesteltäväksi.")
    return state


def assign_task(state, task_id, employee_id):
    state = deepcopy(state)
    task = next((item for item in state["tasks"] if item["id"] == task_id), None)
    employee = next((item for item in state["employees"] if item["id"] == employee_id), None)
    if task is None:
        raise HTTPException(404, "Työtä ei löydy.")
    if employee is None:
        raise HTTPException(404, "Työntekijää ei löydy.")
    if task["assigned_to"] or task["escalated"]:
        raise HTTPException(409, "Työ ei ole avoin.")
    valid, reason, _ = evaluate_candidate(state, task, employee)
    if not valid:
        raise HTTPException(409, f"Sijoittaminen ei onnistu: {reason}")
    task["assigned_to"] = employee_id
    append_event(state, "07:01", "success", f"Sijainen vahvistettu: {employee['name']}", f"{task['site']} {task['start']}–{task['end']} siirrettiin sijaiselle.")
    return state


def escalate_task(state, task_id, note):
    state = deepcopy(state)
    task = next((item for item in state["tasks"] if item["id"] == task_id), None)
    if task is None:
        raise HTTPException(404, "Työtä ei löydy.")
    if task["assigned_to"] or task["escalated"]:
        raise HTTPException(409, "Vain avoimen työn voi eskaloida.")
    task["escalated"] = True
    append_event(state, "07:04", "warning", "Työ eskaloitu työnjohdolle", f"{task['site']}: {note} Vaatii manuaalisen ratkaisun.")
    return state


def mutate(db, session_id, transform):
    # BEGIN IMMEDIATE serializes SQLite writers before the state is read.
    if db.bind.dialect.name == "sqlite":
        db.connection().exec_driver_sql("BEGIN IMMEDIATE")
    record = db.execute(select(DemoSession).where(DemoSession.id == session_id).with_for_update()).scalar_one_or_none()
    if record is None:
        record = DemoSession(id=session_id, state_json=json.dumps(initial_state(), ensure_ascii=False))
        db.add(record)
    state = transform(json.loads(record.state_json))
    record.state_json = json.dumps(state, ensure_ascii=False)
    db.commit()
    return {**state, "stats": stats(state)}

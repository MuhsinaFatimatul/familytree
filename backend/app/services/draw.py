import random

from sqlalchemy.orm import Session

from app.models.member import Member, member_parents
from app.models.event import Attendance
from app.models.draw import Draw


def get_pool(db: Session, pool: str) -> list[Member]:
    if pool == "all":
        return db.query(Member).filter(Member.deceased == False).all()
    try:
        event_id = int(pool)
    except ValueError:
        return db.query(Member).filter(Member.deceased == False).all()
    att_ids = [
        a.member_id
        for a in db.query(Attendance).filter(
            Attendance.event_id == event_id, Attendance.present == True
        ).all()
    ]
    return db.query(Member).filter(Member.id.in_(att_ids), Member.deceased == False).all()


def run_draw(db: Session, draw_type: str, pool_key: str) -> Draw:
    members = get_pool(db, pool_key)
    if not members:
        raise ValueError("No eligible members in pool")

    pool_label = "All members" if pool_key == "all" else pool_key

    if draw_type == "individual":
        winner = random.choice(members)
        label = winner.name
    elif draw_type == "couple":
        pool_ids = {m.id for m in members}
        couples = []
        for m in members:
            if m.spouse_id and m.spouse_id in pool_ids:
                pair = tuple(sorted([m.id, m.spouse_id]))
                if pair not in couples:
                    couples.append(pair)
        if not couples:
            winner = random.choice(members)
            label = winner.name
        else:
            pair = random.choice(couples)
            m1 = next(m for m in members if m.id == pair[0])
            m2 = next(m for m in members if m.id == pair[1])
            label = f"{m1.name.split()[0]} & {m2.name.split()[0]}"
    elif draw_type == "branch":
        from sqlalchemy import select
        parent_rows = db.execute(
            select(member_parents.c.parent_id).distinct()
        ).scalars().all()
        branches = []
        for pid in parent_rows:
            parent = db.query(Member).get(pid)
            if parent and not parent.deceased:
                child_ids = db.execute(
                    select(member_parents.c.child_id).where(member_parents.c.parent_id == pid)
                ).scalars().all()
                if child_ids:
                    branches.append((parent, child_ids))
        if not branches:
            winner = random.choice(members)
            label = winner.name
        else:
            parent, children = random.choice(branches)
            label = f"{parent.name.split()[0]}'s branch"
    else:
        winner = random.choice(members)
        label = winner.name

    draw = Draw(draw_type=draw_type, pool=pool_key, winner_label=label)
    db.add(draw)
    db.commit()
    db.refresh(draw)
    return draw

from app.db import engine, SessionLocal
from app.models import Base, User, FamilySettings, Member, member_parents, Event, AgeBand, BillItem, Attendance, Album, Photo, PhotoTag, Draw, Announcement
from app.security import hash_password


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    if db.query(User).first():
        print("Database already seeded.")
        db.close()
        return

    db.add(User(username="admin", password_hash=hash_password("admin"), role="admin"))
    db.add(FamilySettings(family_name="Family Roots", code_prefix="FR"))
    db.flush()

    members_data = [
        {"name": "Nafeesa", "generation": 1, "gender": "F", "x": 560, "y": 40},
        {"name": "Mahamood", "generation": 1, "gender": "M", "x": 700, "y": 40},
        {"name": "Shahul Hameed", "generation": 2, "gender": "M", "x": 0, "y": 330},
        {"name": "Abdul Hameed", "generation": 2, "gender": "M", "x": 140, "y": 330},
        {"name": "Noon Mohammed", "generation": 2, "gender": "M", "x": 280, "y": 330},
        {"name": "Acchabba", "generation": 2, "gender": "M", "x": 420, "y": 330},
        {"name": "Mansoor", "generation": 2, "gender": "M", "x": 560, "y": 330},
        {"name": "Hidayathulla", "generation": 2, "gender": "M", "x": 700, "y": 330},
        {"name": "Samiulla", "generation": 2, "gender": "M", "x": 840, "y": 330},
        {"name": "Asadulla", "generation": 2, "gender": "M", "x": 980, "y": 330},
        {"name": "Jameela", "generation": 2, "gender": "F", "x": 1120, "y": 330},
        {"name": "Zubeida", "generation": 2, "gender": "F", "x": 1260, "y": 330},
        {"name": "Ruqya", "generation": 2, "gender": "F", "x": 1400, "y": 330},
    ]

    ms = []
    gen_counts = {}
    for md in members_data:
        g = md["generation"]
        gen_counts[g] = gen_counts.get(g, 0) + 1
        code = f"FR-G{g}-{str(gen_counts[g]).zfill(3)}"
        m = Member(
            name=md["name"], generation=g, gender=md["gender"],
            born=md.get("born"), died=md.get("died"),
            deceased=md.get("deceased", False),
            married_in=md.get("married_in", False), code=code,
            x=md.get("x"), y=md.get("y"),
        )
        db.add(m)
        db.flush()
        ms.append(m)

    # Spouse: Nafeesa <-> Mahamood
    ms[0].spouse_id = ms[1].id
    ms[1].spouse_id = ms[0].id
    db.flush()

    # All G2 members are children of Nafeesa + Mahamood
    for child in ms[2:]:
        db.execute(member_parents.insert().values(child_id=child.id, parent_id=ms[0].id))
        db.execute(member_parents.insert().values(child_id=child.id, parent_id=ms[1].id))

    db.commit()
    db.close()
    print("Seed complete!")


if __name__ == "__main__":
    seed()

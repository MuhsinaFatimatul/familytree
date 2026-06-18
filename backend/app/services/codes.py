from sqlalchemy.orm import Session

from app.models.member import Member
from app.models.family_settings import FamilySettings


def generate_code(prefix: str, generation: int, index: int) -> str:
    return f"{prefix}-G{generation}-{str(index).zfill(3)}"


def assign_code(db: Session, member: Member):
    settings = db.query(FamilySettings).first()
    prefix = settings.code_prefix if settings else "METRO"
    gen_members = (
        db.query(Member)
        .filter(Member.generation == member.generation, Member.id != member.id)
        .order_by(Member.id)
        .all()
    )
    index = len(gen_members) + 1
    member.code = generate_code(prefix, member.generation, index)


def regenerate_all_codes(db: Session):
    settings = db.query(FamilySettings).first()
    prefix = settings.code_prefix if settings else "METRO"
    members = db.query(Member).order_by(Member.generation, Member.id).all()
    gen_counts: dict[int, int] = {}
    for m in members:
        gen_counts[m.generation] = gen_counts.get(m.generation, 0) + 1
        m.code = generate_code(prefix, m.generation, gen_counts[m.generation])
    db.flush()

from datetime import date

from app.models.event import Event, AgeBand
from app.models.member import Member

NOW_YEAR = date.today().year
BAR_COLORS = ["#565A68", "#E8D48B", "#C8A951", "#5B8FB1", "#C77B8B"]


def member_age(m: Member) -> int:
    if m.born is None:
        return 30
    return (m.died or NOW_YEAR) - m.born


def compute_billing(event: Event, present_members: list[Member], all_members: list[Member]):
    cost = event.cost
    total_bill = sum(bi.amount for bi in event.bill_items) if event.bill_items else cost
    sponsor_total = sum(s.amount for s in event.sponsors) if event.sponsors else 0
    net = max(0, total_bill - sponsor_total)

    if not present_members:
        return {
            "total_cost": total_bill,
            "net_cost": net,
            "per_share": 0,
            "per_share_label": "Per share",
            "mode_note": "No present members",
            "total_shares": 0,
            "rows": [],
        }

    share_type = event.share_type or "age"

    if share_type == "equal":
        count = len(present_members)
        per = round(net / count) if count else 0
        return {
            "total_cost": total_bill,
            "net_cost": net,
            "per_share": per,
            "per_share_label": "Per person",
            "mode_note": "Equal split across all present members",
            "total_shares": count,
            "rows": [
                {
                    "tier": "Per person",
                    "count": count,
                    "each": per,
                    "total": round(per * count),
                    "note": "Everyone present pays an equal share",
                    "bar_color": "#C8A951",
                }
            ],
        }

    if share_type == "family":
        present_ids = {m.id for m in present_members}
        units = 0
        counted = set()
        for m in all_members:
            if m.id in present_ids and m.spouse_id and m.spouse_id in present_ids:
                pair = tuple(sorted([m.id, m.spouse_id]))
                if pair not in counted:
                    counted.add(pair)
                    units += 1
        for m in present_members:
            if m.id not in {x for pair in counted for x in pair} and member_age(m) >= 13:
                units += 1
        units = units or 1
        per = round(net / units)
        return {
            "total_cost": total_bill,
            "net_cost": net,
            "per_share": per,
            "per_share_label": "Per family",
            "mode_note": f"Split equally across {units} present families",
            "total_shares": units,
            "rows": [
                {
                    "tier": "Per family",
                    "count": units,
                    "each": per,
                    "total": net,
                    "note": "Each household pays equally \u00b7 children included free",
                    "bar_color": "#C8A951",
                }
            ],
        }

    # age-based
    bands = sorted(event.age_bands, key=lambda b: b.min_age) if event.age_bands else [
        AgeBand(label="Free", min_age=0, share=0),
        AgeBand(label="Half", min_age=5, share=0.5),
        AgeBand(label="Full", min_age=13, share=1),
    ]
    desc = sorted(bands, key=lambda b: b.min_age, reverse=True)

    def band_of(age: int):
        for bd in desc:
            if age >= bd.min_age:
                return bd
        return bands[0]

    total_shares = sum(band_of(member_age(m)).share for m in present_members) or 1
    per_full = net / total_shares

    rows = []
    asc = sorted(bands, key=lambda b: b.min_age)
    for i, bd in enumerate(asc):
        group = [m for m in present_members if band_of(member_age(m)) is bd]
        each = round(per_full * bd.share)
        nxt = asc[i + 1] if i + 1 < len(asc) else None
        if bd.share == 0:
            range_str = f"under {nxt.min_age}" if nxt else "all"
        elif nxt:
            range_str = f"{bd.min_age}\u2013{nxt.min_age - 1}"
        else:
            range_str = f"{bd.min_age}+"
        note_str = f"Ages {range_str} \u00b7 {'free' if bd.share == 0 else f'\u00d7{bd.share} share'}"
        rows.append({
            "tier": bd.label,
            "count": len(group),
            "each": each,
            "total": round(each * len(group)),
            "note": note_str,
            "bar_color": BAR_COLORS[i % len(BAR_COLORS)],
        })

    return {
        "total_cost": total_bill,
        "net_cost": net,
        "per_share": round(per_full),
        "per_share_label": "Per full share",
        "mode_note": "Age-based \u00b7 split across present members",
        "total_shares": total_shares,
        "rows": rows,
    }

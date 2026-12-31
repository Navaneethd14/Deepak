from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.rsvp import RSVP
from app.schemas.rsvp import BlessingResponse, RSVPCreate, RSVPResponse


router = APIRouter(prefix="/api/v1/rsvp", tags=["RSVP"])


@router.post("/", response_model=RSVPResponse, status_code=201)
def create_rsvp(payload: RSVPCreate, db: Session = Depends(get_db)):
    rsvp = RSVP(**payload.model_dump())
    db.add(rsvp)

    try:
        db.commit()
        db.refresh(rsvp)
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Unable to save RSVP")

    return rsvp


@router.get("/wishes", response_model=list[BlessingResponse])
def list_wishes(db: Session = Depends(get_db)):
    rows = db.execute(
        select(RSVP.id, RSVP.guest_name, RSVP.wishes)
        .where(RSVP.wishes.is_not(None), RSVP.wishes != "")
        .order_by(RSVP.created_at.desc(), RSVP.id.desc())
        .limit(30)
    ).all()
    return [
        {"id": rsvp_id, "guest_name": name, "wishes": wishes}
        for rsvp_id, name, wishes in rows
    ]



from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.attendance import Attendance
from app.schemas.attendance import QRCheckInRequest
from app.core.deps import get_current_user

router = APIRouter(prefix="/attendance", tags=["Attendance"])

@router.post("/check-in")
def qr_check_in(
    data: QRCheckInRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    attendance = Attendance(
        user_id=current_user.id,
        gym_id=data.gym_id
    )

    db.add(attendance)
    db.commit()

    return {"message": "Check-in successful"}

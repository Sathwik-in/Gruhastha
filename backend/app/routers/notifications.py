from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, Notification, Bill
from ..schemas import NotificationResponse
from ..auth import get_current_user

router = APIRouter(prefix="/notifications", tags=["Notifications & Alerts"])


def sync_bill_notifications(household_id: str, db: Session) -> None:
    """Ensure notifications stay synced with Bills: only bills unpaid & due within 48 hours."""
    now = datetime.now()
    today = now.date()
    cutoff = now + timedelta(hours=48)

    bills = db.query(Bill).filter(Bill.household_id == household_id).all()
    qualifying_bills: dict[str, Bill] = {}

    for bill in bills:
        if bill.status == "paid" or not bill.due_date:
            continue
        try:
            due_date = datetime.strptime(bill.due_date[:10], "%Y-%m-%d").date()
        except ValueError:
            continue

        # Due within 48 hours from now (today through +2 days / 48h window)
        due_start = datetime.combine(due_date, datetime.min.time())
        if due_date >= today and due_start <= cutoff:
            qualifying_bills[bill.id] = bill

    existing_bill_notifs = (
        db.query(Notification)
        .filter(
            Notification.household_id == household_id,
            Notification.type == "bill_due",
        )
        .all()
    )

    existing_by_bill_id: dict[str, Notification] = {}
    changed = False

    for notif in existing_bill_notifs:
        bill_id = notif.link.split("bill:", 1)[1] if notif.link and notif.link.startswith("bill:") else None
        if not bill_id or bill_id not in qualifying_bills:
            db.delete(notif)
            changed = True
        else:
            existing_by_bill_id[bill_id] = notif

    for bill_id, bill in qualifying_bills.items():
        if bill_id not in existing_by_bill_id:
            due_dt = datetime.strptime(bill.due_date[:10], "%Y-%m-%d").date()
            days_left = (due_dt - today).days
            when_text = "today" if days_left == 0 else ("tomorrow" if days_left == 1 else f"in {days_left * 24} hrs")
            db.add(
                Notification(
                    household_id=household_id,
                    title=f"Bill Due: {bill.biller_name}",
                    message=f"{bill.title} (₹{bill.amount:,.0f}) is due {when_text}.",
                    type="bill_due",
                    severity="warning",
                    link=f"bill:{bill.id}",
                    is_read=False,
                )
            )
            changed = True

    if changed:
        db.commit()


@router.get("", response_model=list[NotificationResponse])
def get_notifications(
    household_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sync_bill_notifications(household_id, db)
    return db.query(Notification).filter(
        Notification.household_id == household_id
    ).order_by(Notification.created_at.desc()).all()


@router.patch("/{notif_id}/read", response_model=NotificationResponse)
def mark_as_read(
    notif_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    notif = db.query(Notification).filter(Notification.id == notif_id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return notif


@router.post("/read-all")
def mark_all_as_read(
    household_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db.query(Notification).filter(
        Notification.household_id == household_id,
        Notification.is_read == False
    ).update({"is_read": True})
    db.commit()
    return {"message": "All notifications marked as read"}


@router.delete("/{notif_id}")
def dismiss_notification(
    notif_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    notif = db.query(Notification).filter(Notification.id == notif_id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    db.delete(notif)
    db.commit()
    return {"message": "Notification dismissed"}

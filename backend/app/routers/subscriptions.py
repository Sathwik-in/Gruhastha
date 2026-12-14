from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, Subscription
from ..schemas import SubscriptionCreate, SubscriptionUpdate, SubscriptionResponse
from ..auth import get_current_user

router = APIRouter(prefix="/subscriptions", tags=["Subscriptions"])

@router.get("", response_model=list[SubscriptionResponse])
def get_subscriptions(
    household_id: str,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Subscription).filter(Subscription.household_id == household_id)
    if status:
        query = query.filter(Subscription.status == status)
    return query.order_by(Subscription.renewal_date.asc()).all()

@router.post("", response_model=SubscriptionResponse)
def create_subscription(
    data: SubscriptionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sub = Subscription(
        household_id=data.household_id,
        name=data.name,
        category=data.category,
        cost=data.cost,
        billing_cycle=data.billing_cycle,
        renewal_date=data.renewal_date,
        status=data.status,
        payment_method=data.payment_method,
        shared_with_household=data.shared_with_household,
        reminder_days=data.reminder_days,
        notes=data.notes
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return sub

@router.put("/{sub_id}", response_model=SubscriptionResponse)
def update_subscription(
    sub_id: str,
    data: SubscriptionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sub = db.query(Subscription).filter(Subscription.id == sub_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Subscription not found")

    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(sub, field, val)

    db.commit()
    db.refresh(sub)
    return sub

@router.patch("/{sub_id}/toggle-status", response_model=SubscriptionResponse)
def toggle_subscription_status(
    sub_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sub = db.query(Subscription).filter(Subscription.id == sub_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Subscription not found")

    sub.status = "paused" if sub.status == "active" else "active"
    db.commit()
    db.refresh(sub)
    return sub

@router.delete("/{sub_id}")
def delete_subscription(
    sub_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sub = db.query(Subscription).filter(Subscription.id == sub_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Subscription not found")
    db.delete(sub)
    db.commit()
    return {"message": "Subscription deleted successfully"}

@router.get("/stats")
def get_subscription_stats(
    household_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    subs = db.query(Subscription).filter(
        Subscription.household_id == household_id,
        Subscription.status == "active"
    ).all()

    total_monthly_normalized = 0.0
    for s in subs:
        if s.billing_cycle == "monthly":
            total_monthly_normalized += s.cost
        elif s.billing_cycle == "quarterly":
            total_monthly_normalized += s.cost / 3
        elif s.billing_cycle == "annual":
            total_monthly_normalized += s.cost / 12

    annual_projection = total_monthly_normalized * 12

    return {
        "active_count": len(subs),
        "monthly_spend_normalized": round(total_monthly_normalized, 2),
        "annual_spend_projection": round(annual_projection, 2)
    }
